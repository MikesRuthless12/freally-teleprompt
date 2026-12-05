import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Settings } from "../../api/types";
import { SettingsDialog } from "../Settings";

// The dialog is the client half of the draft/apply pattern; the backend calls
// are the only thing it does to the outside world, so that is what we stub. The
// `settingsSet` signature is given explicitly so `mock.calls[0][0]` stays typed
// as the draft — these tests assert on exactly what would have been sent.
// `lanMirrorStatus` is stubbed because the dialog reads the mirror's LIVE state
// on every open (FT-12); it must not be a draft field.
const settingsSet = vi.fn<(next: Settings) => Promise<void>>();
vi.mock("../../api/commands", () => ({
  settingsSet: (next: Settings) => settingsSet(next),
  lanMirrorStatus: () => Promise.resolve({ running: false, url: null, error: null }),
  lanMirrorOpen: () => Promise.resolve(),
  // Applying reconciles the tray, whose menu labels are localised here.
  traySync: () => Promise.resolve(),
  // Dictation availability (FT-33); unavailable in this environment.
  speechCapability: () =>
    Promise.resolve({ available: false, engine: "none", detail: "not available" }),
}));

const BASE: Settings = {
  language: "en",
  theme: "dark",
  speed: 12,
  fontSize: 48,
  caesuraSecs: 0.75,
  countdownSecs: 0,
  mirror: false,
  look: {
    fontFamily: "system",
    fontWeight: 500,
    textColor: "#ffffff",
    marginPct: 8,
    lineHeight: 1.5,
    guidePct: 12,
  },
  minimizeToTray: false,
  lanEnabled: false,
  lanAllInterfaces: false,
  lanPort: 7346,
  autocomplete: true,
  autocompleteLanguage: "auto",
  dictationEnabled: false,
  charsPerBeat: 3.5,
  beatsPerBar: 4,
  metronome: false,
  skipWords: [],
  bindings: {},
  recentScripts: [],
  acceptedEulaVersion: "2026-07-21",
  onboardingSeen: true,
  colorVision: "none",
  contrast: "system",
  reduceMotion: "system",
  textScale: 1,
};

/** The theme `<select>`, found the way a screen-reader user would. */
const themeSelect = () => screen.getByRole("combobox", { name: "Theme" });

function renderDialog(
  open: boolean,
  onClose = vi.fn(),
  onApplied = vi.fn(),
  onReplayTour = vi.fn(),
) {
  return render(
    <SettingsDialog
      open={open}
      settings={BASE}
      onClose={onClose}
      onApplied={onApplied}
      onReplayTour={onReplayTour}
    />,
  );
}

describe("SettingsDialog — the draft/apply contract", () => {
  beforeEach(() => {
    settingsSet.mockReset();
    settingsSet.mockResolvedValue(undefined);
  });

  it("does not touch the backend while the user is editing", () => {
    renderDialog(true);
    fireEvent.change(themeSelect(), { target: { value: "light" } });
    expect(themeSelect()).toHaveValue("light");
    expect(settingsSet).not.toHaveBeenCalled();
  });

  it("sends the whole draft on Apply", () => {
    renderDialog(true);
    fireEvent.change(themeSelect(), { target: { value: "light" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(settingsSet).toHaveBeenCalledTimes(1);
    expect(settingsSet.mock.calls[0][0]).toMatchObject({ ...BASE, theme: "light" });
  });

  it("keeps EULA acceptance in the payload — the backend ignores it, but we never blank it", () => {
    renderDialog(true);
    // An edit first: Apply on an unchanged draft deliberately writes nothing
    // (see the next test), so without one there would be no payload to inspect.
    fireEvent.change(themeSelect(), { target: { value: "light" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(settingsSet.mock.calls[0][0].acceptedEulaVersion).toBe("2026-07-21");
  });

  /**
   * Apply is disabled — and refuses — when nothing has changed. A settings write
   * is not free: it re-validates, re-broadcasts to every surface, and restarts
   * the LAN mirror. Doing all that because someone pressed a button twice would
   * be a visible hitch for no reason.
   */
  it("writes nothing when the draft is unchanged", () => {
    renderDialog(true);
    const applyButton = screen.getByRole("button", { name: "Apply" });
    expect(applyButton).toBeDisabled();
    fireEvent.click(applyButton);
    expect(settingsSet).not.toHaveBeenCalled();
  });

  /**
   * The regression this component was rewritten for: edit → Cancel → reopen must
   * show the ORIGINAL values. `settings` is unchanged across that sequence
   * (nothing was applied), so re-seeding on the prop alone would leave the
   * abandoned draft on screen and make "Cancel" a lie.
   */
  it("discards an abandoned draft when reopened after Cancel", () => {
    const onClose = vi.fn();
    const { rerender } = renderDialog(true, onClose);

    fireEvent.change(themeSelect(), { target: { value: "light" } });
    expect(themeSelect()).toHaveValue("light");

    // Cancel: the parent closes the dialog without applying anything.
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
    rerender(
      <SettingsDialog
        open={false}
        settings={BASE}
        onClose={onClose}
        onApplied={vi.fn()}
        onReplayTour={vi.fn()}
      />,
    );

    // Reopen with the SAME settings object.
    rerender(
      <SettingsDialog
        open={true}
        settings={BASE}
        onClose={onClose}
        onApplied={vi.fn()}
        onReplayTour={vi.fn()}
      />,
    );
    expect(themeSelect()).toHaveValue("dark");
    expect(settingsSet).not.toHaveBeenCalled();
  });

  it("renders nothing at all when closed", () => {
    renderDialog(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("SettingsDialog — FT-50", () => {
  beforeEach(() => {
    settingsSet.mockReset();
    settingsSet.mockResolvedValue(undefined);
  });

  it("offers all three themes, including following the system", () => {
    renderDialog(true);
    const options = [...themeSelect().querySelectorAll("option")].map((o) => o.value);
    expect(options).toEqual(["system", "dark", "light"]);
  });

  it("sends the system theme through the same draft as any other preference", () => {
    renderDialog(true);
    fireEvent.change(themeSelect(), { target: { value: "system" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(settingsSet.mock.calls[0][0].theme).toBe("system");
  });

  /**
   * `onboardingSeen` is one of the three fields Rust preserves across `set`.
   * The UI's half of that contract is simply never to drop it from the draft —
   * the same rule the voice fields have, and the same way it gets broken:
   * someone builds the draft field-by-field instead of spreading the whole
   * settings object.
   */
  it("keeps the onboarding flag in the payload rather than blanking it", () => {
    renderDialog(true);
    fireEvent.change(themeSelect(), { target: { value: "light" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(settingsSet.mock.calls[0][0].onboardingSeen).toBe(true);
  });

  it("asks the shell to replay the tour, and writes no settings doing it", () => {
    const onReplayTour = vi.fn();
    renderDialog(true, vi.fn(), vi.fn(), onReplayTour);
    fireEvent.click(screen.getByTestId("settings-tour-replay"));
    expect(onReplayTour).toHaveBeenCalledTimes(1);
    // Replaying the tour is an action, not a preference — it must not smuggle
    // a settings write in behind the draft/apply contract.
    expect(settingsSet).not.toHaveBeenCalled();
  });

  /**
   * The tablist bug this fixes: a search that hides the selected category left
   * `active` pointing at a tab that is no longer rendered, so NOTHING reported
   * itself selected while the pane went on showing the first visible category.
   */
  it("marks the tab whose pane is actually shown, even when a search hides the selection", () => {
    renderDialog(true);
    // "General" is selected on open, and does not match this search.
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "guide" } });
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(1);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[0]).toHaveAttribute("id", "settings-tab-appearance");
  });
});

// Gemini's review, B-2 (2026-12-01): the skip-words box split, trimmed and
// dropped blank lines on every keystroke, so Enter and a space typed at the
// end of a line vanished before the next character came. It keeps what is
// typed, and makes the list on Apply.
describe("SettingsDialog — the skip-words box", () => {
  beforeEach(() => {
    settingsSet.mockReset();
    settingsSet.mockResolvedValue(undefined);
  });

  it("keeps Enter and spaces while typing, and makes the list on Apply", () => {
    renderDialog(true);
    fireEvent.click(screen.getByRole("tab", { name: "Timing" }));
    const box = screen.getByTestId("settings-skip-words") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "Chorus\n" } });
    expect(box.value).toBe("Chorus\n");
    fireEvent.change(box, { target: { value: "Chorus\nstage " } });
    expect(box.value).toBe("Chorus\nstage ");
    fireEvent.change(box, { target: { value: "Chorus\nstage note\n\n" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(settingsSet.mock.calls[0][0].skipWords).toEqual(["Chorus", "stage note"]);
  });

  it("shows the stored list again after Cancel, not what was typed", () => {
    const props = { onClose: vi.fn(), onApplied: vi.fn(), onReplayTour: vi.fn() };
    const stored = { ...BASE, skipWords: ["Chorus"] };
    const { rerender } = render(<SettingsDialog open settings={stored} {...props} />);
    fireEvent.click(screen.getByRole("tab", { name: "Timing" }));
    const box = () => screen.getByTestId("settings-skip-words") as HTMLTextAreaElement;
    fireEvent.change(box(), { target: { value: "Chorus\nnot kept" } });

    // Cancel, then open again: the draft is the stored settings once more.
    rerender(<SettingsDialog open={false} settings={stored} {...props} />);
    rerender(<SettingsDialog open settings={stored} {...props} />);
    fireEvent.click(screen.getByRole("tab", { name: "Timing" }));
    expect(box().value).toBe("Chorus");
  });
});

describe("SettingsDialog — Accessibility (2026-12-05)", () => {
  beforeEach(() => {
    settingsSet.mockReset();
    settingsSet.mockResolvedValue(undefined);
  });

  const openPane = () => fireEvent.click(screen.getByRole("tab", { name: "Accessibility" }));

  it("offers colour vision, contrast, motion and text size, following the system by default", () => {
    renderDialog(true);
    openPane();
    const options = (name: string) =>
      [...screen.getByRole("combobox", { name }).querySelectorAll("option")].map((o) => o.value);
    expect(options("Colour vision")).toEqual(["none", "red-green", "blue-yellow", "mono"]);
    expect(options("Contrast")).toEqual(["system", "normal", "high"]);
    expect(options("Motion")).toEqual(["system", "on", "off"]);
    expect(screen.getByRole("combobox", { name: "Contrast" })).toHaveValue("system");
    expect(screen.getByRole("slider", { name: "Text size — 100%" })).toHaveValue("100");
  });

  it("stores the choices only on Apply, through the same draft", () => {
    renderDialog(true);
    openPane();
    fireEvent.change(screen.getByRole("combobox", { name: "Colour vision" }), {
      target: { value: "red-green" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Contrast" }), {
      target: { value: "high" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Text size — 100%" }), {
      target: { value: "150" },
    });
    expect(settingsSet).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(settingsSet.mock.calls[0][0]).toMatchObject({
      ...BASE,
      colorVision: "red-green",
      contrast: "high",
      textScale: 1.5,
    });
  });
});
