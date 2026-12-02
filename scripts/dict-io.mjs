// The dictionary build's two ways of touching the outside world: fetching a
// Tatoeba export into the cache, and streaming one back out of its .bz2.
// Kept apart from build-dicts.mjs, which runs its whole build as it loads, so
// each can be tested on its own (scripts/dict-io.test.mjs).

import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { existsSync, renameSync, statSync } from "node:fs";

/** Run a program to its end; rejects on a non-zero exit. */
export function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "inherit", "inherit"] });
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`)),
    );
  });
}

/** `url` into `file`, unless the cache already holds it. `fetch` is the
 *  program that downloads (`run`, i.e. curl), replaceable in tests.
 *
 *  Fetched into `<file>.part` and renamed only once whole: an interrupted
 *  download written straight to `file` looked like a cache hit to every later
 *  build (Gemini's review, B-20). A `.part` left by one is overwritten by the
 *  next attempt. */
export async function download(url, file, fetch = run) {
  if (existsSync(file) && statSync(file).size > 0) return file;
  process.stdout.write(`  fetching ${url}\n`);
  const part = `${file}.part`;
  await fetch("curl", ["-sSfL", "--max-time", "900", "-o", part, url]);
  renameSync(part, file);
  return file;
}

/** Stream a .bz2 export through `bzip2 -dc`, one sentence per callback, at
 *  most `max` of them.
 *
 *  Settles only once the lines have ended AND bzip2 has exited, and refuses
 *  a non-zero exit: it resolved when the lines ended, before bzip2's exit
 *  was looked at, so a truncated or corrupt archive gave a silently short
 *  dictionary (B-20). */
export function readSentences(file, onSentence, max) {
  return new Promise((resolve, reject) => {
    const child = spawn("bzip2", ["-dc", file], { stdio: ["ignore", "pipe", "inherit"] });
    child.on("error", (err) =>
      reject(
        err.code === "ENOENT"
          ? new Error("bzip2 not found on PATH — needed to read the Tatoeba exports")
          : err,
      ),
    );
    const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
    let seen = 0;
    let capped = false;
    rl.on("line", (line) => {
      if (seen >= max) {
        capped = true;
        return;
      }
      // Tatoeba TSV: id \t lang \t text
      const text = line.slice(line.indexOf("\t", line.indexOf("\t") + 1) + 1);
      if (text) {
        seen++;
        onSentence(text);
      }
    });
    const ended = new Promise((done) => rl.on("close", done));
    const exited = new Promise((done, fail) =>
      child.on("close", (code) =>
        code === 0 ? done() : fail(new Error(`bzip2 exited ${code}`)),
      ),
    );
    Promise.all([ended, exited]).then(() => resolve({ seen, capped }), reject);
  });
}
