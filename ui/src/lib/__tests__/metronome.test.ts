// Gemini's review, B-16 (2026-12-01): a metronome started without a click in
// the page (a global hotkey, a remote) made its AudioContext `suspended`
// under the autoplay policy, and nothing ever resumed it: the click stayed
// silent for the whole read.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Metronome } from "../metronome";

const resumes = vi.fn(() => Promise.resolve());

class SuspendedContext {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resume = resumes;
  close = () => Promise.resolve();
  createOscillator = () => ({
    frequency: { value: 0 },
    type: "sine",
    connect: (next: unknown) => next,
    start: () => {},
    stop: () => {},
  });
  createGain = () => ({
    gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
    connect: (next: unknown) => next,
  });
}

describe("the metronome's audio context", () => {
  beforeEach(() => {
    resumes.mockClear();
    vi.stubGlobal("AudioContext", SuspendedContext);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is resumed when it starts suspended", () => {
    const m = new Metronome();
    m.start({ bpm: 120, readSec: 0, beatsPerBar: 4 });
    m.stop();
    expect(resumes).toHaveBeenCalled();
  });
});
