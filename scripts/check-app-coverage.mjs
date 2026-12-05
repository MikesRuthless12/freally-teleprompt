#!/usr/bin/env node
/**
 * The app leg's coverage list (`ui/e2e/app/coverage.json`), held: every
 * feature of the app either has a spec (`ui/e2e/app/<spec>`, a test titled
 * with `@<id>`) or says in words why the leg can't reach it yet: a hole is
 * named, never a silent pass.
 *
 *   node scripts/check-app-coverage.mjs --list              the list is whole
 *   node scripts/check-app-coverage.mjs --report <json>     after a run: every
 *        feature with a spec passed at least once (Playwright's JSON report)
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { argv, exit } from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = join(ROOT, 'ui', 'e2e', 'app');

/** The list, checked: returns the problems. */
export function checkList(list, readSpec) {
  const problems = [];
  const ids = new Set();
  for (const f of list.features) {
    if (!f.id || ids.has(f.id)) problems.push(`a feature with no id, or a duplicate: ${JSON.stringify(f)}`);
    ids.add(f.id);
    if (f.spec) {
      const text = readSpec(f.spec);
      if (text === null) problems.push(`${f.id}: its spec ${f.spec} is missing`);
      else if (!text.includes(`@${f.id}`)) problems.push(`${f.id}: ${f.spec} has no test tagged @${f.id}`);
    } else if (!f.hole || f.hole.trim().length < 12) {
      problems.push(`${f.id}: neither a spec nor a reason the leg can't reach it`);
    }
  }
  return problems;
}

/** Every test title that passed, from Playwright's JSON report. */
export function passedTitles(report) {
  const out = [];
  const walk = (suite, prefix) => {
    for (const spec of suite.specs ?? []) {
      const ok = spec.tests?.some((t) => t.results?.some((r) => r.status === 'passed'));
      if (ok) out.push(`${prefix} ${spec.title}`);
    }
    for (const child of suite.suites ?? []) walk(child, `${prefix} ${child.title}`);
  };
  for (const suite of report.suites ?? []) walk(suite, suite.title);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const list = JSON.parse(readFileSync(join(APP, 'coverage.json'), 'utf8'));
  const readSpec = (name) => (existsSync(join(APP, name)) ? readFileSync(join(APP, name), 'utf8') : null);
  const problems = checkList(list, readSpec);
  const specced = list.features.filter((f) => f.spec);
  const holes = list.features.filter((f) => !f.spec);
  const reportAt = argv.indexOf('--report');
  if (reportAt !== -1) {
    const titles = passedTitles(JSON.parse(readFileSync(argv[reportAt + 1], 'utf8')));
    for (const f of specced) {
      if (!titles.some((t) => t.includes(`@${f.id}`))) problems.push(`${f.id}: no test tagged @${f.id} passed`);
    }
  }
  for (const h of holes) console.log(`  hole: ${h.id} — ${h.hole}`);
  if (problems.length) {
    console.error(`check-app-coverage: ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    exit(1);
  }
  console.log(
    `check-app-coverage: ${specced.length} feature(s) with a spec${reportAt !== -1 ? ', each passed' : ''}; ${holes.length} hole(s), each with its reason`,
  );
}
