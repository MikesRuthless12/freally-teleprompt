// The release workflow's checks, pinned in its text (there is no way to run a
// release locally). Gemini's review, 2026-12-01:
//   B-18: preflight checked out the default branch, not the tag being
//         released, so a manual release vetted the wrong version files;
//   B-19: publish never checked that every platform the updater reads is in
//         latest.json, nor that the macOS updater archive was attached.
//
// Run: node --test scripts/release-workflow.test.mjs  (npm run scripts:test)

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const yml = readFileSync(join(ROOT, ".github/workflows/release.yml"), "utf8");

/** The text of one top-level job, from its key to the next job's. */
function job(name) {
  const start = yml.indexOf(`\n  ${name}:\n`);
  assert.notEqual(start, -1, `no job ${name}`);
  const next = yml.slice(start + 1).search(/\n {2}[a-z][a-z-]*:\n/);
  return next === -1 ? yml.slice(start) : yml.slice(start, start + 1 + next);
}

test("preflight checks out the tag being released", () => {
  const preflight = job("preflight");
  assert.match(
    preflight,
    /actions\/checkout@[^\n]*\n\s+with:\n\s+ref: \$\{\{ github\.event\.inputs\.tag \|\| github\.ref \}\}/,
  );
});

test("publish requires the macOS updater archive", () => {
  assert.ok(job("publish").includes(String.raw`'\.app\.tar\.gz$'`));
});

test("publish requires every platform the updater reads", () => {
  const publish = job("publish");
  for (const key of ["windows-x86_64", "linux-x86_64", "darwin-aarch64", "darwin-x86_64"]) {
    assert.ok(publish.includes(`"${key}"`), `latest.json must be checked for ${key}`);
  }
});

test("publish refuses an unsigned entry when a signing key is configured", () => {
  const publish = job("publish");
  assert.match(publish, /HAVE_SIGNING_KEY: \$\{\{ secrets\.TAURI_SIGNING_PRIVATE_KEY != '' \}\}/);
  assert.match(publish, /::error::latest\.json has no signature for/);
});
