import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Transport } from "../Transport";

// Gemini's review, B-9 (2026-12-01): a second step button pressed during a
// hold, or the window losing focus mid-hold, left the first hold's timer
// stepping forever; and the step buttons did nothing from the keyboard.
describe("Transport — the step buttons", () => {
  const back = vi.fn();
  const forward = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    back.mockClear();
    forward.mockClear();
    render(
      <Transport
        playing={false}
        onTop={() => {}}
        onStepBack={back}
        onStepForward={forward}
        onSlower={() => {}}
        onFaster={() => {}}
        onPlayPause={() => {}}
        onStop={() => {}}
      />,
    );
  });
  afterEach(() => vi.useRealTimers());

  const rewind = () => screen.getByRole("button", { name: "Rewind" });
  const fastForward = () => screen.getByRole("button", { name: "Fast-forward" });

  it("a second press ends the first hold", () => {
    fireEvent.pointerDown(rewind());
    fireEvent.pointerDown(fastForward());
    fireEvent.pointerUp(fastForward());
    back.mockClear();
    forward.mockClear();
    act(() => vi.advanceTimersByTime(1_000));
    expect(back).not.toHaveBeenCalled();
    expect(forward).not.toHaveBeenCalled();
  });

  it("losing focus ends a hold", () => {
    fireEvent.pointerDown(rewind());
    fireEvent.blur(rewind());
    back.mockClear();
    act(() => vi.advanceTimersByTime(1_000));
    expect(back).not.toHaveBeenCalled();
  });

  it("Enter and Space step once each", () => {
    fireEvent.keyDown(rewind(), { key: "Enter" });
    fireEvent.keyDown(fastForward(), { key: " " });
    expect(back).toHaveBeenCalledTimes(1);
    expect(forward).toHaveBeenCalledTimes(1);
  });
});
