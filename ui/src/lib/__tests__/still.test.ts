/**
 * NOTHING MOVES WHILE IDLE (the fleet's rule, owner 2026-11-22): an idle window draws nothing.
 *
 * Pinned here, from the source:
 *  - no stylesheet or component of the app's own holds an endless CSS animation (the synced
 *    kits are held by their own gates);
 *  - the prompter's two frame loops run only while the scroll plays (Gemini's review, O-1, O-2);
 *  - the LAN mirror's phone page polls fast only while the prompter plays, and slows to once a
 *    second while it is paused, instead of fetching the whole script ten times a second for ever.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = resolve(process.cwd(), "src");
const KITS = new Set(["intro-kit", "cursor-kit", "plot-kit", "eula-kit", "ui-kit"]);

function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (KITS.has(name) || name === "__tests__") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(css|tsx?)$/.test(name) && !/\.test\./.test(name)) out.push(path);
  }
  return out;
}

describe("nothing moves while idle", () => {
  it("no endless CSS animation in the app's own code", () => {
    const loops = files(SRC).filter((f) =>
      /animation[^;{}]*\binfinite\b|animation-iteration-count\s*:\s*infinite|iterations:\s*Infinity/.test(
        readFileSync(f, "utf8"),
      ),
    );
    expect(loops).toEqual([]);
  });

  it("the prompter's frame loops run only while the scroll plays", () => {
    const panel = readFileSync(join(SRC, "panels/Teleprompter.tsx"), "utf8");
    expect(panel).toMatch(/if \(!state\.playing\) \{\s*write\(\);/);
    expect(panel).toMatch(
      /if \(state\.playing && overrideOffset === undefined\) raf = requestAnimationFrame\(run\);/,
    );
    expect(panel).toMatch(/if \(hidden\) return;/);
  });

  it("the phone page polls fast only while playing, once a second while paused", () => {
    const page = readFileSync(resolve(process.cwd(), "../src-tauri/assets/mirror.js"), "utf8");
    expect(page).not.toMatch(/setInterval\(\s*poll/);
    const idle = Number((page.match(/IDLE_POLL_MS\s*=\s*(\d+)/) || [])[1]);
    expect(idle).toBeGreaterThanOrEqual(1000);
    expect(page).toMatch(/state\.playing \? POLL_MS : IDLE_POLL_MS/);
  });
});
