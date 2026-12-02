// Gemini's review, B-20 (2026-12-01): a truncated or corrupt .bz2 export gave
// a silently truncated dictionary (the sentences resolved before bzip2's exit
// was checked), and an interrupted download stayed in the cache as if it
// were whole, so every later build reused it.
//
// Run: node --test scripts/dict-io.test.mjs  (npm run scripts:test)

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { download, readSentences } from "./dict-io.mjs";

const hasBzip2 = spawnSync("bzip2", ["--help"]).error === undefined;

/** A .bz2 of `n` Tatoeba lines in a fresh folder. */
function archive(n) {
  const dir = mkdtempSync(join(tmpdir(), "dict-io-"));
  const tsv = join(dir, "eng_sentences.tsv");
  const lines = Array.from({ length: n }, (_, i) => `${i}\teng\tSentence number ${i} here.`);
  writeFileSync(tsv, lines.join("\n") + "\n");
  const made = spawnSync("bzip2", ["-k", tsv]);
  assert.equal(made.status, 0, "bzip2 made the archive");
  return { dir, file: `${tsv}.bz2` };
}

test("a whole archive gives every sentence", { skip: !hasBzip2 && "no bzip2" }, async () => {
  const { file } = archive(2_000);
  const said = [];
  const { seen } = await readSentences(file, (s) => said.push(s), 10_000);
  assert.equal(seen, 2_000);
  assert.equal(said[1], "Sentence number 1 here.");
});

test("a truncated archive is refused, not read short", { skip: !hasBzip2 && "no bzip2" }, async () => {
  const { file } = archive(20_000);
  const bytes = readFileSync(file);
  writeFileSync(file, bytes.subarray(0, Math.floor(bytes.length / 2)));
  await assert.rejects(readSentences(file, () => {}, 100_000), /bzip2 exited/);
});

test("an interrupted download leaves nothing in the cache", async () => {
  const dir = mkdtempSync(join(tmpdir(), "dict-io-"));
  const file = join(dir, "eng_sentences.tsv.bz2");
  // A download that writes half a file where it was told to, then fails.
  const interrupted = async (_cmd, args) => {
    writeFileSync(args[args.indexOf("-o") + 1], "half an archive");
    throw new Error("curl exited 28");
  };
  await assert.rejects(download("https://example.invalid/x.bz2", file, interrupted));
  assert.equal(existsSync(file), false, "no partial file where the cache looks");

  // So the next build fetches again instead of reusing it.
  let fetched = false;
  const whole = async (_cmd, args) => {
    fetched = true;
    writeFileSync(args[args.indexOf("-o") + 1], "a whole archive");
  };
  await download("https://example.invalid/x.bz2", file, whole);
  assert.equal(fetched, true);
  assert.equal(readFileSync(file, "utf8"), "a whole archive");
});
