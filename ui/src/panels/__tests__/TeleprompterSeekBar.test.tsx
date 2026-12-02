import { Profiler } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TeleprompterState } from "../../api/types";
import { TeleprompterSeekBar } from "../Teleprompter";

const stateOf = (over: Partial<TeleprompterState>) =>
  ({
    script: "x".repeat(400),
    speed: 2,
    fontSize: 64,
    mirror: false,
    offset: 0,
    playing: false,
    caesuraSecs: 0.75,
    countdownSecs: 0,
    countdownRemaining: 0,
    skipWords: [],
    bindings: {},
    ...over,
  }) as unknown as TeleprompterState;

const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)));

// Gemini's review, O-2 (2026-12-01): while playing, the seek bar set React
// state every frame, re-rendering 60 times a second, and went on doing so in
// the projector while its controls were faded out of sight.
describe("TeleprompterSeekBar — while playing", () => {
  afterEach(() => vi.restoreAllMocks());

  it("re-renders when the character changes, not every frame", async () => {
    let renders = 0;
    render(
      <Profiler id="seek" onRender={() => renders++}>
        <TeleprompterSeekBar
          state={stateOf({ playing: true, speed: 2 })}
          caesuras={[]}
          onSeek={() => {}}
        />
      </Profiler>,
    );
    await act(async () => {});
    renders = 0;
    // Outside `act`, which would hold every update and flush them as one:
    // React renders here as it does in the app. 300 ms at 2 characters a
    // second moves at most one character, where every frame (about 18 of
    // them) used to re-render.
    const actEnv = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    actEnv.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      await new Promise((done) => setTimeout(done, 300));
    } finally {
      actEnv.IS_REACT_ACT_ENVIRONMENT = true;
    }
    expect(renders).toBeLessThanOrEqual(2);
  });

  it("asks for no frames while hidden", async () => {
    const frames = vi.spyOn(window, "requestAnimationFrame");
    render(
      <TeleprompterSeekBar
        state={stateOf({ playing: true })}
        caesuras={[]}
        onSeek={() => {}}
        hidden
      />,
    );
    await act(async () => {});
    frames.mockClear();
    await wait(120);
    expect(frames).not.toHaveBeenCalled();
  });

  it("still fills the track to where the read is", async () => {
    const view = render(
      <TeleprompterSeekBar state={stateOf({ offset: 100 })} caesuras={[]} onSeek={() => {}} />,
    );
    await wait(40);
    const fill = view.container.querySelector<HTMLElement>("[data-testid='seek-fill']");
    expect(fill?.style.width).toBe("25%");
    expect(view.getByRole("slider").getAttribute("aria-valuenow")).toBe("100");
  });
});
