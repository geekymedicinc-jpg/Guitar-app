/**
 * Pure scheduling math: turns a GeneratedMelody (the SAME event data the
 * fretboard/timeline/tab already render) into times, in seconds, relative
 * to a schedule-local t=0. No AudioContext involved, so this is
 * independently unit-testable from the browser's Web Audio implementation.
 *
 * This is deliberately the ONLY place that converts ticks -> seconds for
 * audio - it reuses theory/melody/playback.ts's existing ticksToBeats/
 * secondsPerBeat rather than reinventing that conversion, so the audio
 * clock and the (audio-clock-driven) visual clock can never disagree.
 *
 * Each note/click is tagged with `loopIteration` (count-in clicks use -1)
 * so a caller can schedule loop iterations incrementally - e.g. schedule
 * iterations 0-11 up front, then top up 12-23 later - without ever
 * re-scheduling something already sent to the audio engine.
 */
import { frequencyForPosition } from '../theory/pitchFrequency';
import { secondsPerBeat, ticksToBeats, TIME_SIGNATURES } from '../theory/melody';
import type { GeneratedMelody } from '../theory/melody';

export interface ScheduledNote {
  /** Index into melody.notes - which visual event this audio corresponds to. */
  noteIndex: number;
  loopIteration: number;
  frequency: number;
  startTime: number; // seconds, relative to schedule t=0
  duration: number; // seconds
}

export interface ScheduledClick {
  time: number; // seconds, relative to schedule t=0
  accented: boolean; // true on beat 1 of a bar
  /** -1 for count-in clicks (only ever scheduled once); otherwise which loop iteration this click belongs to. */
  loopIteration: number;
}

export interface PlaybackScheduleOptions {
  /** Multiplies the composition's own BPM - "Playback Speed" (50/75/100/125%). */
  playbackSpeed: number;
  /** How many times to repeat the whole phrase back-to-back (>=1). */
  loopCount: number;
  metronomeOn: boolean;
  /** 0 = off, 1 = one bar of count-in clicks before the phrase starts. */
  countInBars: number;
}

export interface PlaybackSchedule {
  notes: ScheduledNote[];
  clicks: ScheduledClick[];
  /** Seconds for ONE loop iteration of the phrase (excludes count-in). */
  loopDurationSeconds: number;
  /** Seconds of count-in lead time before tick 0 of the phrase. */
  countInSeconds: number;
  effectiveBpm: number;
}

export function buildPlaybackSchedule(
  melody: GeneratedMelody,
  referenceOpenMidi: number[],
  options: PlaybackScheduleOptions,
): PlaybackSchedule {
  const effectiveBpm = melody.options.bpm * options.playbackSpeed;
  const spb = secondsPerBeat(effectiveBpm);
  const ticksToSeconds = (ticks: number) => ticksToBeats(ticks) * spb;

  const sig = TIME_SIGNATURES[melody.options.timeSignature];
  const countInBars = Math.max(0, options.countInBars);
  const countInTicks = countInBars * melody.ticksPerBar;
  const loopCount = Math.max(1, options.loopCount);

  const notes: ScheduledNote[] = [];
  for (let loop = 0; loop < loopCount; loop++) {
    melody.notes.forEach((note, noteIndex) => {
      if (note.isRest || note.stringIndex === null || note.fret === null) return;
      const startTick = countInTicks + loop * melody.totalTicks + note.startTick;
      notes.push({
        noteIndex,
        loopIteration: loop,
        frequency: frequencyForPosition(referenceOpenMidi, note.stringIndex, note.fret),
        startTime: ticksToSeconds(startTick),
        duration: ticksToSeconds(note.durationTicks),
      });
    });
  }

  const clicks: ScheduledClick[] = [];
  if (options.metronomeOn) {
    if (countInBars > 0) {
      for (let bar = 0; bar < countInBars; bar++) {
        for (let beat = 0; beat < sig.displayBeatsPerBar; beat++) {
          const tick = bar * melody.ticksPerBar + beat * sig.ticksPerDisplayBeat;
          clicks.push({ time: ticksToSeconds(tick), accented: beat === 0, loopIteration: -1 });
        }
      }
    }
    for (let loop = 0; loop < loopCount; loop++) {
      for (let bar = 0; bar < melody.options.lengthBars; bar++) {
        for (let beat = 0; beat < sig.displayBeatsPerBar; beat++) {
          const tick = countInTicks + loop * melody.totalTicks + bar * melody.ticksPerBar + beat * sig.ticksPerDisplayBeat;
          clicks.push({ time: ticksToSeconds(tick), accented: beat === 0, loopIteration: loop });
        }
      }
    }
  }

  return {
    notes,
    clicks,
    loopDurationSeconds: ticksToSeconds(melody.totalTicks),
    countInSeconds: ticksToSeconds(countInTicks),
    effectiveBpm,
  };
}

/**
 * Which loop-relative elapsed time (seconds, already past count-in) an
 * absolute elapsed time corresponds to - used to derive "current note"
 * from the audio clock the same way regardless of how many loops have
 * played. Returns null while still in the count-in window.
 */
export function loopRelativeElapsedSeconds(
  elapsedSeconds: number,
  countInSeconds: number,
  loopDurationSeconds: number,
): number | null {
  const pastCountIn = elapsedSeconds - countInSeconds;
  if (pastCountIn < 0) return null;
  if (loopDurationSeconds <= 0) return pastCountIn;
  return pastCountIn % loopDurationSeconds;
}
