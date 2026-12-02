import type { TeleprompterState } from "../api/types";
import type { Caesura } from "../lib/caesura";
import type { Marker } from "../lib/markers";
import { type OffsetStore, useOffset } from "../lib/offsetStore";
import { TeleprompterScroller, TeleprompterSeekBar } from "../panels/Teleprompter";
import { MarkerJump } from "./MarkerJump";
import { TempoReadout } from "./TempoReadout";

/**
 * The operator window's preview: the scrolling script, the marker jump list
 * and tempo readout, and the scrubber.
 *
 * Its own component because it is the only part of the window that follows
 * Read Aloud's offset, which moves up to 60 times a second while it speaks.
 * Subscribing here, rather than holding the offset as App's state, keeps
 * those moves from re-rendering the editor, the toolbar and any open dialog
 * (Gemini's review, O-5).
 */
export function PreviewColumn({
  state,
  caesuras,
  markers,
  onSeek,
  readAloudMode,
  readAloudOffset,
  tempo,
}: {
  state: TeleprompterState;
  caesuras: Caesura[];
  markers: readonly Marker[];
  onSeek: (offset: number) => void;
  /** Read Aloud is driving the preview instead of the shared scroll. */
  readAloudMode: boolean;
  /** Read Aloud's preview-local offset. */
  readAloudOffset: OffsetStore;
  /** The tempo to show and rule the scrubber at, or null when not working to one. */
  tempo: { bpm: number; beatsPerBar: number } | null;
}) {
  const raOffset = useOffset(readAloudOffset);
  const override = readAloudMode ? raOffset : undefined;

  return (
    // No "Preview" caption: a black scrolling script beside an editor does
    // not need to be labelled as the preview.
    <section className="flex min-h-0 flex-col gap-2">
      <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-white/10">
        <TeleprompterScroller state={state} onSeek={onSeek} overrideOffset={override} />
      </div>
      {/* The jump list (FT-M05) and musical time, over the scrubber they
          both refer to. Each appears only when it has something to say —
          markers when the script has any, the tempo readout when the
          operator is working to one. */}
      {(markers.length > 0 || tempo) && (
        <div className="flex items-center justify-between gap-2">
          <MarkerJump
            markers={markers}
            state={state}
            caesuras={caesuras}
            overrideOffset={override}
            onSeek={onSeek}
          />
          <div className="flex-1" />
          {tempo && (
            <TempoReadout
              state={state}
              caesuras={caesuras}
              bpm={tempo.bpm}
              beatsPerBar={tempo.beatsPerBar}
            />
          )}
        </div>
      )}
      <TeleprompterSeekBar
        state={state}
        caesuras={caesuras}
        onSeek={onSeek}
        overrideOffset={override}
        bars={tempo ?? undefined}
        markers={markers}
      />
    </section>
  );
}
