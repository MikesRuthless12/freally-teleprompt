// Gemini's review, B-7 (2026-12-01): the projector window never read the
// settings, so on an Arabic, German or Japanese install its transport and
// hints stayed in English, laid out left to right.

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Settings } from "../../api/types";
import { useSettingsLocale } from "../useSettingsLocale";

const h = vi.hoisted(() => ({
  stored: { language: "ar", theme: "dark" } as Partial<Settings>,
  changed: null as ((s: Settings) => void) | null,
}));
vi.mock("../../api/commands", () => ({
  settingsGet: () => Promise.resolve(h.stored as Settings),
}));
vi.mock("../../api/events", () => ({
  onSettingsChanged: (handler: (s: Settings) => void) => {
    h.changed = handler;
    return Promise.resolve(() => {
      h.changed = null;
    });
  },
}));

describe("a window that is not the operator's", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("dir");
    document.documentElement.removeAttribute("lang");
  });

  it("takes the stored language and its direction", async () => {
    renderHook(() => useSettingsLocale());
    await act(async () => {});
    expect(document.documentElement.getAttribute("lang")).toBe("ar");
    expect(document.documentElement.getAttribute("dir")).toBe("rtl");
  });

  it("follows a language saved while it is open", async () => {
    renderHook(() => useSettingsLocale());
    await act(async () => {});
    act(() => h.changed?.({ language: "de", theme: "dark" } as Settings));
    expect(document.documentElement.getAttribute("lang")).toBe("de");
    expect(document.documentElement.getAttribute("dir")).toBe("ltr");
  });
});
