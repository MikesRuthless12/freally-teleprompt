#!/usr/bin/env node
/**
 * A release build of Freally Teleprompt made on this machine —
 * `npm run release:build [-- <extra tauri build args>]` — with the product's
 * bug-report key in it. The hosted release (`.github/workflows/release.yml`)
 * makes the same build with the key from the `FREALLY_REPORT_KEY` secret.
 *
 * ⛔ **The release carries the report key** (owner, 2026-10-01;
 * `src-tauri/src/report.rs`): `keys["teleprompt"].k1` from
 * `~/.freally-bugs/keys.json` (made by Freally Bugs' `deploy.py`) goes into the
 * build's environment as `FREALLY_REPORT_KEY`, which `report::build_key` reads
 * at compile time. It is never printed, and never written into the repository
 * or a log. Without the file the app is built without a key — and offers no
 * Report button and keeps no crash to report — and says so, loudly.
 *
 * ⚠ **Only here.** The gates (`ci:local`, `ci.yml`) build without it, so every
 * test build offers nothing, exactly as `report.rs` assumes; a stray
 * `FREALLY_REPORT_KEY` in the shell never decides what a release carries.
 *
 * The build is the hosted release's: `tauri build --features vosk --config
 * src-tauri/tauri.vosk.conf.json`, after `scripts/fetch-vosk.mjs` (a no-op when
 * the speech engine and model are already there). The updater's signing key
 * (`TAURI_SIGNING_PRIVATE_KEY`) is the shell's to provide, as for any
 * `tauri build`.
 *
 * This is Freally MIDI Master's `scripts/release-build.mjs` key handling (itself
 * Freally Flipcopy's), the same functions with this product's key.
 */

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { argv, env, execPath, exit } from "node:process";
import { fileURLToPath } from "node:url";

const TOOL = "release-build";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** This product's slug in Freally Bugs' keys file. */
const PRODUCT = "teleprompt";

/** Where Freally Bugs keeps the products' report keys. */
export const KEYS_FILE = join(env.USERPROFILE ?? homedir(), ".freally-bugs", "keys.json");

/** What `tauri build` is given — the hosted release's own arguments. */
export const RELEASE_ARGS = ["--features", "vosk", "--config", "src-tauri/tauri.vosk.conf.json"];

/**
 * This product's report key from `file`, as `FREALLY_REPORT_KEY` takes it
 * (`k1:<64 hex>`), or `null` and why not. ⛔ The why names the file and never
 * its contents: a JSON parse error quotes the text it choked on.
 */
export function reportKey(file = KEYS_FILE) {
  let keys;
  try {
    keys = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return { key: null, why: `${file} could not be read` };
  }
  const hex = keys?.keys?.[PRODUCT]?.k1;
  if (typeof hex !== "string" || !/^[0-9a-f]{64}$/i.test(hex))
    return { key: null, why: `${file} has no keys["${PRODUCT}"].k1 of 64 hex characters` };
  return { key: `k1:${hex}`, why: null };
}

/**
 * The environment the release build runs in: this one, with the report key —
 * or, without one, with none at all (a stray `FREALLY_REPORT_KEY` from the
 * shell never decides what a release carries).
 */
export function buildEnv(base, key) {
  const out = { ...base };
  delete out.FREALLY_REPORT_KEY;
  if (key) out.FREALLY_REPORT_KEY = key;
  return out;
}

/**
 * Whether an extra argument may be passed on to `tauri build`. The build runs
 * through a shell (npm is a `.cmd` on Windows), so anything a shell could read
 * as more than one word — a space, `&`, `|`, `;`, a quote, `$` — is refused.
 */
export function safeArg(arg) {
  return /^[\w.:=/@+-]+$/.test(arg);
}

function main() {
  const extra = argv.slice(2);
  const unsafe = extra.find((arg) => !safeArg(arg));
  if (unsafe !== undefined) {
    console.error(`${TOOL}: refusing ${JSON.stringify(unsafe)} — pass plain tauri build flags only`);
    exit(2);
  }

  const report = reportKey();
  if (report.key) {
    console.log(`${TOOL}: the report key (keys["${PRODUCT}"].k1) goes into this release build.`);
  } else {
    for (const line of [
      "",
      `⚠⚠⚠ NO REPORT KEY — ${report.why}.`,
      "⚠⚠⚠ This build is made WITHOUT one: it offers no Report button and keeps no crash to report.",
      "",
    ])
      console.warn(line && `${TOOL}: ${line}`);
  }

  const fetched = spawnSync(execPath, [join(ROOT, "scripts", "fetch-vosk.mjs")], {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (fetched.status !== 0) {
    console.error(`${TOOL}: the speech engine and model could not be fetched`);
    exit(fetched.status ?? 1);
  }

  // One command string, not an args array: with `shell: true` an array is
  // concatenated unescaped anyway (and Node warns about it). Every word in it
  // is either fixed here or passed `safeArg` above.
  const command = ["npm", "run", "tauri", "--", "build", ...RELEASE_ARGS, ...extra].join(" ");
  const built = spawnSync(command, {
    cwd: ROOT,
    stdio: "inherit",
    shell: true,
    env: buildEnv(env, report.key),
  });
  if (built.error) {
    console.error(`${TOOL}: could not run the Tauri CLI: ${built.error.message}`);
    exit(1);
  }
  exit(built.status ?? 1);
}

if (argv[1] && resolve(argv[1]) === fileURLToPath(import.meta.url)) main();
