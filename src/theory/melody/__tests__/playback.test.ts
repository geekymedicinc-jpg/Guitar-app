import { describe, it, expect } from 'vitest';
import { barBeatAtTick, elapsedSecondsToBeats, eventIndexAtBeat, secondsPerBeat, ticksToBeats } from '../playback';
import { TIME_SIGNATURES } from '../types';
import type { MelodyNoteEvent } from '../types';

function note(startTick: number, durationTicks: number, isRest = false): MelodyNoteEvent {
  return {
    id: `n-${startTick}`, bar: 0, tickInBar: startTick, startTick, durationTicks, isRest, locked: false,
    stringIndex: isRest ? null : 0, fret: isRest ? null : 0, absolutePitch: isRest ? null : 0,
  };
}

describe('ticksToBeats / secondsPerBeat', () => {
  it('4 ticks = 1 quarter-note beat', () => {
    expect(ticksToBeats(4)).toBe(1);
    expect(ticksToBeats(16)).toBe(4);
  });
  it('secondsPerBeat scales inversely with BPM', () => {
    expect(secondsPerBeat(60)).toBeCloseTo(1);
    expect(secondsPerBeat(120)).toBeCloseTo(0.5);
  });
});

describe('eventIndexAtBeat - note-duration highlighting', () => {
  const notes = [note(0, 4), note(4, 4, true), note(8, 8)]; // quarter, quarter-rest, half

  it('finds the note active at the start of the phrase', () => {
    expect(eventIndexAtBeat(notes, 0)).toBe(0);
  });

  it('finds a rest as "active" (caller decides whether to show a highlight)', () => {
    expect(eventIndexAtBeat(notes, ticksToBeats(4))).toBe(1);
  });

  it('a note stays highlighted for its full duration', () => {
    expect(eventIndexAtBeat(notes, ticksToBeats(8))).toBe(2);
    expect(eventIndexAtBeat(notes, ticksToBeats(8) + ticksToBeats(4))).toBe(2);
  });

  it('returns null once playback runs past the end', () => {
    expect(eventIndexAtBeat(notes, ticksToBeats(16) + 1)).toBeNull();
  });
});

describe('elapsedSecondsToBeats + eventIndexAtBeat - pause/resume/restart semantics', () => {
  it('pausing and resuming just means tracking elapsed beats externally - same position resumes correctly', () => {
    const notes = [note(0, 8), note(8, 8)]; // two half-notes (2 beats each)
    const bpm = 120;
    const elapsedSeconds = 1 * secondsPerBeat(bpm); // 1 beat in - still within the first note
    const beats = elapsedSecondsToBeats(elapsedSeconds, bpm);
    expect(eventIndexAtBeat(notes, beats)).toBe(0);
  });

  it('restart is just elapsedBeats = 0', () => {
    const notes = [note(0, 4), note(4, 4)];
    expect(eventIndexAtBeat(notes, 0)).toBe(0);
  });
});

describe('barBeatAtTick', () => {
  it('reports 1-indexed bar and beat for 4/4', () => {
    const sig = TIME_SIGNATURES['4/4'];
    expect(barBeatAtTick(0, sig.ticksPerBar, sig.ticksPerDisplayBeat)).toEqual({ bar: 1, beat: 1 });
    expect(barBeatAtTick(4, sig.ticksPerBar, sig.ticksPerDisplayBeat)).toEqual({ bar: 1, beat: 2 });
    expect(barBeatAtTick(16, sig.ticksPerBar, sig.ticksPerDisplayBeat)).toEqual({ bar: 2, beat: 1 });
  });

  it('reports correctly for 6/8 (6 display beats per bar)', () => {
    const sig = TIME_SIGNATURES['6/8'];
    expect(barBeatAtTick(0, sig.ticksPerBar, sig.ticksPerDisplayBeat)).toEqual({ bar: 1, beat: 1 });
    expect(barBeatAtTick(6, sig.ticksPerBar, sig.ticksPerDisplayBeat)).toEqual({ bar: 1, beat: 4 });
    expect(barBeatAtTick(12, sig.ticksPerBar, sig.ticksPerDisplayBeat)).toEqual({ bar: 2, beat: 1 });
  });
});
