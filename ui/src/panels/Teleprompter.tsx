import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { TeleprompterState } from "../api/types";
import { useT } from "../i18n/t";
import { type Caesura, liveOffset, timeAtOffset, timedRegions, visibleChars } from "../lib/caesura";
import { fontStack } from "../lib/fonts";
import type { Marker } from "../lib/markers";
import { barLineTimes } from "../lib/tempo";
import { fmtTime } from "../lib/time";

/** The preview and the projector lay text out on a shared fixed-width virtual
 * "stage", then CSS-scale it to their own window — so wrapping is IDENTICAL on
 * both surfaces regardless of each window's monitor. A fixed constant (not
 * `window.screen.width`, which differs per monitor on a dual-screen rig) keeps
 * that invariant. */
const STAGE_WIDTH = 1920;

/** The most bar lines the seek bar will draw (FT-N04). A ten-minute read at 250
 * BPM is 625 bars, which on a track a few hundred pixels wide is a solid block
 * of ink — beyond this the ruling is thinned by a stride. */
const MAX_BAR_LINES = 48;

/** Render a script line as one `data-ch` span per character (no Markdown) so the
 * per-character pace cue aligns 1:1 with the Rust visible-char offset. */
function lineChars(line: string, keyBase: string): React.ReactNode[] {
  // EVERY character is its own data-ch span (no markdown, no word grouping) so
  // the char-based pace cue aligns with the Rust visible-char offset. Wrapping is
  // the container's job (`break-words` / overflow-wrap): normal text breaks at
  // spaces, and a long UNBROKEN string breaks wherever it would overflow.
  return Array.from(line).map((ch, ci) => (
    <span key={`${keyBase}-${ci}`} data-ch="">
      {ch}
    </span>
  ));
}

function renderScript(script: string): React.ReactNode {
  return script.split("\n").map((line, index) => {
    const key = `l${index}`;
    const chars = lineChars(line, key);
    // A blank line keeps its height (so paragraph spacing survives).
    return <div key={key}>{chars.length ? chars : <span> </span>}</div>;
  });
}

/**
 * The scrolling script surface (FT-02, ported from Freally Capture). Reads the
 * shared state and animates the scroll LOCALLY between control changes (rAF),
 * resyncing to `offset` whenever the state updates — so the preview, the
 * projector, and the LAN mirror stay in step without high-frequency polling.
 *
 * Appearance (FT-15) comes from `state.look`, not from props, precisely so the
 * preview and the projector cannot be styled differently by accident.
 */
export function TeleprompterScroller({
  state,
  fullscreen = false,
  onSeek,
  overrideOffset,
}: {
  state: TeleprompterState;
  fullscreen?: boolean;
  /** Click-to-start: seek to the clicked character (offset in visible chars).
   * When set, the surface is clickable. */
  onSeek?: (offset: number) => void;
  /** Preview-local highlight offset (read-aloud, FT-16): when set, the surface
   * shows THIS visible-char offset instead of the shared scroll state, and does
   * not auto-animate — so the modal can drive the highlight from speech without
   * touching the projector. */
  overrideOffset?: number;
}) {
  const t = useT();
  const trackRef = useRef<HTMLDivElement>(null);
  const look = state.look;
  // Inline ` -- ` caesuras drive the same flat-crawl pauses the Rust state
  // uses, and skipped labels (FT-M02) the zero-time steps. `skips` also says
  // which characters to dim, so the talent can see "Chorus" coming without
  // reading it out. One pass for both — see `ScriptTiming`.
  const { regions: caesuras, skips } = useMemo(
    () => timedRegions(state.script, state.caesuraSecs, state.skipWords),
    [state.script, state.caesuraSecs, state.skipWords],
  );
  // The animation anchor: the last known offset + when we received it. `t` is
  // filled by the effect below (calling performance.now() during render is
  // impure); until then playing is false or the effect has already run.
  const anchor = useRef({
    offset: state.offset,
    t: 0,
    playing: state.playing,
    speed: state.speed,
    countdown: state.countdownRemaining,
  });
  useEffect(() => {
    anchor.current = {
      offset: state.offset,
      t: performance.now(),
      playing: state.playing,
      speed: state.speed,
      countdown: state.countdownRemaining,
    };
  }, [state.offset, state.playing, state.speed, state.countdownRemaining]);

  // Preview AND projector lay the script out on ONE fixed-width "stage" at the
  // real font size, then CSS-scale the whole stage to fit their own window. Same
  // stage width + same font => IDENTICAL wrapping, so the preview is a faithful,
  // smaller copy of the projector no matter the window sizes. `dims` is the live
  // viewport (measured below); `scale` fits the stage.
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const stageW = STAGE_WIDTH;
  const scale = dims.w > 0 ? dims.w / stageW : 0.3;
  // The live scroll offset (visible chars) each frame, so click/wheel seeks
  // relative to it; and how many characters are currently lit (delta updates).
  const liveRef = useRef(state.offset);
  const litCountRef = useRef(0);
  // The pre-roll countdown overlay (big number), driven imperatively each frame.
  const countdownRef = useRef<HTMLDivElement>(null);
  // The beam-splitter mirror is only meaningful on the reading surface.
  const mirrored = fullscreen && state.mirror;
  // Read-aloud's offset, in a ref rather than the effect's dep list. It ticks at
  // up to 60Hz, and re-running the effect for each tick re-queried every
  // character span and cleared the colour on all of them before re-lighting a
  // few — defeating the delta update the whole loop is built around.
  const overrideRef = useRef(overrideOffset);
  // The frame writer of the effect below, for the effect here to call.
  const writeRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    overrideRef.current = overrideOffset;
    // Read-aloud moves by changing this value (at most once a frame while it
    // speaks), so each change is drawn once, here. It used to keep a frame
    // loop running for as long as the mode was ticked, 60 FPS while nothing
    // was spoken at all (Gemini's review, O-1; the fleet's "nothing moves
    // while idle").
    if (overrideOffset !== undefined) writeRef.current?.();
  }, [overrideOffset]);
  // Whether an override is ACTIVE — a plain boolean so the effect below can
  // depend on the mode without depending on the value.
  const overriding = overrideOffset !== undefined;

  // The character spans, found once per script (and skip list) by the effect
  // below, and lit and unlit by the frame writer after it.
  const charsRef = useRef<NodeListOf<HTMLElement> | null>(null);

  // Find the spans and start them from a clean, unlit slate: only when the
  // script or its skipped labels change. This ran on every engine broadcast
  // (each keystroke, each step of a scrub), walking up to 200,000 spans to
  // clear and re-light them all, where the frame writer's delta needs only
  // the characters that changed (Gemini's review, O-3). Declared before the
  // frame effect, so in a commit that changes both it runs first.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const chars = track.querySelectorAll<HTMLElement>("[data-ch]");
    charsRef.current = chars;
    const total = chars.length;
    // One pass, three properties. The colour is the frame loop's; the other two
    // mark skipped labels (FT-M02). React may keep a span across an edit, with
    // whatever colour the frame loop gave it, hence the clear.
    for (let i = 0; i < total; i++) {
      const style = chars[i].style;
      style.color = "";
      style.opacity = "";
      style.fontStyle = "";
    }
    litCountRef.current = 0;
    // There is exactly one `data-ch` span per visible character — a blank line
    // renders a span WITHOUT the attribute — so a span's index in this list is
    // its visible-char offset, which is what the skip ranges are measured in.
    //
    // Dimmed and italic rather than hidden: the whole point of writing "Chorus"
    // is to see it coming. Styled, not coloured, so the frame loop's lit/unlit
    // colour handling below needs to know nothing about it.
    for (const skip of skips) {
      const end = Math.min(total, skip.pos + skip.width);
      for (let i = Math.max(0, skip.pos); i < end; i++) {
        chars[i].style.opacity = "0.45";
        chars[i].style.fontStyle = "italic";
      }
    }
  }, [state.script, skips]);

  useEffect(() => {
    const track = trackRef.current;
    const chars = charsRef.current;
    if (!track || !chars) return;
    const total = chars.length;
    // The reading guide sits `look.guidePct` down the viewport (FT-15), expressed
    // in the stage's own coordinate system — the stage transform then scales it
    // to the window, so preview and projector place it identically.
    const stageH = scale > 0 ? dims.h / scale : dims.h;
    const padTop = (look.guidePct / 100) * stageH;

    const write = () => {
      const a = anchor.current;
      const raw = a.playing ? (performance.now() - a.t) / 1000 : 0;
      // A start-countdown pre-roll holds the scroll (and shows a big number) for
      // its first `countdown` seconds; the shared clock ignores that lead-in, so
      // the preview and the projector count down and start together.
      const cd = Math.max(0, a.countdown - raw);
      const elapsed = Math.max(0, raw - a.countdown);
      if (countdownRef.current) {
        const show = overrideRef.current === undefined && cd > 0;
        countdownRef.current.style.display = show ? "flex" : "none";
        if (show) countdownRef.current.textContent = String(Math.ceil(cd));
      }
      // Read-aloud drives the highlight locally via `overrideOffset`; otherwise
      // it's the shared, time-animated scroll offset.
      const override = overrideRef.current;
      const live =
        override !== undefined
          ? Math.max(0, Math.min(total, override))
          : Math.max(0, Math.min(total, liveOffset(a.offset, elapsed, a.speed, caesuras)));
      liveRef.current = live;
      // Put the CURRENT character's row exactly at the reading guide (measured
      // from its span, interpolated across the row jump) so the highlighted word
      // is ALWAYS on the guide and never scrolls out of view when you seek/scroll
      // fast; at the end the last line sits at the guide, fully lit.
      const i0 = Math.max(0, Math.min(total - 1, Math.floor(live)));
      const y0 = total > 0 ? (chars[i0] as HTMLElement).offsetTop - padTop : 0;
      const y1 = i0 + 1 < total ? (chars[i0 + 1] as HTMLElement).offsetTop - padTop : y0;
      const y = y0 + (live - Math.floor(live)) * (y1 - y0);
      track.style.transform = `translateY(${-y}px)`;
      // Highlight the first round(live) characters GLOBALLY in reading order,
      // updating only the delta from the previous frame.
      const litCount = Math.max(0, Math.min(total, Math.round(live)));
      const from = litCountRef.current;
      if (litCount > from) {
        for (let i = from; i < litCount; i++) chars[i].style.color = "var(--color-havoc-accent)";
      } else if (litCount < from) {
        for (let i = litCount; i < from; i++) chars[i].style.color = "";
      }
      litCountRef.current = litCount;
    };
    // Animate only while the shared scroll plays. Read-aloud's offset is drawn
    // by the effect above, once per change, through `writeRef`.
    writeRef.current = write;
    if (!state.playing) {
      write();
      return () => {
        writeRef.current = null;
      };
    }
    let raf = 0;
    const step = () => {
      write();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      writeRef.current = null;
      cancelAnimationFrame(raf);
    };
  }, [
    state.playing,
    state.offset,
    state.countdownRemaining,
    caesuras,
    skips,
    dims.w,
    dims.h,
    scale,
    state.fontSize,
    state.script,
    // Only whether an override is ACTIVE, never its value — the value lives in
    // `overrideRef` precisely so a 60Hz tick does not rebuild this effect.
    overriding,
    // The appearance changes where the guide sits and how tall a row is, so a
    // stale frame would park the highlight off the line until the next event.
    look.guidePct,
    look.lineHeight,
    look.marginPct,
    look.fontFamily,
    look.fontWeight,
  ]);

  // Re-parse the script only when its text changes (not on every speed/font tick).
  const body = useMemo(() => renderScript(state.script), [state.script]);

  // Click-to-start: map a click to a character offset and seek there, so a side
  // note at the top can be skipped by clicking the word to begin on.
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek || !state.script.trim()) return;
    const track = trackRef.current;
    if (!track) return;
    const all = Array.from(track.querySelectorAll<HTMLElement>("[data-ch]"));
    // Clicking a character seeks right to it; a click in a gap estimates from row.
    const span = (e.target as HTMLElement).closest<HTMLElement>("[data-ch]");
    if (span) {
      const idx = all.indexOf(span);
      if (idx >= 0) onSeek(idx);
      return;
    }
    // Gap click (not on a character): estimate the char from the click's Y in
    // stage coordinates (getBoundingClientRect is post-transform, so undo scale).
    const rect = track.getBoundingClientRect();
    const stageY = (e.clientY - rect.top) / Math.max(scale, 0.0001);
    const h = Math.max(1, track.scrollHeight);
    onSeek(Math.max(0, Math.min(all.length, (stageY / h) * all.length)));
  };

  // Mousewheel scrubbing: a native non-passive listener so preventDefault stops
  // the page scrolling and stopPropagation stops an outer wheel handler
  // double-firing. ~1 line per notch.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !onSeek) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onSeek(Math.max(0, liveRef.current + e.deltaY / 8));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onSeek]);

  // Measure the viewport (BOTH views) so the stage can scale to fit it.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setDims({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      data-testid="teleprompter-scroller"
      className="relative h-full w-full overflow-hidden bg-black"
      style={{
        transform: mirrored ? "scaleX(-1)" : undefined,
        cursor: onSeek ? "pointer" : undefined,
        // Unread script takes the operator's chosen colour; the sweep overrides
        // each character to the accent as it is read.
        color: look.textColor,
      }}
      onClick={onSeek ? handleClick : undefined}
    >
      {state.script.trim() ? (
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: stageW, transform: `scale(${scale})` }}
        >
          <div
            ref={trackRef}
            className="break-words will-change-transform"
            style={{
              fontSize: state.fontSize,
              fontFamily: fontStack(look.fontFamily),
              lineHeight: look.lineHeight,
              fontWeight: look.fontWeight,
              paddingLeft: `${look.marginPct}%`,
              paddingRight: `${look.marginPct}%`,
            }}
          >
            {body}
          </div>
        </div>
      ) : (
        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-white/50">
          {t("teleprompter-empty")}
        </div>
      )}
      {/* Start-countdown pre-roll — a big number over the script until scrolling
          begins; updated imperatively by the frame loop above. */}
      <div
        ref={countdownRef}
        aria-hidden="true"
        className="text-havoc-accent pointer-events-none absolute inset-0 items-center justify-center font-bold"
        style={{
          display: "none",
          fontSize: Math.max(24, Math.min(dims.w || 1, dims.h || 1) * 0.4),
          textShadow: "0 2px 24px rgba(0,0,0,0.6)",
        }}
      />
      {/* Reading line — where the talent's eyes rest. */}
      <div
        className="border-havoc-accent/50 pointer-events-none absolute inset-x-0 border-t"
        style={{ top: `${look.guidePct}%` }}
        aria-hidden="true"
      />
    </div>
  );
}

/**
 * A YouTube-style seek bar (FT-13): a scrubber with elapsed / total read time
 * (caesura pauses counted), hover-to-preview the words at any point, and
 * click / drag to jump there. Times come from the shared caesura-aware timing,
 * so the numbers move with speed and seeks.
 */
export function TeleprompterSeekBar({
  state,
  caesuras,
  onSeek,
  overrideOffset,
  onDark = false,
  bars,
  markers = [],
  hidden = false,
}: {
  state: TeleprompterState;
  caesuras: Caesura[];
  onSeek: (offset: number) => void;
  /** Read-aloud: track this offset instead of the shared scroll (so the scrubber
   * shows where the reading is, not where the shared scroll is). */
  overrideOffset?: number;
  /** True on the projector, whose chrome is black in both themes. */
  onDark?: boolean;
  /** Bar lines (FT-N04): the tempo to rule the track at, or undefined for none.
   * Only meaningful when the operator is working to a tempo, which is why the
   * shell passes it conditionally rather than the bar deciding for itself. */
  bars?: { bpm: number; beatsPerBar: number };
  /** Section markers to mark on the track (FT-M05). */
  markers?: readonly Marker[];
  /** Not shown (the projector's faded-out controls): nothing is drawn, and no
   *  frame is asked for, until it is shown again (O-2). */
  hidden?: boolean;
}) {
  const t = useT();
  // Memoised: these are O(script) scans over a value that only changes on an
  // edit, and the bar re-renders with every character the read moves.
  const total = useMemo(() => Math.max(1, visibleChars(state.script)), [state.script]);
  const speed = state.speed > 0 ? state.speed : 1;
  const totalSec = useMemo(() => timeAtOffset(total, speed, caesuras), [total, speed, caesuras]);
  const totalLabel = useMemo(() => fmtTime(totalSec), [totalSec]);
  // Bar lines (FT-N04), as fractions along the track.
  //
  // Placed by TIME rather than by character, which is what makes them land on
  // real bars: a caesura holds the scroll, so the same number of characters
  // covers a different number of bars either side of one. `barLineTimes` thins
  // a dense ruling by an integer stride, so what is drawn is still every Nth
  // real bar rather than the first N of them.
  const barFracs = useMemo(() => {
    if (!bars || totalSec <= 0) return [];
    return barLineTimes(totalSec, bars.bpm, bars.beatsPerBar, MAX_BAR_LINES).map(
      (sec) => sec / totalSec,
    );
  }, [bars, totalSec]);
  const vis = useMemo(
    () => Array.from(state.script).filter((c) => c.charCodeAt(0) !== 10),
    [state.script],
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const anchor = useRef({
    offset: state.offset,
    t: 0,
    playing: state.playing,
    speed: state.speed,
    countdown: state.countdownRemaining,
  });
  // Whole characters: the time, the slider's value and its keyboard steps.
  // The fill is painted from the exact offset, straight to the DOM.
  const [live, setLive] = useState(Math.round(state.offset));
  const [hoverFrac, setHoverFrac] = useState<number | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    anchor.current = {
      offset: state.offset,
      t: performance.now(),
      playing: state.playing,
      speed: state.speed,
      countdown: state.countdownRemaining,
    };
  }, [state.offset, state.playing, state.speed, state.countdownRemaining]);

  // Advance the scrubber smoothly while playing; a single write while paused.
  // In read-aloud mode the scrubber just follows the reading offset (no anim).
  //
  // Each frame paints the fill straight to the DOM and sets React state only
  // to the whole character, which React skips when it has not changed. It set
  // the exact offset every frame, re-rendering the bar 60 times a second;
  // and in the projector it went on while its controls were faded out of
  // sight (Gemini's review, O-2). Hidden, it draws nothing.
  //
  // A layout effect, so the first fill is painted before the first frame.
  useLayoutEffect(() => {
    if (hidden) return;
    const show = (offset: number) => {
      const at = `${Math.max(0, Math.min(1, offset / total)) * 100}%`;
      if (fillRef.current) fillRef.current.style.width = at;
      if (thumbRef.current) thumbRef.current.style.left = at;
    };
    const now = () => {
      if (overrideOffset !== undefined) return overrideOffset;
      const a = anchor.current;
      // Honour the start-countdown pre-roll: the scrubber holds until it elapses.
      const elapsed = Math.max(0, (a.playing ? (performance.now() - a.t) / 1000 : 0) - a.countdown);
      // Clamp at the end (liveOffset itself is unbounded) so the elapsed read-time
      // never climbs past the total once the scroll has reached the last line.
      return Math.min(total, liveOffset(a.offset, elapsed, a.speed, caesuras));
    };
    show(now());
    // State only from the animation frame, never synchronously in the effect
    // body: one write when paused, a loop while playing.
    let raf = 0;
    const run = () => {
      const offset = now();
      show(offset);
      setLive(Math.round(offset));
      if (state.playing && overrideOffset === undefined) raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [
    state.playing,
    state.offset,
    state.speed,
    state.countdownRemaining,
    caesuras,
    overrideOffset,
    total,
    hidden,
  ]);

  const fracFromX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  };
  const seekFrac = (frac: number) => onSeek(frac * total);

  // At the hovered seek time, show ~80 characters around that point with the
  // highlight up to it (a "what would be lit here at this time" preview).
  const hoverChar = hoverFrac === null ? 0 : Math.floor(hoverFrac * total);
  const snipStart = Math.max(0, hoverChar - 40);
  const snippet = hoverFrac === null ? "" : vis.slice(snipStart, snipStart + 80).join("");
  const snipLit = Math.max(0, Math.min(snippet.length, hoverChar - snipStart));

  // On the projector the chrome sits on black in both themes, so the muted
  // colour and the track have to come from outside the theme's re-tints.
  const label = onDark ? "text-white/70" : "text-havoc-muted";

  return (
    <div className="flex items-center gap-3" data-testid="teleprompter-seek">
      <span className={`${label} w-11 shrink-0 text-right font-mono text-xs tabular-nums`}>
        {fmtTime(timeAtOffset(live, speed, caesuras))}
      </span>
      <div className="relative flex-1">
        {hoverFrac !== null && (
          <div
            // Deliberately dark in both themes: it is a preview of the reading
            // surface, which is black whatever the app's palette.
            className="border-havoc-accent/25 pointer-events-none absolute bottom-full mb-3 w-64 max-w-[70vw] -translate-x-1/2 rounded-md border bg-black/90 p-2 text-left shadow-lg"
            style={{ left: `${Math.max(6, Math.min(94, hoverFrac * 100))}%` }}
          >
            <div className="text-havoc-accent mb-1 font-mono text-[11px]">
              {fmtTime(timeAtOffset(hoverFrac * total, speed, caesuras))}
            </div>
            <div className="text-[11px] leading-snug break-words text-white/80">
              <span style={{ color: "var(--color-havoc-accent)" }}>
                {snippet.slice(0, snipLit)}
              </span>
              <span>{snippet.slice(snipLit)}</span>
            </div>
          </div>
        )}
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={t("transport-seek")}
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(live)}
          className={`relative h-2.5 cursor-pointer rounded-full ${onDark ? "proj-track" : "bg-white/10"}`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFrac(fracFromX(e.clientX));
          }}
          onPointerMove={(e) => {
            const frac = fracFromX(e.clientX);
            setHoverFrac(frac);
            if (dragging.current) seekFrac(frac);
          }}
          onPointerUp={(e) => {
            dragging.current = false;
            e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          onPointerLeave={() => {
            if (!dragging.current) setHoverFrac(null);
          }}
          onKeyDown={(e) => {
            // A slider that only responds to a pointer is not a slider. One
            // character per press, a screenful per PageUp/Down.
            const step = e.key === "PageUp" || e.key === "PageDown" ? Math.max(1, total / 20) : 1;
            if (e.key === "ArrowLeft" || e.key === "PageDown") {
              e.preventDefault();
              onSeek(Math.max(0, live - step));
            } else if (e.key === "ArrowRight" || e.key === "PageUp") {
              e.preventDefault();
              onSeek(Math.min(total, live + step));
            } else if (e.key === "Home") {
              e.preventDefault();
              onSeek(0);
            } else if (e.key === "End") {
              e.preventDefault();
              onSeek(total);
            }
          }}
        >
          {/* Its width is painted by the frame loop above, never by a render. */}
          <div
            ref={fillRef}
            data-testid="seek-fill"
            className="bg-havoc-accent absolute inset-y-0 left-0 rounded-full"
          />
          {/* Bar lines (FT-N04). Under the thumb and over the fill, so a bar
              stays visible in the part of the read already played. */}
          {barFracs.map((frac, i) => (
            <div
              key={`bar-${i}`}
              data-testid="seek-bar-line"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-px bg-white/45"
              style={{ left: `${frac * 100}%` }}
            />
          ))}
          {/* Section markers (FT-M05). Placed by CHARACTER, not by time — the
              opposite of the bar lines above, and deliberately so: a bar is a
              musical duration and moves when a caesura holds the scroll, while
              a marker is a place in the text and does not. Drawn taller than
              the track so it reads as a landmark rather than as ruling.

              Decorative, and named nowhere here: the track already shows the
              words at the hovered point, and the jump list beside it is where
              a marker's name is read and where a keyboard reaches one. A
              tooltip would need pointer events, which would put a dead spot in
              the middle of a scrubber. */}
          {markers.map((marker) => (
            <div
              key={`marker-${marker.index}`}
              data-testid="seek-marker"
              aria-hidden="true"
              className="border-havoc-accent pointer-events-none absolute -inset-y-1 border-l-2"
              style={{ left: `${Math.min(1, marker.offset / total) * 100}%` }}
            />
          ))}
          {/* Placed by the frame loop above, as the fill is. */}
          <div
            ref={thumbRef}
            className="bg-havoc-accent absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full shadow"
          />
        </div>
      </div>
      <span className={`${label} w-11 shrink-0 font-mono text-xs tabular-nums`}>{totalLabel}</span>
    </div>
  );
}
