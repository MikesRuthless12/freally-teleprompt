// A step of the transport's rewind / fast-forward, for Read Aloud, which
// moves its own offset rather than the shared scroll (Gemini's review, B-9).

/** Mirror of the engine's `STEP_CHARS` (`teleprompter.rs`): a step given no
 *  size moves this many visible characters. */
export const STEP_CHARS = 5;

/** `offset` moved one step back (-1) or forward (1), clamped to the script,
 *  as the engine moves and clamps the shared scroll. `by` is the step's size
 *  in visible characters, its sign ignored; omitted means `STEP_CHARS`. */
export function steppedOffset(
  offset: number,
  by: number | undefined,
  total: number,
  direction: 1 | -1,
): number {
  const next = offset + direction * Math.abs(by ?? STEP_CHARS);
  return Math.min(Math.max(next, 0), total);
}
