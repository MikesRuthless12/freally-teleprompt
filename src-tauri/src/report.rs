//! "Report this" (owner, 2026-10-01): an error the app made, or a crash,
//! offered to the operator as a report on the product's docs-site report page.
//!
//! `freally-report` (MIDI Master's `report/`, tag `shared-v7`) makes the report
//! — the facts, signed, as the report page's address — and keeps a panic for
//! the next launch. This module decides **when** Freally Teleprompt offers one.
//! It is MIDI Master's port of Freally Flipcopy's `report.rs`, because this app
//! too answers the UI with sentences (`Result<_, String>`) rather than keys:
//!
//! - ⛔ **Only for a failure of the app, never a refusal of the operator's
//!   input.** Every `Err(String)` a command answers with is a refusal — a name
//!   that is not a name, a script that already exists, a document too large —
//!   *unless* it was made by [`fault`], which is called only where the app
//!   itself failed: a file of its own it could not write or read, the document
//!   importer it could not run or that stopped, a window it could not open, the
//!   OS refusing to open a browser, a speech model that would not load.
//!   [`REPORTABLE`] is the one list of what those are, and
//!   `the_reportable_faults_are_the_apps_failures` pins it by name.
//! - ⛔ **The UI holds an id, never the facts.** [`fault`] is
//!   `#[track_caller]`: where the error was made (`file:line:col`) is kept here,
//!   in a bounded ledger of recent faults ([`MAX_FAULTS`]). The UI asks for the
//!   id of the error it is showing (`report_find`, by its words) and opens it by
//!   that id (`report_open`), and this signs what the ledger holds. The webview
//!   cannot say where the app failed.
//! - ⛔ **A build without a key offers nothing** ([`Key::from_build`]): every
//!   development and CI build has none, so no fault is recorded, no Report
//!   button appears and no crash is kept.
//! - ⛔ **Nothing before the agreement.** Every command answers as a keyless
//!   build would until the current EULA is accepted (`eula::accepted`), so no
//!   Report button can appear on, or behind, the gate.
//! - ⛔ **Nothing is sent, and there is no network code here.** Reporting asks
//!   the operating system to open the report page in the operator's browser
//!   (`freally_report::open`, which refuses every other address); the page
//!   shows the facts read-only and only the operator presses Send.
//!
//! ⚠ **No panic is caught here, and that is this app's, not an omission.**
//! Flipcopy builds `panic = "unwind"` and turns a panic it catches on a worker
//! thread into a fault. This workspace builds release `panic = "abort"` (the
//! root `Cargo.toml`), and a keyed build is always a release build — so in every
//! build that can report, a panic is a crash: the hook [`keep_crashes`] installs
//! keeps it, and the next launch offers it (`report_pending`). A document parser
//! that panics does so in the `--import` child, which the parent reports as
//! [`faults::IMPORT_CRASHED`].

use std::collections::VecDeque;
use std::io;
use std::panic::Location;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex, MutexGuard, OnceLock, PoisonError};

use freally_report::{crash, Facts, Key, Kind};
use serde::Serialize;
use tauri::State;

use crate::settings::SettingsStore;

/// The product's slug on the report page and in the backend.
pub const SLUG: &str = "teleprompt";

/// The most faults kept for `report_open`; the oldest goes first.
pub const MAX_FAULTS: usize = 16;

/// The most characters of a message a report carries. The backend refuses a
/// payload over 8 KiB, so an unbounded panic message would be a report whose
/// Send button can only fail.
pub const MAX_MESSAGE: usize = 1000;

/// What a report says a fault was — the `type` on the report page.
pub mod faults {
    /// A file of the app's own it could not write, create, rename or remove —
    /// the settings, a script, the recent list.
    pub const NOT_SAVED: &str = "files.notSaved";
    /// A file of the app's own it could not read — the script library folder,
    /// a script in it.
    pub const UNREADABLE: &str = "files.unreadable";
    /// The document importer could not be started, waited on or understood —
    /// the app failing to run its own helper, whatever the document.
    pub const IMPORT_FAILED: &str = "import.failed";
    /// The importer stopped part way through a document: a parser crashed on
    /// it inside the `--import` child, which is what the child exists to
    /// survive.
    pub const IMPORT_CRASHED: &str = "import.crashed";
    /// A window the app could not open or ask about — the projector, the main
    /// window, the list of displays.
    pub const WINDOW_FAILED: &str = "window.failed";
    /// The operating system would not open a page the app asked it to.
    pub const OPEN_FAILED: &str = "os.openFailed";
    /// The speech model the capability check passed would not load.
    pub const SPEECH_FAILED: &str = "speech.failed";
}

/// ⛔ **The faults that are the app's failures** — the only errors that offer a
/// Report button. Every other error a command answers with is a refusal and
/// never offers one. `the_reportable_faults_are_the_apps_failures` pins this
/// list by name, and `every_reportable_fault_is_made_somewhere` holds each one
/// to a real call site.
pub const REPORTABLE: [&str; 7] = [
    faults::NOT_SAVED,
    faults::UNREADABLE,
    faults::IMPORT_FAILED,
    faults::IMPORT_CRASHED,
    faults::WINDOW_FAILED,
    faults::OPEN_FAILED,
    faults::SPEECH_FAILED,
];

/// Whether `error_type` is one of the app's failures.
pub fn reportable(error_type: &str) -> bool {
    REPORTABLE.contains(&error_type)
}

/// The key this build was made with — `FREALLY_REPORT_KEY` at compile time,
/// which only a release build sets (`scripts/release-build.mjs` here, the
/// `FREALLY_REPORT_KEY` secret in `release.yml`) — read once.
pub fn build_key() -> Option<Key> {
    static KEY: OnceLock<Option<Key>> = OnceLock::new();
    KEY.get_or_init(|| Key::from_build(option_env!("FREALLY_REPORT_KEY")))
        .clone()
}

/// Whether this build can report at all — what the crash notice says.
pub fn offered() -> bool {
    build_key().is_some()
}

/// `debug` or `release`: what a report says this build is.
pub const BUILD: &str = if cfg!(debug_assertions) {
    "debug"
} else {
    "release"
};

/// What a report says the app was running as: a desktop app, never a plugin.
const HOST: &str = "standalone";

/// The facts every report from this build shares.
fn facts() -> Facts {
    Facts::new(SLUG, env!("CARGO_PKG_VERSION"), BUILD, HOST)
}

/// Where a crash is kept for the next launch: the `crash-reports` folder beside
/// the settings' data, so one uninstall clears both.
fn crash_dir() -> Option<PathBuf> {
    crate::settings::project_dirs().map(|dirs| dirs.data_dir().join("crash-reports"))
}

/// ⛔ **Keep every panic for the next launch** — in a build that can report
/// one, with a folder to keep it in. Called from `main` **after**
/// `crashnotice::install_panic_hook`, which `crash::install` chains: a panic
/// writes the pending report, then spawns the "stopped unexpectedly" notice.
pub fn keep_crashes() {
    if build_key().is_none() {
        return;
    }
    if let Some(dir) = crash_dir() {
        crash::install(&dir, facts());
    }
}

/// `--test-crash`'s crash, kept as a real one would be, so the drill reaches
/// the offer on the next launch. `#[track_caller]`: it names the drill's line.
#[track_caller]
pub fn keep_drill_crash() {
    if build_key().is_none() {
        return;
    }
    let Some(dir) = crash_dir() else { return };
    let at = Location::caller();
    let kept = facts().failure(
        Kind::Panic,
        "test crash",
        "TEST CRASH — triggered by --test-crash; no real fault occurred.",
        &freally_report::clean_location(at.file(), at.line(), at.column()),
    );
    let _ = crash::write(&dir, &kept);
}

/// The previous reporter kept each crash as a `crash-<time>-<thread>.txt` in
/// this same folder, for a dialog that no longer exists. Nothing reads them
/// now, so an upgraded install drops them — best-effort, and never the pending
/// report (`crash-pending.json`) beside them.
pub fn forget_old_reports() {
    if let Some(dir) = crash_dir() {
        forget_old_reports_in(&dir);
    }
}

fn forget_old_reports_in(dir: &Path) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let old = entry.file_name().to_string_lossy().starts_with("crash-")
            && path.extension().is_some_and(|ext| ext == "txt")
            && entry.file_type().is_ok_and(|t| t.is_file());
        if old {
            let _ = std::fs::remove_file(path);
        }
    }
}

/// A crash kept from an earlier run (`report_pending`), for the banner that
/// offers to report it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct PendingCrash {
    pub message: String,
    /// Where it panicked, `file:line:col`, with no local path in it.
    pub location: String,
    /// Unix seconds.
    pub time: u64,
}

/// A fault the UI was shown, kept so `report_open` can sign it.
#[derive(Debug, Clone, PartialEq)]
pub struct Fault {
    pub id: u32,
    /// The words the UI was given — what `report_find` matches.
    pub shown: String,
    pub facts: Facts,
}

/// How a report page is opened: the OS's browser, or a test's recorder.
pub type Opener = Arc<dyn Fn(&str) -> io::Result<()> + Send + Sync>;

/// The faults this process made, and the key that signs them.
///
/// ⚠ **One ledger for the process ([`global`])**: a fault is made deep inside
/// a script write or the importer, none of which hold any app state, and ids
/// are unique across the process.
pub struct Reports {
    key: Option<Key>,
    /// Where a crash is kept (`crash-pending.json`).
    crash_dir: Option<PathBuf>,
    faults: Mutex<VecDeque<Fault>>,
    next: AtomicU32,
    open: Opener,
}

/// ⛔ Never the key: a `Debug` must not print the secret.
impl std::fmt::Debug for Reports {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Reports")
            .field("offered", &self.offered())
            .finish_non_exhaustive()
    }
}

/// The process's ledger: this build's key and this machine's crash folder.
///
/// ⚠ **Under `cfg(test)` it holds a test key and opens nothing**, so a unit
/// test can see a real call site record its fault, and no test ever starts a
/// browser or writes into the operator's crash folder.
pub fn global() -> &'static Reports {
    static GLOBAL: OnceLock<Reports> = OnceLock::new();
    GLOBAL.get_or_init(|| {
        #[cfg(not(test))]
        {
            Reports::new(build_key(), crash_dir())
        }
        #[cfg(test)]
        {
            Reports::opening_with(Some(tests::key()), None, Arc::new(|_: &str| Ok(())))
        }
    })
}

/// ⛔ **Make `message` a reportable fault of type `error_type`, here** — the one
/// door an error becomes the app's failure through. `#[track_caller]`: the
/// report names the line that called this. The message comes back unchanged,
/// for the `Err` it goes on to be.
///
/// ⚠ **Call it where the final words are made, and only where they reach the
/// screen.** The UI finds a fault by the exact text it was shown, so a fault
/// whose message a caller then rewords is a fault nobody can find — and one
/// nobody is shown only pushes a real one out of the ledger.
#[track_caller]
pub fn fault(error_type: &'static str, message: impl Into<String>) -> String {
    let message = message.into();
    global().record(Kind::Error, error_type, &message, Location::caller());
    message
}

impl Reports {
    pub fn new(key: Option<Key>, crash_dir: Option<PathBuf>) -> Self {
        Self::opening_with(key, crash_dir, Arc::new(freally_report::open))
    }

    /// No key and nowhere to keep a crash: nothing is ever offered — every
    /// development build, which the tests stand in for.
    #[cfg(test)]
    pub fn off() -> Self {
        Self::new(None, None)
    }

    /// As [`Reports::new`], opening report pages with `open` (a test's recorder).
    pub fn opening_with(key: Option<Key>, crash_dir: Option<PathBuf>, open: Opener) -> Self {
        Self {
            key,
            crash_dir,
            faults: Mutex::default(),
            next: AtomicU32::new(1),
            open,
        }
    }

    /// Whether this build can make a report at all.
    pub fn offered(&self) -> bool {
        self.key.is_some()
    }

    fn faults(&self) -> MutexGuard<'_, VecDeque<Fault>> {
        self.faults.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// Keep a fault the UI was shown as `shown`, made at `at`; its id. None in
    /// a build that cannot report, and for a type that is not one of the app's
    /// failures. The oldest goes past [`MAX_FAULTS`].
    pub fn record(
        &self,
        kind: Kind,
        error_type: &str,
        shown: &str,
        at: &Location<'_>,
    ) -> Option<u32> {
        debug_assert!(reportable(error_type), "{error_type} is not in REPORTABLE");
        if !self.offered() || !reportable(error_type) {
            return None;
        }
        let location = freally_report::clean_location(at.file(), at.line(), at.column());
        let facts = facts().failure(kind, error_type, &said(shown), &location);
        let id = self.next.fetch_add(1, Ordering::Relaxed);
        let mut faults = self.faults();
        while faults.len() >= MAX_FAULTS {
            faults.pop_front();
        }
        faults.push_back(Fault {
            id,
            shown: shown.to_owned(),
            facts,
        });
        Some(id)
    }

    /// `report_find`: the newest fault the UI was shown as `shown` — none for a
    /// refusal, or in a build that cannot report.
    pub fn find(&self, shown: &str) -> Option<u32> {
        if !self.offered() || shown.is_empty() {
            return None;
        }
        self.faults()
            .iter()
            .rev()
            .find(|fault| fault.shown == shown)
            .map(|fault| fault.id)
    }

    /// The fault kept under `id`.
    pub fn fault(&self, id: u32) -> Option<Fault> {
        self.faults().iter().find(|fault| fault.id == id).cloned()
    }

    /// `report_open`: the fault kept under `id`, signed, opened on the report
    /// page in `lang` (empty: the page follows the browser's language).
    pub fn open(&self, id: u32, lang: &str) -> Result<(), String> {
        let key = self.key.as_ref().ok_or_else(unavailable)?;
        let fault = self.fault(id).ok_or_else(unavailable)?;
        (self.open)(&freally_report::url(&fault.facts, key, lang)).map_err(|_| unavailable())
    }

    /// The crash kept from an earlier run, if this build keeps crashes.
    fn kept(&self) -> Option<Facts> {
        if !self.offered() {
            return None;
        }
        crash::pending(self.crash_dir.as_deref()?)
    }

    /// `report_pending`: the crash kept from an earlier run — none in a build
    /// that cannot report it.
    pub fn pending(&self) -> Option<PendingCrash> {
        let kept = self.kept()?;
        Some(PendingCrash {
            message: said(&kept.message),
            location: kept.location,
            time: kept.time,
        })
    }

    /// `report_crash`: report the kept crash (`send`) — then, or instead,
    /// forget it. A report the OS would not open is kept, to try again.
    pub fn crash(&self, send: bool, lang: &str) -> Result<(), String> {
        if send {
            let key = self.key.as_ref().ok_or_else(unavailable)?;
            let mut kept = self.kept().ok_or_else(unavailable)?;
            kept.message = said(&kept.message);
            (self.open)(&freally_report::url(&kept, key, lang)).map_err(|_| unavailable())?;
        }
        if let Some(dir) = &self.crash_dir {
            crash::clear(dir);
        }
        Ok(())
    }
}

/// The report's own refusal. ⚠ Never a fault: a Report button that could not
/// open is not itself a thing to report.
fn unavailable() -> String {
    "the report page could not be opened".to_owned()
}

// -- commands -----------------------------------------------------------------
//
// Each is a thin door onto a `*_in` function that takes the ledger and whether
// the agreement is accepted, so the gate is tested without a Tauri runtime.

/// The id of the fault the UI is showing as `message`, or `null`: a refusal,
/// a build that cannot report, or an agreement not yet accepted.
#[tauri::command]
pub fn report_find(store: State<'_, SettingsStore>, message: String) -> Option<u32> {
    find_in(global(), crate::eula::accepted(&store), &message)
}

/// Open the report page for the fault kept under `report`, in `lang`.
#[tauri::command]
pub fn report_open(
    store: State<'_, SettingsStore>,
    report: u32,
    lang: String,
) -> Result<(), String> {
    open_in(global(), crate::eula::accepted(&store), report, &lang)
}

/// The crash kept from the last run, if this build can report it.
#[tauri::command]
pub fn report_pending(store: State<'_, SettingsStore>) -> Option<PendingCrash> {
    pending_in(global(), crate::eula::accepted(&store))
}

/// Report the kept crash (`send`), or only forget it.
#[tauri::command]
pub fn report_crash(
    store: State<'_, SettingsStore>,
    send: bool,
    lang: String,
) -> Result<(), String> {
    crash_in(global(), crate::eula::accepted(&store), send, &lang)
}

fn find_in(reports: &Reports, accepted: bool, message: &str) -> Option<u32> {
    if !accepted {
        return None;
    }
    reports.find(message)
}

fn open_in(reports: &Reports, accepted: bool, report: u32, lang: &str) -> Result<(), String> {
    if !accepted {
        return Err(unavailable());
    }
    reports.open(report, lang)
}

fn pending_in(reports: &Reports, accepted: bool) -> Option<PendingCrash> {
    if !accepted {
        return None;
    }
    reports.pending()
}

fn crash_in(reports: &Reports, accepted: bool, send: bool, lang: &str) -> Result<(), String> {
    if !accepted {
        return Err(unavailable());
    }
    reports.crash(send, lang)
}

/// What a report says an error said: its words with the home folder written
/// `~` (a script folder, or a panic's message, can name the operator, and a
/// report carries no local path — `freally_report::clean_location` does the
/// same for a location), and no longer than [`MAX_MESSAGE`] characters.
fn said(text: &str) -> String {
    without_home(text).chars().take(MAX_MESSAGE).collect()
}

/// `text` with the home folder written `~`.
pub fn without_home(text: &str) -> String {
    ["USERPROFILE", "HOME"]
        .into_iter()
        .filter_map(std::env::var_os)
        .fold(text.to_owned(), |text, home| {
            replace_ignoring_case(
                &text,
                home.to_string_lossy().trim_end_matches(['\\', '/']),
                "~",
            )
        })
}

/// `text` with every `from` (ASCII case ignored, as Windows paths are) made `to`.
fn replace_ignoring_case(text: &str, from: &str, to: &str) -> String {
    if from.is_empty() {
        return text.to_owned();
    }
    // ⚠ ASCII lowering keeps every byte where it was, so an index into one is
    // an index into the other, on the same character boundary
    let (lower, from) = (text.to_ascii_lowercase(), from.to_ascii_lowercase());
    let mut out = String::with_capacity(text.len());
    let mut at = 0;
    while let Some(found) = lower[at..].find(&from) {
        out.push_str(&text[at..at + found]);
        out.push_str(to);
        at += found + from.len();
    }
    out.push_str(&text[at..]);
    out
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    /// A key for tests (never a product's).
    pub(crate) fn key() -> Key {
        Key::from_hex("k1", &"11".repeat(32)).unwrap()
    }

    /// Every report page asked for, in order.
    type Opened = Arc<Mutex<Vec<String>>>;

    /// Reports with a key, keeping crashes in `dir`, opening into a list.
    fn recording(dir: Option<&Path>) -> (Reports, Opened) {
        let opened = Opened::default();
        let into = opened.clone();
        let reports = Reports::opening_with(
            Some(key()),
            dir.map(Path::to_path_buf),
            Arc::new(move |url: &str| {
                into.lock().unwrap().push(url.to_owned());
                Ok(())
            }),
        );
        (reports, opened)
    }

    /// A folder of a test's own, gone when the test is.
    fn test_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "ft-report-{name}-{}",
            freally_report::crash_id()
        ));
        let _ = std::fs::create_dir_all(&dir);
        dir
    }

    /// The facts a report page was opened with: its `p`, decoded.
    fn facts_in(url: &str) -> serde_json::Value {
        const ALPHABET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
        let p = url
            .split_once("#p=")
            .and_then(|(_, rest)| rest.split_once("&s="))
            .map(|(p, _)| p)
            .unwrap_or_else(|| panic!("no payload in {url}"));
        let (mut bits, mut count, mut bytes) = (0u32, 0, Vec::new());
        for c in p.bytes() {
            bits = (bits << 6) | ALPHABET.iter().position(|&a| a == c).unwrap() as u32;
            count += 6;
            if count >= 8 {
                count -= 8;
                bytes.push(((bits >> count) & 0xff) as u8);
            }
        }
        serde_json::from_slice(&bytes).unwrap()
    }

    /// The fault [`global`] holds for exactly `shown`, made by a real call site.
    pub(crate) fn made(shown: &str) -> Fault {
        let id = global()
            .find(shown)
            .unwrap_or_else(|| panic!("no fault was made for {shown:?}"));
        global().fault(id).unwrap()
    }

    #[track_caller]
    fn record(reports: &Reports, error_type: &str, shown: &str) -> Option<u32> {
        reports.record(Kind::Error, error_type, shown, Location::caller())
    }

    /// ⛔ Owner, 2026-10-01: a report is offered for the app's own failures,
    /// never for a refusal of the operator's input — pinned by name, so a type
    /// cannot join (or leave) the list without this test changing with it.
    #[test]
    fn the_reportable_faults_are_the_apps_failures() {
        assert_eq!(
            REPORTABLE,
            [
                "files.notSaved",
                "files.unreadable",
                "import.failed",
                "import.crashed",
                "window.failed",
                "os.openFailed",
                "speech.failed",
            ]
        );
        assert!(!reportable("refusal"));
        assert!(!reportable(""));
    }

    /// ⛔ **No dead entries.** Each type in [`REPORTABLE`] is made by at least
    /// one real call site — `report::fault(faults::X, …)` — so the list says
    /// what the app actually reports, and a type whose last call site was
    /// deleted cannot linger in it.
    #[test]
    fn every_reportable_fault_is_made_somewhere() {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("src");
        let mut source = String::new();
        for entry in std::fs::read_dir(&dir).unwrap().flatten() {
            let path = entry.path();
            if path.extension().is_some_and(|ext| ext == "rs")
                && path.file_name().is_some_and(|name| name != "report.rs")
            {
                source.push_str(&std::fs::read_to_string(&path).unwrap());
            }
        }
        let made_by = [
            (faults::NOT_SAVED, "faults::NOT_SAVED"),
            (faults::UNREADABLE, "faults::UNREADABLE"),
            (faults::IMPORT_FAILED, "faults::IMPORT_FAILED"),
            (faults::IMPORT_CRASHED, "faults::IMPORT_CRASHED"),
            (faults::WINDOW_FAILED, "faults::WINDOW_FAILED"),
            (faults::OPEN_FAILED, "faults::OPEN_FAILED"),
            (faults::SPEECH_FAILED, "faults::SPEECH_FAILED"),
        ];
        assert_eq!(
            made_by.map(|(error_type, _)| error_type),
            REPORTABLE,
            "every reportable type, in order"
        );
        for (error_type, call) in made_by {
            assert!(source.contains(call), "nothing makes a {error_type} fault");
        }
    }

    #[test]
    fn a_fault_gets_an_id_only_where_a_key_exists() {
        let (keyed, _) = recording(None);
        let id = record(&keyed, faults::NOT_SAVED, "could not save x").expect("an id");
        let fault = keyed.fault(id).unwrap();
        assert_eq!(fault.facts.kind, Kind::Error);
        assert_eq!(fault.facts.error_type, "files.notSaved");
        assert_eq!(fault.facts.product, "teleprompt");
        assert_eq!(fault.facts.host, "standalone");
        assert!(
            fault.facts.location.starts_with("src-tauri/src/report.rs:"),
            "where it was made: {}",
            fault.facts.location
        );
        assert_eq!(keyed.find("could not save x"), Some(id));
        assert_eq!(keyed.find("a refusal nobody recorded"), None);
        assert_eq!(keyed.find(""), None);

        let off = Reports::off();
        assert_eq!(record(&off, faults::NOT_SAVED, "could not save x"), None);
        assert_eq!(
            off.find("could not save x"),
            None,
            "a build without a key offers nothing"
        );
    }

    #[test]
    fn the_newest_fault_with_the_words_is_the_one_found() {
        let (reports, _) = recording(None);
        let first = record(&reports, faults::NOT_SAVED, "same words").unwrap();
        let second = record(&reports, faults::UNREADABLE, "same words").unwrap();
        assert_ne!(first, second);
        assert_eq!(reports.find("same words"), Some(second));
    }

    #[test]
    fn the_ledger_keeps_the_newest_sixteen() {
        let (reports, _) = recording(None);
        let ids: Vec<u32> = (0..MAX_FAULTS + 4)
            .map(|n| record(&reports, faults::NOT_SAVED, &format!("fault {n}")).unwrap())
            .collect();
        assert_eq!(reports.faults().len(), MAX_FAULTS);
        assert!(ids[..4].iter().all(|id| reports.fault(*id).is_none()));
        assert!(ids[4..].iter().all(|id| reports.fault(*id).is_some()));
        assert_eq!(reports.find("fault 0"), None, "dropped with its fault");
    }

    /// The report says what the error said, with no home folder in it — while
    /// the UI goes on matching the words it was actually shown.
    #[test]
    fn a_fault_carries_its_words_with_no_home_folder() {
        let home = std::env::var("USERPROFILE")
            .or_else(|_| std::env::var("HOME"))
            .unwrap();
        let shown = format!(
            "could not save {}{}Documents{}take.ftscript: denied",
            home.to_uppercase(),
            std::path::MAIN_SEPARATOR,
            std::path::MAIN_SEPARATOR
        );
        let (reports, _) = recording(None);
        let id = record(&reports, faults::NOT_SAVED, &shown).unwrap();
        let fault = reports.fault(id).unwrap();
        assert_eq!(fault.shown, shown);
        assert_eq!(
            fault.facts.message.to_lowercase(),
            format!(
                "could not save ~{0}documents{0}take.ftscript: denied",
                std::path::MAIN_SEPARATOR
            )
        );
        assert_eq!(replace_ignoring_case("aXbxc", "x", "~"), "a~b~c");
        assert_eq!(replace_ignoring_case("é/X/é", "x", "~"), "é/~/é");
    }

    /// The backend refuses a payload over 8 KiB, so a report's words are
    /// bounded — by characters, never through the middle of one.
    #[test]
    fn a_fault_carries_at_most_a_bounded_message() {
        let (reports, _) = recording(None);
        let long = "崩".repeat(MAX_MESSAGE * 3);
        let id = record(&reports, faults::NOT_SAVED, &long).unwrap();
        let fault = reports.fault(id).unwrap();
        assert_eq!(fault.facts.message.chars().count(), MAX_MESSAGE);
        assert_eq!(fault.shown, long, "the UI still finds it by what it showed");
        assert_eq!(reports.find(&long), Some(id));
    }

    #[test]
    fn a_fault_opens_signed_in_the_operators_language() {
        let (reports, opened) = recording(None);
        let id = record(&reports, faults::OPEN_FAILED, "could not open the link").unwrap();
        reports.open(id, "pt-BR").unwrap();
        let url = opened.lock().unwrap().pop().unwrap();
        assert!(url.starts_with("https://freallyproducts.com/freally-teleprompt/report/#p="));
        assert!(url.ends_with("&l=pt-BR"), "{url}");
        let facts = facts_in(&url);
        assert_eq!(
            (facts["type"].as_str(), facts["kid"].as_str()),
            (Some("os.openFailed"), Some("k1"))
        );
        assert_eq!(facts["message"], "could not open the link");

        assert_eq!(reports.open(999, "en"), Err(unavailable()), "no such fault");
        assert_eq!(Reports::off().open(id, "en"), Err(unavailable()), "no key");
        let refusing = Reports::opening_with(
            Some(key()),
            None,
            Arc::new(|_: &str| Err(io::Error::other("no browser"))),
        );
        let id = record(&refusing, faults::OPEN_FAILED, "x").unwrap();
        assert_eq!(
            refusing.open(id, "en"),
            Err(unavailable()),
            "the OS would not open it"
        );
    }

    /// ⛔ Nothing before the agreement: every door answers as a keyless build
    /// would until the current EULA is accepted.
    #[test]
    fn nothing_is_offered_before_the_agreement_is_accepted() {
        let dir = test_dir("eula");
        let (reports, opened) = recording(Some(&dir));
        let id = record(&reports, faults::NOT_SAVED, "could not save settings").unwrap();
        crash::write(&dir, &facts().failure(Kind::Panic, "t", "boom", "a.rs:1:1")).unwrap();

        assert_eq!(find_in(&reports, false, "could not save settings"), None);
        assert_eq!(open_in(&reports, false, id, "en"), Err(unavailable()));
        assert_eq!(pending_in(&reports, false), None);
        assert_eq!(crash_in(&reports, false, true, "en"), Err(unavailable()));
        assert!(opened.lock().unwrap().is_empty(), "nothing opened");
        assert!(crash::pending(&dir).is_some(), "and the crash still kept");

        assert_eq!(find_in(&reports, true, "could not save settings"), Some(id));
        assert_eq!(open_in(&reports, true, id, "en"), Ok(()));
        assert!(pending_in(&reports, true).is_some());
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// The crash kept from an earlier run: offered, then reported or dismissed
    /// — and forgotten either way; in a build without a key, never offered.
    #[test]
    fn a_kept_crash_is_offered_then_reported_or_dismissed() {
        let dir = test_dir("kept");
        let kept = facts().failure(
            Kind::Panic,
            "panic in thread 'main'",
            "the len is 3 but the index is 7",
            "src-tauri/src/teleprompter.rs:212:17",
        );
        let (reports, opened) = recording(Some(&dir));
        assert_eq!(reports.pending(), None, "nothing kept");
        assert_eq!(reports.crash(true, "en"), Err(unavailable()));

        crash::write(&dir, &kept).unwrap();
        let off = Reports::new(None, Some(dir.clone()));
        assert_eq!(off.pending(), None, "a build without a key offers nothing");
        assert_eq!(
            reports.pending(),
            Some(PendingCrash {
                message: kept.message.clone(),
                location: kept.location.clone(),
                time: kept.time,
            })
        );
        reports.crash(false, "en").unwrap();
        assert_eq!(reports.pending(), None, "dismissed");
        assert!(opened.lock().unwrap().is_empty(), "and not opened");

        crash::write(&dir, &kept).unwrap();
        reports.crash(true, "de").unwrap();
        let url = opened.lock().unwrap().pop().unwrap();
        let facts = facts_in(&url);
        assert_eq!(
            facts["crash_id"],
            kept.crash_id.as_str(),
            "the crash as it was kept"
        );
        assert_eq!(facts["kind"], "panic");
        assert!(url.ends_with("&l=de"));
        assert_eq!(reports.pending(), None, "reported, then forgotten");

        // a report the OS would not open is kept, to try again
        crash::write(&dir, &kept).unwrap();
        let refusing = Reports::opening_with(
            Some(key()),
            Some(dir.clone()),
            Arc::new(|_: &str| Err(io::Error::other("no browser"))),
        );
        assert_eq!(refusing.crash(true, "en"), Err(unavailable()));
        assert!(refusing.pending().is_some(), "still kept");
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// The old reporter's `crash-*.txt` files go; the pending report and
    /// anything else in the folder stay.
    #[test]
    fn the_old_reporters_files_are_forgotten_and_nothing_else_is() {
        let dir = test_dir("old");
        std::fs::write(dir.join("crash-1759300000000-ThreadId1.txt"), "old").unwrap();
        std::fs::write(dir.join("notes.txt"), "mine").unwrap();
        std::fs::create_dir_all(dir.join("crash-folder.txt")).unwrap();
        crash::write(&dir, &facts()).unwrap();

        forget_old_reports_in(&dir);
        assert!(!dir.join("crash-1759300000000-ThreadId1.txt").exists());
        assert!(dir.join("notes.txt").is_file(), "not a crash file");
        assert!(dir.join("crash-folder.txt").is_dir(), "not a file at all");
        assert!(crash::pending(&dir).is_some(), "the pending report stays");
        forget_old_reports_in(&dir.join("no such folder"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// ⛔ **Never the key**, however the ledger is printed.
    #[test]
    fn a_debug_print_never_shows_the_key() {
        let (reports, _) = recording(None);
        let printed = format!("{reports:?}");
        assert!(!printed.contains(&"11".repeat(32)), "{printed}");
        assert!(printed.contains("offered: true"), "{printed}");
    }
}
