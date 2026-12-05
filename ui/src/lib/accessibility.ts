/**
 * Settings ▸ Accessibility, applied (the owner, 2026-12-04: really good
 * accessibility in every app). The logic is the UI kit's (`ui-kit/a11y.js`,
 * synced, never edited here): it writes `data-color-vision`, `data-contrast`
 * and `data-reduce-motion` on `<html>` and the text size as the page's zoom.
 * The colours each mode means for this app are in `styles/a11y.css`.
 *
 * "system" follows the OS, live: one watch for the document, like the theme's.
 */
import {
  applyAccessibility,
  resolveAccessibility,
  watchSystemAccessibility,
} from "../ui-kit/a11y.js";
import type { AccessibilitySettings } from "../ui-kit/a11y";

let current: Partial<AccessibilitySettings> = {};
let stopWatching: (() => void) | null = null;

export function applyAccessibilitySettings(settings: Partial<AccessibilitySettings>): void {
  if (typeof document === "undefined") return;
  current = settings;
  applyAccessibility(resolveAccessibility(settings));
  if (!stopWatching && typeof window !== "undefined" && typeof window.matchMedia === "function") {
    stopWatching = watchSystemAccessibility(() =>
      applyAccessibility(resolveAccessibility(current)),
    );
  }
}
