/**
 * Pure timing helpers for visual playback - no audio, no timers. The UI
 * drives its own clock (e.g. requestAnimationFrame) and asks these
 * functions "which note is active at elapsed beat X", so this module stays
 * simple and fully testable.
 */
import { TICKS_PER_QUARTER_NOTE } from './types';
import type { MelodyNoteEvent } from './types';

/** Convert a tick count to quarter-note beats. */
export function ticksToBeats(ticks: number): number {
  return ticks / TICKS_PER_QUARTER_NOTE;
}

/** Seconds per quarter-note beat at a given BPM. */
export function secondsPerBeat(bpm: number): number {
  return 60 / bpm;
}

export function totalBeats(notes: MelodyNoteEvent[], totalTicks: number): number {
  return ticksToBeats(totalTicks) || (notes.length > 0 ? ticksToBeats(notes[notes.length - 1].startTick + notes[notes.length - 1].durationTicks) : 0);
}

export function elapsedSecondsToBeats(elapsedSeconds: number, bpm: number): number {
  return elapsedSeconds / secondsPerBeat(bpm);
}

/**
 * Index of the note/rest active at `elapsedBeats` into the phrase, or null
 * once playback has run past the end. A rest event can be "active" too -
 * callers check `isRest` to decide whether to show a highlight.
 */
export function eventIndexAtBeat(notes: MelodyNoteEvent[], elapsedBeats: number): number | null {
  const tick = elapsedBeats * TICKS_PER_QUARTER_NOTE;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (tick >= n.startTick && tick < n.startTick + n.durationTicks) return i;
  }
  return null;
}

/** Bar/beat-within-bar (1-indexed for display) at a given elapsed-beats position. */
export function barBeatAtTick(tick: number, ticksPerBar: number, ticksPerDisplayBeat: number): { bar: number; beat: number } {
  const bar = Math.floor(tick / ticksPerBar);
  const tickInBar = tick - bar * ticksPerBar;
  const beat = Math.floor(tickInBar / ticksPerDisplayBeat);
  return { bar: bar + 1, beat: beat + 1 };
}
