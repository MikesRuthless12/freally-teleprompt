// The app leg's coverage gate (scripts/check-app-coverage.mjs). Run: node --test scripts/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkList, passedTitles } from './check-app-coverage.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const specs = { 'a.spec.ts': 'test("x @app.a", …)' };
const read = (name) => specs[name] ?? null;

test('a feature with its spec, tagged, passes the list', () => {
  assert.deepEqual(checkList({ features: [{ id: 'app.a', spec: 'a.spec.ts' }] }, read), []);
});

test('a missing spec, an untagged one, a hole with no reason and a duplicate id are each named', () => {
  const problems = checkList(
    {
      features: [
        { id: 'app.a', spec: 'gone.spec.ts' },
        { id: 'app.b', spec: 'a.spec.ts' },
        { id: 'app.c', hole: 'later' },
        { id: 'app.d', hole: 'needs a device this PC does not have' },
        { id: 'app.d', hole: 'needs a device this PC does not have' },
      ],
    },
    read,
  );
  assert.equal(problems.length, 4, problems.join('\n'));
});

test('only passed tests count toward the verdict', () => {
  const report = {
    suites: [
      {
        title: 'a.spec.ts',
        specs: [
          { title: 'one @app.a', tests: [{ results: [{ status: 'passed' }] }] },
          { title: 'two @app.b', tests: [{ results: [{ status: 'failed' }] }] },
        ],
      },
    ],
  };
  const titles = passedTitles(report);
  assert.ok(titles.some((t) => t.includes('@app.a')));
  assert.ok(!titles.some((t) => t.includes('@app.b')));
});

// Found 2026-12-05 on the hosted run: the browser gallery's config takes every
// spec under ui/e2e, and the app leg's specs (which drive the release app over
// CDP, and throw without it) went red in it. The gallery leaves them alone.
test("the browser gallery never runs the app leg's specs", () => {
  const config = readFileSync(join(ROOT, 'ui', 'playwright.config.ts'), 'utf8');
  assert.match(config, /testIgnore:\s*\[[^\]]*"app\/\*\*"/);
});
