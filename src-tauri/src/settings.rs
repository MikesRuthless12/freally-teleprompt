//! Persisted user settings (FT-03) — the draft/apply pattern's server half.
//!
//! The UI edits a private **draft** and only sends it here on Apply, so
//! cancelling a dialog restores exactly what the user had. This side owns the
//! on-disk file: one JSON document under the per-OS config directory, written
//! atomically (temp file + rename) so a crash mid-write cannot leave a
//! truncated settings file that fails to parse on the next launch.
//!
//! # The one rule that keeps biting
//!
//! [`Settings::accepted_eula_version`] is a **machine-level fact**, not a user
//! preference, and is deliberately NOT replaceable through [`SettingsStore::set`].
//! A settings dialog opened before acceptance carries the pre-acceptance value
//! in its snapshot; letting `set` write it would silently reset acceptance and
//! re-show the EULA gate on the next launch. That exact bug shipped in Freally
//! Capture. [`SettingsStore::accept_eula`] is the only writer, and
//! `set_preserves_eula_acceptance` below is the regression test.
//!
//! [`Settings::recent_scripts`] and [`Settings::onboarding_seen`] have the same
//! shape and the same rule: a record of what happened, carried in every draft,
//! and therefore trivially clobbered by an Apply from a dialog opened before it
//! changed. Each has one writer and a regression test of its own.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use serde::{Deserialize, Serialize};

/// The engine's own clamps, imported rather than re-declared: a hand-edited
/// settings file must not be able to push the engine outside the range it
/// enforces anyway, and two copies of these numbers would drift silently.
use crate::teleprompter::{
    clamp_finite, Look, CAESURA_MAX_DEFAULT as CAESURA_MAX, CAESURA_MIN_DEFAULT as CAESURA_MIN,
    COUNTDOWN_MAX, MAX_FONT, MAX_SPEED, MIN_FONT, MIN_SPEED,
};

/// How many script names the "recent" list remembers (FT-10).
pub(crate) const MAX_RECENTS: usize = 10;
/// The LAN mirror's default port (FT-12). Nothing is listening on it until the
/// mirror is switched on, which it is not by default.
pub(crate) const DEFAULT_LAN_PORT: u16 = 7346;

/// Persisted in `language` to mean "follow the operating system". The UI's
/// `AUTO_LOCALE` sentinel — a word, not an empty string, so `validate` can tell
/// "follow the OS" apart from a corrupted empty tag.
const AUTO_LANGUAGE: &str = "auto";

fn default_language() -> String {
    AUTO_LANGUAGE.to_string()
}

/// The three theme settings (FT-50). `"system"` follows the OS's
/// `prefers-color-scheme`; the other two pin it. The default stays `"dark"` —
/// adding the option is not a reason to change what existing installs look
/// like, and a prompter is read off a dark surface either way.
const THEMES: [&str; 3] = ["system", "dark", "light"];

/// Settings ▸ Accessibility (the owner, 2026-12-04: really good accessibility in
/// every app). The ids are the UI kit's (`ui-kit/a11y.js`), which applies them.
const COLOR_VISIONS: [&str; 4] = ["none", "red-green", "blue-yellow", "mono"];
const CONTRASTS: [&str; 3] = ["system", "normal", "high"];
const MOTIONS: [&str; 3] = ["system", "on", "off"];
const MIN_TEXT_SCALE: f32 = 1.0;
const MAX_TEXT_SCALE: f32 = 2.0;

fn default_color_vision() -> String {
    "none".to_owned()
}

fn default_follow_system() -> String {
    "system".to_owned()
}

fn default_text_scale() -> f32 {
    1.0
}

fn default_theme() -> String {
    "dark".to_string()
}

fn default_speed() -> f32 {
    12.0
}

fn default_font_size() -> f32 {
    48.0
}

fn default_caesura_secs() -> f32 {
    0.75
}

fn default_lan_port() -> u16 {
    DEFAULT_LAN_PORT
}

fn default_autocomplete() -> bool {
    true
}

fn default_autocomplete_language() -> String {
    AUTO_LANGUAGE.to_string()
}

/// How many characters a performer gets through in one beat (FT-N02) — the one
/// number the chars/sec ↔ BPM conversion needs.
///
/// **This is ROADMAP open question 4, answered.** It is not a universal
/// constant: a rapper and a balladeer differ by an order of magnitude. So the
/// app ships an assumed default — one beat ≈ one short word or syllable — and
/// lets the performer measure their own with the tap-tempo pane. Mirrored in
/// `ui/src/lib/speed.ts` as `DEFAULT_CHARS_PER_BEAT`; changing it here re-paces
/// BPM mode for every existing install.
pub(crate) const DEFAULT_CHARS_PER_BEAT: f32 = 3.5;
/// The calibration's outer bounds — wide enough for a drone at one end and an
/// auctioneer at the other, bounded so the settable BPM range the UI derives
/// from it (`bpmRange` in `speed.ts`) can never collapse to nothing.
const CHARS_PER_BEAT_MIN: f32 = 0.5;
const CHARS_PER_BEAT_MAX: f32 = 40.0;

fn default_chars_per_beat() -> f32 {
    DEFAULT_CHARS_PER_BEAT
}

/// Beats in a bar (FT-N04). Four is 4/4 — by far the most common, and the one
/// a user who never opens this setting should get.
const BEATS_PER_BAR_MIN: u8 = 2;
const BEATS_PER_BAR_MAX: u8 = 12;

fn default_beats_per_bar() -> u8 {
    4
}

/// Bounds on the skip-word list (FT-M02). It is matched against every line of
/// the script on every re-parse — i.e. on every keystroke — so an unbounded
/// list from a hand-edited file would make editing crawl. Both numbers are far
/// above anything a song's section labels need.
const MAX_SKIP_WORDS: usize = 64;
const MAX_SKIP_WORD_CHARS: usize = 48;

/// Bounds on the binding table (FT-M04/M13/M16). Ten commands ship; the cap is
/// only here so a hand-edited file cannot hand [`crate::shortcuts::apply`] an
/// unbounded list of accelerators to register with the OS.
const MAX_BINDINGS: usize = 64;
/// The longest accelerator worth storing. `Control+Alt+Shift+Super+MediaTrackPrevious`
/// is 42 characters, so this is generous and still bounded.
const MAX_ACCELERATOR_CHARS: usize = 64;

/// A bounded, non-blank accelerator. Not a syntax check — see [`Binding`].
fn is_sane_accelerator(accel: &str) -> bool {
    !accel.trim().is_empty() && accel.chars().count() <= MAX_ACCELERATOR_CHARS
}

/// One command's two bindings (FT-M04/M13/M16).
///
/// Both are Tauri accelerator strings — `Space`, `Control+KeyF`, `F13` — and
/// both may be absent, which is how the map records "unbound". `window` fires
/// while the app has focus; `global` is registered with the OS.
///
/// ⚠️ The **syntax** is not checked here. `ui/src/lib/bindings.ts` validates on
/// capture and [`crate::shortcuts::apply`] reports what the OS actually refused,
/// which between them cover a bad value on the way in and on the way out. This
/// only bounds the *size*, which is the part a hand-edited file can abuse.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Binding {
    #[serde(default)]
    pub window: Option<String>,
    #[serde(default)]
    pub global: Option<String>,
}

/// Every persisted preference. `#[serde(default)]` on each field means an older
/// settings file missing a newly-added key loads with that key's default rather
/// than failing to parse — settings written by any past version stay readable.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    /// BCP-47 tag, or `"auto"` to follow the OS.
    #[serde(default = "default_language")]
    pub language: String,
    /// `"system"` (follow the OS), `"dark"`, or `"light"`.
    #[serde(default = "default_theme")]
    pub theme: String,
    /// Scroll speed in visible characters per second.
    #[serde(default = "default_speed")]
    pub speed: f32,
    /// Reading font size in px.
    #[serde(default = "default_font_size")]
    pub font_size: f32,
    /// The default pause (seconds) a bare ` -- ` caesura uses.
    #[serde(default = "default_caesura_secs")]
    pub caesura_secs: f32,
    /// Start-countdown pre-roll (seconds) before scrolling; 0 = off.
    #[serde(default)]
    pub countdown_secs: f32,
    /// Mirror the projector horizontally (beam-splitter glass).
    #[serde(default)]
    pub mirror: bool,
    /// Reading appearance (FT-15) — typeface, weight, colour, margins, line
    /// height, and where the reading guide sits.
    #[serde(default)]
    pub look: Look,
    /// Minimise to the system tray instead of the taskbar. Off by default, and
    /// while it is off no tray icon is created at all.
    #[serde(default)]
    pub minimize_to_tray: bool,
    /// Serve the read-only LAN mirror (FT-12). **Off by default**: while it is
    /// off no socket is opened at all.
    #[serde(default)]
    pub lan_enabled: bool,
    /// Bind the mirror to every interface instead of loopback only. Loopback is
    /// the default even once the mirror is on, so turning it on and turning it
    /// *outward* are two separate, deliberate acts.
    #[serde(default)]
    pub lan_all_interfaces: bool,
    /// The mirror's TCP port.
    #[serde(default = "default_lan_port")]
    pub lan_port: u16,
    /// Offer ghost-text autocomplete while editing a script (FT-20/FT-21). On by
    /// default: it is a prefix lookup against tables bundled in the installer,
    /// so it costs no network and cannot leak what the operator is writing.
    #[serde(default = "default_autocomplete")]
    pub autocomplete: bool,
    /// Which language's table the editor completes against: a BCP-47 tag, or
    /// `"auto"` to follow the UI language.
    ///
    /// Separate from `language` on purpose — an operator often runs the app in
    /// one language and writes the script in another, and completing English
    /// prose against a Japanese table suggests nothing at all.
    #[serde(default = "default_autocomplete_language")]
    pub autocomplete_language: String,
    /// Dictation (FT-33): speak, and the words are written into the script.
    /// **Off by default** — with this on, a record button appears; the
    /// microphone opens only while it is recording, audio never leaves the
    /// device, and nothing is ever written to disk but the text itself.
    ///
    /// Only usable where the Vosk model is present; the UI says so otherwise.
    #[serde(default)]
    pub dictation_enabled: bool,
    /// Characters per beat (FT-N02) — the performer's own chars/sec ↔ BPM
    /// mapping, measured by the tap-tempo pane rather than assumed. See
    /// [`DEFAULT_CHARS_PER_BEAT`].
    #[serde(default = "default_chars_per_beat")]
    pub chars_per_beat: f32,
    /// Beats in a bar (FT-N04), for the bar/beat counter and the bar lines on
    /// the seek bar. 4 = 4/4.
    #[serde(default = "default_beats_per_bar")]
    pub beats_per_bar: u8,
    /// Click at the current BPM while the scroll runs (FT-N03). **Off by
    /// default** — it makes noise, and the pre-roll countdown doubles as its
    /// count-in. Synthesised in the webview; nothing is bundled or downloaded.
    #[serde(default)]
    pub metronome: bool,
    /// Words that mark text as read-but-not-performed (FT-M02) — "Chorus",
    /// "Verse", "Bridge". Where they match, the scroll costs no time, so a
    /// lyric still lands on the bar it was written for.
    ///
    /// Empty by default: this changes how a script is timed, and an app that
    /// silently decided some of your words did not count would be worse than
    /// one that waited to be asked.
    #[serde(default)]
    pub skip_words: Vec<String>,
    /// What each command is bound to (FT-M04/M13/M16), by command id.
    ///
    /// A **preference**, and sparse: only the commands the operator has changed
    /// are stored, and `ui/src/lib/bindings.ts` lays them over the shipped
    /// defaults. An empty map — the default — therefore means "the defaults",
    /// not "nothing is bound", which is what lets a later release add a command
    /// without rewriting everyone's file.
    #[serde(default)]
    pub bindings: std::collections::BTreeMap<String, Binding>,
    /// Recently-opened scripts (FT-10), most recent first; the first entry is
    /// the script currently open.
    ///
    /// NOT user-editable — like `accepted_eula_version` this is a record of what
    /// happened, not a preference, and [`SettingsStore::set`] preserves it.
    /// [`SettingsStore::touch_recent`] and [`SettingsStore::forget_recent`] are
    /// the only writers.
    #[serde(default)]
    pub recent_scripts: Vec<String>,
    /// The EULA version the user accepted, if any.
    ///
    /// NOT user-editable — see the module docs. [`SettingsStore::accept_eula`]
    /// is the only writer; [`SettingsStore::set`] preserves whatever is here.
    #[serde(default)]
    pub accepted_eula_version: Option<String>,
    /// Whether the first-run onboarding tour has been shown (FT-50).
    ///
    /// NOT user-editable — the same rule as `accepted_eula_version` and
    /// `recent_scripts`, and for the same reason: a Settings dialog opened
    /// while the tour was still on screen carries `false` in its draft, so an
    /// Apply would re-open the tour on the next launch.
    /// [`SettingsStore::set_onboarding_seen`] is the only writer.
    #[serde(default)]
    pub onboarding_seen: bool,
    /// Settings ▸ Accessibility: the colour-vision mode (`none`, `red-green`,
    /// `blue-yellow`, `mono`), which repaints every colour that carries a meaning.
    #[serde(default = "default_color_vision")]
    pub color_vision: String,
    /// `system` follows the OS's increased-contrast setting; `normal`; `high`.
    #[serde(default = "default_follow_system")]
    pub contrast: String,
    /// `system` follows the OS's reduced-motion setting; `on` reduces; `off` doesn't.
    #[serde(default = "default_follow_system")]
    pub reduce_motion: String,
    /// The whole interface's size, 1.0 to 2.0 (100 % to 200 %).
    #[serde(default = "default_text_scale")]
    pub text_scale: f32,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            language: default_language(),
            theme: default_theme(),
            speed: default_speed(),
            font_size: default_font_size(),
            caesura_secs: default_caesura_secs(),
            countdown_secs: 0.0,
            mirror: false,
            look: Look::default(),
            minimize_to_tray: false,
            lan_enabled: false,
            lan_all_interfaces: false,
            lan_port: default_lan_port(),
            autocomplete: default_autocomplete(),
            autocomplete_language: default_autocomplete_language(),
            dictation_enabled: false,
            chars_per_beat: default_chars_per_beat(),
            beats_per_bar: default_beats_per_bar(),
            metronome: false,
            skip_words: Vec::new(),
            bindings: std::collections::BTreeMap::new(),
            recent_scripts: Vec::new(),
            accepted_eula_version: None,
            onboarding_seen: false,
            color_vision: default_color_vision(),
            contrast: default_follow_system(),
            reduce_motion: default_follow_system(),
            text_scale: default_text_scale(),
        }
    }
}

impl Settings {
    /// Clamp every numeric field into range and normalise the enum-ish strings.
    ///
    /// Applied on load AND on `set`, because both take input we don't control:
    /// the file may have been hand-edited, and the UI may be a build ahead or
    /// behind. Out-of-range values are corrected, never rejected — refusing to
    /// start because one number is wrong would be worse than fixing it.
    pub fn validate(&mut self) {
        if self.language.trim().is_empty() {
            self.language = default_language();
        }
        if !THEMES.contains(&self.theme.as_str()) {
            self.theme = default_theme();
        }
        if !COLOR_VISIONS.contains(&self.color_vision.as_str()) {
            self.color_vision = default_color_vision();
        }
        if !CONTRASTS.contains(&self.contrast.as_str()) {
            self.contrast = default_follow_system();
        }
        if !MOTIONS.contains(&self.reduce_motion.as_str()) {
            self.reduce_motion = default_follow_system();
        }
        self.text_scale = clamp_finite(
            self.text_scale,
            MIN_TEXT_SCALE,
            MAX_TEXT_SCALE,
            default_text_scale(),
        );
        // A NaN survives `clamp` in Rust, so replace non-finite values outright.
        self.speed = clamp_finite(self.speed, MIN_SPEED, MAX_SPEED, default_speed());
        self.font_size = clamp_finite(self.font_size, MIN_FONT, MAX_FONT, default_font_size());
        self.caesura_secs = clamp_finite(
            self.caesura_secs,
            CAESURA_MIN,
            CAESURA_MAX,
            default_caesura_secs(),
        );
        self.countdown_secs = clamp_finite(self.countdown_secs, 0.0, COUNTDOWN_MAX, 0.0);
        self.look.clamp();
        // Port 0 means "any free port" to the OS, which would hand the mirror a
        // different address every launch and make the printed URL a lie; the
        // ports below 1024 need privileges we do not have and should not want.
        if self.lan_port < 1024 {
            self.lan_port = default_lan_port();
        }
        // Same rule as `language`: a blank tag is meaningless, and the UI's
        // "auto" sentinel is a word precisely so an empty string never has to
        // mean anything. An unshipped-but-non-blank tag is kept and resolved in
        // the UI, which falls back to the UI language when it ships no table.
        if self.autocomplete_language.trim().is_empty() {
            self.autocomplete_language = default_autocomplete_language();
        }
        self.chars_per_beat = clamp_finite(
            self.chars_per_beat,
            CHARS_PER_BEAT_MIN,
            CHARS_PER_BEAT_MAX,
            default_chars_per_beat(),
        );
        // A u8 cannot be NaN, so a plain clamp is the whole check here.
        self.beats_per_bar = self
            .beats_per_bar
            .clamp(BEATS_PER_BAR_MIN, BEATS_PER_BAR_MAX);
        // Skip words are matched against every line of every script on every
        // re-parse, so the list is bounded on both axes. A hand-edited file
        // with ten thousand keywords would otherwise make editing crawl.
        for word in &mut self.skip_words {
            if word.chars().count() > MAX_SKIP_WORD_CHARS {
                *word = word.chars().take(MAX_SKIP_WORD_CHARS).collect();
            }
        }
        self.skip_words.retain(|word| !word.trim().is_empty());
        self.skip_words.truncate(MAX_SKIP_WORDS);
        // Bindings are handed to the OS to register, so a hand-edited file is
        // bounded on both axes here as well. An over-long accelerator is
        // dropped rather than truncated: half an accelerator is a *different*
        // legal-looking accelerator, which would register some other key.
        // ⚠️ An entry with both halves `None` is KEPT, and that is the whole
        // difference between "the operator cleared this key" and "the operator
        // never touched it". The UI's `resolveBindings` lays stored entries over
        // the shipped defaults and falls back only where a command is ABSENT —
        // so dropping a both-null entry here silently reinstated the default,
        // and pressing × on a shortcut could not stick. (It looked fine in the
        // tests: the e2e mock's `settings_set` never runs `validate`, and the
        // unit test only exercised the TypeScript half of the round trip.)
        for binding in self.bindings.values_mut() {
            binding.window = binding
                .window
                .take()
                .filter(|accel| is_sane_accelerator(accel));
            binding.global = binding
                .global
                .take()
                .filter(|accel| is_sane_accelerator(accel));
        }
        // Trim from the FRONT, so the cap drops the oldest command ids
        // alphabetically rather than the newest — `pop_last` would delete the
        // entry a caller had only just written.
        while self.bindings.len() > MAX_BINDINGS {
            self.bindings.pop_first();
        }
        // A recents list is a record, but it is still read back off disk: cap it
        // and drop anything that is no longer a legal script name, so a
        // hand-edited file cannot smuggle a path into the library UI.
        self.recent_scripts
            .retain(|name| crate::scripts::is_valid_name(name));
        self.recent_scripts.truncate(MAX_RECENTS);
    }
}

/// The app's on-disk identity, in one place.
///
/// This triple decides where **everything** the app persists lives — settings
/// here, crash reports in `bugreport.rs`. Written out twice it would be two
/// literals that must agree forever; getting one wrong on a rename orphans
/// either the settings file or every crash report, silently and only for users
/// who upgrade.
fn project_dirs() -> Option<directories::ProjectDirs> {
    directories::ProjectDirs::from("com", "Freally", "Freally Teleprompt")
}

/// The file that makes a copy portable (2026-12-05): beside the program, it keeps
/// settings and data in `FreallyData\` there, never in the OS's folders. The app
/// leg's scratch profile is one; so is a copy on a stick. Capture's marker too.
pub(crate) const PORTABLE_MARKER: &str = "freally-portable.txt";

/// `FreallyData` beside the program when the marker is there.
fn portable_root_for(program_dir: &Path) -> Option<PathBuf> {
    program_dir
        .join(PORTABLE_MARKER)
        .is_file()
        .then(|| program_dir.join("FreallyData"))
}

fn portable_root() -> Option<PathBuf> {
    static ROOT: std::sync::OnceLock<Option<PathBuf>> = std::sync::OnceLock::new();
    ROOT.get_or_init(|| {
        let exe = std::env::current_exe().ok()?;
        portable_root_for(exe.parent()?)
    })
    .clone()
}

/// Where settings live: `FreallyData\config` beside a portable copy, else the OS's.
pub(crate) fn config_dir() -> Option<PathBuf> {
    portable_root()
        .map(|root| root.join("config"))
        .or_else(|| project_dirs().map(|dirs| dirs.config_dir().to_path_buf()))
}

/// Where data lives (scripts, crash reports, the intro's record, the speech
/// model): `FreallyData\data` beside a portable copy, else the OS's.
pub(crate) fn data_dir() -> Option<PathBuf> {
    portable_root()
        .map(|root| root.join("data"))
        .or_else(|| project_dirs().map(|dirs| dirs.data_dir().to_path_buf()))
}

/// Write `bytes` to `path` atomically: a sibling temp file, then a rename over
/// the destination.
///
/// The rename is the point. `fs::rename` replaces an existing destination on
/// Windows too (`MoveFileEx` with replace semantics), so a crash — or a rename
/// that fails because a scanner has the temp open — leaves either the old file
/// or the new one, never a half-written document.
///
/// An earlier version deleted the destination first, on the false premise that
/// Windows refuses to rename onto an existing file. That delete was the ONLY
/// thing making the write non-atomic: it opened a window with no file at all, so
/// a crash left the user with nothing, and the next `load()` took the silent
/// first-run branch — resetting every preference AND re-showing the EULA gate —
/// with a perfectly good document sitting beside it in the `.tmp`. Do not
/// reintroduce a delete-first.
///
/// (`scripts::write_in` keeps its own copy: it layers a size limit and
/// per-script error messages on top. Consolidating that one is a separate cleanup.)
pub(crate) fn atomic_write(path: &Path, bytes: &[u8]) -> io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let mut temp = path.as_os_str().to_owned();
    temp.push(".tmp");
    let temp = PathBuf::from(temp);
    fs::write(&temp, bytes)?;
    fs::rename(&temp, path)
}

/// The settings file, plus the in-memory copy every command reads.
pub struct SettingsStore {
    inner: Mutex<Settings>,
    path: PathBuf,
}

impl SettingsStore {
    /// Load from disk, or start from defaults when there is no file yet (first
    /// run) or the file is unreadable/corrupt.
    ///
    /// A corrupt file is reported and replaced by defaults rather than being
    /// fatal: the app must still start. The one thing that costs is EULA
    /// re-acceptance, which is the safe direction to fail.
    pub fn load(path: PathBuf) -> Self {
        let settings = match fs::read_to_string(&path) {
            Ok(text) => match serde_json::from_str::<Settings>(&text) {
                Ok(mut settings) => {
                    settings.validate();
                    settings
                }
                Err(err) => {
                    eprintln!(
                        "settings: {} is not valid JSON ({err}) — using defaults",
                        path.display()
                    );
                    Settings::default()
                }
            },
            // Not-found is the normal first-run path and not worth a message.
            Err(err) if err.kind() == io::ErrorKind::NotFound => Settings::default(),
            Err(err) => {
                eprintln!(
                    "settings: could not read {} ({err}) — using defaults",
                    path.display()
                );
                Settings::default()
            }
        };
        Self {
            inner: Mutex::new(settings),
            path,
        }
    }

    /// The conventional per-OS config path, e.g. `%APPDATA%\Freally
    /// Teleprompt\settings.json`. Falls back to the current directory only if
    /// the OS has no config dir to offer.
    pub fn default_path() -> PathBuf {
        config_dir()
            .map(|dir| dir.join("settings.json"))
            .unwrap_or_else(|| PathBuf::from("settings.json"))
    }

    fn lock(&self) -> std::sync::MutexGuard<'_, Settings> {
        self.inner
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
    }

    /// A copy of the current settings.
    pub fn get(&self) -> Settings {
        self.lock().clone()
    }

    /// Replace the settings and persist them atomically.
    ///
    /// `accepted_eula_version`, `recent_scripts` and `onboarding_seen` are
    /// deliberately **not** replaceable through here — see the module docs and
    /// the fields' own. All three are records of what happened rather than
    /// preferences, and a Settings dialog opened before any of them changed
    /// carries a stale copy in its draft. Everything else is the user's to change.
    pub fn set(&self, next: Settings) -> io::Result<()> {
        {
            let mut guard = self.lock();
            // Destructured EXHAUSTIVELY — note the absence of `..`, which is
            // the whole point. Adding a field to `Settings` stops compiling
            // right here until someone says which half it belongs to: a
            // preference the user may change, or a record of what happened that
            // this must carry across. Three fields are already in the second
            // group, and the bug that put them there — a stale draft wiping
            // acceptance — has shipped once in this suite. With a `..` the
            // fourth one would join the first group silently, and every
            // existing test would still pass, because they are all per-field.
            let Settings {
                // Records: kept from the CURRENT settings, never from `next`.
                accepted_eula_version,
                recent_scripts,
                onboarding_seen,
                // Preferences: `next`'s values win. Bound to `_` purely so the
                // exhaustiveness check above has teeth.
                language: _,
                theme: _,
                speed: _,
                font_size: _,
                caesura_secs: _,
                countdown_secs: _,
                mirror: _,
                look: _,
                minimize_to_tray: _,
                lan_enabled: _,
                lan_all_interfaces: _,
                lan_port: _,
                autocomplete: _,
                autocomplete_language: _,
                dictation_enabled: _,
                chars_per_beat: _,
                beats_per_bar: _,
                metronome: _,
                skip_words: _,
                bindings: _,
                color_vision: _,
                contrast: _,
                reduce_motion: _,
                text_scale: _,
            } = std::mem::replace(&mut *guard, next);
            guard.accepted_eula_version = accepted_eula_version;
            guard.recent_scripts = recent_scripts;
            guard.onboarding_seen = onboarding_seen;
            guard.validate();
        }
        self.persist()
    }

    /// Move `name` to the front of the recent list (FT-10) and persist.
    ///
    /// The front entry is also "the script that is open", so this runs on every
    /// open, create, and rename — one call, one meaning.
    pub fn touch_recent(&self, name: &str) -> io::Result<()> {
        {
            let mut guard = self.lock();
            guard.recent_scripts.retain(|entry| entry != name);
            guard.recent_scripts.insert(0, name.to_owned());
            guard.recent_scripts.truncate(MAX_RECENTS);
        }
        self.persist()
    }

    /// Drop `name` from the recent list (FT-10) — a script that was deleted or
    /// renamed away. Persists even when nothing matched, which costs one write
    /// and keeps the caller free of "did it change?" bookkeeping.
    pub fn forget_recent(&self, name: &str) -> io::Result<()> {
        self.lock().recent_scripts.retain(|entry| entry != name);
        self.persist()
    }

    /// Record whether the onboarding tour has been shown (FT-50) and persist.
    /// The only writer of `onboarding_seen`. Idempotent.
    ///
    /// Persists on **every** call, including when the value is unchanged —
    /// deliberately, and for the reason `forget_recent` states above. An
    /// "already equal, skip the write" guard compares memory against memory,
    /// which is only a proxy for the disk while every previous write has
    /// succeeded. If one did not (a scanner holding the `.tmp`, a momentarily
    /// full volume), the flag is right in memory and wrong on disk, the caller
    /// has already swallowed the error, and the skip means the next close —
    /// the one that would have repaired it — reports success without touching
    /// the file. The tour then returns on the next launch. One redundant write
    /// per tour close is not worth that.
    pub fn set_onboarding_seen(&self, seen: bool) -> io::Result<()> {
        self.lock().onboarding_seen = seen;
        self.persist()
    }

    /// Record acceptance of `version` and persist. The only writer of
    /// `accepted_eula_version`. Idempotent.
    pub fn accept_eula(&self, version: &str) -> io::Result<()> {
        {
            let mut guard = self.lock();
            guard.accepted_eula_version = Some(version.to_owned());
        }
        self.persist()
    }

    /// Write the current settings to disk atomically: serialise to a sibling
    /// temp file, then rename over the real one. A crash can then leave either
    /// the old file or the new one, never a half-written document.
    fn persist(&self) -> io::Result<()> {
        let text = serde_json::to_string_pretty(&*self.lock())
            .map_err(|err| io::Error::new(io::ErrorKind::InvalidData, err))?;
        atomic_write(&self.path, text.as_bytes())
    }
}

// -- commands -----------------------------------------------------------------

/// The current settings (the UI's initial read; it drafts from this copy).
#[tauri::command]
pub fn settings_get(store: tauri::State<'_, SettingsStore>) -> Settings {
    store.get()
}

/// Apply a settings draft. `accepted_eula_version` in `next` is ignored.
///
/// Persisting is only half the job: the reading preferences must also reach the
/// **live engine**, or the sliders silently edit a file nobody reads. That push
/// happens here rather than in the UI so every surface — preview, projector,
/// LAN mirror — picks it up from one broadcast, and no future panel can forget
/// to fan the calls out itself.
/// Returns the settings **as stored**, which is not always what was sent:
/// `validate` clamps every numeric field and normalises the enum-ish ones. The
/// UI adopts the return value rather than its own draft, so a value Rust
/// rewrote — a port of 80 becoming 7346, a line height of 9 becoming 2.5 — is
/// visible immediately instead of only after a restart. Without this the dialog
/// went on displaying the number the user typed while the app behaved
/// differently, which is the worst way for a clamp to fail.
#[tauri::command]
pub fn settings_set(
    app: tauri::AppHandle,
    store: tauri::State<'_, SettingsStore>,
    next: Settings,
) -> Result<Settings, String> {
    let before = store.get();
    store
        .set(next)
        .map_err(|err| format!("could not save settings: {err}"))?;

    // Read back through the store, so the engine adopts the *validated* values
    // rather than whatever the UI happened to send.
    let applied = store.get();
    crate::teleprompter::apply_settings_change(&app, &before, &applied);
    // The LAN mirror is settings-driven too (on/off, interface, port), and it
    // is reconciled from the same one place for the same reason: a panel that
    // had to remember to restart it would eventually forget.
    crate::lanmirror::apply_settings(&app, &applied);
    // Global hotkeys (FT-M13), for the same reason again: rebinding one in the
    // map has to reach the OS now, not on the next launch.
    crate::shortcuts::apply(&app, &applied);
    // Every window learns of the save: the projector reads its language
    // and text direction from it, and had no other way to (Gemini's review,
    // B-7). The operator window adopts the return value instead.
    {
        use tauri::Emitter;
        let _ = app.emit("settings:changed", &applied);
    }
    Ok(applied)
}

/// Record that the onboarding tour has been shown, or clear it to show it again
/// (FT-50). Its own command rather than a `settings_set` field for the same
/// reason `eula_accept` is: `set` deliberately cannot write this, so a Settings
/// draft taken while the tour was open cannot re-arm it.
#[tauri::command]
pub fn onboarding_set_seen(
    store: tauri::State<'_, SettingsStore>,
    seen: bool,
) -> Result<(), String> {
    store
        .set_onboarding_seen(seen)
        .map_err(|err| format!("could not save settings: {err}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A store backed by a unique temp path, cleaned up by the OS.
    fn temp_store(name: &str) -> SettingsStore {
        let path = std::env::temp_dir()
            .join("freally-teleprompt-tests")
            .join(format!("{name}.json"));
        let _ = fs::remove_file(&path);
        SettingsStore::load(path)
    }

    /// The bug this whole module is shaped around: applying a settings draft
    /// taken BEFORE acceptance must not wipe the acceptance.
    /// Portable mode (2026-12-05): `freally-portable.txt` beside the program keeps
    /// settings and data in `FreallyData\` there (the app leg's scratch profile,
    /// and a copy on a stick); without it, the OS's own folders.
    #[test]
    fn a_portable_marker_keeps_everything_beside_the_program() {
        let dir = std::env::temp_dir()
            .join("freally-teleprompt-tests")
            .join("portable");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        assert_eq!(portable_root_for(&dir), None);
        fs::write(
            dir.join(PORTABLE_MARKER),
            "portable
",
        )
        .unwrap();
        assert_eq!(portable_root_for(&dir), Some(dir.join("FreallyData")));
    }

    /// Settings ▸ Accessibility (2026-12-05): a new file follows the OS, with no
    /// colour remap and the text at 100 %; an older file without the fields reads
    /// the same; anything out of range is corrected, never refused.
    #[test]
    fn accessibility_defaults_follow_the_system_and_bad_values_are_corrected() {
        let fresh = Settings::default();
        assert_eq!(fresh.color_vision, "none");
        assert_eq!(fresh.contrast, "system");
        assert_eq!(fresh.reduce_motion, "system");
        assert_eq!(fresh.text_scale, 1.0);

        let older: Settings = serde_json::from_str("{}").unwrap();
        assert_eq!(older.color_vision, "none");
        assert_eq!(older.text_scale, 1.0);

        let mut odd = Settings {
            color_vision: "sepia".into(),
            contrast: "loud".into(),
            reduce_motion: "maybe".into(),
            text_scale: 7.0,
            ..Settings::default()
        };
        odd.validate();
        assert_eq!(odd.color_vision, "none");
        assert_eq!(odd.contrast, "system");
        assert_eq!(odd.reduce_motion, "system");
        assert_eq!(odd.text_scale, 2.0);

        let mut chosen = Settings {
            color_vision: "red-green".into(),
            contrast: "high".into(),
            reduce_motion: "on".into(),
            text_scale: f32::NAN,
            ..Settings::default()
        };
        chosen.validate();
        assert_eq!(chosen.color_vision, "red-green");
        assert_eq!(chosen.contrast, "high");
        assert_eq!(chosen.reduce_motion, "on");
        assert_eq!(chosen.text_scale, 1.0);
    }

    #[test]
    fn set_preserves_eula_acceptance() {
        let store = temp_store("preserves-eula");
        // A snapshot the UI took before the user accepted.
        let stale = store.get();
        assert_eq!(stale.accepted_eula_version, None);

        store.accept_eula("2026-07-21").unwrap();
        assert_eq!(
            store.get().accepted_eula_version.as_deref(),
            Some("2026-07-21")
        );

        // Applying the stale draft changes preferences but NOT the acceptance.
        let mut next = stale.clone();
        next.theme = "light".to_string();
        store.set(next).unwrap();
        assert_eq!(store.get().theme, "light", "the preference did apply");
        assert_eq!(
            store.get().accepted_eula_version.as_deref(),
            Some("2026-07-21"),
            "saving settings must never wipe EULA acceptance"
        );

        // And it survives a reload from disk, not just in memory.
        let reloaded = SettingsStore::load(store.path.clone());
        assert_eq!(
            reloaded.get().accepted_eula_version.as_deref(),
            Some("2026-07-21"),
            "acceptance persisted across a restart"
        );
    }

    /// Even an explicit attempt to write the field through `set` is refused.
    #[test]
    fn set_cannot_forge_eula_acceptance() {
        let store = temp_store("cannot-forge");
        let mut next = store.get();
        next.accepted_eula_version = Some("forged".to_string());
        store.set(next).unwrap();
        assert_eq!(
            store.get().accepted_eula_version,
            None,
            "set() is not a path to accepting the EULA"
        );
    }

    /// The recent list is the second field with the EULA's shape: a record of
    /// what happened, carried in every Settings draft, and therefore trivially
    /// clobbered by an Apply from a dialog that was opened before the last
    /// script was touched. Same rule, same test.
    #[test]
    fn set_preserves_the_recent_scripts() {
        let store = temp_store("preserves-recents");
        let stale = store.get(); // a draft taken before any script was opened
        assert!(stale.recent_scripts.is_empty());

        store.touch_recent("Take 1").unwrap();
        store.touch_recent("Take 2").unwrap();
        assert_eq!(store.get().recent_scripts, vec!["Take 2", "Take 1"]);

        let mut next = stale.clone();
        next.theme = "light".to_string();
        // An outright attempt to write the field is refused too, not merely
        // ignored when absent.
        next.recent_scripts = vec!["forged".to_string()];
        store.set(next).unwrap();
        assert_eq!(store.get().theme, "light", "the preference did apply");
        assert_eq!(
            store.get().recent_scripts,
            vec!["Take 2", "Take 1"],
            "saving settings must never rewrite the recent list"
        );
    }

    /// Touching an existing entry moves it to the front rather than duplicating
    /// it, and the list is capped — a year of takes must not grow without end.
    #[test]
    fn recents_deduplicate_and_cap() {
        let store = temp_store("recents-cap");
        for i in 0..(MAX_RECENTS + 5) {
            store.touch_recent(&format!("script {i}")).unwrap();
        }
        let recents = store.get().recent_scripts;
        assert_eq!(recents.len(), MAX_RECENTS);
        assert_eq!(recents[0], format!("script {}", MAX_RECENTS + 4));

        store.touch_recent("script 12").unwrap();
        let recents = store.get().recent_scripts;
        assert_eq!(recents[0], "script 12");
        assert_eq!(
            recents.iter().filter(|n| *n == "script 12").count(),
            1,
            "re-opening a script moves it, it does not duplicate it"
        );

        store.forget_recent("script 12").unwrap();
        assert!(!store
            .get()
            .recent_scripts
            .contains(&"script 12".to_string()));
    }

    /// The recent list is read back off disk, so a hand-edited file is one more
    /// place a path could try to enter the script library.
    #[test]
    fn validate_drops_recent_entries_that_are_not_script_names() {
        let mut s = Settings {
            recent_scripts: vec![
                "fine".to_string(),
                "../../etc/passwd".to_string(),
                "C:\\Windows\\System32".to_string(),
                "also fine".to_string(),
            ],
            ..Settings::default()
        };
        s.validate();
        assert_eq!(s.recent_scripts, vec!["fine", "also fine"]);
    }

    /// The third field with the EULA's shape (FT-50). The draft a Settings
    /// dialog opened *during* the tour carries `onboarding_seen: false`, so
    /// without this the very first Apply would re-arm the tour for next launch.
    #[test]
    fn set_preserves_the_onboarding_flag() {
        let store = temp_store("preserves-onboarding");
        let stale = store.get(); // a draft taken while the tour was still open
        assert!(!stale.onboarding_seen);

        store.set_onboarding_seen(true).unwrap();
        assert!(store.get().onboarding_seen);

        let mut next = stale.clone();
        next.theme = "light".to_string();
        store.set(next).unwrap();
        assert_eq!(store.get().theme, "light", "the preference did apply");
        assert!(
            store.get().onboarding_seen,
            "saving settings must never re-arm the onboarding tour"
        );

        // And it survives a reload, not just the in-memory copy.
        let reloaded = SettingsStore::load(store.path.clone());
        assert!(reloaded.get().onboarding_seen);

        // Replaying the tour goes through the one writer, and that DOES stick.
        store.set_onboarding_seen(false).unwrap();
        assert!(!store.get().onboarding_seen);
    }

    /// `"system"` (FT-50) is a real setting, not a typo to be corrected away;
    /// the default deliberately stays `"dark"`.
    #[test]
    fn validate_accepts_the_system_theme() {
        assert_eq!(Settings::default().theme, "dark");
        for theme in THEMES {
            let mut s = Settings {
                theme: theme.to_string(),
                ..Settings::default()
            };
            s.validate();
            assert_eq!(s.theme, theme, "{theme} is a shipped theme");
        }
    }

    #[test]
    fn validate_clamps_out_of_range_values() {
        let mut s = Settings {
            speed: 9_000.0,
            font_size: 1.0,
            caesura_secs: 99.0,
            countdown_secs: -5.0,
            theme: "chartreuse".to_string(),
            language: "  ".to_string(),
            ..Settings::default()
        };
        s.validate();
        assert_eq!(s.speed, MAX_SPEED);
        assert_eq!(s.font_size, MIN_FONT);
        assert_eq!(s.caesura_secs, CAESURA_MAX);
        assert_eq!(s.countdown_secs, 0.0);
        assert_eq!(s.theme, "dark", "an unknown theme falls back");
        assert_eq!(s.language, AUTO_LANGUAGE, "a blank tag falls back to auto");
    }

    /// `f32::clamp` propagates NaN, which would serialise as `null` and then
    /// fail to parse on the next launch. A non-finite value carries no usable
    /// intent, so every one of them falls back to that field's default rather
    /// than being clamped to an end of the range.
    #[test]
    fn validate_replaces_non_finite_values() {
        let mut s = Settings {
            speed: f32::NAN,
            font_size: f32::INFINITY,
            caesura_secs: f32::NEG_INFINITY,
            ..Settings::default()
        };
        s.validate();
        assert_eq!(s.speed, default_speed());
        assert_eq!(s.font_size, default_font_size());
        assert_eq!(s.caesura_secs, default_caesura_secs());
        // The whole point: the result must survive a JSON round-trip. A NaN
        // would serialise as `null` and then fail to parse back into f32.
        // (`acceptedEulaVersion` is legitimately null here — it's an Option.)
        let text = serde_json::to_string(&s).unwrap();
        for field in ["speed", "fontSize", "caesuraSecs", "countdownSecs"] {
            assert!(
                !text.contains(&format!("\"{field}\":null")),
                "{field} serialised as null: {text}"
            );
        }
        assert_eq!(serde_json::from_str::<Settings>(&text).unwrap(), s);
    }

    /// The Phase A tempo settings (FT-N02 / FT-N03 / FT-N04).
    ///
    /// `chars_per_beat` is the one that matters: the UI derives the settable
    /// BPM range from it (`bpmRange` in `speed.ts`), and that derivation is
    /// only safe over a bounded value. An unbounded one — from a hand-edited
    /// file, or a UI a version ahead — collapses the range to nothing and
    /// leaves BPM mode with no number it will accept.
    #[test]
    fn validate_clamps_the_tempo_settings() {
        let mut s = Settings {
            chars_per_beat: 9_000.0,
            beats_per_bar: 200,
            ..Settings::default()
        };
        s.validate();
        assert_eq!(s.chars_per_beat, CHARS_PER_BEAT_MAX);
        assert_eq!(s.beats_per_bar, BEATS_PER_BAR_MAX);

        let mut s = Settings {
            chars_per_beat: 0.0,
            beats_per_bar: 0,
            ..Settings::default()
        };
        s.validate();
        assert_eq!(s.chars_per_beat, CHARS_PER_BEAT_MIN);
        assert_eq!(s.beats_per_bar, BEATS_PER_BAR_MIN);

        // Same NaN rule as every other f32 here: no usable intent, so the
        // default, never an end of the range.
        let mut s = Settings {
            chars_per_beat: f32::NAN,
            ..Settings::default()
        };
        s.validate();
        assert_eq!(s.chars_per_beat, DEFAULT_CHARS_PER_BEAT);
    }

    /// A settings file written before Phase A must still load, and must come
    /// back with the tempo defaults rather than failing to parse. Every field
    /// carries `#[serde(default)]` for exactly this, and this is the test that
    /// proves the newest three do.
    #[test]
    fn settings_from_before_phase_a_still_load() {
        let older = r#"{"language":"en","theme":"dark","speed":14.0}"#;
        let s: Settings = serde_json::from_str(older).unwrap();
        assert_eq!(s.speed, 14.0);
        assert_eq!(s.chars_per_beat, DEFAULT_CHARS_PER_BEAT);
        assert_eq!(s.beats_per_bar, default_beats_per_bar());
        assert!(!s.metronome, "the click stays off for an existing install");
    }

    /// Dictation is off by default — it opens a microphone, so it is opt-in.
    #[test]
    fn dictation_is_off_by_default() {
        assert!(!Settings::default().dictation_enabled);
    }

    /// A settings file from an older build is missing newer keys; it must load
    /// with those keys defaulted rather than failing to parse.
    #[test]
    fn partial_file_loads_with_defaults() {
        let parsed: Settings = serde_json::from_str(r#"{"theme":"light"}"#).unwrap();
        assert_eq!(parsed.theme, "light");
        assert_eq!(parsed.speed, default_speed());
        assert_eq!(parsed.language, default_language());
    }

    /// A corrupt file must not stop the app from starting.
    #[test]
    fn corrupt_file_falls_back_to_defaults() {
        let path = std::env::temp_dir()
            .join("freally-teleprompt-tests")
            .join("corrupt.json");
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(&path, "{ this is not json").unwrap();
        let store = SettingsStore::load(path);
        assert_eq!(store.get(), Settings::default());
    }

    #[test]
    fn round_trips_through_disk() {
        let store = temp_store("round-trip");
        let mut next = store.get();
        next.speed = 20.0;
        next.font_size = 64.0;
        next.mirror = true;
        next.language = "ja".to_string();
        store.set(next.clone()).unwrap();

        let reloaded = SettingsStore::load(store.path.clone());
        assert_eq!(reloaded.get(), next);
    }

    /// A binding is a **preference**: unlike the three records above, an Apply
    /// is exactly how the shortcut map saves one, so `set` must let it through.
    #[test]
    fn set_applies_bindings_and_they_survive_a_reload() {
        let store = temp_store("bindings-round-trip");
        let mut next = store.get();
        next.bindings.insert(
            "playPause".to_owned(),
            Binding {
                window: Some("Space".to_owned()),
                global: Some("F13".to_owned()),
            },
        );
        store.set(next).unwrap();

        let reloaded = SettingsStore::load(store.path.clone()).get();
        let saved = reloaded
            .bindings
            .get("playPause")
            .expect("kept the binding");
        assert_eq!(saved.window.as_deref(), Some("Space"));
        assert_eq!(saved.global.as_deref(), Some("F13"));
    }

    /// The table is handed to the OS to register, so a hand-edited file is
    /// bounded on both axes. An over-long accelerator is **dropped, not
    /// truncated**: half an accelerator is a different legal-looking one, which
    /// would quietly register some other key.
    #[test]
    fn validate_bounds_the_binding_table() {
        let mut settings = Settings::default();
        settings.bindings.insert(
            "playPause".to_owned(),
            Binding {
                window: Some("A".repeat(MAX_ACCELERATOR_CHARS + 1)),
                global: Some("   ".to_owned()),
            },
        );
        for index in 0..MAX_BINDINGS + 10 {
            settings.bindings.insert(
                format!("filler{index:03}"),
                Binding {
                    window: Some("F13".to_owned()),
                    global: None,
                },
            );
        }
        settings.validate();

        let play_pause = settings.bindings.get("playPause").expect("entry is kept");
        assert_eq!(
            play_pause.window, None,
            "an over-long accelerator is dropped, not truncated"
        );
        assert_eq!(play_pause.global, None, "a blank accelerator is dropped");
        assert!(settings.bindings.len() <= MAX_BINDINGS);
    }

    /// ⚠️ The regression behind "clearing a shortcut does not stick".
    ///
    /// `resolveBindings` in the UI falls back to the shipped default only where
    /// a command is **absent**, so a both-null entry is the ONLY way to say
    /// "the operator cleared this". Dropping it here put the default back.
    #[test]
    fn validate_keeps_a_deliberately_cleared_binding() {
        let mut settings = Settings::default();
        settings
            .bindings
            .insert("playPause".to_owned(), Binding::default());
        settings.validate();
        assert!(
            settings.bindings.contains_key("playPause"),
            "a cleared binding must survive, or the UI reinstates the default"
        );
    }
}
