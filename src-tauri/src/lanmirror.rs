//! The LAN mirror (FT-12) — a read-only view of the running script, served to
//! a phone, tablet, or second laptop on the operator's own network.
//!
//! One tiny HTTP responder over `std::net`, **off by default**, serving exactly
//! two things: the mirror page itself, and the teleprompter snapshot it polls.
//! There is no write path — nothing a browser sends can change the scroll, the
//! script, or any setting. That is the single biggest reason this is a much
//! smaller thing than Freally Capture's LAN control panel, which it is
//! otherwise modelled on.
//!
//! # Security posture, stated plainly
//!
//! * **Off by default.** While off, no socket is opened at all.
//! * **Loopback unless asked otherwise.** Turning the mirror on and pointing it
//!   at the LAN are two separate switches, so "on" never silently means
//!   "reachable by the coffee-shop wifi".
//! * **A session key on every request.** It is generated fresh each launch,
//!   never persisted, and rides in the URL (`?k=…`) so scanning the QR just
//!   works.
//! * **Plain HTTP.** The key therefore crosses the wire in cleartext, which is
//!   fine on a trusted studio LAN and not fine on an untrusted one. The
//!   Settings copy says so rather than implying a security property we do not
//!   have.
//! * **Read-only.** Even a correct key can only *look*.
//!
//! # Why the page does not re-implement the caesura maths
//!
//! The scroll timing exists twice already — `teleprompter.rs` and its
//! byte-for-byte TypeScript twin — and a third copy in a page nobody compiles
//! would drift the first time one of the other two changed. Instead the mirror
//! polls the authoritative offset ~10×/second and eases between samples with a
//! CSS transition. It follows the same character offset every other surface
//! uses; it simply does not try to predict it.

use std::io::{Read, Write};
use std::net::{Ipv4Addr, SocketAddr, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use std::time::Duration;

use tauri::{AppHandle, Manager};

use crate::settings::{Settings, SettingsStore};

/// The mirror page. Fully self-contained — no CDN, no web font, no analytics —
/// so it renders on a machine with no internet at all.
const MIRROR_HTML: &str = include_str!("../assets/mirror.html");
/// The page's script, served on its own so the page's policy can refuse inline
/// script (Gemini's review, S-9). It holds no secret, so it needs no key.
const MIRROR_JS: &str = include_str!("../assets/mirror.js");

/// The page's Content-Security-Policy: only what the page itself carries, its
/// own script and its own `/state`; no base, no forms, no framing.
const PAGE_CSP: &str = "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; \
                        connect-src 'self'; base-uri 'none'; form-action 'none'";

/// Hard cap on one request. The mirror only ever receives short GETs.
const MAX_REQUEST_BYTES: usize = 8 * 1024;
/// How long a client may take to send its request: a viewer's GET arrives in
/// milliseconds, so a few seconds is generous (Gemini's review, S-1).
const HEADER_TIMEOUT: Duration = Duration::from_secs(3);
/// How long a write may stall before the connection is dropped.
const IO_TIMEOUT: Duration = Duration::from_secs(10);
/// At most this many connections are served at once. A studio has a handful of
/// viewers; a device opening hundreds of idle connections is turned away at the
/// door instead of costing a thread each (Gemini's review, S-1).
const MAX_CLIENTS: usize = 16;
/// Session-key length in hex characters (12 random bytes).
const KEY_HEX_CHARS: usize = 24;

/// A fresh session key: 12 bytes from the OS CSPRNG, hex-encoded.
fn new_key() -> String {
    let mut bytes = [0u8; KEY_HEX_CHARS / 2];
    // A failure here means the OS could not give us randomness, which is not
    // something to paper over with a predictable fallback: the mirror simply
    // will not start, and `status()` reports why.
    if getrandom::fill(&mut bytes).is_err() {
        return String::new();
    }
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

/// One listening socket and the thread accepting on it.
///
/// The accept loop blocks in `accept()`, so an idle mirror costs no wake-ups at
/// all (Gemini's review, O-10). Stopping it is dropping it: `Drop` raises the
/// flag, connects once to the socket to wake the loop, and joins the thread, so
/// the port is free by the time the drop returns (Gemini's review, B-1).
struct Server {
    shutdown: Arc<AtomicBool>,
    port: u16,
    /// Where to connect to wake the accept loop.
    wake: SocketAddr,
    accept: Option<JoinHandle<()>>,
    /// Connections being served right now (the accept loop holds its own
    /// handle; this one is read by the tests' cap check).
    #[cfg_attr(not(test), allow(dead_code))]
    active: Arc<AtomicUsize>,
}

/// Holds one of the `MAX_CLIENTS` places while a connection is being served.
struct Place(Arc<AtomicUsize>);

impl Drop for Place {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::SeqCst);
    }
}

impl Server {
    /// Accept on `listener` (which must be blocking), handing each connection
    /// to `handle` on a thread of its own, at most `MAX_CLIENTS` at once.
    fn listen<F>(listener: TcpListener, handle: F) -> std::io::Result<Server>
    where
        F: Fn(TcpStream) + Send + Sync + 'static,
    {
        let local = listener.local_addr()?;
        let wake = if local.ip().is_unspecified() {
            SocketAddr::from((Ipv4Addr::LOCALHOST, local.port()))
        } else {
            local
        };
        let shutdown = Arc::new(AtomicBool::new(false));
        let active = Arc::new(AtomicUsize::new(0));
        let handle = Arc::new(handle);
        let accept = {
            let shutdown = Arc::clone(&shutdown);
            let active = Arc::clone(&active);
            std::thread::Builder::new()
                .name("ft-lan-mirror".into())
                .spawn(move || {
                    for stream in listener.incoming() {
                        if shutdown.load(Ordering::SeqCst) {
                            break;
                        }
                        let Ok(stream) = stream else {
                            // A connection that failed mid-handshake; keep
                            // listening, without spinning if the error repeats.
                            std::thread::sleep(Duration::from_millis(50));
                            continue;
                        };
                        if active.load(Ordering::SeqCst) >= MAX_CLIENTS {
                            continue; // dropped here: closed at the door
                        }
                        active.fetch_add(1, Ordering::SeqCst);
                        let place = Place(Arc::clone(&active));
                        let handle = Arc::clone(&handle);
                        // If the thread cannot be made, the closure (and the
                        // place it holds) is dropped, which frees the place.
                        let _ = std::thread::Builder::new()
                            .name("ft-lan-mirror-client".into())
                            .spawn(move || {
                                let _place = place;
                                handle(stream);
                            });
                    }
                })?
        };
        Ok(Server {
            shutdown,
            port: local.port(),
            wake,
            accept: Some(accept),
            active,
        })
    }

    #[cfg(test)]
    fn active(&self) -> usize {
        self.active.load(Ordering::SeqCst)
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        self.shutdown.store(true, Ordering::SeqCst);
        // One connection to ourselves wakes the blocking `accept()` to see the
        // flag. Should that ever fail, the thread is left to end on the next
        // connection rather than hanging this drop.
        let woke = TcpStream::connect_timeout(&self.wake, Duration::from_secs(1)).is_ok();
        if let Some(accept) = self.accept.take() {
            if woke {
                let _ = accept.join();
            }
        }
    }
}

/// The three settings that shape the mirror. `None` is "off".
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct MirrorConfig {
    all_interfaces: bool,
    port: u16,
}

/// Whether the running mirror must be stopped and started again to match
/// `desired`: only when one of its own settings changed (Gemini's review, B-1).
fn needs_restart(current: Option<MirrorConfig>, desired: Option<MirrorConfig>) -> bool {
    current != desired
}

/// A running mirror: its server, the key it answers to, and what it was started with.
struct Running {
    server: Server,
    key: String,
    config: MirrorConfig,
}

/// Managed state: the running mirror, when on.
///
/// The session key is made fresh each time the mirror starts, so switching it
/// off and on again revokes every link handed out before (Gemini's review, S-3).
#[derive(Default)]
pub struct LanMirrorState {
    running: Mutex<Option<Running>>,
    /// Why the last start attempt failed, so Settings can say so instead of
    /// showing a switch that is on next to a mirror that is not running.
    error: Mutex<Option<String>>,
}

/// Take a lock, ignoring poisoning.
///
/// A panic elsewhere must not turn every later lock into a second panic — the
/// data behind these mutexes is a listener handle and a couple of strings, and
/// carrying on with it is strictly better than taking the app down. Shared so
/// the policy is stated once; `tray.rs` uses it too.
pub(crate) fn lock<T>(mutex: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    mutex
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner)
}

/// What the mirror is doing right now — the Settings panel's whole view of it.
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MirrorStatus {
    pub running: bool,
    /// The full URL to open (key included), or `None` while the mirror is off.
    pub url: Option<String>,
    /// Why it is not running, when the user asked for it to be.
    pub error: Option<String>,
}

/// A best-effort address for this machine on the LAN, for the printed URL.
///
/// This performs **no traffic**: a UDP "connect" to a private address only asks
/// the OS which interface it *would* use, and we then read that interface's own
/// address. Nothing is sent and nothing leaves the machine.
fn local_ip() -> Option<String> {
    let socket = std::net::UdpSocket::bind("0.0.0.0:0").ok()?;
    socket.connect("192.168.1.1:9").ok()?;
    Some(socket.local_addr().ok()?.ip().to_string())
}

impl LanMirrorState {
    pub fn status(&self, all_interfaces: bool) -> MirrorStatus {
        let guard = lock(&self.running);
        match guard.as_ref() {
            Some(running) => {
                // Loopback mode gets a loopback URL on purpose: printing a LAN
                // address for a socket bound to 127.0.0.1 would be an invitation
                // to a connection that cannot succeed.
                let host = if all_interfaces {
                    local_ip().unwrap_or_else(|| "127.0.0.1".to_owned())
                } else {
                    "127.0.0.1".to_owned()
                };
                MirrorStatus {
                    running: true,
                    url: Some(format!(
                        "http://{host}:{}/?k={}",
                        running.server.port, running.key
                    )),
                    error: None,
                }
            }
            None => MirrorStatus {
                running: false,
                url: None,
                error: lock(&self.error).clone(),
            },
        }
    }
}

/// Bring the server in line with `settings`. Called at startup and on every
/// settings apply — the same one-broadcast rule the engine follows.
///
/// Only a change to the mirror's own three settings restarts it, so applying
/// an unrelated setting leaves viewers connected (Gemini's review, B-1). A
/// restart is still the whole of reconfiguring: stop (which frees the port
/// before it returns), then start with a fresh key.
pub fn apply_settings(app: &AppHandle, settings: &Settings) {
    let state = app.state::<LanMirrorState>();
    let desired = settings.lan_enabled.then_some(MirrorConfig {
        all_interfaces: settings.lan_all_interfaces,
        port: settings.lan_port,
    });
    let mut running = lock(&state.running);
    if !needs_restart(running.as_ref().map(|r| r.config), desired) {
        return;
    }
    *running = None; // stops the old server and frees its port
    *lock(&state.error) = None;
    let Some(config) = desired else {
        return;
    };
    let key = new_key();
    if key.is_empty() {
        *lock(&state.error) = Some("no secure random source is available".to_owned());
        return;
    }
    match start(app.clone(), config, key.clone()) {
        Ok(server) => {
            *running = Some(Running {
                server,
                key,
                config,
            })
        }
        Err(err) => *lock(&state.error) = Some(err),
    }
}

fn start(app: AppHandle, config: MirrorConfig, key: String) -> Result<Server, String> {
    let host = if config.all_interfaces {
        "0.0.0.0"
    } else {
        "127.0.0.1"
    };
    let listener = TcpListener::bind((host, config.port))
        .map_err(|err| format!("could not listen on {host}:{}: {err}", config.port))?;
    Server::listen(listener, move |stream| {
        let _ = serve(stream, &app, &key);
    })
    .map_err(|err| err.to_string())
}

/// Whether `supplied` is the session key, compared without an early exit.
///
/// The mirror is LAN-only and each guess costs a full HTTP round-trip, so this
/// is not the timing channel it would be on a public endpoint — but comparing
/// in constant time costs one line, and `==` on a `String` does not.
fn key_matches(supplied: &str, key: &str) -> bool {
    !key.is_empty()
        && supplied.len() == key.len()
        && supplied
            .bytes()
            .zip(key.bytes())
            .fold(0u8, |acc, (a, b)| acc | (a ^ b))
            == 0
}

/// Pull `k=` out of a query string.
fn key_from_query(query: &str) -> &str {
    query
        .split('&')
        .find_map(|pair| pair.strip_prefix("k="))
        .unwrap_or_default()
}

/// Read one request: until the end of its headers, its sender stops, or
/// `MAX_REQUEST_BYTES`, whichever comes first. A request split across packets
/// is read whole before it is judged (Gemini's review, B-6).
fn read_request(stream: &mut impl Read) -> std::io::Result<Vec<u8>> {
    let mut request = Vec::with_capacity(1024);
    let mut chunk = [0u8; 1024];
    while request.len() < MAX_REQUEST_BYTES {
        let read = stream.read(&mut chunk)?;
        if read == 0 {
            break;
        }
        let from = request.len().saturating_sub(3);
        request.extend_from_slice(&chunk[..read]);
        if let Some(end) = request[from..].windows(4).position(|w| w == b"\r\n\r\n") {
            request.truncate(from + end + 4);
            break;
        }
    }
    request.truncate(MAX_REQUEST_BYTES);
    Ok(request)
}

/// One request → one response. Three routes (the page and `/state` need the
/// key; the page's script holds no secret), a size cap, and no path from a
/// request to the filesystem.
fn serve(mut stream: TcpStream, app: &AppHandle, key: &str) -> std::io::Result<()> {
    stream.set_read_timeout(Some(HEADER_TIMEOUT))?;
    stream.set_write_timeout(Some(IO_TIMEOUT))?;

    let request = read_request(&mut stream)?;
    let request = String::from_utf8_lossy(&request);
    let start_line = request.split("\r\n").next().unwrap_or_default();
    let mut parts = start_line.split_whitespace();
    let method = parts.next().unwrap_or_default();
    let target = parts.next().unwrap_or_default();
    let (path, query) = target.split_once('?').unwrap_or((target, ""));
    let authorized = key_matches(key_from_query(query), key);

    let (status, content_type, payload) = match (method, path, authorized) {
        ("GET", "/mirror.js", _) => (
            "200 OK",
            "text/javascript; charset=utf-8",
            MIRROR_JS.to_owned(),
        ),
        ("GET", "/", true) => ("200 OK", "text/html; charset=utf-8", MIRROR_HTML.to_owned()),
        ("GET", "/state", true) => (
            "200 OK",
            "application/json",
            serde_json::to_string(&app.state::<crate::teleprompter::TeleprompterState>().dto())
                .unwrap_or_else(|_| "{}".to_owned()),
        ),
        (_, _, false) => (
            "401 Unauthorized",
            "text/plain; charset=utf-8",
            "wrong or missing key".to_owned(),
        ),
        _ => (
            "404 Not Found",
            "text/plain; charset=utf-8",
            "no such page".to_owned(),
        ),
    };

    // A reading surface, not a website: nothing cached, nothing framed, nothing
    // sniffed, and a CSP that permits only what the page itself carries.
    let response = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\n\
         Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n\
         X-Frame-Options: DENY\r\nReferrer-Policy: no-referrer\r\n\
         Content-Security-Policy: {PAGE_CSP}\r\nConnection: close\r\n\r\n{payload}",
        payload.len()
    );
    stream.write_all(response.as_bytes())?;
    stream.flush()
}

// -- commands -----------------------------------------------------------------

/// The mirror's URL + state, for the Settings panel and its QR code.
#[tauri::command]
pub fn lan_mirror_status(
    state: tauri::State<'_, LanMirrorState>,
    store: tauri::State<'_, SettingsStore>,
) -> MirrorStatus {
    state.status(store.get().lan_all_interfaces)
}

/// Open the mirror in the machine's own browser — the "try it here first" path
/// before pointing a phone at it.
///
/// Deliberately takes **no argument**: the URL is rebuilt here from the running
/// listener, so there is nothing for the webview to influence. That is what
/// makes it safe to bypass `bugreport::open_url`, whose `https:`/`mailto:`
/// allowlist exists precisely to distrust URLs that came from the UI.
#[tauri::command]
pub fn lan_mirror_open(
    state: tauri::State<'_, LanMirrorState>,
    store: tauri::State<'_, SettingsStore>,
) -> Result<(), String> {
    let status = state.status(store.get().lan_all_interfaces);
    let url = status.url.ok_or("the mirror is not running")?;
    crate::bugreport::open_url_in_os(&url)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_session_key_is_random_hex_of_the_right_length() {
        let a = new_key();
        let b = new_key();
        assert_eq!(a.len(), KEY_HEX_CHARS);
        assert!(a.chars().all(|c| c.is_ascii_hexdigit()));
        assert_ne!(a, b, "a fresh key per call, not a constant");
    }

    #[test]
    fn only_the_exact_key_is_accepted() {
        let key = "0123456789abcdef01234567";
        assert!(key_matches(key, key));
        assert!(!key_matches("", key));
        assert!(!key_matches("0123456789abcdef0123456", key), "too short");
        assert!(!key_matches("0123456789abcdef012345678", key), "too long");
        assert!(!key_matches("0123456789abcdef01234568", key), "one bit off");
        // An empty key is the "no randomness available" state; it must never
        // become a skeleton key that matches an empty query parameter.
        assert!(!key_matches("", ""));
    }

    #[test]
    fn the_key_is_read_from_the_query_string() {
        assert_eq!(key_from_query("k=abc"), "abc");
        assert_eq!(key_from_query("x=1&k=abc"), "abc");
        assert_eq!(key_from_query("k="), "");
        assert_eq!(key_from_query(""), "");
        assert_eq!(key_from_query("kk=abc"), "", "not a prefix match");
    }

    /// The mirror is a window, never a lever. If a write route is ever added,
    /// this test is the thing that should have to be deleted first.
    #[test]
    fn the_served_page_reaches_nothing_outside_itself() {
        for (name, text) in [("mirror.html", MIRROR_HTML), ("mirror.js", MIRROR_JS)] {
            assert!(
                !text.contains("http://") && !text.contains("https://"),
                "{name} must not fetch anything from the internet"
            );
            assert!(
                !text.to_lowercase().contains("method:\"post\"")
                    && !text.to_lowercase().contains("method: \"post\""),
                "the mirror is read-only ({name})"
            );
        }
    }

    /// S-9 (Gemini, 2026-12-01): the page carries no inline script, so its
    /// policy can refuse inline script outright; nothing may set its base or
    /// post a form.
    #[test]
    fn the_page_policy_allows_no_inline_script() {
        assert!(
            !MIRROR_HTML.contains("<script>"),
            "the script lives in mirror.js"
        );
        assert!(MIRROR_HTML.contains(r#"<script src="/mirror.js"></script>"#));
        assert!(PAGE_CSP.contains("script-src 'self'"));
        assert!(!PAGE_CSP.contains("script-src 'unsafe-inline'"));
        assert!(PAGE_CSP.contains("base-uri 'none'") && PAGE_CSP.contains("form-action 'none'"));
    }

    /// B-1 (Gemini, 2026-12-01): stopping the mirror gives its port back before
    /// the stop returns, so starting again on the same port, which every
    /// Settings Apply used to do, cannot fail with "address in use".
    #[test]
    fn stopping_gives_the_port_back_before_it_returns() {
        for _ in 0..20 {
            let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
            let port = listener.local_addr().unwrap().port();
            let server = Server::listen(listener, |_| {}).unwrap();
            drop(server);
            TcpListener::bind(("127.0.0.1", port))
                .expect("the port is free once the server is gone");
        }
    }

    /// S-1 (Gemini, 2026-12-01): at most MAX_CLIENTS connections are served at
    /// once; one more is closed at the door instead of costing another thread.
    #[test]
    fn connections_past_the_cap_are_turned_away() {
        let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let addr = listener.local_addr().unwrap();
        let (release, held) = std::sync::mpsc::channel::<()>();
        let held = Arc::new(Mutex::new(held));
        let server = Server::listen(listener, move |_stream| {
            let _ = lock(&held).recv();
        })
        .unwrap();
        let mut clients: Vec<TcpStream> = (0..MAX_CLIENTS)
            .map(|_| TcpStream::connect(addr).unwrap())
            .collect();
        let deadline = std::time::Instant::now() + Duration::from_secs(5);
        while server.active() < MAX_CLIENTS && std::time::Instant::now() < deadline {
            std::thread::sleep(Duration::from_millis(5));
        }
        assert_eq!(server.active(), MAX_CLIENTS);
        let mut extra = TcpStream::connect(addr).unwrap();
        extra
            .set_read_timeout(Some(Duration::from_secs(5)))
            .unwrap();
        let mut byte = [0u8; 1];
        assert_eq!(
            extra.read(&mut byte).unwrap_or(0),
            0,
            "closed without an answer"
        );
        for _ in 0..MAX_CLIENTS {
            release.send(()).unwrap();
        }
        clients.clear();
        drop(server);
    }

    /// B-6 (Gemini, 2026-12-01): a request that arrives in several packets is
    /// read whole before it is judged, so a split request line is not a 401.
    #[test]
    fn a_request_arriving_in_pieces_is_read_whole() {
        struct Pieces(Vec<&'static [u8]>);
        impl Read for Pieces {
            fn read(&mut self, buf: &mut [u8]) -> std::io::Result<usize> {
                if self.0.is_empty() {
                    return Ok(0);
                }
                let piece = self.0.remove(0);
                buf[..piece.len()].copy_from_slice(piece);
                Ok(piece.len())
            }
        }
        let mut stream = Pieces(vec![
            b"GET /st",
            b"ate?k=abc HTTP/1.1\r\n",
            b"Host: x\r\n\r\n",
            b"never read",
        ]);
        let request = read_request(&mut stream).unwrap();
        let text = String::from_utf8_lossy(&request);
        assert!(text.starts_with("GET /state?k=abc HTTP/1.1\r\n"), "{text}");
        assert!(
            !text.contains("never read"),
            "stops at the end of the headers"
        );
    }

    /// B-1 / S-3 (Gemini, 2026-12-01): only a change to the mirror's own
    /// settings restarts it (and so gives it a fresh key); an unrelated Apply
    /// leaves viewers connected.
    #[test]
    fn only_a_change_to_the_mirror_settings_restarts_it() {
        let lan = MirrorConfig {
            all_interfaces: true,
            port: 8090,
        };
        let local = MirrorConfig {
            all_interfaces: false,
            port: 8090,
        };
        let moved = MirrorConfig {
            all_interfaces: true,
            port: 8091,
        };
        assert!(!needs_restart(Some(lan), Some(lan)));
        assert!(!needs_restart(None, None));
        assert!(needs_restart(None, Some(lan)));
        assert!(needs_restart(Some(lan), None));
        assert!(needs_restart(Some(lan), Some(local)));
        assert!(needs_restart(Some(lan), Some(moved)));
    }
}
