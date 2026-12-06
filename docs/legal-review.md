# Freally Teleprompt — legal review

Kept under the owner's rule *Always legal, always disclosed* (2026-11-30). Claude is not a lawyer: this records what was checked, against which licence or rule, and what was done. It is clean by construction: the owner's own work, others' only under a licence the AGPL-3.0 can include, everything disclosed. Rebuilt in full on 2026-12-05 (TASK-LEGAL1, the owner's word of 2026-12-04 night: *"yes, both tonight"*). **The gate:** nothing flagged is released. `scripts/check-legal-flags.mjs` reads the register below and refuses while any row says *flagged*; the release workflow's preflight and `ci:local` run it, and `scripts/check-legal-flags.test.mjs` pins it.

## The register (2026-12-05)

| What | Verdict | Why |
|---|---|---|
| The prompter engine, transport, BPM and tap tempo, the bar and beat counter, rehearsal and its timing report, the metronome (FT-02, FT-13, FT-14, 1.3.0) | cleared | the owner's own code; the metronome's click is synthesised in the page (an oscillator), no recording |
| The editor, caesura chips, section markers and jump list, find and replace, statistics, ghost-text autocomplete (FT-11, FT-20, FT-21, 1.4.0) | cleared | the owner's own code |
| The word and phrase tables (FT-22, `ui/src/dict/`) | cleared | single words and two-word phrases with their frequency, counted from the Tatoeba Project's sentences (CC BY 2.0 FR, which allows commercial use and redistribution with credit); no sentence is shipped. The credit is in `NOTICE` and in the app's About. The owner's data rule allows CC-BY with the credit written (2026-12-01). A word the scan flagged (an ordinary English word that is also one of the scrubbed sample-pack names) is the word, from Tatoeba's sentences, not the pack |
| Opening `.docx`, `.rtf`, `.pdf`, `.txt` and Markdown (FT-M01, 1.4.0, 1.5.0) | changed | parsers under MIT (`THIRD-PARTY.md`). **Interoperability:** the user's own files only, and since 2026-12-05 a protected PDF (one with an encryption dictionary, even with only an owner password) is refused with a message, never opened around its protection; before then pdf-extract tried the empty password and read it (`src-tauri/src/import.rs`, test `a_protected_pdf_is_refused_not_opened_around_its_protection`). A password-protected Word file is an encrypted container the zip reader can't open, so it is refused as unreadable |
| The script library (`.ftscript`, FT-10) | cleared | the owner's own format, files in the user's own folder |
| The projector window and the LAN mirror (FT-12) | cleared | **Data and privacy:** the mirror is off until the user starts it, listens on this computer only unless the user chooses every interface, and asks for a key; it serves the script to the user's own devices and nothing else |
| Read aloud (FT-16) | cleared | the operating system's own speech voices, through its documented APIs; no voice is shipped |
| Dictation (FT-33) | cleared | Vosk (engine and the `vosk-model-small-en-us-0.15` model, Apache-2.0), on the device, in dictation builds only; the MinGW runtime beside it on Windows (GPL-3.0 with the GCC Runtime Library Exception, winpthreads MIT/BSD), with the pointers to its source (`NOTICE`, `THIRD-PARTY.md`). Nothing is downloaded at run time |
| Voice commands and voice-following (FT-30 to FT-32, FT-34, FT-35) | cleared | removed in 1.1.0; nothing of them ships |
| Foot pedals, presenter remotes, keys that work in the background, the command map (1.5.0) | cleared | the operating system's keyboard and global-shortcut APIs (`tauri-plugin-global-shortcut`, MIT/Apache-2.0); no driver, no vendor SDK |
| Appearance, themes, the welcome tour, the tray, the window's own title bar, Settings (FT-15, FT-50) | cleared | the owner's own code |
| The fonts in the app | cleared | Noto Sans (Latin, Arabic, Devanagari, Japanese, Korean, Simplified Chinese), SIL OFL 1.1, bundled with the licence (`THIRD-PARTY.md`, shipped with the app) |
| The intro (2026-12-04) | cleared | the owner's own logo and the fleet's scanner, silent (intro kit `f1e814712e6c`); the old icon hold had no sound either |
| The first-run agreement (FT-05) | cleared | the AGPL's own agreement since 2026-12-04, version bumped so it is shown again |
| The Report button | cleared | the fleet's no-server report: the app fills in a GitHub issue or an email that the person reads and sends; nothing is sent by the app |
| The update check (FT-52) | cleared | asks GitHub for `latest.json` of the newest release; every release is a draft for now (no downloads, the owner's word of 2026-12-04), so it finds none. **Data:** GitHub sees the request, as with any visit |
| Installers and signing (FT-51) | cleared | the free way only: Windows unsigned, macOS ad-hoc (`signingIdentity: "-"`), the updater's own minisign key; no paid certificate and no Apple programme (`release.yml`'s guard step refuses `APPLE_*` secrets). No release is published |
| The docs site (`docs/`) | changed | the fleet's site kit (the owner's own, Inter and JetBrains Mono under OFL with their licences). The features page names six other teleprompter apps in a dated comparison (makers' own pages, 2 October 2026): nominative and sourced, to be re-checked or dropped when stale. **Changed 2026-12-05:** it called 1.5.0 "the one you can use today" while nothing can be downloaded; reworded in all 18 languages |
| Names of products and companies | cleared | plain factual mentions (Word, PDF, RTF, Markdown, Windows, macOS, Linux, GitHub, Gmail, Vosk, Tatoeba, Noto, the compared apps); no logo of theirs |
| `.claude/skills/frontend-design/` | cleared | Anthropic's, Apache-2.0, its `LICENSE.txt` beside it |

## The history (every pushed commit, every branch; checked 2026-12-05)

- **Authors:** all 155 pushed commits are the owner's (his own addresses and his GitHub account) or Claude's at his direction; the only co-authors are Claude models.
- **No secret or key** (15 patterns; no key file was ever committed); **no personal data** beyond the owner's commit address, which he has said may be public (2026-11-30); **no media file** in any commit; **no real person's name** (the 2,352 names of MIDI Master's former roster, exact case: the matches are ordinary words, chiefly from the word tables and translations: "Solange" and "Sia" are German and Italian words, "Chip", "Problem", "Havoc" the workspace's folder); **no paid-plan wording** at the tip.
- **Releases:** v0.100.0 to v1.5.0, all drafts. **Actions artifacts:** screenshots of the app and its panels only (no installer).

## The licence: AGPL-3.0-only, with a commercial licence on request (2026-12-04)

- **What changed.** From 2026-12-04 the project's own code is under the GNU Affero General Public License,
  version 3 only (`LICENSE`, the text as gnu.org serves it). Every version published before then stays GPL-3.0-only, as it was published (the ones tagged before 2026-11-30 were relicensed from proprietary to GPL-3.0-only that day). The author also offers a closed-source
  commercial licence on request (freallyproducts@gmail.com), for anyone who wants to keep their changes
  closed; the app itself stays free for everyone. The owner's words: *"i want to ensure that anyone can
  modify it, but if they do they have to share their code"*; *"if they want my version then they have to
  contact me and buy a license from me"*; *"i am never planning on selling it"*; and for every repository,
  public and private: *"i want all my repos, public and private to adopt this dual-licensing"*.
- **Who can relicense.** Only the copyright holder. Every commit in this repository's history is the owner's
  (under his two author names) or written by Claude at his direction; no outside contribution has been merged.
  Checked 2026-12-04: all 259 commits on every branch are authored by Mike Weaver (his own addresses) or Mike DoubleYou (his GitHub account, MikesRuthless12, for pull-request merges); the only co-authors are Claude models.
- **Outside contributions.** None accepted without a contributor licence agreement, since the commercial
  licence needs the author to hold the copyright of all of the code (`CONTRIBUTING.md`, said in the README).
  There is no CLA yet, so pull requests are closed unmerged and the change is asked for as an issue.
- **AI-written code (an open question, disclosed).** Much of the code was written by Claude (an AI) at the
  owner's direction. The US Copyright Office's report of 29 January 2025 (*Copyright and Artificial
  Intelligence, Part 2: Copyrightability*) says copyright needs human authorship: purely AI-generated
  material is not protected, prompts alone generally don't make one its author, and a human's creative
  selection, arrangement and changes can be (upheld in *Thaler v. Perlmutter*, D.C. Cir., March 2025). How
  far the owner's own authorship reaches in this repository is unsettled. It bears on how far the AGPL (or
  a commercial licence) can be enforced, not on anyone's right to use the code. So a commercial licence is
  offered *as is*, says the code was written with AI assistance under his direction, and promises no more
  than he holds; his direction and decisions are recorded in the roadmaps, handoffs and commits.
- **Third-party parts** keep their own licences (`NOTICE`, `THIRD-PARTY.md`, the Rust and npm manifests); a commercial licence covers the author's own code
  only, and never the Freally names or icons (`TRADEMARKS.md`, AGPL-3.0 § 7(e)). Every dependency's licence
  is one the AGPL-3.0 can include (GPL-3.0 code may be combined with it under § 13 of both). The speech-to-text runtime and model (Vosk) are Apache-2.0; the MinGW runtime DLLs beside it are GPL-3.0 with the GCC runtime library exception, and MIT/BSD for winpthreads.
- **Where it is said:** `LICENSE`, the manifests (`AGPL-3.0-only`), the README's top line and its *Licence*
  section, `CONTRIBUTING.md`, `TRADEMARKS.md`, the EULA (version 2026-12-04, so it is shown again at the next start), the About line, the site's footer and its two *source is public* lines in all 18 languages, and the changelog.

## Found and fixed

- **2026-12-04 — a release was downloadable from the public repository.** On 2026-11-30 every GitHub release
  (v0.100.0 to v1.5.0) was set to draft until its installers' third-party notices are checked. Release v1.5.0
  (created 2026-08-05) was nonetheless published again on 2026-12-02 at 04:46 UTC (the evening of 2026-12-01 in
  the US Central time zone, during the unattended session that fixed Gemini's review findings); no commit records
  why. From then until 2026-12-04 its files (the Windows, macOS and Linux installers, the updater's archives and
  signatures, and `latest.json`) could be downloaded by anyone; GitHub counted one or two downloads of each, and
  two of `latest.json`, most likely the app's own update check. Set back to draft on 2026-12-04, on the owner's
  word that no public app offers a download for now; nothing was deleted.
- **2026-12-05 — a protected PDF was opened around its protection.** pdf-extract tries the empty password on an encrypted PDF, so a file locked only with an owner password (no copying, no extraction) was read. The import now refuses any PDF with an encryption dictionary and says how to get an unprotected copy (`src-tauri/src/import.rs`); a test builds such a file and pins the refusal.
- **2026-12-05 — the site said 1.5.0 is "the one you can use today"** while no release can be downloaded (the owner's word of 2026-12-04). Reworded in all 18 languages and the site republished.

## The owner's personal addresses out of the history (2026-12-05)

- Rewritten on 2026-12-05 at the owner's word (*"let's go ahead and do the scrub for all my apps that are public ONLY right now for my personal email addresses"*; his rule of that morning: only freallyproducts@gmail.com appears in any repository). Every pushed branch and tag (21 branches, 7 tags; 169 commits): the author, committer and tagger address that was his GitHub account's personal one (272 entries and 7 taggers) is now freallyproducts@gmail.com. The files of every commit are unchanged; every commit id changed. The old history is kept as a verified bundle on the owner's PC (`_rewrite-backups\2026-12-05\address-scrub\`), never published, with a map from old ids to new. Every local copy on his PC was rewritten the same way and checked to carry no address, so nothing pushed later can bring one back. GitHub may keep the old commits reachable by their exact id for a while; nothing links to them, and there are no forks.
- **What a push can't reach:** GitHub keeps the commits of this repository's 32 closed pull requests (`refs/pull/*`) read-only. They still hold the old author address (116 entries) and old versions of four files with his personal Gmail in them (`Cargo.toml`, `EULA.md`, `LICENSE`, `src-tauri/src/bugreport.rs`), from before the 2026-12-01 rewrite. Only GitHub Support can remove them (a free request, his to send; the draft is in `freally-private-docs`).
- **The old paid plans, marked retired (2026-12-05):** `build-prompts-guide.md` still recorded the selling plans of 2026-10-09 (Polar, a trial, a paid version) as if they stood; a banner above them now says they were retired on 2026-11-30 (free, forever), the record itself left unedited.

## Local copies removed, 2026-12-06 (at the owner's word)

**What:** `_rewrite-backups/2026-12-01/Freally Teleprompt.before-gmail-rewrite.bundle` (24 MB), the pre-rewrite history, not on GitHub. Moved to the Recycle Bin (his to empty), listed to him first and approved item by item. **Why:** a sample maker's terms (read 2026-11-30) allow its sounds inside music only, never in software, a repository or a build; Freally uses only what it makes itself, or makes with AI at his direction, and what is free and clear. The old histories and builds could hold the intro audio once made from such samples, so no copy of them is kept on his machine; what is on his GitHub, or in a repository going public, stays. **His words:** *"keep locally only what is on his GitHub"* (relayed by Sourcerer's session), then in Wavelyne's chat: *"unless you know that you made them as far as samples … if you are unsure, then ask"*; *"i want all repos to do that"*; *"if it can be done by you and me, including samples, it WILL be done by you and me"*; *"if it hasn't been cleared through me as well as you, then we are not going to use it, so ensure that you ask before deleting anything"*. Nothing in this repository's GitHub history was touched; the record of what was removed is this entry.
