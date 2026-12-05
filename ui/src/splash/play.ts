/**
 * ⛔⛔ THE FREALLY INTRO (the owner, 2026-12-04, every Freally desktop app): the app's logo with
 * freallyproducts.com's scanner sweeping down it twice (2 s each), silent, on the app's first
 * run only, then the app. The intro kit's `scan` layer draws it (synced into `src/intro-kit/`,
 * never edited here); this plays it once and says when it is done.
 */
import { LEAVE_MS, mountScan, scanLength } from "../intro-kit/scan/scan.js";

/** Mounts the scanner over the logo in `root`, then, after the sweeps (or the still under
 *  reduced motion) and the fade, calls `finish` once. */
export function playIntro(
  root: HTMLElement,
  { logo, finish, reducedMotion }: { logo: string; finish: () => void; reducedMotion: boolean },
): void {
  mountScan(root, { logo });
  root.dataset.playing = "true";
  setTimeout(() => {
    root.dataset.leaving = "true";
    setTimeout(finish, LEAVE_MS);
  }, scanLength({ reducedMotion }));
}
