// `npm run test:scripts` — Node's own test runner, so this needs nothing the
// UI workspace installs.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { buildEnv, RELEASE_ARGS, reportKey, safeArg } from "./release-build.mjs";

const ROOT = join(import.meta.dirname, "..");
const HEX = "ab".repeat(32);

/** `reportKey` of a keys file holding `text` (or none at all). */
function keyOf(text) {
  const dir = mkdtempSync(join(tmpdir(), "teleprompt-keys-"));
  try {
    const file = join(dir, "keys.json");
    if (text !== undefined) writeFileSync(file, text);
    return reportKey(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ⛔ Owner, 2026-10-01: a release carries the product's report key — read from
// Freally Bugs' keys file, into the build's environment only, never printed.
describe("the local release's report key", () => {
  it('is the file\'s keys["teleprompt"].k1, as FREALLY_REPORT_KEY takes it', () => {
    const keys = { keys: { teleprompt: { k1: HEX }, flipcopy: { k1: "cd".repeat(32) } } };
    assert.deepEqual(keyOf(JSON.stringify(keys)), { key: `k1:${HEX}`, why: null });
  });

  it("is never another product's key", () => {
    const keys = { keys: { flipcopy: { k1: HEX }, "midi-master": { k1: HEX } } };
    assert.equal(keyOf(JSON.stringify(keys)).key, null);
  });

  it("is none — and says why without quoting the file — when it is missing or damaged", () => {
    for (const text of [undefined, `{"keys": {"teleprompt": {"k1": "${HEX}"`, '{"keys": {}}']) {
      const { key, why } = keyOf(text);
      assert.equal(key, null);
      assert.match(why, /keys\.json/);
      assert.ok(!why.includes(HEX), why);
    }
    assert.equal(keyOf(JSON.stringify({ keys: { teleprompt: { k1: "not hex" } } })).key, null);
  });

  it("goes into the build, and a stray one from the shell never does", () => {
    const shell = { PATH: "/bin", FREALLY_REPORT_KEY: "k1:stray" };
    assert.deepEqual(buildEnv(shell, `k1:${HEX}`), {
      PATH: "/bin",
      FREALLY_REPORT_KEY: `k1:${HEX}`,
    });
    assert.deepEqual(buildEnv(shell, null), { PATH: "/bin" });
    assert.equal(shell.FREALLY_REPORT_KEY, "k1:stray", "the shell is left as it was");
  });

  it("is what `npm run release:build` runs", () => {
    const scripts = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts;
    assert.equal(scripts["release:build"], "node scripts/release-build.mjs");
  });

  it("builds what the hosted release builds", () => {
    const workflow = readFileSync(join(ROOT, ".github", "workflows", "release.yml"), "utf8");
    assert.ok(
      workflow.includes(RELEASE_ARGS.join(" ")),
      `release.yml no longer builds with ${RELEASE_ARGS.join(" ")}`,
    );
  });

  it("passes on plain tauri flags, and nothing a shell could split", () => {
    for (const arg of ["--target", "universal-apple-darwin", "--verbose", "--bundles=nsis"]) {
      assert.ok(safeArg(arg), arg);
    }
    for (const arg of ["a b", "x&calc", "x|y", "x;y", '"x"', "$(x)", "`x`", "x>y", ""]) {
      assert.ok(!safeArg(arg), arg);
    }
  });
});

// The hosted release makes the same build with the key from a repository
// secret. ⛔ A secret only ever reaches a step through `env:` — never pasted
// into a `run:` script, where a `set -x` or a syntax error would print it.
describe("the hosted release's report key", () => {
  const workflow = readFileSync(join(ROOT, ".github", "workflows", "release.yml"), "utf8");

  it("comes from the FREALLY_REPORT_KEY secret, into the build's environment", () => {
    assert.match(workflow, /^ {10}FREALLY_REPORT_KEY: \$\{\{ secrets\.FREALLY_REPORT_KEY \}\}$/m);
  });

  it("is only ever an env value or tested for emptiness", () => {
    const uses = workflow.split("\n").filter((line) => line.includes("secrets.FREALLY_REPORT_KEY"));
    assert.ok(uses.length >= 2, "the build's env and the preflight's check");
    for (const line of uses) {
      assert.match(
        line,
        /^\s+[A-Z_]+: \$\{\{ secrets\.FREALLY_REPORT_KEY( != '')? \}\}$/,
        `not an env value: ${line}`,
      );
    }
  });
});
