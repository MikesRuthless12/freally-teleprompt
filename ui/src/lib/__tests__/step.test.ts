// Gemini's review, B-9 (2026-12-01): in Read Aloud the step buttons moved the
// shared scroll, not the read-aloud position, so the speech never moved.
// Read Aloud now steps its own offset, clamped as the engine clamps.

import { describe, expect, it } from "vitest";

import { STEP_CHARS, steppedOffset } from "../step";

describe("a read-aloud step", () => {
  it("moves the engine's default step when none is given", () => {
    expect(steppedOffset(20, undefined, 100, 1)).toBe(20 + STEP_CHARS);
    expect(steppedOffset(20, undefined, 100, -1)).toBe(20 - STEP_CHARS);
  });

  it("moves by the size given, in either sign", () => {
    expect(steppedOffset(20, 3, 100, 1)).toBe(23);
    expect(steppedOffset(20, -3, 100, -1)).toBe(17);
  });

  it("stops at the top and at the end", () => {
    expect(steppedOffset(2, undefined, 100, -1)).toBe(0);
    expect(steppedOffset(98, undefined, 100, 1)).toBe(100);
  });
});
