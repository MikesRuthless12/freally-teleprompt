// Windows: no console window behind the app in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! Freally Teleprompt — the Tauri v2 app shell (FT-00 / FT-03).
//!
//! A local-first teleprompter. This crate owns the authoritative scroll state
//! ([`teleprompter`]), the persisted preferences ([`settings`]), the first-run
//! agreement gate ([`eula`]), and the signed problem report ([`report`]);
//! the React UI in `../ui` renders them.
//!
//! No network client lives here. The only outbound traffic the app makes is the
//! updater's release check, which the Tauri plugin owns — a problem report
//! sends nothing itself, it only asks the OS to open the product's report page.

mod crashnotice;
mod eula;
mod identity;
mod import;
mod lanmirror;
mod links;
mod projector;
mod report;
mod scripts;
mod session;
mod settings;
mod shortcuts;
mod speech;
mod teleprompter;
mod tray;
mod tts;

use tauri::Manager;

use lanmirror::LanMirrorState;
use settings::SettingsStore;
use teleprompter::TeleprompterState;
use tray::TrayState;

fn main() {
    // `--crash-notice <pid>`: we are the tiny helper a dying app spawned, not
    // the app. Show the native error window, relaunch if the user says yes, and
    // leave. This MUST come before the Tauri app is built — the helper is not a
    // second copy of the prompter and must never open a window of its own.
    let args: Vec<String> = std::env::args().collect();
    if crashnotice::run_crash_notice(&args) {
        return;
    }
    // `--import <source> <destination>`: we are the isolated document parser a
    // running copy spawned (FT-M01), not the app. Same rule as the helper
    // above — this must return before a window is ever built. It is a separate
    // process precisely so that a malformed .pdf can kill THIS and not the
    // prompter somebody is reading from; see `import.rs`.
    if import::run_import_child(&args) {
        return;
    }
    // `--test-crash`: drill the crash loop on the shipped exe. Deliberately a
    // launch flag with no button and no IPC command behind it.
    crashnotice::arm_test_crash(&args);
    // A fatal panic shows the native "stopped unexpectedly" notice and offers a
    // restart. Then, in a build that can report one, `keep_crashes` chains a
    // hook that keeps the panic's facts (where, what) for the next launch to
    // offer on the report page. Nothing is ever sent automatically (charter: no
    // telemetry) — these only spawn a helper and write a local file.
    crashnotice::install_panic_hook();
    report::keep_crashes();
    // The identifier moved to com.freallyproducts.teleprompt (owner, 2026-10-02:
    // "move all of them to com.freallyproducts"). The folders the old one left
    // move to the new name before the builder makes them afresh; see
    // `identity.rs`.
    identity::migrate_identifier_folders();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        // Settings are loaded before the window exists, so the UI's very first
        // read already has the user's language and theme — no English flash.
        .manage(SettingsStore::load(SettingsStore::default_path()))
        .manage(TeleprompterState::new())
        .manage(LanMirrorState::default())
        .manage(TrayState::default())
        .manage(shortcuts::ShortcutsState::default())
        // Dictation — no microphone is opened until the operator presses record,
        // and nothing runs at all unless the Vosk model is present.
        .manage(speech::DictationState::default())
        // Seed the engine from the persisted preferences, so the app opens at
        // the user's own speed, font, and pause length rather than the built-in
        // defaults, and start the LAN mirror if it was left on. `settings_set`
        // runs the same two pushes on every Apply.
        .setup(|app| {
            // Voice commands were removed in 1.1.0, but their trained model —
            // MFCC features derived from recordings of the user's OWN VOICE —
            // was left in the data directory, with no UI left that could reach
            // or clear it. Voice-derived data must not outlive the feature that
            // asked for it, so an upgraded install drops it on first launch.
            // Best-effort: a failure here is not worth blocking startup for.
            if let Some(dirs) = settings::project_dirs() {
                let _ = std::fs::remove_file(dirs.data_dir().join("voice-model.json"));
            }
            // The old reporter's local crash files, which nothing reads now.
            report::forget_old_reports();

            let settings = app.state::<SettingsStore>().get();
            teleprompter::apply_settings(app.handle(), &settings);
            lanmirror::apply_settings(app.handle(), &settings);
            // Global hotkeys (FT-M13). A no-op until the operator has bound one
            // — every shipped `global` binding is None.
            shortcuts::apply(app.handle(), &settings);
            // Reopen the script that was open last time, so the app comes back
            // where it was left rather than blank. A script that has since been
            // deleted or renamed is simply not restored.
            if let Some(name) = settings.recent_scripts.first() {
                if let Ok(text) = scripts::read_current(name) {
                    app.state::<TeleprompterState>().set_script(text);
                    teleprompter::broadcast(app.handle());
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            settings::settings_get,
            settings::settings_set,
            settings::onboarding_set_seen,
            shortcuts::shortcuts_status,
            eula::eula_status,
            eula::eula_accept,
            teleprompter::teleprompter_get,
            teleprompter::teleprompter_set_script,
            teleprompter::teleprompter_set_speed,
            teleprompter::teleprompter_set_font,
            teleprompter::teleprompter_set_mirror,
            teleprompter::teleprompter_set_caesura,
            teleprompter::teleprompter_set_countdown,
            teleprompter::teleprompter_control,
            scripts::scripts_list,
            scripts::scripts_open,
            scripts::scripts_save,
            scripts::scripts_create,
            scripts::scripts_rename,
            scripts::scripts_delete,
            import::import_document,
            projector::list_displays,
            projector::projector_open,
            lanmirror::lan_mirror_status,
            lanmirror::lan_mirror_open,
            tray::tray_sync,
            tray::window_minimize,
            tts::tts_speak,
            tts::tts_stop,
            speech::speech_capability,
            speech::dictation_start,
            speech::dictation_stop,
            report::report_find,
            report::report_open,
            report::report_pending,
            report::report_crash,
            links::open_url,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Freally Teleprompt");
}
