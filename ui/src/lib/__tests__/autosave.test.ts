// Gemini's review, B-3 (2026-12-01): the 800 ms autosave timer was never
// cancelled or flushed. A script deleted within it was written back to disk;
// one renamed within it was written under its old name, a duplicate; and the
// window closed within it lost the last edit.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { makeAutosave } from "../autosave";

describe("the editor's autosave", () => {
  let saved: [string, string][];
  const autosave = () => makeAutosave((name, text) => saved.push([name, text]), 800);

  beforeEach(() => {
    saved = [];
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("saves after a moment of quiet, once", () => {
    const a = autosave();
    a.edit("song", "one");
    a.edit("song", "one two");
    vi.advanceTimersByTime(1000);
    expect(saved).toEqual([["song", "one two"]]);
  });

  it("writes nothing back for a script deleted while its save waited", () => {
    const a = autosave();
    a.edit("song", "edited");
    a.deleted("song");
    vi.advanceTimersByTime(1000);
    expect(saved).toEqual([]);
  });

  it("saves under the new name a script renamed while its save waited", () => {
    const a = autosave();
    a.edit("song", "edited");
    a.renamed("song", "ballad");
    vi.advanceTimersByTime(1000);
    expect(saved).toEqual([["ballad", "edited"]]);
  });

  it("saves the waiting edit at once when flushed (another script opened, the window closed)", () => {
    const a = autosave();
    a.edit("song", "last words");
    a.flush();
    expect(saved).toEqual([["song", "last words"]]);
    vi.advanceTimersByTime(1000);
    expect(saved).toHaveLength(1);
  });

  it("leaves another script's waiting save alone on a rename or a delete", () => {
    const a = autosave();
    a.edit("song", "edited");
    a.renamed("other", "else");
    a.deleted("else");
    vi.advanceTimersByTime(1000);
    expect(saved).toEqual([["song", "edited"]]);
  });
});
