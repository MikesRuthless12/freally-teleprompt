// Gemini's review, O-5 (2026-12-01): Read Aloud's offset was state in App,
// set up to 60 times a second while it spoke, so every spoken word re-rendered
// the whole operator window (editor, toolbar, open dialogs) to move the
// preview's highlight and scrubber.

import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { TeleprompterState } from "../../api/types";
import { createOffsetStore } from "../../lib/offsetStore";
import { PreviewColumn } from "../PreviewColumn";

const state = {
  script: "x".repeat(400),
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

describe("PreviewColumn — Read Aloud's offset", () => {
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

  it("moves the preview without re-rendering what holds it", async () => {
    const store = createOffsetStore(0);
    let parentRenders = 0;
    function Shell() {
      parentRenders++;
      return (
        <PreviewColumn
          state={state}
          caesuras={[]}
          markers={[]}
          onSeek={() => {}}
          readAloudMode
          readAloudOffset={store}
          tempo={null}
        />
      );
    }
    render(<Shell />);
    await act(async () => {});
    const before = parentRenders;

    await act(async () => {
      store.set(100);
      await new Promise((done) => setTimeout(done, 40));
    });
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("100");
    expect(parentRenders).toBe(before);
  });

  it("follows the shared scroll when Read Aloud is off", async () => {
    const store = createOffsetStore(250);
    render(
      <PreviewColumn
        state={{ ...state, offset: 40 }}
        caesuras={[]}
        markers={[]}
        onSeek={() => {}}
        readAloudMode={false}
        readAloudOffset={store}
        tempo={null}
      />,
    );
    await act(() => new Promise((done) => setTimeout(done, 40)));
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("40");
  });
});
