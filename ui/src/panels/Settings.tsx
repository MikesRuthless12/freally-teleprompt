import { useEffect, useMemo, useRef, useState } from "react";

import { lanMirrorOpen, lanMirrorStatus, settingsSet, speechCapability } from "../api/commands";
import type { Look, MirrorStatus, Settings, SpeechCapability } from "../api/types";
import { ModalShell } from "../components/ModalShell";
import { QrSvg } from "../components/QrSvg";
import { BUTTON, DIALOG_TITLE, ERROR_LINE, FIELD, PRIMARY } from "../components/styles";
import { AUTO_LOCALE, PICKER_LOCALES } from "../i18n/locales";
import { useT } from "../i18n/t";
import { FONT_FAMILY_IDS } from "../lib/fonts";
import { DEFAULT_CHARS_PER_BEAT } from "../lib/speed";
import { BEATS_PER_BAR_MAX, BEATS_PER_BAR_MIN, charsPerBeatFrom, tapBpm } from "../lib/tempo";

/** The sidebar, top to bottom. Every entry is a pane of REAL settings. */
const CATEGORIES = [
  "general",
  "editor",
  "reading",
  "timing",
  "appearance",
  "accessibility",
  "projector",
  "network",
  "voice",
] as const;
type CategoryId = (typeof CATEGORIES)[number];

const CATEGORY_LABELS: Record<CategoryId, string> = {
  general: "settings-cat-general",
  editor: "settings-cat-editor",
  reading: "settings-cat-reading",
  timing: "settings-cat-timing",
  appearance: "settings-cat-appearance",
  accessibility: "settings-cat-accessibility",
  projector: "settings-cat-projector",
  network: "settings-cat-network",
  voice: "settings-cat-voice",
};

/** Which `Settings` fields back each category, for the "changed" dot (draft vs
 * applied) and for deciding whether a search term should reveal a pane. */
const CATEGORY_FIELDS: Record<CategoryId, Array<keyof Settings>> = {
  general: ["language", "theme", "minimizeToTray"],
  editor: ["autocomplete", "autocompleteLanguage"],
  reading: ["speed", "fontSize", "caesuraSecs", "countdownSecs"],
  timing: ["metronome", "beatsPerBar", "charsPerBeat", "skipWords"],
  appearance: ["look"],
  accessibility: ["colorVision", "contrast", "reduceMotion", "textScale"],
  projector: ["mirror"],
  network: ["lanEnabled", "lanAllInterfaces", "lanPort"],
  voice: ["dictationEnabled"],
};

/** The i18n keys each category's controls are labelled with — what the search
 * box matches against, so typing "guide" finds Appearance. */
const CATEGORY_KEYS: Record<CategoryId, string[]> = {
  general: [
    "settings-language",
    "settings-theme",
    "settings-minimize-to-tray",
    "settings-tour-replay",
  ],
  editor: ["settings-autocomplete", "settings-autocomplete-language"],
  reading: ["settings-speed", "settings-font-size", "settings-caesura", "settings-countdown"],
  timing: [
    "settings-metronome",
    "settings-beats-per-bar",
    "settings-chars-per-beat",
    "settings-tap-tempo",
    "settings-skip-words",
  ],
  appearance: [
    "settings-font-family",
    "settings-font-weight",
    "settings-text-color",
    "settings-line-height",
    "settings-margins",
    "settings-guide",
  ],
  accessibility: [
    "settings-color-vision",
    "settings-contrast",
    "settings-motion",
    "settings-text-size",
  ],
  projector: ["settings-mirror"],
  network: ["settings-lan-enabled", "settings-lan-all-interfaces", "settings-lan-port"],
  voice: ["settings-dictation-enabled"],
};

/** Settings ▸ Accessibility's choices: the UI kit's ids (`ui-kit/a11y.js`), Rust's lists. */
const COLOR_VISIONS = ["none", "red-green", "blue-yellow", "mono"] as const;
const CONTRASTS = ["system", "normal", "high"] as const;
const MOTIONS = ["system", "on", "off"] as const;

/** The weights the picker offers, matching Rust's 300–900 clamp. */
const WEIGHTS = [300, 400, 500, 600, 700, 800, 900];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-havoc-muted m-0 text-[10px] tracking-wide uppercase">{title}</h3>
      {children}
    </section>
  );
}

/** A labelled slider with its live value in the label — the shape every reading
 * and appearance control uses. */
function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-havoc-muted text-[11px]">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

/**
 * Tap-tempo calibration (FT-N02) — **ROADMAP open question 4, answered.**
 *
 * The chars/sec ↔ BPM conversion needs one number: how many characters this
 * performer gets through in a beat. It is not a constant — a rapper and a
 * balladeer differ by an order of magnitude — so the app ships an assumed
 * default and measures the real one here.
 *
 * The measurement is deliberately arithmetic rather than a live take: tap the
 * tempo you perform at, and against the reading speed you have already chosen
 * that IS your characters-per-beat. Nothing has to be recorded, nothing has to
 * be running, and the same taps give the same answer every time.
 */
function TapTempo({
  speed,
  charsPerBeat,
  onCalibrate,
}: {
  /** The reading speed the calibration is measured against (chars/sec). */
  speed: number;
  charsPerBeat: number;
  onCalibrate: (next: number) => void;
}) {
  const t = useT();
  const [taps, setTaps] = useState<number[]>([]);
  // `tapBpm` trims a run that was abandoned and picked up again, so a user who
  // walks away mid-tap does not average two tempos together — which is why the
  // list here is kept raw rather than trimmed on the way in as well.
  const bpm = tapBpm(taps);
  const measured = bpm === null ? null : charsPerBeatFrom(speed, bpm);

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="settings-tap"
          className={`${BUTTON} min-w-24`}
          // `performance.now()` and not `Date.now()`: this measures intervals,
          // and a wall clock can be stepped by an NTP correction mid-tap.
          onClick={() => setTaps((previous) => [...previous, performance.now()])}
        >
          {t("settings-tap-tempo")}
        </button>
        <span data-testid="settings-tap-bpm" className="font-mono text-[11px] tabular-nums">
          {bpm === null ? t("settings-tap-hint") : t("settings-tap-bpm", { bpm })}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="settings-tap-apply"
          className={BUTTON}
          // Nothing to apply until there are enough taps to have a tempo.
          disabled={measured === null}
          onClick={() => {
            if (measured !== null) onCalibrate(measured);
            setTaps([]);
          }}
        >
          {t("settings-tap-apply")}
        </button>
        <button
          type="button"
          data-testid="settings-tap-reset"
          className={BUTTON}
          disabled={charsPerBeat === DEFAULT_CHARS_PER_BEAT}
          onClick={() => {
            onCalibrate(DEFAULT_CHARS_PER_BEAT);
            setTaps([]);
          }}
        >
          {t("settings-tap-reset")}
        </button>
      </div>
    </>
  );
}

/**
 * The Settings modal, in the same shape as Freally Capture's: a category
 * sidebar with a search box, a scrollable pane per category, and an
 * **OK / Cancel / Apply** footer.
 *
 * Everything edits ONE draft. Nothing persists until Apply or OK — Cancel
 * throws the draft away, so the user gets back exactly what they had. That is
 * the whole contract, and it is why `draft` lives in state rather than each
 * control calling `settingsSet` as it changes.
 *
 * Unlike Capture, the draft is seeded from the `settings` PROP rather than a
 * fresh `settingsGet()`. Capture needs the re-read because several dialogs can
 * write settings; here this modal is the only writer, so a re-read would buy
 * nothing and cost an async seed that every test would have to await.
 *
 * `acceptedEulaVersion` and `recentScripts` ride along in the draft untouched —
 * the backend preserves both on `set`, so this dialog cannot wipe them.
 */
export function SettingsDialog({
  open,
  settings,
  onClose,
  onApplied,
  onReplayTour,
}: {
  open: boolean;
  settings: Settings;
  onClose: () => void;
  onApplied: (applied: Settings) => void;
  /** Close this dialog and run the onboarding tour again (FT-50). The shell
   * owns the tour, because the tour talks about the surface this dialog is
   * currently covering. */
  onReplayTour: () => void;
}) {
  const t = useT();
  const [active, setActive] = useState<CategoryId>("general");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Settings>(settings);
  /** The last state known to be on disk — Apply's baseline, and what the
   * "changed" dots compare against. */
  const [applied, setApplied] = useState<Settings>(settings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tabRefs = useRef<Partial<Record<CategoryId, HTMLButtonElement | null>>>({});

  // Re-seed on every OPEN transition, so a cancelled edit never leaks into the
  // next opening. Keying off the `settings` prop instead would miss the case
  // that matters most: edit, Cancel, reopen — `settings` is unchanged (nothing
  // was applied), so the abandoned draft would still be sitting there and
  // "Cancel restores exactly what you had" would be a lie.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(settings);
      setApplied(settings);
      setBusy(false);
      setError(null);
      setSearch("");
    }
  }

  const patch = (fields: Partial<Settings>) => setDraft((d) => ({ ...d, ...fields }));

  // The skip-words box keeps exactly what is typed; the draft holds the list
  // made from it. Split and trimmed on every keystroke, the box swallowed
  // Enter and a space at the end of a line (Gemini's review, B-2). Made
  // again from the list when the list changes another way (Restore
  // Defaults, Cancel, opening again).
  //
  // Adjusted during render when the list changes, as `wasOpen` above is, not
  // in an effect: a state update inside an effect renders twice, and this
  // project's lint refuses it (react-hooks/set-state-in-effect).
  const [skipText, setSkipText] = useState(() => draft.skipWords.join("\n"));
  const [skipList, setSkipList] = useState(draft.skipWords);
  if (skipList !== draft.skipWords) {
    setSkipList(draft.skipWords);
    if (!sameWords(skipWordsOf(skipText), draft.skipWords)) {
      setSkipText(draft.skipWords.join("\n"));
    }
  }

  const patchLook = (fields: Partial<Look>) =>
    setDraft((d) => ({ ...d, look: { ...d.look, ...fields } }));

  // The LAN mirror's LIVE state — what the server is actually doing, not what
  // the draft asks for. Read on open and again after Apply, which is what
  // starts or stops it (and where a port clash surfaces).
  const [mirror, setMirror] = useState<MirrorStatus | null>(null);
  const refreshMirror = () => {
    lanMirrorStatus()
      .then(setMirror)
      .catch(() => setMirror(null));
  };
  useEffect(() => {
    if (open) refreshMirror();
  }, [open]);

  // Dictation availability (FT-33) — live, not a draft field. Gates the toggle:
  // the Vosk engine must be built in AND its model installed.
  const [speechCap, setSpeechCap] = useState<SpeechCapability | null>(null);
  useEffect(() => {
    if (open)
      speechCapability()
        .then(setSpeechCap)
        .catch(() => setSpeechCap(null));
  }, [open]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(applied), [draft, applied]);

  const changedByCategory = useMemo(() => {
    const out = {} as Record<CategoryId, boolean>;
    for (const category of CATEGORIES) {
      out[category] = CATEGORY_FIELDS[category].some(
        (field) => JSON.stringify(draft[field]) !== JSON.stringify(applied[field]),
      );
    }
    return out;
  }, [draft, applied]);

  const visibleCategories = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return [...CATEGORIES];
    return CATEGORIES.filter(
      (category) =>
        t(CATEGORY_LABELS[category]).toLowerCase().includes(needle) ||
        CATEGORY_KEYS[category].some((key) => t(key).toLowerCase().includes(needle)),
    );
  }, [search, t]);

  // Which pane is actually on screen. When a search hides the selected category
  // its tab disappears but `active` does not change, so the pane went on showing
  // a category with no visible tab — a search for "guide" listed only Appearance
  // while still displaying General. Derived rather than stored, so it cannot get
  // out of step with the filter.
  const shown = visibleCategories.includes(active) ? active : (visibleCategories[0] ?? active);

  /** Save the whole draft. Resolves to whether it stuck — OK closes only then. */
  const apply = async (): Promise<boolean> => {
    if (!dirty) return true;
    setBusy(true);
    setError(null);
    try {
      // Adopt what Rust STORED, not the draft: it clamps every numeric field,
      // so a port of 80 comes back as 7346. Showing the draft instead left the
      // dialog displaying a number the app was not using.
      const stored = await settingsSet(draft);
      setDraft(stored);
      setApplied(stored);
      // The shell owns the tray: `onApplied` updates its `settings`, and its
      // effect re-syncs the tray from there. Doing it here as well would be two
      // callers for one job, which is how they drift.
      onApplied(stored);
      refreshMirror();
      setBusy(false);
      return true;
    } catch (err) {
      setBusy(false);
      setError(String(err));
      return false;
    }
  };

  const confirm = () => {
    void apply().then((stuck) => {
      if (stuck) onClose();
    });
  };

  /** Arrow keys move between tabs, the way a tablist is supposed to behave.
   *
   * Keyed off `shown`, not `active`, for the same reason the markup below is:
   * when a search hides the selected category, `active` is not in `order` at
   * all, so `indexOf` returned -1 and the arrow keys stopped working entirely
   * on exactly the filtered list they are most useful for. */
  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const order = visibleCategories;
    const at = order.indexOf(shown);
    if (at < 0) return;
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? order[(at + 1) % order.length]
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? order[(at - 1 + order.length) % order.length]
          : null;
    if (!next) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <ModalShell open={open} onClose={onClose} labelledBy="settings-title">
      <div
        data-testid="settings-dialog"
        className="flex h-[34rem] max-h-full w-[46rem] max-w-full flex-col"
      >
        <h2 id="settings-title" className={`${DIALOG_TITLE} px-4 py-3`}>
          {t("settings-title")}
        </h2>

        <div className="flex min-h-0 flex-1 border-t border-white/10">
          <nav
            role="tablist"
            aria-orientation="vertical"
            aria-label={t("settings-title")}
            className="flex w-48 shrink-0 flex-col gap-1 overflow-y-auto border-r border-white/10 p-2"
          >
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("settings-search-placeholder")}
              aria-label={t("settings-search-placeholder")}
              className={`${FIELD} mb-1 w-full`}
            />
            {visibleCategories.length === 0 ? (
              <p className="text-havoc-muted m-0 px-2 py-1 text-[11px]">
                {t("settings-search-none")}
              </p>
            ) : (
              visibleCategories.map((category) => (
                <button
                  key={category}
                  ref={(el) => {
                    tabRefs.current[category] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`settings-tab-${category}`}
                  // `shown`, not `active`. They differ whenever a search hides
                  // the selected category: `active` stayed on a tab that is no
                  // longer rendered, so NO tab reported itself selected while
                  // the pane went on claiming to be labelled by one that was
                  // not on screen — a tablist a screen reader cannot follow.
                  aria-selected={shown === category}
                  aria-controls="settings-active-pane"
                  tabIndex={shown === category ? 0 : -1}
                  onClick={() => setActive(category)}
                  onKeyDown={onTabKeyDown}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                    shown === category
                      ? "border-havoc-accent/60 bg-havoc-accent/15 text-havoc-text"
                      : "text-havoc-muted hover:text-havoc-text border-transparent hover:bg-white/5"
                  }`}
                >
                  {t(CATEGORY_LABELS[category])}
                  {changedByCategory[category] && (
                    <span
                      title={t("settings-changed")}
                      aria-label={t("settings-changed")}
                      className="bg-havoc-accent h-1.5 w-1.5 shrink-0 rounded-full"
                    />
                  )}
                </button>
              ))
            )}
          </nav>

          <div
            role="tabpanel"
            id="settings-active-pane"
            aria-labelledby={`settings-tab-${shown}`}
            tabIndex={0}
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4"
          >
            {shown === "general" && (
              <>
                <Section title={t("settings-cat-general")}>
                  <label className="flex items-center justify-between gap-3">
                    <span className="text-havoc-muted shrink-0 text-[11px]">
                      {t("settings-language")}
                    </span>
                    <select
                      data-testid="settings-language"
                      className={FIELD}
                      value={draft.language}
                      onChange={(e) => patch({ language: e.target.value })}
                    >
                      <option value={AUTO_LOCALE}>{t("settings-language-auto")}</option>
                      {PICKER_LOCALES.map((locale) => (
                        <option key={locale.code} value={locale.code}>
                          {locale.native}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center justify-between gap-3">
                    <span className="text-havoc-muted shrink-0 text-[11px]">
                      {t("settings-theme")}
                    </span>
                    <select
                      data-testid="settings-theme"
                      className={FIELD}
                      value={draft.theme}
                      onChange={(e) => patch({ theme: e.target.value as Settings["theme"] })}
                    >
                      <option value="system">{t("settings-theme-system")}</option>
                      <option value="dark">{t("settings-theme-dark")}</option>
                      <option value="light">{t("settings-theme-light")}</option>
                    </select>
                  </label>
                </Section>

                <Section title={t("settings-tour-section")}>
                  {/* Not a draft field: `onboardingSeen` is a record Rust
                      preserves across `set`, so this is an action, not a
                      preference — and it takes effect at once rather than on
                      Apply, like the voice recorder above. */}
                  <button
                    type="button"
                    data-testid="settings-tour-replay"
                    className={`${BUTTON} self-start`}
                    onClick={onReplayTour}
                  >
                    {t("settings-tour-replay")}
                  </button>
                  <p className="text-havoc-muted m-0 text-[10px] leading-snug">
                    {t("settings-tour-replay-note")}
                  </p>
                </Section>

                <Section title={t("settings-window-section")}>
                  <label className="flex items-center gap-2 text-[11px]">
                    <input
                      type="checkbox"
                      checked={draft.minimizeToTray}
                      onChange={(e) => patch({ minimizeToTray: e.target.checked })}
                    />
                    {t("settings-minimize-to-tray")}
                  </label>
                  <p className="text-havoc-muted m-0 text-[10px] leading-snug">
                    {t("settings-minimize-to-tray-note")}
                  </p>
                </Section>
              </>
            )}

            {shown === "editor" && (
              <Section title={t("settings-autocomplete-section")}>
                <label className="flex items-center gap-2 text-[11px]">
                  <input
                    type="checkbox"
                    data-testid="settings-autocomplete"
                    checked={draft.autocomplete}
                    onChange={(e) => patch({ autocomplete: e.target.checked })}
                  />
                  {t("settings-autocomplete")}
                </label>
                <p className="text-havoc-muted m-0 text-[10px] leading-snug">
                  {t("settings-autocomplete-note")}
                </p>

                <label className="flex items-center justify-between gap-3">
                  <span className="text-havoc-muted shrink-0 text-[11px]">
                    {t("settings-autocomplete-language")}
                  </span>
                  <select
                    data-testid="settings-autocomplete-language"
                    className={FIELD}
                    disabled={!draft.autocomplete}
                    value={draft.autocompleteLanguage}
                    onChange={(e) => patch({ autocompleteLanguage: e.target.value })}
                  >
                    <option value={AUTO_LOCALE}>{t("settings-autocomplete-language-auto")}</option>
                    {PICKER_LOCALES.map((locale) => (
                      <option key={locale.code} value={locale.code}>
                        {locale.native}
                      </option>
                    ))}
                  </select>
                </label>
              </Section>
            )}

            {shown === "reading" && (
              <Section title={t("settings-cat-reading")}>
                <Slider
                  label={t("settings-speed", { value: Math.round(draft.speed) })}
                  min={1}
                  max={60}
                  step={1}
                  value={draft.speed}
                  onChange={(speed) => patch({ speed })}
                />
                <Slider
                  label={t("settings-font-size", { value: Math.round(draft.fontSize) })}
                  min={12}
                  max={240}
                  step={1}
                  value={draft.fontSize}
                  onChange={(fontSize) => patch({ fontSize })}
                />
                <Slider
                  label={t("settings-caesura", { value: draft.caesuraSecs.toFixed(2) })}
                  min={0.75}
                  max={2}
                  step={0.05}
                  value={draft.caesuraSecs}
                  onChange={(caesuraSecs) => patch({ caesuraSecs })}
                />
                <Slider
                  label={t("settings-countdown", { value: Math.round(draft.countdownSecs) })}
                  min={0}
                  max={10}
                  step={1}
                  value={draft.countdownSecs}
                  onChange={(countdownSecs) => patch({ countdownSecs })}
                />
              </Section>
            )}

            {shown === "timing" && (
              <>
                <Section title={t("settings-tempo-section")}>
                  <label className="flex items-center gap-2 text-[11px]">
                    <input
                      type="checkbox"
                      data-testid="settings-metronome"
                      checked={draft.metronome}
                      onChange={(e) => patch({ metronome: e.target.checked })}
                    />
                    {t("settings-metronome")}
                  </label>
                  <p className="text-havoc-muted m-0 text-[10px] leading-snug">
                    {t("settings-metronome-note")}
                  </p>

                  <label className="flex items-center justify-between gap-3">
                    <span className="text-havoc-muted shrink-0 text-[11px]">
                      {t("settings-beats-per-bar")}
                    </span>
                    <select
                      data-testid="settings-beats-per-bar"
                      className={FIELD}
                      value={draft.beatsPerBar}
                      onChange={(e) => patch({ beatsPerBar: Number(e.target.value) })}
                    >
                      {Array.from(
                        { length: BEATS_PER_BAR_MAX - BEATS_PER_BAR_MIN + 1 },
                        (_, i) => BEATS_PER_BAR_MIN + i,
                      ).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                </Section>

                <Section title={t("settings-skip-section")}>
                  <p className="text-havoc-muted m-0 text-[10px] leading-snug">
                    {t("settings-skip-words-note")}
                  </p>
                  {/* One keyword per line. A textarea rather than a chip editor
                      because that is what a list of words IS, and it can be
                      pasted in from wherever the song's structure was written
                      down. Split on Apply, so a half-typed line is never a
                      keyword. */}
                  <textarea
                    data-testid="settings-skip-words"
                    aria-label={t("settings-skip-words")}
                    rows={4}
                    className={`${FIELD} resize-y font-mono`}
                    placeholder={t("settings-skip-words-placeholder")}
                    value={skipText}
                    onChange={(e) => {
                      setSkipText(e.target.value);
                      patch({ skipWords: skipWordsOf(e.target.value) });
                    }}
                  />
                </Section>

                <Section title={t("settings-calibration-section")}>
                  <p className="text-havoc-muted m-0 text-[10px] leading-snug">
                    {t("settings-chars-per-beat-note")}
                  </p>
                  <p
                    data-testid="settings-chars-per-beat"
                    className="m-0 font-mono text-[11px] tabular-nums"
                  >
                    {t("settings-chars-per-beat", { value: draft.charsPerBeat.toFixed(2) })}
                  </p>
                  <TapTempo
                    speed={draft.speed}
                    charsPerBeat={draft.charsPerBeat}
                    onCalibrate={(charsPerBeat) => patch({ charsPerBeat })}
                  />
                </Section>
              </>
            )}

            {shown === "appearance" && (
              <Section title={t("settings-cat-appearance")}>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-havoc-muted shrink-0 text-[11px]">
                    {t("settings-font-family")}
                  </span>
                  <select
                    className={FIELD}
                    value={draft.look.fontFamily}
                    onChange={(e) =>
                      patchLook({ fontFamily: e.target.value as Look["fontFamily"] })
                    }
                  >
                    {FONT_FAMILY_IDS.map((id) => (
                      <option key={id} value={id}>
                        {t(`settings-font-${id}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center justify-between gap-3">
                  <span className="text-havoc-muted shrink-0 text-[11px]">
                    {t("settings-font-weight")}
                  </span>
                  <select
                    className={FIELD}
                    value={draft.look.fontWeight}
                    onChange={(e) => patchLook({ fontWeight: Number(e.target.value) })}
                  >
                    {WEIGHTS.map((weight) => (
                      <option key={weight} value={weight}>
                        {weight}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center justify-between gap-3">
                  <span className="text-havoc-muted shrink-0 text-[11px]">
                    {t("settings-text-color")}
                  </span>
                  <input
                    type="color"
                    className="h-6 w-12 cursor-pointer rounded border border-white/10 bg-transparent p-0"
                    value={draft.look.textColor}
                    aria-label={t("settings-text-color")}
                    onChange={(e) => patchLook({ textColor: e.target.value })}
                  />
                </label>

                <Slider
                  label={t("settings-line-height", { value: draft.look.lineHeight.toFixed(2) })}
                  min={1}
                  max={2.5}
                  step={0.05}
                  value={draft.look.lineHeight}
                  onChange={(lineHeight) => patchLook({ lineHeight })}
                />
                <Slider
                  label={t("settings-margins", { value: Math.round(draft.look.marginPct) })}
                  min={0}
                  max={25}
                  step={1}
                  value={draft.look.marginPct}
                  onChange={(marginPct) => patchLook({ marginPct })}
                />
                <Slider
                  label={t("settings-guide", { value: Math.round(draft.look.guidePct) })}
                  min={5}
                  max={50}
                  step={1}
                  value={draft.look.guidePct}
                  onChange={(guidePct) => patchLook({ guidePct })}
                />
              </Section>
            )}

            {shown === "accessibility" && (
              <Section title={t("settings-cat-accessibility")}>
                <p className="text-havoc-muted m-0 text-[11px] leading-snug">
                  {t("settings-accessibility-hint")}
                </p>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-havoc-muted shrink-0 text-[11px]">
                    {t("settings-color-vision")}
                  </span>
                  <select
                    data-testid="settings-color-vision"
                    className={FIELD}
                    value={draft.colorVision}
                    onChange={(e) =>
                      patch({ colorVision: e.target.value as Settings["colorVision"] })
                    }
                  >
                    {COLOR_VISIONS.map((id) => (
                      <option key={id} value={id}>
                        {t(`settings-color-vision-${id}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-havoc-muted shrink-0 text-[11px]">
                    {t("settings-contrast")}
                  </span>
                  <select
                    data-testid="settings-contrast"
                    className={FIELD}
                    value={draft.contrast}
                    onChange={(e) => patch({ contrast: e.target.value as Settings["contrast"] })}
                  >
                    {CONTRASTS.map((id) => (
                      <option key={id} value={id}>
                        {t(`settings-contrast-${id}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-havoc-muted shrink-0 text-[11px]">
                    {t("settings-motion")}
                  </span>
                  <select
                    data-testid="settings-motion"
                    className={FIELD}
                    value={draft.reduceMotion}
                    onChange={(e) =>
                      patch({ reduceMotion: e.target.value as Settings["reduceMotion"] })
                    }
                  >
                    {MOTIONS.map((id) => (
                      <option key={id} value={id}>
                        {t(`settings-motion-${id}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <Slider
                  label={t("settings-text-size", { value: Math.round(draft.textScale * 100) })}
                  min={100}
                  max={200}
                  step={10}
                  value={Math.round(draft.textScale * 100)}
                  onChange={(percent) => patch({ textScale: percent / 100 })}
                />
              </Section>
            )}

            {shown === "projector" && (
              <Section title={t("settings-cat-projector")}>
                <label className="flex items-center gap-2 text-[11px]">
                  <input
                    type="checkbox"
                    checked={draft.mirror}
                    onChange={(e) => patch({ mirror: e.target.checked })}
                  />
                  {t("settings-mirror")}
                </label>
              </Section>
            )}

            {shown === "network" && (
              <Section title={t("settings-cat-network")}>
                <label className="flex items-center gap-2 text-[11px]">
                  <input
                    type="checkbox"
                    checked={draft.lanEnabled}
                    onChange={(e) => patch({ lanEnabled: e.target.checked })}
                  />
                  {t("settings-lan-enabled")}
                </label>

                {draft.lanEnabled && (
                  <>
                    <label className="flex items-center gap-2 text-[11px]">
                      <input
                        type="checkbox"
                        checked={draft.lanAllInterfaces}
                        onChange={(e) => patch({ lanAllInterfaces: e.target.checked })}
                      />
                      {t("settings-lan-all-interfaces")}
                    </label>
                    {/* Said plainly rather than implied: the key rides in the URL
                        over plain HTTP, which is a trusted-network assumption,
                        not a security guarantee. */}
                    <p className="m-0 text-[10px] leading-snug text-amber-400">
                      {t("settings-lan-warning")}
                    </p>
                    <label className="flex items-center justify-between gap-3">
                      <span className="text-havoc-muted shrink-0 text-[11px]">
                        {t("settings-lan-port")}
                      </span>
                      <input
                        type="number"
                        min={1024}
                        max={65535}
                        step={1}
                        className={`${FIELD} w-28 text-center font-mono`}
                        value={draft.lanPort}
                        onChange={(e) =>
                          patch({ lanPort: Number(e.target.value) || draft.lanPort })
                        }
                      />
                    </label>
                  </>
                )}

                {mirror?.error && (
                  <p role="alert" className={ERROR_LINE}>
                    {t("settings-lan-failed", { error: mirror.error })}
                  </p>
                )}
                {mirror?.running && mirror.url ? (
                  <div className="flex items-start gap-3 rounded-lg border border-white/10 p-3">
                    <QrSvg link={mirror.url} />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <span className="text-havoc-muted text-[10px]">
                        {t("settings-lan-open-hint")}
                      </span>
                      <code className="rounded bg-white/5 px-2 py-1 font-mono text-[10px] break-all">
                        {mirror.url}
                      </code>
                      <button
                        type="button"
                        className={`${BUTTON} self-start`}
                        onClick={() => void lanMirrorOpen().catch((err) => setError(String(err)))}
                      >
                        {t("settings-lan-open")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-havoc-muted m-0 text-[10px]">{t("settings-lan-off-hint")}</p>
                )}
              </Section>
            )}

            {shown === "voice" && (
              <Section title={t("settings-cat-voice")}>
                {/* Disabled where the engine or its model is absent, so the
                      toggle can never be switched on over something that cannot
                      run — the note below says which half is missing. */}
                <label className="flex items-center gap-2 text-[11px]">
                  <input
                    type="checkbox"
                    data-testid="settings-dictation-enabled"
                    disabled={!speechCap?.available}
                    checked={draft.dictationEnabled}
                    onChange={(e) => patch({ dictationEnabled: e.target.checked })}
                  />
                  {t("settings-dictation-enabled")}
                </label>
                <p className="text-havoc-muted m-0 text-[10px] leading-snug">
                  {speechCap && !speechCap.available
                    ? speechCap.engine === "vosk"
                      ? t("settings-dictation-unavailable-model")
                      : t("settings-dictation-unavailable-build")
                    : t("settings-dictation-note")}
                </p>
              </Section>
            )}
          </div>
        </div>

        <footer className="flex items-center gap-3 border-t border-white/10 px-4 py-2.5">
          {error && (
            <p
              role="alert"
              title={error}
              className="m-0 min-w-0 flex-1 truncate text-[11px] text-red-300"
            >
              {error}
            </p>
          )}
          {/* These three carry testids because their own labels are translated:
              a test that switches the language cannot then find "Apply". */}
          <div className="ml-auto flex shrink-0 gap-2">
            <button
              type="button"
              data-testid="settings-ok"
              onClick={confirm}
              disabled={busy}
              className={PRIMARY}
            >
              {t("settings-ok")}
            </button>
            <button
              type="button"
              data-testid="settings-cancel"
              onClick={onClose}
              className={BUTTON}
            >
              {t("settings-cancel")}
            </button>
            <button
              type="button"
              data-testid="settings-apply"
              onClick={() => void apply()}
              disabled={!dirty || busy}
              className={BUTTON}
            >
              {t("settings-apply")}
            </button>
          </div>
        </footer>
      </div>
    </ModalShell>
  );
}

/** The skip words a box's text holds: one per line, trimmed. Blank lines are
 *  not keywords, and an all-blank list comes out empty, not as one empty
 *  string, which would match nothing but would look like a configured
 *  keyword in the settings file. */
function skipWordsOf(text: string): string[] {
  return text
    .split("\n")
    .map((word) => word.trim())
    .filter((word) => word !== "");
}

function sameWords(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((word, i) => word === b[i]);
}
