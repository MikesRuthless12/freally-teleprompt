/**
 * The DTOs the Rust side serialises. Each mirrors a `#[derive(Serialize)]`
 * struct with `#[serde(rename_all = "camelCase")]`, so the field names here are
 * the camelCase ones that actually cross the IPC boundary.
 */

/** The reading typefaces the operator may pick (mirror of Rust `FONT_FAMILIES`).
 * Rust validates membership; `lib/fonts.ts` maps each id to a CSS stack. */
export type FontFamilyId = "system" | "sans" | "serif" | "mono" | "rounded" | "slab";

/** Mirror of `teleprompter::Look` — the reading appearance every surface shares. */
export type Look = {
  fontFamily: FontFamilyId;
  fontWeight: number;
  /** `#rrggbb` — the colour of script text that has not been read yet. */
  textColor: string;
  /** Horizontal margin per side, as a percentage of the stage width. */
  marginPct: number;
  lineHeight: number;
  /** Reading-guide position, as a percentage down the reading surface. */
  guidePct: number;
};

/**
 * What the operator picked (FT-50). `"system"` follows the OS's
 * `prefers-color-scheme` and repaints when it changes; the other two pin it.
 * Mirror of Rust's `THEMES`.
 */
export type ThemeSetting = "system" | "dark" | "light";

/**
 * What actually gets stamped onto `<html data-theme>`. Deliberately narrower
 * than `ThemeSetting`: the CSS knows two palettes, so `"system"` is resolved
 * before it ever reaches the document.
 */
export type ResolvedTheme = "dark" | "light";

/**
 * Mirror of `settings::Binding` — one command's two bindings (FT-M04/M13/M16).
 *
 * Both are Tauri accelerator strings and both may be `null`, which is how the
 * shortcut map records "unbound". `lib/bindings.ts` owns the format and the
 * validation; this is only the wire shape.
 */
export type StoredBinding = {
  window: string | null;
  global: string | null;
};

/**
 * Mirror of `shortcuts::HotkeyStatus` — what the OS actually accepted (FT-M13).
 *
 * A registration can be refused: another application may already own the key,
 * and Wayland restricts global hotkeys outright. The map shows `failed` against
 * the row it belongs to, because a hotkey that silently did not register is
 * found out on a shoot.
 */
export type HotkeyStatus = {
  /** Command id → why the OS refused it. Only the failures are reported: a
   * list of what succeeded would restate the settings, and nothing reads it. */
  failed: Record<string, string>;
  /** A Wayland session, where refusal is expected rather than exceptional. */
  wayland: boolean;
};

/** Mirror of `settings::Settings`. */
export type Settings = {
  /** BCP-47 tag, or `"auto"` to follow the OS. */
  language: string;
  theme: ThemeSetting;
  /** Scroll speed in visible characters per second. */
  speed: number;
  /** Reading font size in px. */
  fontSize: number;
  /** The default pause (seconds) a bare ` -- ` caesura uses. */
  caesuraSecs: number;
  /** Start-countdown pre-roll (seconds) before scrolling; 0 = off. */
  countdownSecs: number;
  /** Mirror the projector horizontally (beam-splitter glass). */
  mirror: boolean;
  /** Reading appearance (FT-15). */
  look: Look;
  /** Minimise to the system tray instead of the taskbar. Off by default; while
   * it is off no tray icon exists at all. */
  minimizeToTray: boolean;
  /** Serve the read-only LAN mirror (FT-12). Off by default. */
  lanEnabled: boolean;
  /** Bind the mirror to every interface instead of loopback only. */
  lanAllInterfaces: boolean;
  lanPort: number;
  /** Offer ghost-text autocomplete while editing (FT-20/FT-21). On by default —
   * it is a lookup against bundled tables, never a network call. */
  autocomplete: boolean;
  /** Which language's table the editor completes against: a BCP-47 tag, or
   * `"auto"` to follow the UI language. Deliberately separate from `language`;
   * operators often run the app in one language and write in another. */
  autocompleteLanguage: string;
  /** Dictation (FT-33): speak, and the words are written into the script. Off by
   * default; only usable when the Vosk model is present (see `speechCapability`),
   * and the mic opens only while recording. A normal preference — unlike
   * `recentScripts`, the Settings draft MUST round-trip it, or an Apply resets it. */
  dictationEnabled: boolean;
  /**
   * How many characters this performer gets through in one beat (FT-N02) — the
   * one number the chars/sec ↔ BPM conversion needs, measured by the tap-tempo
   * pane rather than assumed. See `lib/speed.ts`.
   */
  charsPerBeat: number;
  /** Beats in a bar (FT-N04): the bar/beat counter and the seek bar's bar
   * lines. 4 = 4/4. */
  beatsPerBar: number;
  /** Click at the current BPM while the scroll runs (FT-N03). Off by default;
   * synthesised in the webview, so nothing is bundled or fetched. */
  metronome: boolean;
  /** Words that mark text as read-but-not-performed (FT-M02) — "Chorus",
   * "Verse", "Bridge". Where they match, the scroll costs no time, so a lyric
   * still lands on the bar it was written for. Empty by default. */
  skipWords: string[];
  /**
   * What each command is bound to (FT-M04/M13/M16), by command id.
   *
   * **Sparse**: only the commands the operator has changed appear, and
   * `lib/bindings.ts` lays them over the shipped defaults. `{}` therefore means
   * "the defaults", not "nothing is bound" — which is what lets a later release
   * add a command without rewriting everybody's settings file.
   */
  bindings: Record<string, StoredBinding>;
  /**
   * Recently-opened scripts (FT-10), most recent first; `[0]` is the script
   * currently open. Read-only from the UI's point of view for the same reason
   * as `acceptedEulaVersion` — Rust's `settings_set` preserves it, so a stale
   * draft cannot rewrite the library's history.
   */
  recentScripts: string[];
  /**
   * The EULA version the user accepted, if any. Read-only from the UI's point
   * of view: Rust's `settings_set` ignores whatever is sent here, so a stale
   * draft can never wipe acceptance. `eulaAccept()` is the only way to set it.
   */
  acceptedEulaVersion: string | null;
  /**
   * Whether the first-run onboarding tour has been shown (FT-50). Read-only
   * from the UI's point of view, for the same reason as `acceptedEulaVersion`:
   * a Settings draft taken while the tour was still open carries `false`, and
   * Rust's `settings_set` ignores it. `onboardingSetSeen()` is the only writer.
   */
  onboardingSeen: boolean;
  /** Settings ▸ Accessibility (2026-12-05): the UI kit's ids (`ui-kit/a11y.js`). */
  colorVision: "none" | "red-green" | "blue-yellow" | "mono";
  /** `system` follows the OS's increased-contrast setting. */
  contrast: "system" | "normal" | "high";
  /** `system` follows the OS's reduced-motion setting; `on` reduces. */
  reduceMotion: "system" | "on" | "off";
  /** The whole interface's size, 1 to 2 (100 % to 200 %). */
  textScale: number;
};

/** Mirror of `eula::EulaStatus`. */
export type EulaStatus = {
  version: string;
  /** The full agreement text (markdown). */
  text: string;
  /** Whether the user has already accepted this exact version. */
  accepted: boolean;
};

/** Mirror of `teleprompter::TeleprompterDto` — the shared scroll snapshot. */
export type TeleprompterState = {
  script: string;
  speed: number;
  fontSize: number;
  /** The shared reading appearance (FT-15). */
  look: Look;
  mirror: boolean;
  /** Current scroll offset in visible characters. */
  offset: number;
  playing: boolean;
  caesuraSecs: number;
  countdownSecs: number;
  /** Seconds remaining in the current start countdown (0 when not counting). */
  countdownRemaining: number;
  /**
   * Words that mark text as read-but-not-performed (FT-M02).
   *
   * On the snapshot rather than read from settings by each surface: the
   * projector is a separate window with its own settings read, and a surface
   * computing its timing regions from a stale keyword list would scroll a
   * different script from the one the operator is watching.
   */
  skipWords: string[];
  /**
   * What each command is bound to (FT-M04/M13/M16), by command id.
   *
   * Here for the same reason `skipWords` is: the projector never reads
   * settings, so a rebind would otherwise reach the operator's preview and
   * leave the talent's window answering the old key.
   */
  bindings: Record<string, StoredBinding>;
};

/** Mirror of `bugreport::BugReport` — one target's report, built by Rust. */
export type BugReport = {
  /**
   * The report as plain text: exactly what the dialog shows and what "Copy
   * report" copies. The GitHub URL carries the same content as Markdown.
   */
  text: string;
  /**
   * The pre-filled URL that opens the report, already bounded for its target.
   * Opening it only fills a window in — the user still has to press send.
   */
  url: string;
};

/** Where a report is submitted. Each opens a pre-filled window, never sends. */
export type BugReportTarget = "github" | "gmail" | "email";

/** The actions `teleprompter_control` accepts. */
export type TeleprompterAction =
  | "play"
  | "pause"
  /** Halt AND rewind to the top — what a Stop button means. Distinct from
   * `pause`, which freezes in place. */
  | "stop"
  | "toggle"
  | "faster"
  | "slower"
  | "setSpeed"
  | "stepBack"
  | "stepForward"
  | "seek"
  | "top";

/** Mirror of `speech::SpeechCapabilityDto` — whether dictation can run. */
export type SpeechCapability = {
  /** Usable right now: the Vosk engine is built in AND its model is installed. */
  available: boolean;
  /** The engine name (`"vosk"`, or `"none"` when not built in). */
  engine: string;
  /** A human-readable reason, shown when unavailable. */
  detail: string;
};

/** Mirror of `scripts::ScriptInfo` — one entry in the library (FT-10). */
export type ScriptInfo = {
  name: string;
  /** Size on disk in bytes (a file listing, not a character count). */
  bytes: number;
  /** Last-modified time in ms since the Unix epoch, or 0 if unknown. */
  modifiedMs: number;
};

/** Mirror of `import::Dropped` — one thing a source document had and the
 * prompter text does not (FT-M01). `kind` is a machine key the UI localises,
 * never a sentence: a message built in Rust would be English in all 18. */
export type Dropped = {
  /** `encoding` · `images` · `footnotes` · `comments` · `headersFooters` ·
   * `linkTargets` · `objects`. */
  kind: string;
  count: number;
};

/** Mirror of `import::ImportReport` — what an import cost. */
export type ImportReport = {
  /** `txt` · `markdown` · `docx` · `rtf` · `pdf` — also a machine key. */
  format: string;
  /** Visible characters (newlines excluded), so it matches the editor's own
   * statistics rather than being a second way of counting. */
  chars: number;
  paragraphs: number;
  dropped: Dropped[];
  /** Whether the text was cut at the engine's own 200,000-character limit. */
  truncated: boolean;
  /**
   * Whether this format's contents could be **itemised** at all.
   *
   * ⚠️ False for PDF. An empty `dropped` then means "we could not tell", NOT
   * "nothing was left behind" — a PDF has no structure a text extractor can
   * enumerate. Showing the reassuring line for a PDF was telling the operator
   * something untrue about the format most likely to be carrying figures.
   */
  itemised: boolean;
};

/** Mirror of `import::ImportResult` (FT-M01). */
export type ImportResult = {
  text: string;
  report: ImportReport;
  /** A name taken from the file's own stem, already legal as a script name —
   * or empty when nothing usable was left of it. */
  suggestedName: string;
};

/** Mirror of `projector::DisplayInfo` — one connected monitor (FT-12). */
export type DisplayInfo = {
  index: number;
  name: string;
  width: number;
  height: number;
  primary: boolean;
};

/** Mirror of `lanmirror::MirrorStatus` — what the LAN mirror is doing (FT-12). */
export type MirrorStatus = {
  running: boolean;
  /** The full URL to open (session key included), or null while it is off. */
  url: string | null;
  /** Why it is not running, when the user asked for it to be. */
  error: string | null;
};
