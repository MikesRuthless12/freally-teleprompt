import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { TeleprompterState } from "../../api/types";
import { TeleprompterScroller } from "../Teleprompter";

const idle = {
  script: "Good evening, and welcome.",
  speed: 12,
  fontSize: 64,
  look: {
    fontFamily: "sans",
    fontWeight: 500,
    textColor: "#ffffff",
    marginPct: 6,
    lineHeight: 1.4,
    guidePct: 33,
  },
  mirror: false,
  offset: 0,
  playing: false,
  caesuraSecs: 0.75,
  countdownSecs: 0,
  countdownRemaining: 0,
  skipWords: [],
  bindings: {},
} as unknown as TeleprompterState;

const ACCENT = "var(--color-havoc-accent)";

// Gemini's review, O-1 (2026-12-01), and the fleet's "nothing moves while
// idle": with Read Aloud ticked, the scroller ran a 60 FPS frame loop even
// while nothing was being spoken.
describe("TeleprompterScroller — Read Aloud while idle", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("asks for no frames while nothing moves", async () => {
    const frames = vi.spyOn(window, "requestAnimationFrame");
    render(<TeleprompterScroller state={idle} overrideOffset={0} />);
    await act(async () => {});
    frames.mockClear();
    await act(() => new Promise((done) => setTimeout(done, 120)));
    expect(frames).not.toHaveBeenCalled();
  });

  it("still lights the text up to where Read Aloud has reached", async () => {
    const view = render(<TeleprompterScroller state={idle} overrideOffset={0} />);
    await act(async () => {});
    view.rerender(<TeleprompterScroller state={idle} overrideOffset={5} />);
    await act(() => new Promise((done) => setTimeout(done, 40)));
    const chars = view.container.querySelectorAll<HTMLElement>("[data-ch]");
    expect(chars[4].style.color).toBe(ACCENT);
    expect(chars[5].style.color).toBe("");
  });
});

// Gemini's review, O-3 (2026-12-01): every engine broadcast (each keystroke,
// each scrub step) found every character span again and cleared three styles
// on each, up to 200,000 of them, before lighting from zero.
describe("TeleprompterScroller — a broadcast touches only what changed", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  const at = (offset: number, script = idle.script) =>
    ({ ...idle, offset, script }) as TeleprompterState;
  const spans = (root: HTMLElement) => root.querySelectorAll<HTMLElement>("[data-ch]");

  it("a new offset leaves the spans it does not light alone", async () => {
    const view = render(<TeleprompterScroller state={at(2)} />);
    await act(async () => {});
    // A mark no render writes, far past the read: a full rescan wipes it.
    spans(view.container)[20].style.opacity = "0.99";
    view.rerender(<TeleprompterScroller state={at(6)} />);
    await act(async () => {});
    expect(spans(view.container)[20].style.opacity).toBe("0.99");
    expect(spans(view.container)[5].style.color).toBe(ACCENT);
  });

  it("a seek back unlights what it passes", async () => {
    const view = render(<TeleprompterScroller state={at(10)} />);
    await act(async () => {});
    view.rerender(<TeleprompterScroller state={at(3)} />);
    await act(async () => {});
    const chars = spans(view.container);
    expect(chars[2].style.color).toBe(ACCENT);
    expect(chars[3].style.color).toBe("");
    expect(chars[9].style.color).toBe("");
  });

  it("an edited script starts from a clean slate", async () => {
    const view = render(<TeleprompterScroller state={at(10)} />);
    await act(async () => {});
    view.rerender(<TeleprompterScroller state={at(0, "Different words entirely now.")} />);
    await act(async () => {});
    for (const span of spans(view.container)) expect(span.style.color).toBe("");
  });
});
