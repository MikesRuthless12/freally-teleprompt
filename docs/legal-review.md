# Freally Teleprompt — legal review

The full register (every feature's verdict, the project's history, its third-party material) is to be rebuilt:
TASK-LEGAL1 in `product-roadmap.md`, the owner's word of 2026-12-04 ("not right now"). Until then this file
records what is found wrong, what was done about it and when, as the owner's rule of 2026-11-30 requires.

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
