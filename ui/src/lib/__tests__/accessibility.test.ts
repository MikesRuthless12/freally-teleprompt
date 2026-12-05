/**
 * Settings ▸ Accessibility reaches the page (2026-12-05): the chokepoint that applies a
 * settings snapshot writes the UI kit's attributes and the text size as the zoom.
 */
import { afterEach, describe, expect, it } from "vitest";
import { applySettingsToDocument } from "../../i18n/t";

const root = () => document.documentElement;

afterEach(() => {
  applySettingsToDocument({ language: "en", theme: "dark" });
});

describe("accessibility settings on the page", () => {
  it("writes the colour vision, the contrast, the motion and the zoom", () => {
    applySettingsToDocument({
      language: "en",
      theme: "dark",
      colorVision: "red-green",
      contrast: "high",
      reduceMotion: "on",
      textScale: 1.5,
    });
    expect(root().getAttribute("data-color-vision")).toBe("red-green");
    expect(root().getAttribute("data-contrast")).toBe("high");
    expect(root().getAttribute("data-reduce-motion")).toBe("true");
    expect(root().style.zoom).toBe("1.5");
  });

  it("back to standard: no colour remap, normal contrast unless the OS asks, 100 %", () => {
    applySettingsToDocument({
      language: "en",
      theme: "dark",
      colorVision: "none",
      contrast: "normal",
      reduceMotion: "off",
      textScale: 1,
    });
    expect(root().hasAttribute("data-color-vision")).toBe(false);
    expect(root().getAttribute("data-contrast")).toBe("normal");
    expect(root().getAttribute("data-reduce-motion")).toBe("false");
    expect(root().style.zoom).toBe("");
  });
});
