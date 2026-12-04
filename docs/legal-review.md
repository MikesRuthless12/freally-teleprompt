# Freally Teleprompt — legal review

The full register (every feature's verdict, the project's history, its third-party material) is to be rebuilt:
TASK-LEGAL1 in `product-roadmap.md`, the owner's word of 2026-12-04 ("not right now"). Until then this file
records what is found wrong, what was done about it and when, as the owner's rule of 2026-11-30 requires.

## Found and fixed

- **2026-12-04 — a release was downloadable from the public repository.** On 2026-11-30 every GitHub release
  (v0.100.0 to v1.5.0) was set to draft until its installers' third-party notices are checked. Release v1.5.0
  (created 2026-08-05) was nonetheless published again on 2026-12-02 at 04:46 UTC (the evening of 2026-12-01 in
  the US Central time zone, during the unattended session that fixed Gemini's review findings); no commit records
  why. From then until 2026-12-04 its files (the Windows, macOS and Linux installers, the updater's archives and
  signatures, and `latest.json`) could be downloaded by anyone; GitHub counted one or two downloads of each, and
  two of `latest.json`, most likely the app's own update check. Set back to draft on 2026-12-04, on the owner's
  word that no public app offers a download for now; nothing was deleted.
