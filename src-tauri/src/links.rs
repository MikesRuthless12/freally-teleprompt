//! Opening a link in the operator's browser.
//!
//! This Tauri webview never follows an `<a target="_blank">` out to the system
//! browser, so About's links come here instead, and Rust hands them to the OS.
//! (A report page is opened by `freally_report::open`, which allows only the
//! product's own report pages — see `report.rs`.)

/// The scheme allowlist: `https:` only. A `file:` or `javascript:` URL handed
/// to the OS handler is a way out of the webview's sandbox, and a control
/// character is a way to smuggle a second argument past a handler that
/// re-parses the string. (`mailto:` went with the old e-mail reporter.)
fn vet_url(url: &str) -> Result<(), String> {
    if !url.starts_with("https://") {
        return Err("refusing to open a non-https URL".into());
    }
    if url.chars().any(char::is_control) {
        return Err("invalid URL".into());
    }
    Ok(())
}

/// Hand a vetted URL to the OS default handler, as a **single argv entry** —
/// never through a shell, so nothing in the URL can be read as a command.
///
/// `pub(crate)` for one other caller: the LAN mirror's "open in a browser"
/// button (FT-12). Its URL is plain `http:` on the local network, which
/// [`vet_url`] refuses on purpose and must keep refusing — that gate exists to
/// stop a URL that arrived *from the webview* being opened. The mirror's URL
/// never arrives from anywhere: Rust builds it from its own listener state and
/// the UI cannot influence a single character of it, so it goes to this
/// function directly rather than through a widened allowlist.
pub(crate) fn open_url_in_os(url: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    let mut command = {
        let mut command = std::process::Command::new("rundll32");
        command.arg("url.dll,FileProtocolHandler");
        command
    };
    #[cfg(target_os = "macos")]
    let mut command = std::process::Command::new("open");
    // Every other desktop target this app builds for is an XDG one.
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    let mut command = std::process::Command::new("xdg-open");

    command
        .arg(url)
        .spawn()
        .map(|_| ())
        .map_err(|err| format!("could not open the link: {err}"))
}

/// Open an `https:` link with the OS default handler. Allowlisted and passed as
/// a single argv entry — a `file:`/`javascript:`/`mailto:` URL is refused.
#[tauri::command]
pub fn open_url(url: String) -> Result<(), String> {
    vet_url(&url)?;
    open_url_in_os(&url)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The allowlist is the whole security boundary on `open_url`: a `file:` or
    /// `javascript:` URL handed to the OS handler escapes the webview, and a
    /// control character can smuggle a second argument past a re-parsing handler.
    #[test]
    fn vet_url_allows_only_https() {
        assert!(vet_url("https://github.com/MikesRuthless12/freally-teleprompt").is_ok());
        assert!(vet_url("https://mikesruthless12.github.io/freally-teleprompt/").is_ok());

        assert!(vet_url("mailto:someone@example.com?subject=hi").is_err());
        assert!(vet_url("file:///etc/passwd").is_err());
        assert!(vet_url("file://C:/Windows/System32/calc.exe").is_err());
        assert!(vet_url("javascript:alert(1)").is_err());
        assert!(vet_url("JavaScript:alert(1)").is_err());
        assert!(vet_url("http://insecure.example/").is_err());
        assert!(vet_url("").is_err());

        // Control characters, including the ones a naive handler would treat as
        // an argument separator.
        assert!(vet_url("https://ok.example/\u{7}").is_err());
        assert!(vet_url("https://ok.example/\npayload").is_err());
        assert!(vet_url("https://ok.example/\r\nBcc: x").is_err());
        assert!(vet_url("https://ok.example/\u{0}").is_err());
    }
}
