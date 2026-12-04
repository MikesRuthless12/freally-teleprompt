//! Native text-to-speech — the Linux half of read-aloud (FT-16).
//!
//! Windows and macOS speak from the UI through the WebView's `speechSynthesis`,
//! which is a front end for the OS voices already installed (Windows
//! OneCore/SAPI, macOS AVSpeechSynthesis). Linux WebKitGTK usually ships with
//! no speech backend at all, so there the UI falls back to these commands,
//! which shell out to the user's own Speech Dispatcher (`spd-say`) or
//! `espeak-ng`.
//!
//! We deliberately do **not** bundle those engines: the user's own installed
//! daemon is used, so nothing is downloaded or carried in the installer. (The
//! app is free software too, AGPL-3.0 since 2026-12-04, so their licence is no
//! longer the reason.)

/// Speak `text` at `rate` (a Web-Speech-style multiplier, 1.0 = normal pace).
///
/// Linux only. Everywhere else this returns an error on purpose, so a caller
/// that reached here by mistake falls back to `speechSynthesis` instead of
/// silently going quiet.
///
/// Run off the window's thread: a sync command runs on it, and this waits on
/// `spd-say -C` and on ending the engine before (Gemini's review, B-5).
#[tauri::command]
pub async fn tts_speak(app: tauri::AppHandle, text: String, rate: f32) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        use tauri::Manager;
        tauri::async_runtime::spawn_blocking(move || {
            app.state::<NativeSpeech>().speak_linux(text, rate)
        })
        .await
        .map_err(|e| e.to_string())?
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = (app, text, rate);
        Err("native speech is the Linux fallback only; use the WebView speechSynthesis here".into())
    }
}

/// Stop any in-progress native speech: the engine this app started, and
/// whatever Speech Dispatcher still has queued. Off the window's thread, as
/// `tts_speak` is.
#[tauri::command]
pub async fn tts_stop(app: tauri::AppHandle) {
    #[cfg(target_os = "linux")]
    {
        use tauri::Manager;
        let _ =
            tauri::async_runtime::spawn_blocking(move || app.state::<NativeSpeech>().stop()).await;
    }
    #[cfg(not(target_os = "linux"))]
    let _ = app;
}

/// The engine this app started, kept so Stop can end it and its process is
/// reaped rather than left behind (B-5). Ended when the app closes, too.
#[derive(Default)]
pub struct NativeSpeech {
    current: std::sync::Mutex<Option<std::process::Child>>,
}

#[cfg_attr(not(target_os = "linux"), allow(dead_code))]
impl NativeSpeech {
    fn lock(&self) -> std::sync::MutexGuard<'_, Option<std::process::Child>> {
        self.current
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
    }

    /// Start `cmd` speaking `text`, ending whatever this app was speaking.
    ///
    /// The text goes in on the engine's stdin, never as an argument: one
    /// argument stops at 128 KiB on Linux, and the app takes scripts of
    /// 200,000 characters (B-5). It is written from a thread of its own,
    /// because an engine that reads as it speaks takes the pipe's contents
    /// only as fast as it talks; ending the engine ends that write.
    fn start(&self, mut cmd: std::process::Command, text: String) -> std::io::Result<()> {
        use std::io::Write;
        use std::process::Stdio;

        self.stop_current();
        let mut child = cmd
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()?;
        if let Some(mut stdin) = child.stdin.take() {
            std::thread::spawn(move || {
                let _ = stdin.write_all(text.as_bytes());
            });
        }
        *self.lock() = Some(child);
        Ok(())
    }

    /// End the engine this app started, if it is still running, and reap it.
    fn stop_current(&self) {
        if let Some(mut child) = self.lock().take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }

    /// Stop everything: this app's engine, and Speech Dispatcher's queue.
    #[cfg(target_os = "linux")]
    fn stop(&self) {
        self.stop_current();
        let _ = std::process::Command::new("spd-say")
            .arg("-C")
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .status();
    }

    /// Speak through the user's own Speech Dispatcher, or `espeak-ng`.
    #[cfg(target_os = "linux")]
    fn speak_linux(&self, text: String, rate: f32) -> Result<(), String> {
        use std::process::Command;

        // A new read replaces the old one rather than being spoken after it.
        self.stop();
        // speech-dispatcher's rate is -100..=100; map the multiplier around
        // 1.0. `-e` (pipe mode) reads the text from stdin, line by line.
        let spd_rate = (((rate - 1.0) * 50.0).round() as i32).clamp(-100, 100);
        let mut spd = Command::new("spd-say");
        spd.args(["-e", "-r", &spd_rate.to_string()]);
        if self.start(spd, text.clone()).is_ok() {
            return Ok(());
        }
        // Fall back to espeak-ng (words per minute ≈ rate × 175), reading
        // the text from stdin.
        let wpm = ((rate * 175.0).round() as i32).clamp(80, 500);
        let mut espeak = Command::new("espeak-ng");
        espeak.args(["-s", &wpm.to_string(), "--stdin"]);
        self.start(espeak, text).map_err(|err| {
            format!("no Linux speech engine found (install speech-dispatcher or espeak-ng): {err}")
        })
    }
}

impl Drop for NativeSpeech {
    fn drop(&mut self) {
        self.stop_current();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Read;
    use std::path::{Path, PathBuf};
    use std::process::Command;
    use std::time::{Duration, Instant};

    /// Not a test: the stand-in speech engine the tests below start, by
    /// running this test binary again with `TTS_ENGINE_OUT` set. It reads
    /// all of stdin into that file, then "speaks" for thirty seconds, adding
    /// a beat to `<out>.beat` every 100 ms while it does.
    #[test]
    fn engine_stand_in() {
        let Ok(out) = std::env::var("TTS_ENGINE_OUT") else {
            return;
        };
        let mut said = String::new();
        let _ = std::io::stdin().read_to_string(&mut said);
        std::fs::write(&out, said).unwrap();
        let beat = format!("{out}.beat");
        for n in 0..300 {
            std::fs::write(&beat, n.to_string()).unwrap();
            std::thread::sleep(Duration::from_millis(100));
        }
    }

    fn engine(out: &Path) -> Command {
        let mut cmd = Command::new(std::env::current_exe().unwrap());
        cmd.args(["--exact", "tts::tests::engine_stand_in", "--test-threads=1"])
            .env("TTS_ENGINE_OUT", out);
        cmd
    }

    fn scratch(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("tts-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        dir.join(name)
    }

    fn wait_for(what: &str, ready: impl Fn() -> bool) {
        let deadline = Instant::now() + Duration::from_secs(20);
        while !ready() {
            assert!(Instant::now() < deadline, "{what}");
            std::thread::sleep(Duration::from_millis(50));
        }
    }

    /// B-5 (Gemini, 2026-12-01): the script went to the engine as one
    /// argument, over Linux's 128 KiB limit for one on a long script (the
    /// app takes 200,000 characters), so nothing was spoken. (On Windows,
    /// where this also runs, a command line stops at 32,767 characters.)
    #[test]
    fn a_long_script_reaches_the_engine_whole() {
        let out = scratch("long.txt");
        let text = "word ".repeat(60_000); // 300 KB
        let speech = NativeSpeech::default();
        speech.start(engine(&out), text.clone()).expect("started");
        wait_for("the engine never got the whole script", || {
            std::fs::metadata(&out).map(|m| m.len()).unwrap_or(0) >= text.len() as u64
        });
        assert_eq!(std::fs::read_to_string(&out).unwrap(), text);
        speech.stop_current();
    }

    /// B-5: Stop sent `spd-say -C` only, which never stops `espeak-ng`, and
    /// the engine's process was never reaped.
    #[test]
    fn stop_ends_the_engine_it_started() {
        let out = scratch("stop.txt");
        let beat = PathBuf::from(format!("{}.beat", out.display()));
        let speech = NativeSpeech::default();
        speech.start(engine(&out), "hello".into()).expect("started");
        wait_for("the engine never started speaking", || beat.exists());

        speech.stop_current();
        assert!(
            speech.current.lock().unwrap().is_none(),
            "nothing left tracked"
        );
        let after_stop = std::fs::read_to_string(&beat).unwrap_or_default();
        std::thread::sleep(Duration::from_millis(600));
        assert_eq!(
            std::fs::read_to_string(&beat).unwrap_or_default(),
            after_stop,
            "the engine went on speaking after Stop"
        );
    }
}
