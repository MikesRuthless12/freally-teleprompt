import { expect, type Page } from "@playwright/test";

/**
 * The mocked Tauri IPC bridge for the visual gallery (SR-2).
 *
 * The gallery loads the REAL built UI in Chromium, where there is no Tauri host,
 * so `window.__TAURI_INTERNALS__.invoke` — the single function every
 * `@tauri-apps/api` call funnels through — is stubbed before any app code runs.
 * That keeps the mock at one seam: panels, `api/commands.ts`, and the event
 * bridge all work unchanged.
 *
 * The stub also RECORDS every call on `window.__ipcCalls`, so a spec can assert
 * what the UI actually asked the backend to do. That is what makes it possible
 * to test the script library and the projector without a Rust process: the
 * feature under test is the UI's half of the contract, and the Rust half has its
 * own tests in `src-tauri`.
 */

export type MockState = {
  /** Set false to render the first-run EULA gate instead of the app shell. */
  eulaAccepted?: boolean;
  /**
   * Serve an agreement long enough to actually overflow its scroll box.
   * The short sample lets the gate enable **I Agree** immediately (it measures
   * "nothing to scroll"), which is a real behaviour — but it also meant the
   * scroll-to-accept requirement had no coverage at all: deleting the
   * `disabled` prop entirely kept every test green.
   */
  longEula?: boolean;
  /** The script the prompter shows. */
  script?: string;
  playing?: boolean;
  offset?: number;
  theme?: "system" | "dark" | "light";
  /**
   * Whether the onboarding tour has already been shown (FT-50).
   *
   * Defaults to **true** — i.e. the app as a returning user sees it. A mock
   * that defaulted to a first run would drop the tour over every other spec's
   * screenshot, and each of them would have to dismiss a dialog it is not
   * testing. Set it to `false` in the specs that are actually about the tour.
   */
  onboardingSeen?: boolean;
  /**
   * The crash Rust kept from the last run (`report_pending`), or undefined for
   * a clean one — what a build WITH a report key answers after a crash.
   */
  pendingCrash?: { message: string; location: string; time: number };
  /**
   * The error words Rust made faults of (owner, 2026-10-01): `report_find`
   * answers each with an id, 1-based in this order, and every other message
   * with null — a refusal. Empty by default, exactly as every development and
   * CI build is: no report key, so nothing is offered.
   */
  reportable?: string[];
  /** The locale the app boots in (`settings.language`); defaults to English. */
  language?: string;
  /** The reading appearance the engine reports (FT-15). */
  look?: Partial<Look>;
  /** Ghost-text autocomplete (FT-20); on by default, as the app ships. */
  autocomplete?: boolean;
  /** Which table the editor completes against (FT-20); `"auto"` follows the UI
   * language. Set it explicitly to test a script written in another language. */
  autocompleteLanguage?: string;
  /** The library listing `scripts_list` returns (FT-10). Also what
   * `scripts_create` refuses to overwrite — see its case below. */
  scripts?: { name: string; bytes: number; modifiedMs: number }[];
  /** The path the file chooser hands back (FT-M01). Undefined means the
   * operator cancelled, which is what every platform reports as null. */
  importPick?: string;
  /** What `import_document` resolves with. Absent means it REJECTS, which is
   * how a spec reaches the failed-import path. */
  importResult?: {
    text: string;
    suggestedName: string;
    report: {
      format: string;
      chars: number;
      paragraphs: number;
      dropped: { kind: string; count: number }[];
      truncated: boolean;
      /** False for PDF — an empty `dropped` then means "could not tell". */
      itemised: boolean;
    };
  };
  /** How long `import_document` takes to resolve, in ms. Lets a spec reproduce
   * a slow import finishing after the dialog moved on. */
  importDelayMs?: number;
  /** Make `scripts_save` reject, so the import's rollback path can be tested. */
  saveFails?: boolean;
  /** Make `scripts_open` reject. The rollback must NOT fire here — the bytes
   * are already safely on disk. */
  openFails?: boolean;
  /** Make `settings_set` reject — a read-only or full settings volume. */
  settingsSaveFails?: boolean;
  /** Which script is open (`recentScripts[0]`). */
  currentScript?: string;
  /** The displays `list_displays` returns (FT-12). */
  displays?: { index: number; name: string; width: number; height: number; primary: boolean }[];
  /** The LAN mirror's reported state (FT-12). */
  mirror?: { running: boolean; url: string | null; error: string | null };
  /** Dictation on/off (FT-33); off by default, as the app ships. */
  dictationEnabled?: boolean;
  /** The performer's chars-per-beat calibration (FT-N02); the shipped default
   * unless a spec is specifically about calibration. */
  charsPerBeat?: number;
  /** Beats in a bar (FT-N04). */
  beatsPerBar?: number;
  /** The metronome click (FT-N03); off by default, as the app ships. */
  metronome?: boolean;
  /** Words that mark text as read-but-not-performed (FT-M02); none by default. */
  skipWords?: string[];
  /** Stored command bindings (FT-M04/M13/M16). Empty means "the shipped
   * defaults" — see `resolveBindings` — which is what a fresh install has. */
  bindings?: Record<string, { window: string | null; global: string | null }>;
  /** What `shortcuts_status` reports (FT-M13): which global hotkeys the OS
   * refused. Nothing refused by default, since nothing is registered. */
  hotkeyStatus?: {
    failed: Record<string, string>;
    wayland: boolean;
  };
  /** What `speech_capability` reports (FT-33); unavailable by default. */
  speechCapability?: { available: boolean; engine: string; detail: string };
  /**
   * The Tauri window label this page believes it is (FT-12). `main.tsx` routes
   * on it, so `"projector"` renders the talent surface instead of the operator
   * shell. Omitted means no metadata at all — which is what a plain browser
   * looks like, and what every other spec wants.
   */
  windowLabel?: string;
};

type Look = {
  fontFamily: string;
  fontWeight: number;
  textColor: string;
  marginPct: number;
  lineHeight: number;
  guidePct: number;
};

/** One recorded IPC call, for assertions. */
export type IpcCall = { cmd: string; args: Record<string, unknown> };

const DEFAULT_SCRIPT = [
  "Welcome to Freally Teleprompt.",
  "",
  "This line scrolls at a real reading pace -- and pauses here.",
  "You can hold longer with a numbered pause --2 like that one.",
  "",
  "The lit word always sits on the reading guide.",
].join("\n");

const SAMPLE_EULA = [
  "# Freally Teleprompt — End User License Agreement (EULA)",
  "",
  '**Software:** Freally Teleprompt ("the Software")',
  "",
  "## 1. License grant",
  "The Software is **proprietary** and **All Rights Reserved**. Subject to this",
  "Agreement, the Licensor grants you a personal, non-exclusive licence to use it.",
  "",
  "## 5. No artificial intelligence; system components",
  "The Software contains **no artificial-intelligence or machine-learning**",
  "components, downloads no models, and sends no text to any external service.",
].join("\n");

/** A agreement that genuinely overflows the gate's scroll box. */
const LONG_EULA = [
  "# Freally Teleprompt — End User License Agreement (EULA)",
  "",
  ...Array.from(
    { length: 120 },
    (_, i) =>
      `${i + 1}. This clause exists to make the agreement long enough that the ` +
      "gate's scroll box actually overflows, so the scroll-to-accept rule is tested.",
  ),
].join("\n");

const DEFAULT_LOOK: Look = {
  fontFamily: "system",
  fontWeight: 500,
  textColor: "#ffffff",
  marginPct: 8,
  lineHeight: 1.5,
  guidePct: 12,
};

/**
 * Install the stub. Must be called BEFORE `page.goto` — it runs as an init
 * script so it is in place before the bundle boots.
 *
 * Everything the page function needs is passed through its ONE serialisable
 * argument: `addInitScript` ships the function's source to the browser and does
 * NOT capture surrounding closure variables.
 */
export async function mockTauri(page: Page, state: MockState = {}): Promise<void> {
  const look = { ...DEFAULT_LOOK, ...(state.look ?? {}) };
  const payload = {
    settings: {
      language: state.language ?? "en",
      theme: state.theme ?? "dark",
      speed: 12,
      fontSize: 48,
      caesuraSecs: 0.75,
      countdownSecs: 0,
      mirror: false,
      look,
      lanEnabled: state.mirror !== undefined,
      lanAllInterfaces: false,
      lanPort: 7346,
      autocomplete: state.autocomplete ?? true,
      autocompleteLanguage: state.autocompleteLanguage ?? "auto",
      dictationEnabled: state.dictationEnabled ?? false,
      charsPerBeat: state.charsPerBeat ?? 3.5,
      beatsPerBar: state.beatsPerBar ?? 4,
      metronome: state.metronome ?? false,
      skipWords: state.skipWords ?? [],
      bindings: state.bindings ?? {},
      recentScripts: state.currentScript ? [state.currentScript] : [],
      acceptedEulaVersion: state.eulaAccepted === false ? null : "2026-07-21",
      onboardingSeen: state.onboardingSeen !== false,
    },
    eula: {
      version: "2026-07-21",
      text: state.longEula ? LONG_EULA : SAMPLE_EULA,
      accepted: state.eulaAccepted !== false,
    },
    teleprompter: {
      script: state.script ?? DEFAULT_SCRIPT,
      speed: 12,
      fontSize: 48,
      look,
      mirror: false,
      offset: state.offset ?? 0,
      playing: state.playing ?? false,
      caesuraSecs: 0.75,
      countdownSecs: 0,
      countdownRemaining: 0,
      // Carried on the snapshot, exactly as Rust does it — the projector reads
      // its keyword list from here, not from its own settings query (FT-M02).
      skipWords: state.skipWords ?? [],
      // And its bindings, for the same reason (FT-M04/M13/M16): that window
      // never queries settings, so a rebind reaches it only on the broadcast.
      bindings: state.bindings ?? {},
    },
    scripts: state.scripts ?? [],
    displays: state.displays ?? [],
    mirrorStatus: state.mirror ?? { running: false, url: null, error: null },
    speechCapability: state.speechCapability ?? {
      available: false,
      engine: "none",
      detail: "dictation is not available in this build",
    },
    hotkeyStatus: state.hotkeyStatus ?? { failed: {}, wayland: false },
    windowLabel: state.windowLabel ?? null,
    // `null`, not undefined, for the same reason `pendingCrash` is: this
    // payload crosses into the page as JSON, and an undefined would vanish on
    // the way. `importPick: null` is a CANCELLED file chooser, which is a real
    // state a spec asks for — so it has to survive the crossing.
    importPick: state.importPick ?? null,
    importDelayMs: state.importDelayMs ?? 0,
    saveFails: state.saveFails ?? false,
    openFails: state.openFails ?? false,
    settingsSaveFails: state.settingsSaveFails ?? false,
    importResult: state.importResult ?? null,
    // `null`, not undefined: this crosses into the page as JSON, where
    // undefined would vanish and `report_pending` would answer as if nothing
    // had been decided.
    pendingCrash: state.pendingCrash ?? null,
    reportable: state.reportable ?? [],
  };

  await page.addInitScript((data: typeof payload) => {
    const calls: IpcCall[] = [];
    (window as unknown as Record<string, unknown>).__ipcCalls = calls;

    // A tiny stand-in for the Rust engine. It exists so the UI's own feedback
    // loop actually closes: the editor is a CONTROLLED surface over
    // engine-authoritative text, so without a broadcast coming back, typing
    // would be reverted on the next render and no editor test could pass.
    // It models only what the UI observes — never the caesura timing, which has
    // its own tests on both sides of the IPC boundary.
    const engine = { ...data.teleprompter };
    /** Mirror of Rust's `MIN_SPEED`/`MAX_SPEED`, so a speed change under test
     * lands where the real engine would put it. */
    const clampSpeed = (value: number) => Math.max(1, Math.min(60, value));
    // Event subscribers, keyed by event name. `teleprompter` carries the engine
    // snapshot; `voice:dictation` / `voice:dictating` are pushed by tests via
    // `window.__emitTauri` to stand in for the recogniser (FT-33).
    type Handler = (event: { event: string; payload: unknown }) => void;
    const listeners: Record<string, Handler[]> = {};
    const emit = () => {
      const snapshot = { ...engine };
      for (const handler of listeners.teleprompter ?? []) {
        handler({ event: "teleprompter", payload: snapshot });
      }
    };
    // Let a spec fire any backend event: e.g. a recognised voice command.
    (window as unknown as Record<string, unknown>).__emitTauri = (
      event: string,
      payload: unknown,
    ) => {
      for (const handler of listeners[event] ?? []) handler({ event, payload });
    };

    const responses: Record<string, unknown> = {
      settings_get: data.settings,
      eula_status: data.eula,
      onboarding_set_seen: null,
      scripts_list: data.scripts,
      scripts_rename: null,
      scripts_delete: null,
      list_displays: data.displays,
      projector_open: null,
      lan_mirror_status: data.mirrorStatus,
      lan_mirror_open: null,
      tts_speak: null,
      tts_stop: null,
    };

    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {
      // `getCurrentWindow()` reads this synchronously. Present ONLY when a spec
      // asks for a label, so the default stays "no Tauri host", which is what
      // `main.tsx` treats as the operator shell.
      metadata: data.windowLabel ? { currentWindow: { label: data.windowLabel } } : undefined,
      invoke: (cmd: string, args: Record<string, unknown> = {}) => {
        // `listen()` passes the already-transformed callback straight through,
        // because `transformCallback` below is the identity — so the handler
        // arriving here IS the subscriber's function.
        if (cmd === "plugin:event|listen") {
          const event = String(args.event);
          if (typeof args.handler === "function") {
            (listeners[event] ??= []).push(args.handler as Handler);
          }
          return Promise.resolve(0);
        }
        if (cmd === "plugin:event|unlisten") return Promise.resolve(0);

        calls.push({ cmd, args });

        switch (cmd) {
          // Accepting is remembered, because the report commands below answer
          // only once it has happened — exactly as `report.rs` does.
          case "eula_accept":
            data.eula.accepted = true;
            return Promise.resolve(null);
          // The problem report (owner, 2026-10-01), mirroring `report.rs`:
          // nothing before the agreement, no id for a refusal, and a kept crash
          // forgotten once it is reported or dismissed.
          case "report_find": {
            if (!data.eula.accepted) return Promise.resolve(null);
            const at = data.reportable.indexOf(String(args.message ?? ""));
            return Promise.resolve(at < 0 ? null : at + 1);
          }
          case "report_open": {
            const id = Number(args.report);
            return data.eula.accepted && id >= 1 && id <= data.reportable.length
              ? Promise.resolve(null)
              : Promise.reject("the report page could not be opened");
          }
          case "report_pending":
            return Promise.resolve(data.eula.accepted ? data.pendingCrash : null);
          case "report_crash":
            if (!data.eula.accepted || (args.send && !data.pendingCrash)) {
              return Promise.reject("the report page could not be opened");
            }
            data.pendingCrash = null;
            return Promise.resolve(null);
          // The file chooser (FT-M01). Every platform returns null when the
          // dialog is cancelled, so `null` is the state a spec sets to test
          // that path — it must be a no-op, not an error.
          case "plugin:dialog|open":
            return Promise.resolve(data.importPick);
          case "import_document": {
            const answer = data.importResult
              ? Promise.resolve(data.importResult)
              : Promise.reject("that document could not be read");
            if (!data.importDelayMs) return answer;
            return new Promise((resolve, reject) => {
              window.setTimeout(() => answer.then(resolve, reject), data.importDelayMs);
            });
          }
          // ⚠️ Rejects on a name that is already in the library, exactly as
          // Rust's `create_in` does. Returning a bare null (as this used to)
          // meant no spec could reach the "a script called X already exists"
          // path — and import is the first feature that walks into it, because
          // it names a script after a file the operator did not choose.
          case "scripts_save":
            return data.saveFails
              ? Promise.reject("could not save: the folder is read-only")
              : Promise.resolve(null);
          case "scripts_create": {
            const name = String(args.name ?? "");
            return (data.scripts ?? []).some((script) => script.name === name)
              ? // A bare string, not an Error: Rust commands return `Err(String)`
                // and Tauri rejects with exactly that, so a mock that rejected
                // with an Error would put an "Error: " prefix in front of every
                // message the app displays under test and nowhere else.
                Promise.reject(`a script called ${name} already exists`)
              : Promise.resolve(null);
          }
          case "teleprompter_get":
            return Promise.resolve({ ...engine });
          case "teleprompter_set_script":
            engine.script = String(args.text ?? "");
            engine.offset = 0;
            emit();
            return Promise.resolve(null);
          // Opening a script REPLACES the engine's text, exactly as Rust's
          // `scripts_open` does. Returning a bare null (as this used to) made
          // the library look like it worked while the prompter kept showing the
          // previous script — so no spec could tell a real switch from a no-op,
          // and a bug that corrupted the newly-opened script was invisible here.
          case "scripts_open": {
            if (data.openFails) {
              return Promise.reject("could not open: the file is locked");
            }
            const name = String(args.name ?? "");
            engine.script = `[${name}]`;
            engine.offset = 0;
            emit();
            return Promise.resolve(null);
          }
          case "teleprompter_set_speed":
            engine.speed = clampSpeed(Number(args.speed));
            emit();
            return Promise.resolve(null);
          case "teleprompter_set_mirror":
            engine.mirror = Boolean(args.mirror);
            emit();
            return Promise.resolve(null);
          case "teleprompter_control":
            // Faster / slower were missing here, so the transport's two speed
            // buttons silently did nothing under test — and a bug where the
            // BPM readout stopped tracking the scroll above a certain speed
            // was invisible for exactly that reason. Mirrors `SPEED_STEP` and
            // the 1–60 clamp in `teleprompter.rs`.
            if (args.action === "faster") engine.speed = clampSpeed(engine.speed * 1.25);
            if (args.action === "slower") engine.speed = clampSpeed(engine.speed / 1.25);
            if (args.action === "setSpeed") engine.speed = clampSpeed(Number(args.value ?? 0));
            if (args.action === "toggle") engine.playing = !engine.playing;
            if (args.action === "play") engine.playing = true;
            if (args.action === "pause") engine.playing = false;
            // Mirror of `teleprompter.rs`: stop halts AND rewinds, pause holds.
            if (args.action === "stop") {
              engine.playing = false;
              engine.offset = 0;
            }
            if (args.action === "top") engine.offset = 0;
            if (args.action === "seek") engine.offset = Number(args.value ?? 0);
            emit();
            return Promise.resolve(null);
          // Mirror of `settings::settings_set`: it STORES the settings and
          // returns what it stored, and the UI adopts that return value — it is
          // what re-localises the app and re-themes the document. Returning
          // `null` (as this mock used to) made `apply()` throw into its own
          // catch, so every "apply" in a test recorded the right IPC call and
          // then changed nothing on screen.
          case "settings_set": {
            if (data.settingsSaveFails) {
              return Promise.reject("could not save settings: the volume is read-only");
            }
            const next = (args.next ?? {}) as Record<string, unknown>;
            // Rust PRESERVES these three across `set` — they are records of
            // what happened, not preferences, and every draft carries a
            // possibly-stale copy (see `settings.rs`). Mirroring that here
            // matters: a mock that let a draft write `onboardingSeen` would let
            // a spec prove the tour behaves in a way the real app does not.
            const preserved = {
              acceptedEulaVersion: data.settings.acceptedEulaVersion,
              recentScripts: data.settings.recentScripts,
              onboardingSeen: data.settings.onboardingSeen,
            };
            // ⚠️ A binding entry with BOTH halves null is kept, exactly as
            // `Settings::validate` now keeps it. It is the only way to say "the
            // operator cleared this key", and Rust used to drop it — so the UI
            // put the shipped default back and clearing a shortcut could not
            // stick. This mock never dropped it, which is why the e2e case
            // passed against the broken backend. If Rust's rule changes, change
            // it here too: a mock more permissive than the real app is how that
            // bug stayed invisible. (`validate_keeps_a_deliberately_cleared_binding`.)
            Object.assign(data.settings, next, preserved);
            // Rust's `settings_set` pushes the applied preferences into the
            // live engine and broadcasts (`adopt_settings`), which is the ONLY
            // way a rebind reaches the projector — that window never queries
            // settings. A mock that stored the binding without broadcasting it
            // would let a spec prove the projector follows a rebind when the
            // real app would leave it on the old key.
            engine.bindings = data.settings.bindings;
            emit();
            return Promise.resolve({ ...data.settings });
          }
          // What the OS accepted (FT-M13). Rust owns the registration, so this
          // is a report, not a request.
          case "shortcuts_status":
            return Promise.resolve(data.hotkeyStatus);
          // Dictation (FT-33). No audio here — a spec drives recognition by
          // firing `voice:dictation` through `window.__emitTauri` (see the
          // `emit` helper in `phase3.spec.ts`).
          case "speech_capability":
            return Promise.resolve(data.speechCapability);
          case "dictation_start":
          case "dictation_stop":
            return Promise.resolve(null);
          default:
            break;
        }
        if (cmd in responses) return Promise.resolve(responses[cmd]);
        // An unmocked command must not reject: a panel that catches and hides
        // itself would silently produce an empty screenshot, which reads as a
        // pass. Resolve null and let the panel render its empty state.
        return Promise.resolve(null);
      },
      transformCallback: (cb: unknown) => cb,
    };
  }, payload);
}

/** Every IPC call the page has made, in order. */
export async function ipcCalls(page: Page): Promise<IpcCall[]> {
  return page.evaluate(() => (window as unknown as { __ipcCalls: IpcCall[] }).__ipcCalls);
}

/** The arguments of the last call to `cmd`, or undefined if it never ran. */
export async function lastCall(
  page: Page,
  cmd: string,
): Promise<Record<string, unknown> | undefined> {
  const calls = await ipcCalls(page);
  return calls.filter((c) => c.cmd === cmd).pop()?.args;
}

/**
 * Open Settings on a named category and return the dialog.
 *
 * Here rather than in one spec because three of them need it. `phase3.spec.ts`
 * had a `openVoicePane` of exactly this shape and `phaseA.spec.ts` was about to
 * add a second copy for the Timing pane — the tab name is the only thing that
 * ever differed.
 */
export async function openSettingsPane(page: Page, tab: string) {
  await page.getByTestId("titlebar-settings").click();
  await page.getByRole("tab", { name: tab }).click();
  return page.getByTestId("settings-dialog");
}

/**
 * The app shell has booted and the engine's script has arrived.
 *
 * Here for the same reason `openSettingsPane` is: `phaseA`, `scriptprep` and
 * `bindings` each had a byte-identical copy, which is exactly the threshold the
 * note above names. (`phase3.spec.ts` keeps its own — it asserts different text
 * and is not this function.)
 */
export async function waitForShell(page: Page) {
  await expect(page.getByTestId("caesura-editor")).toBeVisible();
}
