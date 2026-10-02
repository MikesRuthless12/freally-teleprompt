import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Settings } from "../../api/types";
import { getLocale } from "../../i18n/t";
import { SettingsDialog } from "../Settings";

// The dialog is the client half of the draft/apply pattern; the backend calls
// are the only thing it does to the outside world, so that is what we stub. The
// `settingsSet` signature is given explicitly so `mock.calls[0][0]` stays typed
// as the draft — these tests assert on exactly what would have been sent.
// `lanMirrorStatus` is stubbed because the dialog reads the mirror's LIVE state
// on every open (FT-12); it must not be a draft field.
const settingsSet = vi.fn<(next: Settings) => Promise<void>>();
// "Report this" (owner, 2026-10-01): which failed saves Rust kept an id for.
const reportFind = vi.fn<(message: string) => Promise<number | null>>();
const reportOpen = vi.fn<(report: number, lang: string) => Promise<void>>();
vi.mock("../../api/commands", () => ({
  settingsSet: (next: Settings) => settingsSet(next),
  reportFind: (message: string) => reportFind(message),
  reportOpen: (report: number, lang: string) => reportOpen(report, lang),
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

/**
 * ⛔ Owner, 2026-10-01: a failed save that is the app's own failure (Rust made
 * it a fault, so `report_find` has an id for its words) offers a Report button;
 * a refusal offers none.
 */
describe("SettingsDialog — Report this", () => {
  beforeEach(() => {
    settingsSet.mockReset();
    reportFind.mockReset();
    reportOpen.mockReset();
    reportOpen.mockResolvedValue(undefined);
  });

  const applyAnEdit = () => {
    renderDialog(true);
    fireEvent.change(themeSelect(), { target: { value: "light" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  };

  it("offers a report beside a failed save that is the app's own failure", async () => {
    const failure = "could not save settings: the volume is read-only";
    settingsSet.mockRejectedValue(failure);
    reportFind.mockImplementation((message) => Promise.resolve(message === failure ? 7 : null));
    applyAnEdit();
    expect(await screen.findByText(failure)).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Report" }));
    await waitFor(() => expect(reportOpen).toHaveBeenCalledWith(7, getLocale()));
  });

  it("offers none beside a refusal", async () => {
    settingsSet.mockRejectedValue("a refusal, not a failure");
    reportFind.mockResolvedValue(null);
    applyAnEdit();
    expect(await screen.findByText("a refusal, not a failure")).toBeInTheDocument();
    await waitFor(() => expect(reportFind).toHaveBeenCalledWith("a refusal, not a failure"));
    expect(screen.queryByRole("button", { name: "Report" })).toBeNull();
  });
});
