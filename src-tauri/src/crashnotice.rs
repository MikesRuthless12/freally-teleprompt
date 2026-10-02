//! The "stopped unexpectedly" notice, and the restart after a crash.
//!
//! A dying app cannot show its own error window — the webview goes away with the
//! process. So the panic hook spawns **this same executable** as a tiny
//! Tauri-free helper (`--crash-notice <pid>`) and lets the process die. The
//! helper shows a native "stopped unexpectedly" box, waits for the crashed
//! process to actually leave the process table, and relaunches.
//!
//! ⛔ **Nothing here sends anything, or keeps anything.** In a build that can
//! report (`report::offered`), `report::keep_crashes` keeps the panic's facts
//! for the next launch, which offers to report them on the product's report
//! page (`report.rs`, the signed `freally-report`); the operator decides there.
//! The GitHub / Gmail / `mailto:` reporter that used to live in this file is
//! gone (owner, 2026-10-01: a report is filed only from an error the app shows
//! or a crash, and only through the signed page).
//!
//! [`run_crash_notice`] must be called from `main` **before** the Tauri app is
//! built: the helper is not the app, and building a second app would fight the
//! first over the window, the settings file, and the single-instance lock.
//!
//! The notice fires **only when a panic is guaranteed to be fatal** — release
//! profiles set `panic = "abort"`. Under `unwind` (debug) a worker-thread panic
//! leaves the app running and a "restart?" box would be a lie.
//!
//! To drill the loop on demand, launch with `--test-crash` (see
//! [`arm_test_crash`]): it exits explicitly, so it behaves identically in both
//! profiles. There is deliberately **no button and no IPC command** for it — a
//! "crash the app" control has no business shipping in a live prompter.

use std::time::Duration;

/// Argv flag that turns this executable into the post-crash notice helper:
/// `freally-teleprompt --crash-notice <pid-of-the-process-that-died>`.
const CRASH_NOTICE_FLAG: &str = "--crash-notice";
/// Argv flag that crashes the app on purpose a few seconds after launch, to
/// drill the crash loop. Deliberately not a button and not an IPC command.
const TEST_CRASH_FLAG: &str = "--test-crash";
/// How long the helper waits for the crashed process to leave the process table
/// before relaunching anyway. Relaunching over a corpse that still holds the
/// settings file open is how a "restart" ends up with no app at all.
const EXIT_WAIT: Duration = Duration::from_millis(250);
const EXIT_WAIT_TRIES: u32 = 40; // ≤ 10 s, then relaunch regardless

/// Install the panic hook (call once from `main`, **before**
/// `report::keep_crashes`, which chains it): when a panic is certain to kill
/// the process, spawn the notice helper; then the previous hook runs.
pub fn install_panic_hook() {
    let previous = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        // Only when this panic is certain to kill the process. Release profiles
        // set `panic = "abort"`; under unwind a worker thread can panic while
        // the app keeps running, and an error box offering to restart would be
        // a lie. `--test-crash` exits by hand, so the drill still works in debug.
        if cfg!(panic = "abort") {
            spawn_crash_notice();
        }
        previous(info);
    }));
}

/// Spawn this same executable as the `--crash-notice` helper and hand it our
/// pid. It outlives us: it waits for this process to disappear, then relaunches
/// the app. Best-effort — a failure here just means no error window.
///
/// At most once per process. `panic = "abort"` does not stop the world
/// instantly, so two threads can panic closely enough to run the hook twice —
/// which would put **two** "stopped unexpectedly" dialogs on screen for one
/// crash. The atomic swap is what makes the second one a no-op.
fn spawn_crash_notice() {
    static SPAWNED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
    if SPAWNED.swap(true, std::sync::atomic::Ordering::SeqCst) {
        return;
    }
    let Ok(exe) = std::env::current_exe() else {
        return;
    };
    let _ = std::process::Command::new(exe)
        .arg(CRASH_NOTICE_FLAG)
        .arg(std::process::id().to_string())
        .spawn();
}

/// `SYNCHRONIZE` — the only access right needed to wait on a process handle.
/// windows-sys files this constant under `Win32::Storage::FileSystem` (typed as
/// a `FILE_ACCESS_RIGHTS`), so importing it would mean compiling a whole
/// filesystem module for one integer. Its value is fixed by the Win32 ABI.
#[cfg(windows)]
const SYNCHRONIZE: u32 = 0x0010_0000;

/// Is `pid` still in the process table?
///
/// A handle is the right question to ask on Windows: `OpenProcess` still
/// succeeds for a process that has *exited* while someone holds a handle to it,
/// so existence alone would read a corpse as alive forever. The handle is
/// signalled exactly when the process has ended, and holding it pins the pid so
/// this cannot be answered about a recycled one.
#[cfg(windows)]
fn process_alive(pid: u32) -> bool {
    use windows_sys::Win32::Foundation::{CloseHandle, WAIT_OBJECT_0};
    use windows_sys::Win32::System::Threading::{OpenProcess, WaitForSingleObject};

    // SAFETY: `OpenProcess` only reads `pid` and returns a null handle on
    // failure, which is checked before the handle is used; every path that
    // obtains a handle closes it.
    unsafe {
        let handle = OpenProcess(SYNCHRONIZE, 0, pid);
        if handle.is_null() {
            // Already reaped (or never ours to wait on) — either way there is
            // nothing left to wait for.
            return false;
        }
        let signalled = WaitForSingleObject(handle, 0) == WAIT_OBJECT_0;
        CloseHandle(handle);
        !signalled
    }
}

/// Is `pid` still in the process table?
///
/// Signal 0 runs `kill`'s existence and permission checks without delivering
/// anything. Identity is the raw pid, so a pid the OS has already recycled onto
/// an unrelated process reads as "still alive"; the cost is bounded and benign,
/// because [`wait_for_exit`] relaunches once its timeout is spent either way.
#[cfg(unix)]
fn process_alive(pid: u32) -> bool {
    // SAFETY: `kill` takes two integers by value and touches no memory of ours.
    if unsafe { libc::kill(pid as libc::pid_t, 0) } == 0 {
        return true;
    }
    // `EPERM` means the process is there but not ours to signal. Only `ESRCH`
    // ("no such process") means the corpse has actually been reaped.
    std::io::Error::last_os_error().raw_os_error() == Some(libc::EPERM)
}

/// Block until the crashed process is gone (bounded — we relaunch regardless
/// rather than strand the user with no app).
fn wait_for_exit(pid: u32) {
    for _ in 0..EXIT_WAIT_TRIES {
        if !process_alive(pid) {
            return;
        }
        std::thread::sleep(EXIT_WAIT);
    }
}

/// With no pid to watch there is nothing to poll, so wait a fixed interval
/// instead of relaunching immediately. "No pid" must never mean "no wait": that
/// is the exact race this helper exists to lose gracefully.
fn wait_blind() {
    std::thread::sleep(EXIT_WAIT * 8);
}

/// What the notice says. ⛔ It promises a report only where the relaunched app
/// will actually offer one — a build without a report key keeps no crash and
/// offers nothing, so it says nothing about reporting.
fn notice_text(reportable: bool) -> String {
    let mut text = String::from("The prompter hit an unexpected error and had to close.\n\n");
    if reportable {
        text.push_str(
            "Nothing has been sent anywhere. If you restart, Freally Teleprompt will \
             offer to report it: the report page shows exactly what it would send, \
             and only you can send it.\n\n",
        );
    }
    text.push_str("Restart Freally Teleprompt now?");
    text
}

/// If argv says we are the `--crash-notice <pid>` helper, run that whole flow
/// and return `true` so `main` returns without ever building a Tauri app.
/// Otherwise return `false` and let the app boot normally.
pub fn run_crash_notice(args: &[String]) -> bool {
    let Some(flag_at) = args.iter().position(|arg| arg == CRASH_NOTICE_FLAG) else {
        return false;
    };
    let dead_pid = args
        .get(flag_at + 1)
        .and_then(|arg| arg.parse::<u32>().ok());

    // Native on every OS: `MessageBoxW` on Windows, `NSAlert` on macOS, GTK3 on
    // Linux. If the dialog cannot open at all, `rfd` reports `Cancel` —
    // indistinguishable from the user declining — so the app simply stays
    // closed, and the next manual launch offers the kept crash.
    let answer = rfd::MessageDialog::new()
        .set_level(rfd::MessageLevel::Error)
        .set_title("Freally Teleprompt stopped unexpectedly")
        .set_description(notice_text(crate::report::offered()))
        .set_buttons(rfd::MessageButtons::YesNo)
        .show();

    if answer != rfd::MessageDialogResult::Yes {
        return true;
    }

    // The corpse still holds the settings file and its window; relaunching over
    // it is how a "restart" ends with no app at all.
    match dead_pid {
        Some(pid) => wait_for_exit(pid),
        // A malformed or absent pid must not mean "skip the wait".
        None => wait_blind(),
    }
    if let Ok(exe) = std::env::current_exe() {
        let _ = std::process::Command::new(exe).spawn();
    }
    true
}

/// `--test-crash`: let the app start normally, then kill it a few seconds in, so
/// the whole crash → error window → restart → report loop can be drilled the way
/// a user would actually meet it. The relaunch carries no arguments, so it comes
/// back clean rather than crashing again.
///
/// This is a **drill hook, not a feature**: no button, no IPC command, nothing a
/// user can reach by clicking. `exit(101)` (a panic-like code) rather than a
/// real `panic!` makes it behave identically under debug's `unwind` and
/// release's `abort`, so the shipped exe drills exactly as it ships.
pub fn arm_test_crash(args: &[String]) {
    if !args.iter().any(|arg| arg == TEST_CRASH_FLAG) {
        return;
    }
    eprintln!("{TEST_CRASH_FLAG}: this process will crash on purpose in 5 seconds");
    std::thread::spawn(|| {
        std::thread::sleep(Duration::from_secs(5));
        // Kept as a real crash would be (in a build that can report one), so
        // the relaunch offers it exactly as it would offer a real one.
        crate::report::keep_drill_crash();
        spawn_crash_notice();
        std::process::exit(101);
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A normal launch must never be mistaken for the crash-notice helper, or
    /// the app would show an error box instead of booting.
    #[test]
    fn run_crash_notice_ignores_a_normal_launch() {
        assert!(!run_crash_notice(&["freally-teleprompt.exe".to_string()]));
        assert!(!run_crash_notice(&[
            "freally-teleprompt.exe".to_string(),
            "C:/scripts/pilot.ftscript".to_string(),
        ]));
        assert!(!run_crash_notice(&[
            "freally-teleprompt.exe".to_string(),
            TEST_CRASH_FLAG.to_string(),
        ]));
    }

    /// ⛔ The notice promises a report only where the next launch will offer
    /// one, and never names a way of sending it other than the report page.
    #[test]
    fn the_notice_promises_a_report_only_where_one_is_offered() {
        let keyed = notice_text(true);
        assert!(keyed.contains("offer to report it"), "{keyed}");
        assert!(keyed.contains("Nothing has been sent anywhere"), "{keyed}");
        let keyless = notice_text(false);
        assert!(!keyless.to_lowercase().contains("report"), "{keyless}");
        for text in [&keyed, &keyless] {
            assert!(text.ends_with("Restart Freally Teleprompt now?"), "{text}");
            for gone in ["GitHub", "email", "Gmail", "mail"] {
                assert!(!text.contains(gone), "{gone} in {text}");
            }
        }
    }
}
