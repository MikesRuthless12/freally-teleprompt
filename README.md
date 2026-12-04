# Freally Teleprompt

> **Look confident. Stay on script.** — a local-first teleprompter that reads at a real human
> pace (characters per second **or BPM**), marks your pauses with inline caesura chips, and keeps the
> operator preview, the talent projector, and LAN mirrors in step from one character-based engine.
> **Import the Word document, RTF, PDF or Markdown file you were sent**, jump between sections, and
> find and replace across the script. You can even **write your script by speaking** — on-device,
> with nothing to train.
>
> **No AI, no accounts, no cloud, no subscription.**

**Licence: [AGPL-3.0-only](LICENSE), dual-licensed.** Free for everyone, forever. A closed-source
commercial licence is available on request: freallyproducts@gmail.com ([Licence](#licence)).

**Status: released (1.4.0).** Freally Teleprompt is the standalone grow-out of the
teleprompter that ships inside
[Freally Capture](https://github.com/MikesRuthless12/freally-capture) (0.910.0's Teleprompter
Rework). Platforms: **Windows / macOS / Linux** (Tauri v2 — Rust core + React/TypeScript UI).

- **Website & documentation:** https://freallyproducts.com/freally-teleprompt/
- **Part of the Freally family:** local-first, no account, no telemetry — your scripts stay on
  your device.

## Build & run

Prerequisites: **Node 22.12+**, the Rust toolchain (pinned by `rust-toolchain.toml`, installed with
`rustup toolchain install`), and the [Tauri v2 system
dependencies](https://tauri.app/start/prerequisites/) for your OS.

```bash
npm install          # installs the ui workspace too
npm run tauri dev    # run the app
npm run ci:local     # the full gate — run this before every push
```

`npm run ci:local` mirrors `.github/workflows/ci.yml` exactly and runs **every** check even past a
failure, so one pass surfaces all problems:

| | |
|---|---|
| **Rust** | `cargo fmt --check` · `cargo deny check` · `cargo audit` · `clippy -D warnings` · `cargo test --workspace` |
| **UI** | prettier · eslint · `i18n:lint` · `theme:lint` · vitest · `tsc --noEmit` + `vite build` · Playwright gallery |
| **Smoke** | `tauri build --debug --no-bundle` |

Useful flags: `--no-e2e`, `--no-tauri-build`, `--rust-only`, `--ui-only`.

## Layout

```
src-tauri/     Rust: the scroll engine, settings, EULA gate, problem reporter
ui/            React + TypeScript: panels, 18-locale Fluent i18n, Playwright gallery
docs/          the docs site: static HTML in 18 languages, published as-is (see below)
scripts/       ci-local.mjs (the gate) · make-icons.py (the app icons) · site.test.mjs (the site's rules)
```

### The docs site

`docs/` is the whole public site — Home, Features, Documentation and Changelog —
built by the **Freally site kit**, the same format as every Freally site: dark
only, the Freally lime, in all 18 languages. `docs/kit/` is the kit itself,
copied whole and byte-identical from `Freally Bugs/site-kit` (never edit it
here: `site:check` refuses a kit that differs from its manifest). This site
supplies only its words: `docs/site.json`, `docs/src/*.html` (each page's
sections), `docs/ladder.json` (the road to 2.0), `docs/i18n/<code>.json` and
`docs/i18n/changelog/<code>.json` (the translations). The pages,
`docs/i18n/en.json`, one catalogue script per language and the search index are
generated from them and from this repository's `CHANGELOG.md`, never edited by
hand. A new or changed string — or changelog block — needs its translation in
every language before the site builds.

```bash
npm run site:build         # node docs/kit/build.mjs: write the pages and catalogues
npm run site:check         # the same, writing nothing: fail on drift or a gap
npm run site:no-downloads  # the site offers no download, link or button
npm run site:test          # links, no third party, dark only, 18 languages, wording
```

### Three invariants worth knowing before you edit

1. **The scroll engine is mirrored in two languages.** `src-tauri/src/teleprompter.rs` and
   `ui/src/lib/caesura.ts` implement the same parser and the same `offset(elapsed)` function — that
   equivalence is why the preview and the projector never drift. **Change one, change the other,**
   and re-run both test suites.
2. **EULA acceptance is not a preference.** `settings_set` deliberately cannot write
   `accepted_eula_version`; `accept_eula` is its only writer. A settings dialog opened before
   acceptance carries a stale value, and letting it through re-shows the gate on the next launch —
   a bug that shipped in Freally Capture. There is a regression test; keep it.
3. **Document parsing happens in a child process, and that is not optional.** `import.rs` reads
   `.docx` / `.rtf` / `.pdf` / `.txt` / Markdown, three of them through third-party crates over a
   file the app did not write — and `[profile.release] panic = "abort"` means a panic in any of
   them would take the running prompter with it, with no `catch_unwind` able to help. So
   `import_document` re-launches the executable as `--import <source> <destination>` and reads the
   answer back. A sixth format goes **behind the same child**; calling a parser straight from a
   `#[tauri::command]` re-opens the hole.

> The product-planning documents (roadmap, build-prompts guide, to-do list) live in this
> repository too, since 2026-11-30.

## Licence

Copyright (C) 2026 Mike Weaver. Freally Teleprompt is free software: you can redistribute it
and/or modify it under the terms of the GNU Affero General Public License, version 3 only
(`LICENSE`). It comes with no warranty. Whoever shares a changed version, or lets people use one
over a network, offers them its source under the same licence. Third-party parts keep their own
licences (`NOTICE`, `THIRD-PARTY.md`), and the Freally name and icons are not covered by the
licence (`TRADEMARKS.md`).

**Dual licensing.** For anyone who wants to build the code into a closed-source product without
the AGPL's obligations, a commercial licence is available on request from
freallyproducts@gmail.com. It covers the author's own code only (third-party parts keep their own
terms) and never the Freally name or icons. The app itself stays free for everyone, forever.

**Earlier versions.** Every version published before 2026-12-04 is GPL-3.0-only, including the
ones tagged before 2026-11-30, whose files still say "proprietary": the author relicensed them all
on that date, and they stay GPL-3.0. Versions from 2026-12-04 on are AGPL-3.0-only. The installers
of the earlier versions are held as drafts: nothing is offered for download until the author
decides.

**Contributions.** Issues and ideas are welcome. Code from others can't be merged yet: the dual
licence needs the author to hold the copyright of all of it, so a contribution would first need a
contributor licence agreement ([`CONTRIBUTING.md`](CONTRIBUTING.md)).
