// ⛔⛔ THE FREALLY INTRO (the owner, 2026-12-04, every Freally desktop app): the app's logo with
// freallyproducts.com's scanner sweeping down it twice (2 s each), silent, on the app's first
// run only, then the app ("it can just be literally a first run splash screen and literally
// never show again"; "no music, nothing else"). The intro kit's `scan` layer, synced, never
// edited here. Pinned: the page plays the kit's scanner and hands over after it; its timings
// agree with the kit, the stylesheet and Rust's watchdog; the main window waits hidden; the
// logo is the app's own icon.

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { LEAVE_MS, SCAN_MS, STILL_MS, SWEEPS } from "../intro-kit/scan/scan.js";
import { playIntro } from "./play";

const UI = resolve(__dirname, "..", "..");
const TAURI = resolve(UI, "..", "src-tauri");
const read = (...p: string[]) => readFileSync(join(...p), "utf8");
const CSS = read(UI, "src", "splash", "window.css");
const ENTRY = read(UI, "src", "splash", "entry.ts");
const RUST = read(TAURI, "src", "splash.rs");

afterEach(() => vi.useRealTimers());

describe("the Freally intro", () => {
  it("is the kit's scanner, twice in four seconds, silent", () => {
    expect(SWEEPS).toBe(2);
    expect(SCAN_MS).toBe(4000);
    expect(ENTRY).toMatch(/intro-kit\/scan\/scan\.css/);
    expect(ENTRY).not.toMatch(/Audio|\.wav|cursor-kit|canvas/);
  });

  it("hands over after the sweeps and the fade, never before", async () => {
    vi.useFakeTimers();
    const root = document.createElement("div");
    document.body.append(root);
    const finish = vi.fn();
    playIntro(root, { logo: "logo.png", finish, reducedMotion: false });
    expect(root.querySelector(".freally-scan img.freally-scan__logo")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(SCAN_MS + LEAVE_MS - 1);
    expect(finish).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it("under reduced motion: the still, then the app", async () => {
    vi.useFakeTimers();
    const root = document.createElement("div");
    const finish = vi.fn();
    playIntro(root, { logo: "logo.png", finish, reducedMotion: true });
    await vi.advanceTimersByTimeAsync(STILL_MS + LEAVE_MS);
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it("keeps one schedule: the kit, the stylesheet and Rust's watchdog", () => {
    expect(Number(/--play-duration:\s*(\d+)ms/.exec(CSS)?.[1])).toBe(SCAN_MS);
    expect(Number(/--leave-duration:\s*(\d+)ms/.exec(CSS)?.[1])).toBe(LEAVE_MS);
    const rust = /SPLASH_MS: u64 = (\d+) \+ (\d+);/.exec(RUST);
    expect([Number(rust?.[1]), Number(rust?.[2])]).toEqual([SCAN_MS, LEAVE_MS]);
  });

  it("comes first: the main window starts hidden and Rust shows it at the hand-over", () => {
    const conf = JSON.parse(read(TAURI, "tauri.conf.json")) as {
      app: { windows: { label: string; visible?: boolean }[] };
    };
    expect(conf.app.windows.find((w) => w.label === "main")?.visible).toBe(false);
  });

  it("shows the app's own icon", () => {
    const ours = readFileSync(join(UI, "src", "splash", "logo.png"));
    const icon = readFileSync(join(TAURI, "icons", "icon.png"));
    expect(ours.equals(icon)).toBe(true);
  });
});
