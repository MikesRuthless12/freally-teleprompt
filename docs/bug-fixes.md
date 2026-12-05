# Bug fixes: Freally Teleprompt

Every bug fixed in Freally Teleprompt, newest first: what broke, why, and how it was fixed, in the
words of the commit that fixed it, with its hash and date. Part of the changelog.

Gathered from the history by Freally Bugs' `fixes/harvest.py` (the owner, 2026-12-03:
*"i need all my repos/apps bug fixes to be somewhere and how i fixed them, like the
cause and everything as a part of my changelogs"*). It is run again after each fix;
a fix's commit says what broke, why, and how it was fixed.

49 fixes, the newest on 2026-12-05.

## 2026-12

### fix: the browser gallery no longer runs the app leg's specs

`1fc4877`, 2026-12-05

What broke: hosted run 47494776270 (fc0402d): "UI visual gallery (Playwright)"
failed on macOS and Ubuntu at its screenshot step.

Cause: the gallery's config takes every spec under ui/e2e, and the app leg's
specs (ui/e2e/app, fc0402d) were among them. They drive the release app over
CDP and throw when TELEPROMPT_CDP_PORT is not set, which it never is there.

Fix: the gallery's config ignores app/** (testIgnore); the leg keeps its own
config (playwright.app.config.ts). The gallery's list went from 9 app-leg
specs to none.

Test: scripts/check-app-coverage.test.mjs "the browser gallery never runs the
app leg's specs" (watched failing first).

### fix: typing quickly in the script editor no longer drops letters

`a630e9a`, 2026-12-05

What broke: the new app leg (2026-12-05) typed "Good evening, and welcome to
the leg's own script." into the release app's editor and it kept "Goodevei,a
loettelgs w scit.".

Cause: the editor's `value` is the engine's broadcast of the script, sent back
after every keystroke. A typist ahead of the engine receives the echo of an
older keystroke after newer letters are in the editor; the editor took it for
a new script, redrew itself to that older text, and the newer letters were
gone. The same happened when the find highlight redrew the editor with the
value it already had.

Fix: the editor keeps every text it sent until its echo comes back; an echo
of its own older text, or a value it has already seen, never redraws over
what is shown. A script from anywhere else (one opened from the library)
still replaces it at once.

Test: src/components/__tests__/CaesuraEditor.echo.test.tsx (each case watched
failing first): older echoes keep "Goo"; a highlight redraw keeps newer
typing; a script from elsewhere still replaces the text. The app leg's
@editor.type types at full speed against the release app.

### Idle: the LAN mirror's phone page polls fast only while the prompter plays; a test pins the app still

`0ec6887`, 2026-12-05

The phone page fetched /state (the whole script) ten times a second for as long as it was open, the
prompter playing or not. It now schedules each poll from the answer: 100 ms while playing, once a
second while paused (enough to notice play or a seek), once a second after a failure.
ui/src/lib/__tests__/still.test.ts pins it, the prompter's two frame loops running only while the
scroll plays (Gemini's O-1 and O-2, fixed 2026-12-01/02), and no endless CSS animation in the app's
own code; watched failing first on the phone page.

### Format: rustfmt over import.rs and callers.rs; prettier leaves the synced intro kit alone

`c0ed68f`, 2026-12-05

The hosted CI's rustfmt and prettier gates were red: tonight's import.rs change and the intro's
callers.rs change weren't rustfmt'd, and prettier --check flagged the intro kit's files, which are
synced byte for byte from Freally Bugs/intro-kit and must never be reformatted in an app.

### Site: the comparison no longer says 1.5.0 is the one you can use today (no downloads for now), in 18 languages

`bdbe045`, 2026-12-05

### Import: a protected PDF is refused, never opened around its protection

`69934c6`, 2026-12-05

pdf-extract tries the empty password on an encrypted PDF, so a file locked only with an owner password
(its permissions forbid copying or extracting text) was read anyway. The fleet reads the user's own
files only, with no protection bypassed (the owner's rule, 2026-11-30). parse_pdf now loads the
document itself and refuses any PDF with an encryption dictionary, telling the user to save an
unprotected copy from the app that made it. The test builds a PDF with a Standard security handler in
its trailer and was watched failing first (pdf-extract answered "the supplied password is incorrect").

### Licence: AGPL-3.0-only from 2026-12-04, with a closed-source commercial licence on request; the site's last "free today" lines say free, forever (the owner, 2026-12-04)

`75e9d21`, 2026-12-04

The owner chose AGPL-3.0-only with dual licensing for every repository:
"i want to ensure that anyone can modify it, but if they do they have to
share their code"; "if they want my version then they have to contact
me and buy a license from me"; "i am never planning on selling it".
The app stays free for everyone. Versions published before stay
GPL-3.0-only.

(the rest: `git show 75e9d21`)

### Hosted CI: the Linux smoke image builds only what it runs, and Playwright's browser is cached (Gemini's review, O-9)

`e494926`, 2026-12-02

- scripts/docker/Dockerfile has two stages. `runtime` holds the system
  libraries, Xvfb, Openbox, Mesa and Node, which is all a SKIP_BUILD=1 run
  needs. The default `build` stage adds the Tauri CLI and Rust on top. CI
  builds `--target runtime`. It used to install Rust and the CLI on every
  run, and the run never compiles. A plain `docker build` still makes the
  full image, layer for layer, as before.
- ui-gallery caches Playwright's Chromium per OS and lockfile
  (actions/cache, the SHA release.yml already pins). It was downloaded
  afresh on all three OSes on every run. `playwright install --with-deps`
  still runs, finds the browser, and checks the system packages.
- The Dockerfile's "Local use" line named scripts/docker/linux-render.sh,
  which does not exist; it now gives the two docker commands.

Not done: Gemini wrote that cargo-audit compiles from source every run.
Swatinem/rust-cache already caches ~/.cargo/bin (cache-bin defaults to
true), so `cargo install` finds the cached binary.

(the rest: `git show e494926`)

### Capture: a bounded feed with recycled buffers, so the audio thread neither grows memory nor allocates (Gemini's review, O-6)

`125f674`, 2026-12-02

CpalSource's audio callback downmixed every block into a new Vec, on the
real-time audio thread, and sent it down an unbounded channel. A reader
that fell behind (a slow Vosk decode) let the channel, and memory, grow
without limit, and every block was an allocation where an allocator lock
can cause a dropout.

- The feed is a sync_channel of FEED_BLOCKS (4,096 blocks, about 40 s at
  10 ms). The callback never waits: when it is full, the newest block is
  dropped instead of memory growing.
- Each block's buffer goes back to the callback through a second bounded
  channel once read_feed has taken it, and feed_block fills a spare one
  (a new one only while none is spare). With the reader keeping up, the
  audio thread allocates nothing. downmix now appends into the given
  buffer.

Gemini suggested a lock-free ring buffer crate (rtrb). std's bounded
channels never block on try_send/try_recv and need no new dependency.

(the rest: `git show 125f674`)

### Operator window: Read Aloud and the rehearsal stopwatch no longer re-render all of it (Gemini's review, O-5)

`d972805`, 2026-12-02

Two clocks lived in App's state, so each of their ticks re-rendered the
whole operator window: the editor, the toolbar, and any open dialog.

- The rehearsal stopwatch: useRehearsal set the elapsed seconds 4 times
  a second, and its one reader, PaceWarning, runs its own clock already.
  The hook now gives when the rehearsal began (startedAtMs, set once),
  and PaceWarning counts from it on a 4 Hz timer of its own. That timer
  ticks while paused too, which matters: a pause is when a read runs
  long, and the warning's read clock only ticks while playing. A
  rehearsal tick now re-renders nothing outside the warning.
- Read Aloud's offset, set up to 60 times a second while it speaks, is
  now an OffsetStore (lib/offsetStore.ts, useSyncExternalStore) instead
  of state and a ref. The preview section (scroller, marker jump, tempo
  readout, seek bar) is now PreviewColumn, the one component that
  subscribes. App's other readers (play/pause, the step keys, marker
  jumps) read store.get().

(the rest: `git show d972805`)

### Settings: the skip-words box re-syncs during render, not in an effect (fixes a lint error from 36cb0b1)

`fc390cf`, 2026-12-02

My B-2 fix this morning (36cb0b1) re-synced the skip-words box from the
draft's list in an effect that set state. This project's lint refuses
that (react-hooks/set-state-in-effect: it renders twice), so `npm run
lint` failed. The lint I ran then covered the changed lines' rule set
only partly, and I missed it. Now it is adjusted during render when the
list changes, the pattern this dialog already uses for `wasOpen`. Its
behaviour is the same.

The re-sync path had no test, so one is added: type in the box, Cancel,
open again, and the box shows the stored list, not what was typed. It
fails with the re-sync taken out (checked) and passes with it in.

Whole UI: lint clean, prettier clean, 256 tests passing (25 files).

### Test: the LAN mirror's font table is read from mirror.js, where it moved (fixes a red test from 12f3583)

`8b829a0`, 2026-12-02

"the LAN mirror page carries the same font stacks" had been red since
last night's security commit 12f3583. That commit moved the mirror
page's script out of mirror.html into mirror.js, so the page's CSP can
refuse inline scripts, and the font table moved with it. The test still
read mirror.html, found no table, and failed on that, not on the stacks
themselves. My own commit broke it, and the runs since then called it
"already failing". It now reads mirror.js. The table there equals the
app's FONT_STACKS, so the check it was written for passes again.

UI suite: 22 files, 250 tests, all passing.

### Scroller: a broadcast lights only what changed, never rescans every character (Gemini's review, O-3)

`623b6b7`, 2026-12-02

The scroller's one effect ran on every engine broadcast: each keystroke,
each step of a scrub, each speed change. Each run found every character
span again (querySelectorAll over up to 200,000), cleared three styles
on every one, and then re-lit from zero, even though the frame writer
already lights and unlights only the characters that changed.

Split in two:
- a spans effect, run only when the script or its skipped labels change:
  it finds the spans, clears them (React may keep a span across an edit,
  with the colour the frame loop gave it), styles the skipped labels and
  resets the lit count;
- the frame effect, which works from the cached spans, so a broadcast
  costs the characters that changed. It still re-runs on a script or
  skip change, after the spans effect, and re-lights from the clean
  slate.

Not done: Gemini also suggested caching each span's offsetTop. The frame
loop writes only colour and a transform, which do not invalidate layout,
so the offsetTop reads do not force a reflow. A cache would also go stale
when the web fonts finish loading and the rows re-wrap.

(the rest: `git show 623b6b7`)

### Seek bar: re-renders per character, not per frame, and draws nothing while hidden (Gemini's review, O-2)

`28edbcb`, 2026-12-02

While playing, the seek bar set React state to the exact offset every
animation frame, so the whole bar re-rendered 60 times a second to move
one fill and one thumb. In the projector it kept doing so while its
controls were faded out to opacity 0, out of sight. Opacity 0 still
animates, and the fleet rule is that nothing out of sight is drawn.

- Each frame paints the fill's width and the thumb's position straight
  to the DOM from the exact offset, so they move as smoothly as before.
- React state holds whole characters only (the time label, the slider's
  value and its keyboard steps). React skips a state that has not
  changed, so the bar re-renders when the read moves a character: about
  12 times a second at the default pace instead of 60.
- New `hidden` prop: no frame is requested and nothing is painted until
  it is shown again. The projector passes it while its controls are faded
  out.
- A layout effect, so the first fill is painted before the first frame.

(the rest: `git show 28edbcb`)

### Scroller: Read Aloud draws once per move, never a frame loop while idle (Gemini's review, O-1)

`2ea1d3e`, 2026-12-02

The scroller animated whenever `overriding || state.playing`. With Read
Aloud ticked, that kept a requestAnimationFrame loop running at 60 FPS
for as long as the mode stayed on, spoken or not, redrawing a script
that was standing still. The fleet rule is that nothing moves while
idle.

Read Aloud moves the highlight by changing `overrideOffset`, which App
updates at most once a frame, and only while it speaks. Each change is
now drawn once, by the effect that already tracks the value, through the
frame writer the main effect leaves in a ref. The frame loop runs only
while the shared scroll plays. Switching the mode on or off still
redraws once.

Tests (the idle case watched failing first: 4 frames requested in 120 ms
of idle): with Read Aloud on and nothing moving, no frame is requested;
moving Read Aloud's offset to 5 lights the first five characters and no
more. tsc and eslint clean; prettier clean. UI suite: the one failure,
phase1's LAN mirror font stacks, was already failing. Reviewed by Claude
(simplify, code review, security review) before this push.

### Linux read-aloud: Stop stops it, long scripts are spoken, and nothing waits on the window's thread (Gemini's review, B-5)

`72128e3`, 2026-12-02

The native fallback (Linux, where WebKitGTK has no speech) shelled out to
spd-say or espeak-ng and dropped the process handle.
- Stop sent `spd-say -C` only, which never stops espeak-ng: with the
  fallback engine, Stop did nothing and the read went on.
- Each spoken chunk left its process unreaped.
- The text went to the engine as one argument. Linux caps one argument
  at 128 KiB, and the app takes 200,000-character scripts; a script with
  no pauses is sent as one chunk, so a long one failed with E2BIG and
  nothing was spoken.
- Both commands were sync, so they ran on the window's thread and waited
  there on `spd-say -C`.

Now:
- NativeSpeech (managed state) keeps the engine this app started. Stop,
  and every new read, kills and reaps it, then clears Speech
  Dispatcher's queue as before. It is also ended when the app closes.
- The text goes in on stdin (`spd-say -e`, `espeak-ng --stdin`), written
  from a thread of its own, since an engine that reads as it speaks takes
  it only as fast as it talks. Killing the engine ends that write.
- tts_speak and tts_stop are async and do their work on a blocking
  worker.

(the rest: `git show 72128e3`)

### Projector: shown in the operator's language and its direction (Gemini's review, B-7)

`a5e2dd8`, 2026-12-02

The operator window sets the language and text direction from settings
on load and on every save. The projector window loads the same bundle
but never read settings, so on an Arabic, German or Japanese install its
transport labels and hints stayed in English, laid out left to right.

- useSettingsLocale(): applies the stored language (and so `lang` and
  `dir`) when the window opens, and again on `settings:changed`. A save
  heard before the first read lands wins over it.
- settings_set emits `settings:changed` with the stored settings, so a
  language changed while the projector is open reaches it.
- The language only, not the theme: the projector has never had a theme
  stamped and draws its black surface with the default palette; applying
  a light theme there would put theme-coloured text dark on black.

(the rest: `git show a5e2dd8`)

### Dictionary build: a cut-off download or archive is refused, never kept (Gemini's review, B-20)

`eed7582`, 2026-12-02

- download() had curl write straight to the cached file, and the cache
  check was "exists and is not empty". A download cut off part-way stayed
  in .dict-cache as if it were whole, and every later build reused it. It
  now downloads to `<file>.part` and renames it only once curl succeeds.
- readSentences() resolved when bzip2's output ended, before bzip2's exit
  code was looked at, so the later rejection was ignored. A truncated or
  corrupt archive gave a short dictionary and the build exited 0. It now
  settles only once the lines have ended and bzip2 has exited, and
  refuses a non-zero exit.

Both live in scripts/dict-io.mjs now (build-dicts.mjs runs its whole
build as it loads, so they could not be tested where they were), and
build-dicts imports them. Its output is unchanged.

(the rest: `git show eed7582`)

### Settings: saving no longer undoes a live speed or mirror change (Gemini's review, B-10)

`519b696`, 2026-12-02

The operator changes the speed live (the transport's slower/faster,
hotkeys, the speed field, the BPM field) and the mirror live (the
projector dialog), without saving. settings_set re-applied the whole
stored settings to the engine on every save, so saving anything else (a
theme, a font, a key binding in Shortcuts) reset the speed and the
mirror to their stored values in the middle of a read.

settings_set now keeps the settings from before the save and calls
apply_settings_change(before, after). The engine takes the speed and
the mirror only when their saved values themselves changed; everything
else is adopted as before. Startup still adopts everything.

Gemini suggested syncing App's settings from the engine instead. That
would quietly turn a live nudge into the stored starting speed on the
next save, so the backend keeps the two apart instead.

(the rest: `git show 519b696`)

### Transport: one hold at a time, steps from the keyboard, and Read Aloud steps its own place (Gemini's review, B-9)

`df8b3af`, 2026-12-02

- startHold() did not end a hold already running. A second step button
  pressed mid-hold, or focus leaving mid-hold (Alt+Tab, a dialog: no
  pointerup comes), left the first hold's timer stepping forever. A new
  hold now ends the old one, and blur ends a hold.
- The step buttons step on pointerdown and have no click handler, so
  Enter and Space did nothing. They now step on keydown; the key's own
  repeat keeps stepping while it is held.
- In Read Aloud the step buttons, and the Left/Right keys through
  runCommand, moved the shared scroll while the speech stayed where it
  was. They now move read-aloud's own offset, as Top, Play and Stop
  already did, through lib/step.ts: the engine's default step (STEP_CHARS
  = 5, mirrored) or the size given, clamped to the script as the engine
  clamps.

(the rest: `git show df8b3af`)

### Capture: an unplugged microphone ends the read on every platform (Gemini's review, B-14)

`ccf72b8`, 2026-12-02

CpalSource's stream error callback only printed the error. When the
device went away mid-read, read() kept returning "more to come" until the
channel closed. WASAPI ends its capture thread on the error and drops the
callback, so on Windows the channel did close and the read ended. Where
the backend keeps the stream's callback alive with no data (CoreAudio,
ALSA), the channel never closed: dictation stayed on against a dead
device and the operator was never told.

The error callback now marks the device gone on DeviceNotAvailable. The
read is read_feed(), a plain function: it hands over whatever was
captured first, then ends once the device is gone. Other stream errors
are still only logged, as before.

Gemini wrote that read() blocks forever; it wakes every 100 ms. What it
did was loop forever without audio, and that is what this fixes.

(the rest: `git show ccf72b8`)

### Dictation: the last phrase spoken before Stop reaches the script (Gemini's review, B-15)

`2c90b5b`, 2026-12-02

The dictation loop emitted a phrase only when Vosk reached a silence
endpoint. Pressing Stop (or the microphone going away) ended the loop
with the phrase in progress still inside the recogniser, and it was
thrown away: the last words spoken never reached the script.

- SpeechRecognizer gains finish(): the utterance still pending when the
  audio ends, finalised (default: none). VoskRecognizer answers it with
  final_result(), dropping an empty one.
- The loop is now dictate(), generic over the recogniser and the audio
  source, so it runs in tests without libvosk or a microphone. After the
  loop it calls finish() and emits what comes back. It is emitted before
  `voice:dictating: false`, and the UI's listener inserts dictated text
  whatever the dictation state.

(the rest: `git show 2c90b5b`)

### Metronome: a context started suspended is resumed, so a hotkey start clicks (Gemini's review, B-16)

`35c58c9`, 2026-12-02

The metronome makes its AudioContext on the first start. Started without
a click in the page (a global hotkey, a remote), the context comes up
`suspended` under the webview's autoplay policy, and nothing resumed it:
the clicks were queued on a clock that never ran, and the click stayed
silent for the whole read. start() now resumes a suspended context. A
refused resume leaves the read running silently, as before.

Test (watched failing first: resume never called): a metronome started
on a suspended context resumes it. tsc and eslint clean; prettier clean.
UI suite: the one failure, phase1's LAN mirror font stacks, was already
failing. Reviewed by Claude (simplify, code review, security review)
before this push.

### Voice: an unusable MFCC or segmenter setting gives nothing instead of panicking (Gemini's review, B-17)

`52bc985`, 2026-12-02

- mfcc() divided by hop_len unchecked, and handed the FFT any n_fft. A hop
  of zero divided by zero; an FFT length of zero indexed an empty buffer;
  one not a power of two could run the bit reversal past the end; one
  shorter than the frame silently dropped samples. A configuration it
  cannot use (frame or hop of zero, an n_fft that is not a power of two at
  least the frame's length) now gives no frames.
- UtteranceSegmenter sliced each hop out of the samples buffered so far,
  which are at least one frame. A hop longer than the frame sliced past
  them: a panic in the capture thread. The hop is now held to the frame's
  length.

The defaults (25 ms frames, 10 ms hops, n_fft the next power of two) were
never affected.

Tests (both watched failing first: the panics): a zero hop, a zero, odd
or too-short FFT length give no frames while the default config still
gives frames; a hop longer than the frame never panics. freally-voice all
passing; clippy -D warnings clean; rustfmt clean. Reviewed by Claude
(simplify, code review, security review) before this push.

### Import: Enter pressed twice imports once, and a dialog closed mid-way drops what comes back (Gemini's review, B-11)

`1ceb9c9`, 2026-12-02

- Enter in the name field called confirm() without checking that an
  import was already being written. Two Enters in one frame both read
  `busy` before it changed, so the second made another scriptsCreate,
  which failed with "a script called X already exists" over the script the
  first had just made. confirm() is now guarded by a ref.
- confirm() had no request token. A dialog closed or opened again while
  writing still reported and opened the result. It now takes a token, as
  choose() does: the script is still made, but a dialog that is no longer
  the one asking does not report or open it.
- choose() took its token only after the file picker returned, so a dialog
  closed while the picker was open still started the import. The token is
  now taken before the picker opens, and its error branch checks it too.

Test (watched failing first: two scriptsCreate calls): with the first
write still pending, two Enters in the name field create once. tsc and
eslint clean; prettier clean. UI suite: the one failure, phase1's LAN
mirror font stacks, was already failing. Reviewed by Claude (simplify,
code review, security review) before this push.

### Projector setup: a display unplugged since it was chosen goes back to Windowed (Gemini's review, B-12)

`72dae76`, 2026-12-02

The dialog kept its chosen display across openings while it listed the
monitors afresh each time. A display chosen before and unplugged by the
next opening vanished from the list, so the select showed "Windowed",
but the chosen index stayed, and Open sent the projector to a display
that was gone. When the list comes back, a choice no longer in it now
goes back to Windowed.

Test (watched failing first: Open sent index 1): choose display 1, close,
unplug it, open again: Open asks for a floating window. tsc and eslint
clean; prettier clean. UI suite: the one failure, phase1's LAN mirror font
stacks, was already failing. Reviewed by Claude (simplify, code review,
security review) before this push.

### Docker smoke run: a failed build stops the run (Gemini's review, B-21)

`1c6b4ca`, 2026-12-02

scripts/docker/run.sh set only `set -u` and piped `tauri build` through
`tail -6`. A pipeline's status is its last command's, so a failed build
exited 0, and the script went on to launch Xvfb and screenshot a stale
binary, or none. It now sets `-euo pipefail`. Every later command that may
fail (pgrep, glxinfo | grep) is already guarded with `||`, and the
background Xvfb and openbox do not trip -e.

Checked with bash -n; there is no automated test for this script, so none
was watched failing.

### Editor: typing `--` after an emoji cuts the script in the right place (Gemini's review, B-8)

`26fd341`, 2026-12-02

Typing the second dash of ` -- ` expands it into a fenced caesura. The
caret position is a UTF-16 offset, as every other key handler in the
editor uses it, but this step counted characters (Array.from) and sliced
by them. After an emoji, or any character outside the Basic Multilingual
Plane (CJK Extension B and the like), the two counts disagree: the step
looked at the wrong character and cut the script in the wrong place,
dropping or duplicating text.

The step is now lib/dash.ts (secondDash), slicing in UTF-16 as the caret
counts; a dash is one UTF-16 unit, so comparing single units is exact. The
editor calls it.

Tests (the two emoji cases watched failing first, against the old
counting): after a word it makes ` -- `; a lone dash and a third dash are
left alone; after an emoji the text and caret are right; text after the
caret, emoji included, is kept. tsc and eslint clean; prettier clean. UI
suite: the one failure, phase1's LAN mirror font stacks, was already
failing. Reviewed by Claude (simplify, code review, security review)
before this push.

### Speech grammar: a reading position past the script never panics (Gemini's review, B-13)

`fb34f2f`, 2026-12-02

grammar_window built its word window as words[lo..=hi], with lo from
center - back and hi from center + ahead. A position past the end of the
script (the script shortened under the reader) made lo greater than the
last index, and a position near usize::MAX overflowed center + ahead.
Either sliced out of range and panicked in the dictation thread. A
position past the script now gives an empty window, and the end is
computed with saturating_add.

Test (watched failing first: the slice panic): positions far past the
script and at usize::MAX give an empty window; a huge `ahead` stops at the
script's end. freally-speech all passing; clippy -D warnings clean;
rustfmt clean. Reviewed by Claude (simplify, code review, security review)
before this push.

### Dictation: stopping it no longer freezes the window while the audio thread finishes (Gemini's review, B-4)

`8a81149`, 2026-12-02

dictation_stop was a synchronous Tauri command, so Tauri ran it on the
window's main thread. It joined the dictation worker there, which can sit
inside a microphone read or a Vosk decode for hundreds of milliseconds,
longer if the audio device stalls on a disconnect. The window and every
command queued behind it froze until the join returned.

The command is now async and joins on a blocking worker
(tauri::async_runtime::spawn_blocking), reaching the session through the
AppHandle. The page already awaited it as a promise, so it needs no change.

No test observes which thread a Tauri command runs on, so none was
watched failing. Checked: the app crate builds and its tests pass; clippy
-D warnings clean; rustfmt clean. Reviewed by Claude (simplify, code
review, security review) before this push.

### Autosave: the waiting save follows its script through a delete, a rename, a switch and the window closing (Gemini's review, B-3)

`a512c92`, 2026-12-02

Editing a script armed an 800 ms timer holding the script's name and
text. Nothing ever cancelled or flushed it:

- a script deleted within the wait was written back to disk;
- a script renamed within the wait was written under its old name, a
  duplicate;
- opening another script left the timer to fire later;
- the window closing cleared it, losing the last edit.

The autosave is now lib/autosave.ts, with App calling it:

- a delete drops the waiting save;
- a rename moves it to the new name;
- opening or importing another script, an edit to a different script, and
  the window going (pagehide, and unmount) all write it at once.

Tests (the three failure cases watched failing first against a module
with the old behaviour): a deleted script is not written back; a renamed
one is saved under its new name; a flush saves the waiting edit at once,
and only once. Two more: a debounced edit saves once, and another script's
rename or delete leaves the waiting save alone. tsc and eslint clean;
prettier clean. UI suite: the one failure, phase1's "the LAN mirror page
carries the same font stacks", was already failing. Reviewed by Claude
(simplify, code review, security review) before this push.

### Settings: the skip-words box keeps Enter and spaces while typing (Gemini's review, B-2)

`36cb0b1`, 2026-12-02

The Skip words textarea split its text, trimmed every line and dropped
blank ones on every keystroke, then showed the list joined back up. Enter
at the end of a line, or a space before the next word of a phrase like
"stage note", vanished before the next character could follow it.

The box now keeps exactly what is typed. The draft holds the list made from
it, so Apply and the unsaved-change check work on the list as before. When
the list changes another way (Restore Defaults, Cancel, opening again), the
box's text is made from the list again.

Test (watched failing first: "Chorus\n" came back as "Chorus"): Enter and
a trailing space survive typing, and Apply saves ["Chorus", "stage note"]
from a box with blank lines. UI suite: Settings 12 of 12. The one failure
in the suite, phase1's "the LAN mirror page carries the same font stacks",
fails the same with this change stashed. tsc clean; prettier clean.
Reviewed by Claude (simplify, code review, security review) before this
push.

### Security fixes from Gemini's review, each checked in the code first (2026-12-01 night)

`12f3583`, 2026-12-01

- S-1 / B-1 / B-6 / O-10 / S-3, the LAN mirror: at most 16 connections at once (one
  more is closed at the door instead of costing a thread), a 3 s header timeout, the
  request read whole even when it arrives in pieces; stopping the server joins its
  thread so the port is free before a restart; a blocking accept woken on shutdown, so
  an idle mirror costs no wake-ups; it restarts only when its own settings change, and
  a fresh key is made every time it starts (switching it off and on revokes old links).
- S-9: the mirror page's script moved to /mirror.js, so its policy is script-src 'self'
  (no inline script), with base-uri and form-action 'none'; the windows' policy gains
  base-uri 'self', form-action 'none', object-src 'none'. The mirror page restyles and
  redraws only when its sample changed (O-4, client side).
- S-2: the app's commands are refused from any window but the main one, except the
  three the projector needs (callers.rs, one place in the invoke handler).
- S-4: open_url opens only the app's own destinations (its repository, its site, the
  report address, Gmail's compose form) and refuses spaces, quotes and backticks.
- S-7: a script is read capped by what …

(the rest: `git show 12f3583`)

### Oscillate is now Freally Wavelyne: every mention renamed (owner, 2026-12-01; the shared kits re-synced from Freally Bugs)

`3adcd50`, 2026-12-01

## 2026-08

### fix(e2e): assert the dictated SCRIPT, not the editor's rendered text

`690269e`, 2026-08-03

`speaking in front of existing text does not run the words together` read
the contenteditable's text content, which includes the ghost-text suggestion
(FT-21) the editor draws at the caret — and the caret ends up immediately
after the inserted words. So the DOM read `spoken at the topic Welcome`: the
script was perfectly correct and `ic` was a suggestion sitting between the
two words.

It failed on the Linux runner alone, because whether the suggestion has been
drawn by the time the assertion runs is a race, and it is not one this test
has any business depending on. The script the engine was sent is ghost-free
by construction — `phase2.spec.ts` owns that property — so this now asserts
against that instead, with the space that used to be missing still the thing
being checked.

### fix(e2e): place the caret with a Range, not a Windows keystroke

`5e9ab8a`, 2026-08-02

The macOS Playwright job failed on `speaking in front of existing text does
not run the words together`. The cause was the test: `Control+Home` moves the
caret on Windows and Linux and does NOTHING on macOS (Cmd+Up there), so the
caret never left where the click put it, the utterance appended at the end,
and the assertion failed on the one OS the keystroke had never been tried on.
A DOM Range means the same thing on all three. The sibling test's
`activeElement` assertion had the same trap waiting — macOS does not focus a
button when you click it — so it now asserts that focus did NOT move into the
editor, which is the claim that actually matters.

(the rest: `git show 5e9ab8a`)

### fix: bugs found by the 1.1.0 code and security review passes

`e91d064`, 2026-08-02

Six reviewers over the dictation work. Three of these were shipping in 1.1.0.

CORRECTNESS

* A background worker that exits on its own wedged the feature permanently.
  `BackgroundSession::start` returned early whenever the slot was full, and only
  `stop()` ever emptied it — so a worker that ended by itself (microphone
  already in use, model failed to load, device unplugged) left a dead handle
  behind and every later start was a SILENT NO-OP. No error, no event, nothing
  to press: dictation was gone until the app restarted. `start` now reaps a
  finished worker first.

* Opening another script mid-recording DESTROYED IT. `dictationBase` was cleared
  only when recording stopped, so the next utterance wrote the previous script's
  text over the newly-opened one — and autosave then persisted that to the new
  script's file. Now keyed on the open script as well as the recording state.

(the rest: `git show e91d064`)

### fix(release): point linuxdeploy at libvosk so the AppImage can be built

`39383e8`, 2026-08-02

With --verbose the real error finally appeared: ERROR: Could not find dependency: libvosk.so

The app binary links libvosk.so, so linuxdeploy walks its ELF dependencies and refuses to build an AppImage it cannot resolve. Our copy lives in the Tauri resource directory, which is on no library search path, and build.rs's rpath is a RUNTIME hint that means nothing to a build-time dependency walker. LD_LIBRARY_PATH points linuxdeploy at the vendored library; it then bundles it into the AppImage's own usr/lib, which is where it belongs.

Removes the two env vars added on wrong hypotheses. Both were guesses and neither helped: tauri already passes --appimage-extract-and-run itself, so that one was redundant from the start, and stripping was never the problem.

### fix(release): AppImage packaging needs no-FUSE and no-strip on the new runner

`e9fdf72`, 2026-08-02

The 1.1.0 Linux build compiled and linked fine, then died packaging the AppImage: 'failed to run linuxdeploy' with NO output at all.

linuxdeploy is itself distributed as an AppImage, so running it needs FUSE, and GitHub's ubuntu image dropped libfuse2. That produces exactly this signature - the tool never starts, so it has nothing to say. 1.0.0 built an AppImage successfully hours earlier; the runner image moved under us, and the same run began warning about Node 20 being forced to 24.

APPIMAGE_EXTRACT_AND_RUN makes AppImages extract and run from a temp dir instead of mounting, needing no FUSE. NO_STRIP guards the other silent linuxdeploy failure - it strips what it bundles, and a failed strip aborts just as quietly; libvosk.so is a large prebuilt GCC library and exactly the sort of thing that trips it.

Both are inert on Windows and macOS. Which one was the cause will be clear from whether Linux goes green.

### fix(release): Linux ships GNU tar, which cannot read a zip

`608ffa5`, 2026-08-02

The 1.1.0 release build died on ubuntu in 58s with 'tar: This does not look like a tar archive'.

fetch-vosk.mjs extracted with tar, on the stated assumption that bsdtar reads zip and is present everywhere. Half true: Windows 10+ and macOS ship bsdtar as tar, but LINUX SHIPS GNU TAR, which has no zip support at all. So the script worked on the two platforms it was written and tested on and could never have worked on the third.

Now tries unzip first (right on Linux and macOS) and falls back to tar (right on Windows, where unzip usually does not exist), reporting both failures if neither works. No host needs anything it does not already have, and no npm dependency is added.

Proven on Windows: unzip is absent, the fallback takes over, and the fetch completes.

### fix(release): build one platform at a time — three jobs cannot upload latest.json at once

`a0b176b`, 2026-08-02

The fourth 1.0.0 attempt compiled and signed everything on all three platforms
and then lost Windows at the upload step:

  Validation Failed: {"resource":"ReleaseAsset","code":"already_exists",
  "field":"name"}   ...while uploading latest.json

Every platform uploads its own bundles and its own `latest.json` to the same
draft release. The bundle names differ per platform; `latest.json` is one name
that three jobs write, and the GitHub asset API rejects whoever loses that race.

It is a real race, which is why it stayed hidden: on the attempts where the jobs
finished minutes apart it never fired, and on this one — ubuntu 3m19s, macOS
3m16s, Windows 3m27s, all inside eleven seconds — it did.

`max-parallel: 1` serialises the matrix. It roughly doubles the wall clock of a
workflow that runs once per release, which is the right trade against a release
that can fail at the last step on timing alone.

### fix(release): point latest.json at the targets the updater can actually install

`9670c2e`, 2026-08-02

All three platforms built and signed on the third 1.0.0 attempt, and the publish
gate then refused to publish them:

  latest.json names a non-updatable target: linux-x86_64-deb, windows-x86_64,
  windows-x86_64-msi

The gate was right, and the middle one is the dangerous entry: Tauri writes a
latest.json record for EVERY bundle it signed, and the generic `windows-x86_64`
key — the one the updater actually reads — pointed at the .msi. An updater
handed a .msi or a .deb downloads it and then fails on every machine. That check
was written to catch this; nothing was ever written to satisfy it.

Adds the missing step. Before verification, the generic keys are repointed at
the in-place-installable artifact (NSIS on Windows, AppImage on Linux, .app on
macOS) and the redundant `-msi` / `-deb` entries are dropped:

  windows-x86_64      _x64_en-US.msi   ->  _x64-setup.exe
  linux-x86_64-deb    _amd64.deb       ->  (removed)
  windows-x86_64-msi  _x64_en-US.msi   ->  (removed)

(the rest: `git show 9670c2e`)

### fix(release): stop defining APPLE_* at all when there is no certificate

`c921fdd`, 2026-08-02

The macOS bundle failed on both 1.0.0 attempts with:

  failed codesign application: failed to run command security import:
  failed to import keychain certificate

— with no Apple secrets configured, and a guard already in place that was
supposed to prevent exactly this.

The guard set each APPLE_* to '' when signing was off. But a key listed under a
step's `env:` EXISTS even when its expression yields an empty string, and Rust's
`std::env::var` returns Ok("") for it. So the bundler read APPLE_CERTIFICATE as
"sign with this", ran `security import` on nothing, and failed the whole bundle.
The step's own comment describes this trap; the implementation still walked
into it.

The secrets are now written to GITHUB_ENV only on the branch where the
certificate is real, so when it is absent the variables genuinely do not exist
and the bundler skips signing.

macOS therefore ships UNSIGNED until an Apple Developer certificate is added —
Gatekeeper will require a right-click → Open on first launch. The workflow
already emits a ::warning:: saying so, and now it is reachable.

Windows and Linux were unaffected and already build clean.

### fix(a11y): register the modal Esc listener before paint, not after

`94ea6a7`, 2026-08-02

macOS CI failed "leaving by escape records the tour as seen" twice in a row
while Windows and Linux passed. The Escape did nothing at all — the test sat
out its full 5s timeout with the dialog still mounted.

Not a flake and not a macOS quirk in key delivery: the Settings dialog's own
Escape test passes on the same runner. The difference is how the dialog got
there. The Esc listener was registered in a passive effect, which React flushes
AFTER the browser paints, so there is a window — one frame, longer on a loaded
machine — in which the dialog is visible and Esc does nothing. Every other
dialog hides that window, because opening one requires a click and the click
outlasts the gap. The tour is the only dialog mounted already open, and its
three other exits (done, skip, backdrop) all click something first; the Escape
case is the only path in the suite that sends a key with no prior interaction.
Playwright's toHaveCount/toBeVisible only prove React painted.

(the rest: `git show 94ea6a7`)

## 2026-07

### Fix a flaky Stop assertion that raced the rewind event

`6ae97f4`, 2026-07-22

`stop is ONE engine action that halts and rewinds` failed on the Ubuntu runner
in a PR that touched only .gitignore and a doc, which is the signature of a
flake rather than a regression.

The cause is a bare `getAttribute("aria-valuenow")`, which reads once and does
not retry. The spec boots with `playing: true`, so the offset is still moving
when Stop is clicked, and the read could land before the engine event carrying
the rewind. `toHaveAttribute` polls instead — which tolerates the timing without
tolerating a wrong value: if Stop ever stopped rewinding, this still fails, just
a little later.

It was the only non-retrying attribute read in the suite.

### Fix a font check that could not fail, and a blur check that failed wrongly

`964e02f`, 2026-07-22

Code review found that `i18n-fonts.spec.ts` proved nothing. `document.fonts
.check()` does not answer "does this family have a glyph for this character" —
it answers "is the face covering it already loaded", so when NO face covers the
character, or the family does not exist at all, it returns TRUE. Verified the
consequence directly: with all six Noto packages removed from `main.tsx`, every
one of the 18 per-locale tests still passed green.

It now reads the `unicode-range` the bundled faces themselves declare and checks
each character against those, plus a guard that any face is registered at all.
Re-verified both ways: removing all six fonts now fails all 19, and removing
ONLY the Korean font fails only `ko`, naming the exact Hangul that would render
as tofu.

(the rest: `git show 964e02f`)

### DoD review pass: 7 defects fixed, plus the cleanups behind them

`e9a7737`, 2026-07-21

/simplify ran four cleanup agents over the phase diff; the code review was
done in the main loop. Seven real defects came out of it, each fixed with a
test where a test could have caught it.

1. The caesura grammar had drifted into three TypeScript copies. The chip
   tokenizer and read-aloud's dash detector both dropped the one-dot and
   max-length bounds that `parseCaesuras` documents as load-bearing, so on
   `a --2.5.3 b` the editor drew a pause chip that the scroll engine skipped
   entirely — the operator was shown a pause the prompter would not take, and
   read-aloud disagreed with both. There is now one `scanCaesuraAt`, and the
   parity test carries the malformed cases that actually catch it. The old
   test only used well-formed input, which is why it stayed green.

2. Right-clicking the tray icon restored the window and destroyed the icon,
   taking the context menu with it and making "Quit" unreachable. `Click`
   fires for every button and for both press and release; it now matches left
   button on release only.

3. The EULA gate's own root is `h-full`, which under the new title bar
   resolved to the FULL window height and pushed Agree/Decline off the bottom.

(the rest: `git show e9a7737`)

### ci: fix the two real Linux launch-shot bugs the diagnostics found

`fd57f7b`, 2026-07-21

The dump answered it in one run. X had a window all along:

  0x200001 "freally-teleprompt": (...)  10x10+10+10

Two separate bugs, both mine.

1. The window check searched for the configured TITLE ("Freally
   Teleprompt"), but X reports the window under the BINARY name
   ("freally-teleprompt"). So it reported "no window" while xwininfo was
   plainly showing one, and sent me hunting the renderer instead.

2. That window is 10x10 — the placeholder size a GTK window is created
   at, never resized to the configured 1280x800. Alongside it the app had
   spawned xdg-desktop-portal, xdg-document-portal and fusermount3 and
   then stopped: WebKitGTK's bubblewrap sandbox wants namespaces and
   portals a CI runner does not provide, so the web process never came up
   to finish initialising the window.

Fixes: match either name, and disable the WebKit sandbox for the child.
That variable is named to make you think twice, so to be explicit — it is
set ONLY for this ~20-second screenshot process, which loads nothing but
our own bundled local HTML, and never for a shipped app.

(the rest: `git show fd57f7b`)

### fix: 14 correctness bugs found by code review

`30a3947`, 2026-07-21

A four-angle correctness review over the Phase 0 diff. Every finding below was
reproduced before it was fixed.

CRITICAL — the crash loop was dead in production
* Nothing set `panic = "abort"`, and profiles in member manifests are ignored,
  so `cfg!(panic = "abort")` was false in EVERY build. A real panic wrote the
  report and then vanished: no native notice, no restart, no reopened report.
  `--test-crash` calls the spawn directly, so the drill passed 100% of the time
  while the production path did nothing. Drill green, production dead. Set in
  the workspace root, where it actually applies.

(the rest: `git show 30a3947`)
