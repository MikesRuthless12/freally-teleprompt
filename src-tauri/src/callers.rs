//! Which window may call which of the app's own commands (Gemini's review,
//! S-2, 2026-12-01).
//!
//! The capability files restrict Tauri's own permissions per window (dialogs,
//! the updater, process control), but not the app's commands: everything in
//! `generate_handler!` is callable from every window. The projector is the
//! talent-facing window; it reads the scroll, follows the operator's settings
//! and steps the transport, and nothing more. Every other command is the
//! operator's main window's alone, refused from anywhere else in one place
//! (`main.rs`' invoke handler) before it runs.

/// What a window other than `main` may call.
pub const PROJECTOR_COMMANDS: &[&str] =
    &["teleprompter_get", "teleprompter_control", "settings_get"];

/// What the Freally intro's window may call: only that it is done (`splash.rs`).
pub const SPLASH_COMMANDS: &[&str] = &["splash_finished"];

/// Whether the window labelled `window` may call `command`.
pub fn allowed(window: &str, command: &str) -> bool {
    if window == "main" {
        return true;
    }
    if window == crate::splash::SPLASH_WINDOW {
        return SPLASH_COMMANDS.contains(&command);
    }
    PROJECTOR_COMMANDS.contains(&command)
}

/// The app's invoke handler, refusing what `allowed` refuses before the
/// command runs. `commands` is `tauri::generate_handler![…]`.
pub fn guarded<R, F>(commands: F) -> impl Fn(tauri::ipc::Invoke<R>) -> bool + Send + Sync + 'static
where
    R: tauri::Runtime,
    F: Fn(tauri::ipc::Invoke<R>) -> bool + Send + Sync + 'static,
{
    move |invoke| {
        let window = invoke.message.webview_ref().label().to_owned();
        let command = invoke.message.command().to_owned();
        if !allowed(&window, &command) {
            invoke
                .resolver
                .reject(format!("the {window} window may not call {command}"));
            return true;
        }
        commands(invoke)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_main_window_may_call_everything() {
        for command in [
            "scripts_delete",
            "settings_set",
            "import_document",
            "open_url",
            "teleprompter_get",
        ] {
            assert!(allowed("main", command), "{command}");
        }
    }

    #[test]
    fn the_intro_may_only_say_it_is_done() {
        assert!(allowed("splash", "splash_finished"));
        for command in [
            "settings_set",
            "teleprompter_get",
            "scripts_delete",
            "open_url",
        ] {
            assert!(!allowed("splash", command), "{command}");
        }
    }

    #[test]
    fn the_projector_may_only_read_and_step() {
        for command in PROJECTOR_COMMANDS {
            assert!(allowed("projector", command), "{command}");
        }
        for command in [
            "scripts_delete",
            "scripts_save",
            "settings_set",
            "import_document",
            "open_url",
            "lan_mirror_open",
            "tts_speak",
            "dictation_start",
            "bug_report_build",
            "eula_accept",
        ] {
            assert!(!allowed("projector", command), "{command}");
        }
    }

    #[test]
    fn an_unknown_window_is_treated_like_the_projector() {
        assert!(!allowed("anything-else", "scripts_delete"));
        assert!(allowed("anything-else", "teleprompter_get"));
    }
}

#[cfg(test)]
mod policy_tests {
    /// S-9 (Gemini, 2026-12-01): the windows' Content-Security-Policy says what
    /// `default-src` cannot cover: no `<base>` from elsewhere, no form posts,
    /// no plug-in objects.
    #[test]
    fn the_window_policy_closes_base_forms_and_objects() {
        let config: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        let csp = config["app"]["security"]["csp"]
            .as_str()
            .expect("a CSP string");
        for rule in ["base-uri 'self'", "form-action 'none'", "object-src 'none'"] {
            assert!(csp.contains(rule), "missing {rule} in {csp}");
        }
    }
}
