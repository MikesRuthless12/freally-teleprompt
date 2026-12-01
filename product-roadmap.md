## ▶▶▶ NEXT SESSION, FIRST — 2026-12-01 (from the Havoc Software session)

Read **`Havoc Software\HANDOFF.md` › *HANDOFF 2026-12-01*** first: the fleet-wide part (the intros, free forever, what was published and pushed). This app's part:

- **Free forever on this app's pages:** its own pages still say *free today* / *future versions may be sold* (18 lines over 18 languages). Change them to free forever, with the licence facts kept true, then rebuild (site kit `c614a57bcfa3` is already synced and published).
- **Free to make:** `release.yml` still uses Apple signing secrets (the paid programme). Move it to ad-hoc signing.

---


⟦RECOVERY: 167936 bytes of this file could not be recovered here⟧
mething's wrong, Back, Let me try and Watch again driven; the results file read back; `Live-To-Do.md`'s counts equal the ones recomputed from it)
  Notes: ⛔ *THE OWNER'S GUIDED PASS* under *THE RC MARK* above, the owner's words. At the `v1.0.0-rc` closeout, after the RC mark's part 5, on the release build. Port Freally Wavelyne's TASK-533A.
- [ ] **TASK-089** — THE PHASE CLOSEOUT for Phase 10 (Version 2.0): all eleven steps, then tag `v2.0.0`
  Files: `product-roadmap.md`, `CHANGELOG.md`, `README.md`, `SECURITY.md`, `Live-To-Do.md`, `docs/ladder.json`, `docs/i18n/*.json`, `docs/i18n/changelog/*.json`, `ui/src/i18n/locales/*.ftl`
  Notes: All eleven steps. Commit `Phase 10: Version 2.0 — v2.0.0 [skip ci]`; tag `v2.0.0`; nothing released unless the owner says so; publish. Never claim a step you did not run.

**Done block (Phase 10):** _filled in by the agent when the phase closes: date, steps run, gates, tag, anything skipped and why._

---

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
