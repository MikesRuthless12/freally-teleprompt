/**
 * The editor's autosave: an edit is written to disk a moment after typing
 * stops (FT-10/FT-11).
 *
 * The waiting save follows its script. The timer was never cancelled or
 * flushed, so a script deleted while its save waited was written back to
 * disk, one renamed was written under its old name as a duplicate, and the
 * window closed within the wait lost the last edit (Gemini's review, B-3).
 */
export interface Autosave {
  /** The script `name` now reads `text`: saved after `delayMs` of quiet. */
  edit(name: string, text: string): void;
  /** Save what is waiting now, if anything: before another script opens, and
   *  as the window goes. */
  flush(): void;
  /** The script was renamed on disk: its waiting save goes to the new name. */
  renamed(from: string, to: string): void;
  /** The script was deleted on disk: its waiting save is dropped. */
  deleted(name: string): void;
}

export function makeAutosave(
  save: (name: string, text: string) => void,
  delayMs: number,
): Autosave {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let waiting: { name: string; text: string } | null = null;

  const cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const flush = () => {
    cancel();
    const due = waiting;
    waiting = null;
    if (due) save(due.name, due.text);
  };

  return {
    edit(name, text) {
      // A save waiting for another script is that script's: written now.
      if (waiting && waiting.name !== name) flush();
      waiting = { name, text };
      cancel();
      timer = setTimeout(flush, delayMs);
    },
    flush,
    renamed(from, to) {
      if (waiting?.name === from) waiting = { ...waiting, name: to };
    },
    deleted(name) {
      if (waiting?.name !== name) return;
      cancel();
      waiting = null;
    },
  };
}
