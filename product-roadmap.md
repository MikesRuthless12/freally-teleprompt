## ▶▶▶ NEXT SESSION, FIRST — 2026-12-05, overnight (from the Havoc Software session)

Read `Havoc Software\HANDOFF.md` › *HANDOFF 2026-12-05, overnight* first. This app's part:

- **Done:** TASK-LEGAL1 (`docs/legal-review.md` + the flag gate); still while idle (the mirror's poll slows while paused); Settings ▸ Accessibility (`a2f448f`); **portable mode** (`c79691e`: `freally-portable.txt` beside the program keeps settings and data in `FreallyData/`); **THE RELEASE APP, END TO END** started (`fc0402d`: `npm run test:e2e:app`, 9/9 on the release app, `ui/e2e/app/coverage.json` 10 specs and 12 holes each with its reason); fixed: typed letters dropped in the script editor (`a630e9a`), the gallery running the leg's specs (`1fc4877`). Hosted CI 13/13, `ci:local` 22/22.
- **Next:** close the leg's holes one spec at a time (find and replace, the scripts library, the projector window, the LAN mirror, the metronome counters); the cursor kit (this app has none yet: *the fleet cursor*); the accessibility sweep (left above).

## ▶▶▶ NEXT SESSION, FIRST — 2026-12-04, toward midnight (from the Havoc Software session): three new fleet rules

The owner set three fleet rules tonight; each is in the global CLAUDE.md with his words. Each is a task here, in this order, after the work in hand:

1. **THE NAME IN THE TITLE BAR.** The title bar follows the theme and carries the app's name as plain text, in the app's font and the theme's colours, like any desktop app (*"keep the titlebar that changes color with the app and keep the name inside the titlebar"*, *"Plain text"*, *"like Desktop apps"*). No wordmark anywhere: the family's 3D name is retired. A test pins it (File Manager's `apps/freally-ui/tests/unit/title-bar-name.test.ts`, `b2e971e`, is the reference). **Here:** its own bar with the name centred: confirm the text is the name and add the test.
2. **THE FREALLY INTRO, changed.** Silent: the app's own logo, still and at one size, with freallyproducts.com's scanner bar sweeping down over it four times (about 1.5 s each, about 6 s), then straight into the app (*"less "flashy" and more commercial looking"*; *"a Desktop app global rule for all future app intro's"*, *"no music, nothing else"*). It takes no mouse; the intro comes first, then the app; *Skip the splash screen* stays in Settings; reduced motion shows the still logo. It is cut once in `Freally Bugs/intro-kit` by the Havoc Software session; this app syncs it when the kit has it. **Here:** replaces Teleprompt's current intro.
3. **ACCESSIBILITY, REALLY GOOD.** **Progress 2026-12-05:** Settings ▸ Accessibility is in (colour vision, contrast, motion, text size; following the OS by default; through the draft and Apply; 18 languages), from the UI kit's `a11y.js` (synced into `ui/src/ui-kit/`) and this app's own `ui/src/styles/a11y.css` (the dictate button's live and stop, the warning and error words, a high-contrast room for both themes); tests `ui/src/lib/__tests__/accessibility.test.ts`, the dialog's Accessibility block, Rust's `accessibility_defaults_…`. **Left:** the axe sweep of every screen in both themes and every mode (`@axe-core/playwright`, Wavelyne's TASK-143 the reference), keyboard-only runs, captions for dictation, the Narrator/NVDA rows in the guided pass. WCAG 2.2 AA, and **Settings ▸ Accessibility** following the OS by default:
   - screen readers: every control named, changes announced, keyboard-only throughout, canvas values exposed as text;
   - colour vision: red-green, blue-yellow and monochrome-safe modes (Okabe–Ito), and no meaning by colour alone;
   - low vision: text size 100–200 % for the whole UI, a high-contrast theme, `forced-colors` respected, 4.5:1 / 3:1 contrast in both themes;
   - nothing flashing; every sound with a visible counterpart, captions for speech; 24 px targets, no timed actions, a keyboard way for every drag.

   The palettes, high contrast and text scale come from `Freally Bugs/ui-kit` (cut there first); the tests follow Freally Wavelyne's TASK-143 (`e2e/a11y.spec.ts`, `src/test/axe.ts`). **Here:** a few announcements; no panel, no colour-vision modes, no text size, no high contrast yet; captions matter most here (it is about speech).

---

## ▶▶▶ NEXT SESSION, FIRST — 2026-12-04 night (from the Havoc Software session)

### ⛔ NOTHING MOVES WHILE IDLE — this app's next task, before any other

**Progress 2026-12-05:** the prompter's two loops (O-1, O-2) were fixed on 2026-12-01/02; tonight the LAN mirror's phone page stopped polling ten times a second while paused (now once a second; fast only while playing), and `ui/src/lib/__tests__/still.test.ts` pins all three and that no stylesheet of the app's own holds an endless animation. **Left:** the proof on the release app over CDP (`document.getAnimations()` and the `requestAnimationFrame` callers over two idle seconds), in the app leg.

The fleet's rule (owner, 2026-11-22; global CLAUDE.md *Nothing moves while idle*) was found missing from this app's roadmap on 2026-12-04. An idle window draws nothing: no `infinite` CSS animation, no `requestAnimationFrame` loop that never ends, nothing animating out of sight, polls on a timer that slows when nothing is heard, motion only while something happens. A test pins it, and the proof is on the release app over CDP: `document.getAnimations()` holds nothing running with `iterations: Infinity`, and no `requestAnimationFrame` caller over two idle seconds (File Manager's `scripts/idle-probe.mjs` and `e2e/app/69-still-while-copying.spec.ts` are the reference; Freally Unloop's `e5d7b35b`, with its `src/components/idle.test.tsx` and `src/styles/still.test.ts`, is a worked example). Gemini's review already found two here: the Read Aloud loop that runs at 60 fps while paused (O-1) and the seek bar's own 60 fps loop, hidden in the projector too (O-2).

---

## ▶▶▶ NEXT SESSION, FIRST — 2026-12-01 (from the Havoc Software session)

Read **`Havoc Software\HANDOFF.md` › *HANDOFF 2026-12-01*** first: the fleet-wide part (the intros, free forever, what was published and pushed). This app's part:

- **Free forever on this app's pages:** its own pages still say *free today* / *future versions may be sold* (18 lines over 18 languages). Change them to free forever, with the licence facts kept true, then rebuild (site kit `c614a57bcfa3` is already synced and published).
- **Free to make:** `release.yml` still uses Apple signing secrets (the paid programme). Move it to ad-hoc signing.
- [x] **TASK-LEGAL1 — `docs/legal-review.md` rebuilt** (done 2026-12-05, the owner's *"yes, both tonight"*: the full register, the history, the gate `scripts/check-legal-flags.mjs` in the release preflight and `ci:local` with its test; found and changed: protected PDFs, the site's *"use today"*) (the owner, 2026-12-04: *"If you can rebuild File Manager's and Teleprompts, then go ahead and do both, but not right now, just make a new task in the roadmap"*). The global rule *Always legal, always disclosed* wants the file in every project; this repository has been public since 2026-11-30 without one. Written in the form of Freally Bugs' `docs/legal-review.md`:
  - **the register:** every feature's verdict (cleared, changed or flagged), its reason and date;
  - **the history:** everything from outside the project it has ever used, each with its licence or terms and its status. That means code, SDKs and fonts (from the lock files and `THIRD-PARTY-NOTICES`), images and sounds (the intro beat among them), research sources, names of products or companies, services and accounts. Read it from the whole history (`git log --all`, the releases, its pages on the site);
  - **anything found wrong,** with what was done about it and when (the paid Apple signing in `release.yml`, above; the old installers held as drafts until their third-party notices are checked);
  - **the gate:** the release and publish scripts refuse while a flag is open, and a test pins it.

  Verify: the file committed and pushed (`git add -f` if `.gitignore` names it); the gate's test watched failing first; nothing in it names a real person or a pack.

- [ ] **TASK-LEGAL-DL — THE LEGAL CHECK BEFORE DOWNLOADS** (the owner, 2026-12-05 night: *"before the downloads are ever posted by myself, we do another check against the patents again to see if any have expired or have changed, and if i need to i change my code and fix it, then post the first version that can be downloaded"*; *"make sure that is in the roadmap before posting any installers for each repo to do so around v1.0.0 and v2.0.0"*). Before the first installer at `v1.0.0`, again at `v2.0.0`, and as a step of every release after downloads begin: the two agents at the same time (one over the docs, code and repository; one over the patents in force); every patent in `docs/legal-review.md` read again (expired, newly granted, changed, lapsed); the code changed where a live claim now reads, each change's record (theirs, then ours) in `docs/legal/`; his okay; the legal gate green. Only then does he post. Freally OS's TASK-169A and TASK-606A are the reference.

---


⟦RECOVERY: 167936 bytes of this file could not be recovered here⟧
mething's wrong, Back, Let me try and Watch again driven; the results file read back; `Live-To-Do.md`'s counts equal the ones recomputed from it)
  Notes: ⛔ *THE OWNER'S GUIDED PASS* under *THE RC MARK* above, the owner's words. At the `v1.0.0-rc` closeout, after the RC mark's part 5, on the release build. Port Freally Wavelyne's TASK-533A.
- [ ] **TASK-089** — THE PHASE CLOSEOUT for Phase 10 (Version 2.0): all eleven steps, then tag `v2.0.0`
  Files: `product-roadmap.md`, `CHANGELOG.md`, `README.md`, `SECURITY.md`, `Live-To-Do.md`, `docs/ladder.json`, `docs/i18n/*.json`, `docs/i18n/changelog/*.json`, `ui/src/i18n/locales/*.ftl`
  Notes: All eleven steps. Commit `Phase 10: Version 2.0 — v2.0.0 [skip ci]`; tag `v2.0.0`; nothing released unless the owner says so; publish. Never claim a step you did not run.

**Done block (Phase 10):** _filled in by the agent when the phase closes: date, steps run, gates, tag, anything skipped and why._

---

## ⛔⛔ HOSTED CI — LINUX AND macOS ON GITHUB ON EVERY PUSH, WINDOWS ON THE OWNER'S LAPTOP, THE LOCAL RUNNERS ALWAYS KEPT (owner, 2026-12-02/03; every Freally app)

The owner, verbatim:
- *"all the closeouts should be about the same with the reviewers, cdp, local ci runners, but i will keep all my local ci runner code and always up date it"*
- *"i just want to ensure that i keep the code for Linux/Winodws local runners in case github goes down again"*
- *"since i literally only have a Windows laptop now, that i use the Linux and macOS on github if you recommend that, and i can do all the cdp testing and my own testing for Windows 11 because that is what i use"* (recommended, so taken)
- *"i can always do my cdp/playwright on Windows no matter what"*
- *"ensure these rules go to all other roadmaps as well right now that exist"*

The rule in full is in `~/.claude/CLAUDE.md` › *The local CI runner stays, always*. Where an older section of this roadmap says otherwise (the WebKit leg only in the local container; `ci:linux` at every closeout), **this section governs**.

- **On every push, hosted on GitHub:**
  - **Linux** (`ubuntu-latest`): the build, the tests, the WebKit leg;
  - **macOS** (`macos-latest`): the build and every test macOS can run.

  These are real machines (a full Ubuntu machine, real Apple hardware). Never claim a pass that did not run there.
- **Windows stays on the owner's laptop:** `ci:local`, the CDP/Playwright app leg on the release build, and his own Windows 11 testing. A hosted Windows workflow runs only by hand (`workflow_dispatch`) or on a tag (a release's installers), never on push.
- **The local Linux runner (`ci:linux`, Docker) is kept, complete and up to date, as the fallback.** A gate added to the hosted Linux run is added to it the same day. It runs when GitHub is down, and once at each RC mark to prove it still works; *THE WEBKIT LEG*'s RC runs may use either, and say which.
- **`[skip ci]`** skips every workflow, the hosted ones included. A repo keeps it until it is switched over (below); then its commits stop carrying it, and its commit hook stops demanding it.
- **Closeouts are the same in every app:**
  - the reviews in slices;
  - `ci:local` and the CDP/Playwright app leg on the laptop;
  - the hosted Linux and macOS runs, read and reported;
  - every run reported gate by gate.
- **Free:** every repo goes public under AGPL-3.0-only (GPL-3.0 until 2026-12-04), and GitHub's standard runners cost nothing on public repositories. Until then, the runs use the account's monthly allowance with the budget at $0: never charged; the runs just stop when the allowance is used up.

- [ ] **TASK-CI1 — switch this repo over** (once this app has its repo). The steps are in `Havoc Software\HANDOFF.md` › *TASK-CI1*:
  1. the Linux and macOS workflow on push, proved with one push;
  2. hosted Windows by hand or on a tag only;
  3. the local `ci:linux` kept in step;
  4. then no more `[skip ci]`.

# AFTER v2.0.0 — THE FUTURE LADDER

Each version below is its own phase, ends with THE PHASE CLOSEOUT (all eleven steps, `ci:local` and `ci:linux` on the owner's machine, the tag, the site published, nothing released unless the owner says), and obeys the charter: no AI, no internet service, MIT/Apache-2.0/CC-BY-4.0 for anything new (anything else needs a written owner exception first). Must-Have items are what the version is for; Nice-To-Have items ship if time allows and otherwise roll to the next rung. IDs are `FUT-nnn`, sequential across all rungs.

The site names nothing beyond `v2.0.0`, so this ladder is short on purpose. Ideas that would need a new owner decision (a phone app, voice-following, dictation in more languages) are in §7 Open decisions 1 and 19, not here.

## v2.1.0 — Upkeep after 2.0

> What the 2.0 matrix and the fleet leave to do.

**Phase prompt:** "Read product-roadmap.md, AFTER v2.0.0 — THE FUTURE LADDER, rung v2.1.0. Work its Must-Have items first, then Nice-To-Have, in order, marking each [x] only when it meets *What done means for a task*. Finish with THE PHASE CLOSEOUT and tag v2.1.0."

- [ ] **FUT-001** — Must-Have: Fix forward every row the `v2.0.0` matrix left failing or unproven — the matrix is the only proof a feature works on a real rig
- [ ] **FUT-002** — Must-Have: Adopt the next version of the Freally UI kit and the hardware set when Flipcopy ships them, as they are — consume, never fork (fleet instructions 1 and 2)
- [ ] **FUT-003** — Must-Have: Carry out whatever the owner decided in Open decision 2 that 2.0 did not finish — no shipped component outside the licence list without a written exception
- [ ] **FUT-004** — Nice-To-Have: The Wayland portal route for system-wide keys (TASK-060), if it did not land in `v1.11.0` — the limit is documented on the site today

## v2.2.0 — Owner-decided returns

> Only what the owner says yes to, in writing, before the rung starts.

**Phase prompt:** "Read product-roadmap.md, AFTER v2.0.0 — THE FUTURE LADDER, rung v2.2.0. Confirm the owner's written decision for each item before starting it. Work Must-Have items first, then Nice-To-Have, marking each [x] only when it meets *What done means for a task*. Finish with THE PHASE CLOSEOUT and tag v2.2.0."

- [ ] **FUT-005** — Must-Have: Whatever the owner decides about voice-following (Open decision 19) — the 1.1.0 CHANGELOG says the alignment library "may return in a different shape"; it returns only in a shape that obeys the zero-AI rule
- [ ] **FUT-006** — Nice-To-Have: Local TLS for the mirror and the control page (TASK-059), if it did not land in `v1.11.0` and the owner said yes — the site's own caution about plain HTTP

- [ ] **THE PHASE CLOSEOUT** — each rung ends with it, then its tag. (A closeout, not a FUT item.)
