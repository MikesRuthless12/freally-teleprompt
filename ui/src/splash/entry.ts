// The Freally intro's own transparent window (`splash.html`): the scanner over the app's icon,
// silent, on the first run only (`src-tauri/src/splash.rs` opens it only then). ⛔ No fleet
// cursor here: the window lets every click and move through to whatever is under it, so the
// pointer over it is the person's own.
import { invoke } from "@tauri-apps/api/core";

import "../intro-kit/scan/scan.css";
import "./window.css";
import logo from "./logo.png";
import { playIntro } from "./play";

const root = document.getElementById("splash-root");
if (!root) throw new Error("missing #splash-root");

const reducedMotion =
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let done = false;
playIntro(root, {
  logo,
  reducedMotion,
  finish: () => {
    if (done) return;
    done = true;
    void invoke("splash_finished", { playedThrough: true });
  },
});
