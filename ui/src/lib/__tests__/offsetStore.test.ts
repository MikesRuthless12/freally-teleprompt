import { describe, expect, it, vi } from "vitest";

import { createOffsetStore } from "../offsetStore";

describe("an offset store", () => {
  it("holds its value and tells its subscribers of a change", () => {
    const store = createOffsetStore(3);
    const heard = vi.fn();
    const off = store.subscribe(heard);
    expect(store.get()).toBe(3);
    store.set(7);
    expect(store.get()).toBe(7);
    expect(heard).toHaveBeenCalledTimes(1);
    off();
    store.set(9);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("tells no one when the value has not changed", () => {
    const store = createOffsetStore(5);
    const heard = vi.fn();
    store.subscribe(heard);
    store.set(5);
    expect(heard).not.toHaveBeenCalled();
  });
});
