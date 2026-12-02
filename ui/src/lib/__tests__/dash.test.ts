// Gemini's review, B-8 (2026-12-01): the caret is a UTF-16 offset, but the
// second-dash step counted characters (`Array.from`). After an emoji, or any
// character outside the Basic Multilingual Plane, the two disagree, and typing
// `--` cut the script in the wrong place.

import { describe, expect, it } from "vitest";

import { secondDash } from "../dash";

describe("the editor's second dash", () => {
  it("makes a fenced caesura after a word", () => {
    const raw = "pause-";
    expect(secondDash(raw, raw.length)).toEqual({ text: "pause -- ", caret: 9 });
  });

  it("leaves a lone dash, and a third, alone", () => {
    expect(secondDash("pause", 5)).toBeNull();
    expect(secondDash("a--", 3)).toBeNull();
  });

  it("cuts in the right place after an emoji", () => {
    const raw = "🎤 sing-";
    const done = secondDash(raw, raw.length);
    expect(done?.text).toBe("🎤 sing -- ");
    expect(done?.caret).toBe("🎤 sing -- ".length);
  });

  it("keeps the text after the caret, emoji and all", () => {
    const raw = "🎤 a- 🎶 b";
    const caret = "🎤 a-".length;
    expect(secondDash(raw, caret)?.text).toBe("🎤 a --  🎶 b");
  });
});
