//! ⛔⛔ THE FREALLY INTRO (the owner, 2026-12-04, every Freally desktop app): the app's icon with
//! freallyproducts.com's scanner sweeping down it twice (2 s each), silent, in its own
//! transparent window, then the app (`ui/src/splash/`, the intro kit's `scan` layer).
//!
//! ⛔⛔ **It plays on the app's first run only, and never again** ("it can just be literally a
//! first run splash screen and literally never show again", "for all my apps"): once it has
//! played through, the record says so and every later start opens straight onto the app. No
//! Skip setting: there is nothing left to skip. The record is its own file, `splash.json` in the
//! app's data folder.
//!
//! The intro comes first, then the app: the main window starts hidden (`tauri.conf.json`) and is
//! shown at the hand-over, by the page when the intro ends or by a watchdog should the page never
//! say so. The intro's window takes no mouse. Freally File Manager's `splash.rs` is the pattern.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindowBuilder};

/// The label of the app's main window (tauri.conf.json's).
pub const MAIN_WINDOW: &str = "main";

/// The transparent window the intro plays in.
pub const SPLASH_WINDOW: &str = "splash";

/// The intro, plus its fade: the intro kit's `SCAN_MS` (two sweeps, 4000 ms) + `LEAVE_MS` (420).
/// ⛔ `ui/src/splash/splash.test.ts` fails the build if Rust, the kit and the stylesheet part.
pub const SPLASH_MS: u64 = 4000 + 420;

/// How long past the intro the watchdog waits before it hands over itself: a page that threw or
/// a webview that never started must not leave the app without a window.
pub const SPLASH_GRACE_MS: u64 = 4000;

#[derive(Debug, Default, Serialize, Deserialize)]
struct Record {
    seen: bool,
}

/// Whether the intro has played all the way through on this install.
pub fn seen_in(path: &Path) -> bool {
    std::fs::read_to_string(path)
        .ok()
        .and_then(|text| serde_json::from_str::<Record>(&text).ok())
        .is_some_and(|record| record.seen)
}

/// Record that the intro has played through, written aside and renamed into place (the folder
/// made first: on a fresh install it is not there yet).
pub fn record_seen(path: &Path) -> std::io::Result<()> {
    let json =
        serde_json::to_string_pretty(&Record { seen: true }).map_err(std::io::Error::other)?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, json)?;
    std::fs::rename(&tmp, path)
}

/// Whether the intro plays: on the first run only, until it has played through once; never
/// after that.
pub fn plays(seen: bool) -> bool {
    !seen
}

fn record_path() -> Option<PathBuf> {
    crate::settings::project_dirs().map(|dirs| dirs.data_dir().join("splash.json"))
}

/// Opens the intro's window if it plays, arming the watchdog. `false` when it does not play (or
/// cannot open), in which case the caller shows the app at once.
///
/// ⚠ Not on macOS: a transparent window there needs Tauri's private macOS API, which this app
/// does not take; the Mac opens straight onto the app.
pub fn open(app: &AppHandle) -> bool {
    let seen = record_path().is_some_and(|path| seen_in(&path));
    if cfg!(target_os = "macos") || !plays(seen) {
        return false;
    }
    let Ok(window) =
        WebviewWindowBuilder::new(app, SPLASH_WINDOW, WebviewUrl::App("splash.html".into()))
            .title("Freally Teleprompt")
            .decorations(false)
            .transparent(true)
            .skip_taskbar(true)
            .always_on_top(true)
            .resizable(false)
            .shadow(false)
            .focused(false)
            .visible(true)
            .build()
    else {
        return false;
    };
    // ⛔ The intro takes no mouse: every click and move goes through to whatever is under it
    // (the fleet's rule, the owner, 2026-11-22).
    let _ = window.set_ignore_cursor_events(true);
    // The whole monitor, so the transparent window has no edge anywhere near the icon (the kit
    // keeps the logo at 470 px in any window).
    if let Some(monitor) = window.primary_monitor().ok().flatten() {
        let size = monitor.size();
        let position = monitor.position();
        let _ = window.set_size(PhysicalSize::new(size.width, size.height));
        let _ = window.set_position(PhysicalPosition::new(position.x, position.y));
    }
    let watchdog = app.clone();
    let _ = std::thread::Builder::new()
        .name("freally-splash-watchdog".into())
        .spawn(move || {
            std::thread::sleep(Duration::from_millis(SPLASH_MS + SPLASH_GRACE_MS));
            let main = watchdog.clone();
            let _ = watchdog.run_on_main_thread(move || hand_over(&main));
        });
    true
}

/// Set by the first hand-over.
static HANDED_OVER: AtomicBool = AtomicBool::new(false);

/// Whether this is the first hand-over: the page and the watchdog both call it; the second must
/// not show again a window the person has hidden since.
fn first_hand_over(flag: &AtomicBool) -> bool {
    !flag.swap(true, Ordering::AcqRel)
}

/// Closes the intro's window if it is still open and shows the app. The first call wins.
pub fn hand_over(app: &AppHandle) {
    if !first_hand_over(&HANDED_OVER) {
        return;
    }
    if let Some(splash) = app.get_webview_window(SPLASH_WINDOW) {
        let _ = splash.close();
    }
    show_main(app);
}

/// Shows the main window (hidden until now) and gives it the focus.
pub fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        if !window.is_visible().unwrap_or(false) {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

/// The intro has ended: record it if it played all the way through, then hand over.
#[tauri::command]
pub fn splash_finished(app: AppHandle, played_through: bool) {
    if played_through {
        if let Some(path) = record_path() {
            let _ = record_seen(&path);
        }
    }
    hand_over(&app);
}

/// Whether the intro has played through (it never plays again once it has).
#[tauri::command]
pub fn splash_seen() -> bool {
    record_path().is_some_and(|path| seen_in(&path))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_plays_on_the_first_run_only() {
        assert!(plays(false), "the first run: not yet seen");
        assert!(!plays(true), "never again once it has played through");
    }

    /// A scratch folder of this test's own, under the system's temp folder.
    fn scratch(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "freally-teleprompt-splash-{name}-{}",
            std::process::id()
        ));
        let _ = std::fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn the_record_is_written_on_a_fresh_install_and_kept() {
        let dir = scratch("fresh");
        let path = dir.join("not-yet").join("splash.json");
        assert!(!seen_in(&path));
        record_seen(&path).unwrap();
        assert!(seen_in(&path));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_damaged_record_is_not_seen() {
        let dir = scratch("damaged");
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("splash.json");
        std::fs::write(&path, "{ not json").unwrap();
        assert!(!seen_in(&path));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn only_the_first_hand_over_acts() {
        let flag = AtomicBool::new(false);
        assert!(first_hand_over(&flag));
        assert!(!first_hand_over(&flag));
    }
}
