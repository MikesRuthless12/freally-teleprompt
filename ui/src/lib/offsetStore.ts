import { useSyncExternalStore } from "react";

/**
 * One offset, held outside React state, that a few components subscribe to.
 *
 * Read Aloud moves its offset up to 60 times a second while it speaks. As
 * state in App it re-rendered the whole operator window (editor, toolbar,
 * open dialogs) for every move, to update the preview's highlight and
 * scrubber. Held here, only the components that show it re-render (Gemini's
 * review, O-5).
 */
export type OffsetStore = {
  get: () => number;
  /** Change the offset; subscribers hear of it only when it changed. */
  set: (offset: number) => void;
  subscribe: (onChange: () => void) => () => void;
};

export function createOffsetStore(initial = 0): OffsetStore {
  let offset = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => offset,
    set: (next) => {
      if (next === offset) return;
      offset = next;
      for (const listener of listeners) listener();
    },
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
      };
    },
  };
}

/** The store's offset, re-rendering the caller when it changes. */
export function useOffset(store: OffsetStore): number {
  return useSyncExternalStore(store.subscribe, store.get);
}
