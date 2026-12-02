// The editor's second dash: typing `-` just after a lone `-` makes a fenced
// ` -- ` caesura, caret kept after it, so a pause is two keystrokes, not five.

/** The text and caret after typing `-` at `start` in `raw`, or null when the
 *  dash is an ordinary one.
 *
 *  `start` is a UTF-16 offset, as the editor's caret is, so the text is cut
 *  in UTF-16 too. It counted characters (`Array.from`): after an emoji, or any
 *  character outside the Basic Multilingual Plane, the two disagreed and the
 *  script was cut in the wrong place (Gemini's review, B-8). A dash is one
 *  UTF-16 unit, so comparing single units is exact. */
export function secondDash(raw: string, start: number): { text: string; caret: number } | null {
  if (start > 0 && raw[start - 1] === "-" && raw[start - 2] !== "-") {
    const before = raw.slice(0, start - 1);
    const after = raw.slice(start);
    const insert = `${before.length > 0 && !/\s$/.test(before) ? " " : ""}-- `;
    return { text: before + insert + after, caret: before.length + insert.length };
  }
  return null;
}
