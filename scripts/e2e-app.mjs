#!/usr/bin/env node
/**
 * ⛔ THE RELEASE APP, END TO END (`npm run test:e2e:app`; the owner, 2026-10-24;
 * Teleprompt's, built 2026-12-05): the release
 * `freally-teleprompt.exe` a person runs, its WebView2 window and its real bridge,
 * driven by Playwright over the Chrome DevTools Protocol, one spec per feature
 * (`ui/e2e/app/`, listed in `ui/e2e/app/coverage.json`). File Manager's and
 * Sourcerer's legs are the pattern.
 *
 *  1. checks the coverage list (`scripts/check-app-coverage.mjs`): every
 *     feature has a spec or says, in words, why the leg can't reach it yet;
 *  2. builds the release app (`tauri build --no-bundle`), unless `--no-build`;
 *  3. copies it into a scratch folder with `freally-portable.txt` beside it,
 *     so its settings and data live there (`src-tauri/src/settings.rs`, the
 *     portable mode made for it on 2026-12-05), and its
 *     WebView2 profile too (`WEBVIEW2_USER_DATA_FOLDER`): the owner's own
 *     Teleprompt, settings and webview are never touched;
 *  4. starts it with a DevTools port drawn fresh (WebView2's own
 *     `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`, in that one process's
 *     environment) and a scratch profile only, so the owner's Teleprompt is
 *     never touched; drives the port only when the app's own
 *     process tree holds it;
 *  5. runs `ui/playwright.app.config.ts` against it, then the coverage verdict
 *     (every feature with a spec passed at least once);
 *  6. closes the app whatever happened, keeping the scratch folder on a
 *     failure.
 *
 * ⚠ It takes the screen and the real mouse, so it runs alone, never inside
 * `ci:local`. Windows only: WebView2 speaks CDP, WKWebView and WebKitGTK do
 * not; elsewhere it prints SKIPPED, with why, never a silent pass.
 *
 * Usage: node scripts/e2e-app.mjs [--no-build] [-- playwright args]
 */
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { argv, env, exit, platform } from 'node:process';
import { fileURLToPath } from 'node:url';

const TOOL = 'e2e-app';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const UI = join(ROOT, 'ui');
const RELEASE = join(ROOT, 'target', 'release');
const EXE = 'freally-teleprompt.exe';

if (platform !== 'win32') {
  console.log(
    `${TOOL}: SKIPPED — the app leg drives the real app over WebView2's CDP, on Windows only (this is ${platform}); the macOS and Linux windows are Live-To-Do rows`,
  );
  exit(0);
}

const args = argv.slice(2);
const split = args.indexOf('--');
const own = split === -1 ? args : args.slice(0, split);
const playwrightArgs = split === -1 ? [] : args.slice(split + 1);
const noBuild = own.includes('--no-build');

const run = (cmd, cmdArgs, opts = {}) => {
  const r = spawnSync(cmd, cmdArgs, { stdio: 'inherit', windowsHide: true, shell: false, ...opts });
  return r.status ?? 1;
};
const ps = (command) =>
  (spawnSync('powershell', ['-NoProfile', '-Command', command], { encoding: 'utf8', windowsHide: true }).stdout ?? '').trim();
const say = (line) => console.log(`${TOOL}: ${line}`);

// 1. the coverage list first: nothing is built for a leg that would be red anyway
if (run(process.execPath, [join(ROOT, 'scripts', 'check-app-coverage.mjs'), '--list']) !== 0) exit(1);

// 2. the release app
if (!noBuild) {
  say('building the release app (tauri build --no-bundle)');
  const npx = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js');
  if (run(process.execPath, [npx, 'tauri', 'build', '--no-bundle'], { cwd: ROOT }) !== 0) {
    say('the release build failed');
    exit(1);
  }
}
const built = join(RELEASE, EXE);
if (!existsSync(built)) {
  say(`no release app at ${built}: build it (drop --no-build)`);
  exit(1);
}

// 3. a portable copy in a scratch folder of the leg's own
const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
const scratch = join(ROOT, 'target', 'e2e-app', `run-${stamp}`);
mkdirSync(scratch, { recursive: true });
for (const name of readdirSync(RELEASE)) {
  if (/\.(exe|dll|pak|dat|bin)$/i.test(name)) copyFileSync(join(RELEASE, name), join(scratch, name));
}
writeFileSync(join(scratch, 'freally-portable.txt'), 'the app leg: everything stays in this folder\n');
const webview = join(scratch, 'webview');
mkdirSync(webview, { recursive: true });

// 4. start it on a fresh DevTools port
const port = await new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const { port: p } = server.address();
    server.close(() => resolve(p));
  });
});
const child = spawn(join(scratch, EXE), [], {
  cwd: scratch,
  detached: false,
  stdio: 'ignore',
  env: {
    ...env,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}`,
    WEBVIEW2_USER_DATA_FOLDER: webview,
  },
});
say(`started ${EXE} (pid ${child.pid}) in ${scratch}, DevTools on 127.0.0.1:${port}`);

/** The port's listener is the app or one of its descendants (msedgewebview2.exe). */
const heldByApp = () =>
  ps(`$c = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $c) { 'no'; exit }
$p = $c.OwningProcess
for ($i = 0; $i -lt 12 -and $p; $i++) {
  if ($p -eq ${child.pid}) { 'yes'; exit }
  $p = (Get-CimInstance Win32_Process -Filter "ProcessId=$p" -ErrorAction SilentlyContinue).ParentProcessId
}
'no'`) === 'yes';

let status = 1;
const close = () => {
  spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
};
try {
  const deadline = Date.now() + 60_000;
  while (!heldByApp()) {
    if (Date.now() > deadline || child.exitCode !== null) throw new Error('the app never opened its DevTools port');
    await new Promise((r) => setTimeout(r, 500));
  }
  say('the app holds its port: running the specs');

  // 5. the specs, then the coverage verdict from their report
  const report = join(scratch, 'report.json');
  const cli = join(UI, 'node_modules', '@playwright', 'test', 'cli.js');
  const pw = existsSync(cli) ? cli : join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
  status = run(process.execPath, [pw, 'test', '-c', 'playwright.app.config.ts', ...playwrightArgs], {
    cwd: UI,
    env: { ...env, TELEPROMPT_CDP_PORT: String(port), TELEPROMPT_APP_SCRATCH: scratch, PLAYWRIGHT_JSON_OUTPUT_NAME: report },
  });
  if (playwrightArgs.length === 0 && existsSync(report)) {
    const verdict = run(process.execPath, [join(ROOT, 'scripts', 'check-app-coverage.mjs'), '--report', report]);
    if (verdict !== 0) status = 1;
  }
} catch (error) {
  say(String(error.message || error));
  status = 1;
} finally {
  close();
  // 6. the scratch folder is kept on a failure, for the owner to read
  if (status === 0) rmSync(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
  else say(`kept for reading: ${scratch}`);
}
say(status === 0 ? 'passed' : 'FAILED');
exit(status);
