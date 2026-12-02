// Gemini's review, O-5 (2026-12-01): the rehearsal's stopwatch was state in
// App, set four times a second, so a rehearsal re-rendered the whole operator
// window (editor, toolbar, open dialogs) four times a second to move one
// figure in the pace warning.

import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { TeleprompterState } from "../../api/types";
import { PaceWarning } from "../../components/PaceWarning";
import { useRehearsal } from "../useRehearsal";

const paused = {
  script: "x".repeat(600),
  speed: 12,
  offset: 0,
  playing: false,
  countdownRemaining: 0,
  caesuraSecs: 0.75,
  skipWords: [],
} as unknown as TeleprompterState;

describe("rehearsal — the stopwatch", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance"],
    });
  });
  afterEach(() => vi.useRealTimers());

  it("does not re-render its host as it ticks", () => {
    let renders = 0;
    renderHook(() => {
      renders++;
      return useRehearsal(paused, [], true);
    });
    const settled = renders;
    // Eight ticks, one `act` each (one `act` would batch them into a single
    // render): none of them may re-render the host.
    for (let i = 0; i < 8; i++) act(() => vi.advanceTimersByTime(250));
    expect(renders).toBe(settled);
  });

  it("the pace warning counts on its own, paused or not", () => {
    render(
      <PaceWarning state={paused} caesuras={[]} startedAtMs={performance.now()} startReadSec={0} />,
    );
    expect(screen.queryByTestId("pace-warning")).toBeNull();
    // Paused for five seconds: the read has not moved, the clock has.
    act(() => vi.advanceTimersByTime(5_000));
    expect(screen.getByTestId("pace-warning").textContent).toMatch(/Running long by/);
  });
});
