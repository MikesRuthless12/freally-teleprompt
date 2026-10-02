import { invoke } from "@tauri-apps/api/core";

import type {
  DisplayInfo,
  EulaStatus,
  HotkeyStatus,
  ImportResult,
  MirrorStatus,
  PendingCrash,
  ScriptInfo,
  Settings,
  SpeechCapability,
  TeleprompterAction,
  TeleprompterState,
} from "./types";

/**
 * Every Tauri command the UI calls, in one typed place — so a renamed command
 * is one compile error here instead of a runtime failure in whichever panel
 * happened to call it.
 *
 * The Playwright gallery stubs `window.__TAURI_INTERNALS__.invoke`, which is
 * what `invoke` calls underneath, so these all work unchanged in the visual
 * smoke without a mock layer of their own.
 */

export const settingsGet = (): Promise<Settings> => invoke("settings_get");

/**
 * Apply a settings draft, and resolve with the settings **as stored**.
 *
 * Not the same object: Rust clamps every numeric field and preserves
 * `acceptedEulaVersion` and `recentScripts` regardless of what was sent. Adopt
 * the RESULT, never the draft — otherwise a value the backend rewrote goes on
 * being displayed as the one that was typed.
 */
export const settingsSet = (next: Settings): Promise<Settings> => invoke("settings_set", { next });

/**
 * Record that the onboarding tour has been shown, or clear it to arm it again
 * (FT-50). Its own command rather than a `settingsSet` field: Rust deliberately
 * preserves `onboardingSeen` across `settingsSet`, so a Settings draft taken
 * while the tour was open cannot re-arm it.
 */
export const onboardingSetSeen = (seen: boolean): Promise<void> =>
  invoke("onboarding_set_seen", { seen });

/**
 * Which global hotkeys the OS actually accepted (FT-M13).
 *
 * Read after every Apply, because that is when registration is retried: a key
 * another application owns — or any key at all under Wayland — is refused, and
 * the map has to say so rather than show a binding that does nothing.
 */
export const shortcutsStatus = (): Promise<HotkeyStatus> => invoke("shortcuts_status");

export const eulaStatus = (): Promise<EulaStatus> => invoke("eula_status");

export const eulaAccept = (): Promise<void> => invoke("eula_accept");

export const teleprompterGet = (): Promise<TeleprompterState> => invoke("teleprompter_get");

export const teleprompterSetScript = (text: string): Promise<void> =>
  invoke("teleprompter_set_script", { text });

export const teleprompterSetSpeed = (speed: number): Promise<void> =>
  invoke("teleprompter_set_speed", { speed });

export const teleprompterSetFont = (size: number): Promise<void> =>
  invoke("teleprompter_set_font", { size });

export const teleprompterSetMirror = (mirror: boolean): Promise<void> =>
  invoke("teleprompter_set_mirror", { mirror });

export const teleprompterSetCaesura = (secs: number): Promise<void> =>
  invoke("teleprompter_set_caesura", { secs });

export const teleprompterSetCountdown = (secs: number): Promise<void> =>
  invoke("teleprompter_set_countdown", { secs });

export const teleprompterControl = (action: TeleprompterAction, value?: number): Promise<void> =>
  invoke("teleprompter_control", { action, value });

// -- the script library (FT-10) ----------------------------------------------

export const scriptsList = (): Promise<ScriptInfo[]> => invoke("scripts_list");

/**
 * Open a script: Rust reads it, loads it into the shared engine, and marks it
 * as current — one command, because those three have to happen together.
 *
 * The text is not returned: it arrives through the engine broadcast every other
 * surface already listens to, so returning it would ship the whole script across
 * the boundary twice.
 */
export const scriptsOpen = (name: string): Promise<void> => invoke("scripts_open", { name });

/** Autosave: write the editor's text into the named script file. */
export const scriptsSave = (name: string, text: string): Promise<void> =>
  invoke("scripts_save", { name, text });

export const scriptsCreate = (name: string): Promise<void> => invoke("scripts_create", { name });

export const scriptsRename = (from: string, to: string): Promise<void> =>
  invoke("scripts_rename", { from, to });

export const scriptsDelete = (name: string): Promise<void> => invoke("scripts_delete", { name });

// -- document import (FT-M01) -------------------------------------------------

/**
 * Convert a `.docx` / `.rtf` / `.pdf` / `.txt` / Markdown file to prompter text.
 *
 * Saves nothing: it hands back the text and a report of what was dropped, and
 * the dialog decides whether that becomes a script. Rust runs the parse in a
 * **child process** — see `import.rs` for why that is not optional — so a
 * malformed document is a rejected import rather than a dead app.
 */
export const importDocument = (path: string): Promise<ImportResult> =>
  invoke("import_document", { path });

// -- the projector + LAN mirror (FT-12) --------------------------------------

export const listDisplays = (): Promise<DisplayInfo[]> => invoke("list_displays");

/** Open (or focus) the projector window. `display` indexes `listDisplays()`;
 * `fill` covers that monitor edge to edge. */
export const projectorOpen = (
  title: string,
  display: number | null,
  fill: boolean,
): Promise<void> => invoke("projector_open", { title, display, fill });

export const lanMirrorStatus = (): Promise<MirrorStatus> => invoke("lan_mirror_status");

/**
 * Open the mirror in this machine's browser. Takes no argument on purpose —
 * Rust rebuilds the URL from the running listener, so `openUrl`'s
 * https/mailto allowlist (which exists to distrust URLs from the webview) does
 * not need widening to plain `http:`.
 */
export const lanMirrorOpen = (): Promise<void> => invoke("lan_mirror_open");

// -- the system tray + window -------------------------------------------------

/**
 * Create or destroy the tray icon to match `minimizeToTray`.
 *
 * The menu labels are passed in because Rust has no Fluent catalogs — the 18
 * locales live here. That also means the menu re-localises when the language
 * changes, which a Rust-side copy never would.
 */
export const traySync = (showLabel: string, quitLabel: string): Promise<void> =>
  invoke("tray_sync", { showLabel, quitLabel });

/**
 * Minimise the main window — to the tray if the user asked for that, otherwise
 * to the taskbar. Rust decides, because Rust owns the setting.
 */
export const windowMinimize = (): Promise<void> => invoke("window_minimize");

// -- read-aloud (FT-16) ------------------------------------------------------

/**
 * The Linux speech fallback. Windows and macOS speak through the WebView's own
 * `speechSynthesis`; this rejects everywhere but Linux on purpose, so a caller
 * that reached it by mistake falls back rather than going silently quiet.
 */
export const ttsSpeakNative = (text: string, rate: number): Promise<void> =>
  invoke("tts_speak", { text, rate });

export const ttsStopNative = (): Promise<void> => invoke("tts_stop");

// -- dictation (FT-33) --------------------------------------------------------

/** Whether dictation can run: the Vosk engine must be built in AND its model
 * installed. The UI hides the record button and shows `detail` otherwise. */
export const speechCapability = (): Promise<SpeechCapability> => invoke("speech_capability");

/**
 * Open the microphone and start writing what is said into the script. Rejects
 * with the capability reason when the model is unavailable.
 */
export const dictationStart = (): Promise<void> => invoke("dictation_start");

/** Stop dictating and release the microphone. */
export const dictationStop = (): Promise<void> => invoke("dictation_stop");

// -- the problem report (owner, 2026-10-01; `report.rs`) ----------------------
//
// The UI holds an id, never the facts: Rust kept where each of its own failures
// was made, and signs that. Nothing is sent from here or from Rust — opening a
// report asks the OS to open the product's report page, where the operator
// decides. See `lib/report.ts` for the never-rejecting wrappers the UI uses.

/**
 * The id of the app's own failure the UI is showing as `message`, or `null`
 * — a refusal of what the operator asked, a build without a report key, or an
 * agreement not yet accepted.
 */
export const reportFind = (message: string): Promise<number | null> =>
  invoke("report_find", { message });

/** Open the signed report page for the failure kept under `report`, in `lang`. */
export const reportOpen = (report: number, lang: string): Promise<void> =>
  invoke("report_open", { report, lang });

/** The crash kept from the last run, if this build can report it. */
export const reportPending = (): Promise<PendingCrash | null> => invoke("report_pending");

/**
 * Report the kept crash (`send`) — or only forget it. Rejects, keeping the
 * crash to try again, when the report page could not be opened.
 */
export const reportCrash = (send: boolean, lang: string): Promise<void> =>
  invoke("report_crash", { send, lang });

/**
 * Hand an `https:` link to the OS default handler. Rust allowlists `https:`
 * and refuses control characters; the webview never opens a link by itself.
 */
export const openUrl = (url: string): Promise<void> => invoke("open_url", { url });
