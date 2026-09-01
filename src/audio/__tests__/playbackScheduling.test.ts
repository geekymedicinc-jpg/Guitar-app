import { describe, it, expect } from 'vitest';
import { buildPlaybackSchedule, loopRelativeElapsedSeconds } from '../playbackScheduling';
import type { GeneratedMelody } from '../../theory/melody';
import type { MelodyNoteEvent } from '../../theory/melody';
import { getScaleFormulaById } from '../../theory/scaleFormulas';
import { parseNoteName } from '../../theory/notes';

function note(overrides: Partial<MelodyNoteEvent> & { startTick: number; durationTicks: number }): MelodyNoteEvent {
  return {
    id: `n-${overrides.startTick}`, bar: Math.floor(overrides.startTick / 16), tickInBar: overrides.startTick % 16,
    isRest: false, locked: false, stringIndex: 0, fret: 0, absolutePitch: 0, pitchClass: 0,
    ...overrides,
  };
}

function makeMelody(notes: MelodyNoteEvent[], overrides: Partial<GeneratedMelody['options']> = {}): GeneratedMelody {
  return {
    options: {
      root: parseNoteName('G')!,
      scaleFormula: getScaleFormulaById('minor-blues')!,
      mode: 'scaleOnly', style: 'blues', lengthBars: 4, timeSignature: '4/4', bpm: 120,
      difficulty: 'intermediate', rhythmComplexity: 'moderate',
      fretRange: { mode: 'auto', start: 0, end: 12 }, adventurousness: 0.35, seed: 1,
      ...overrides,
    },
    notes,
    motif: { steps: [0], degreeLabels: ['1'] },
    totalTicks: 64, // 4 bars x 16 ticks
    ticksPerBar: 16,
  };
}

const referenceOpenMidi = [40, 45, 50, 55, 59, 64]; // standard guitar

describe('buildPlaybackSchedule - BPM / duration conversion', () => {
  it('a quarter-note gap at 120 BPM is exactly 0.5 seconds', () => {
    const melody = makeMelody([
      note({ startTick: 0, durationTicks: 4, stringIndex: 0, fret: 0 }),
      note({ startTick: 4, durationTicks: 4, stringIndex: 0, fret: 2 }),
    ]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 1, metronomeOn: false, countInBars: 0 });
    expect(schedule.notes[1].startTime - schedule.notes[0].startTime).toBeCloseTo(0.5, 6);
    expect(schedule.notes[0].duration).toBeCloseTo(0.5, 6); // a quarter note itself is one beat long
  });

  it('50% playback speed doubles real time (120 BPM -> effectively 60 BPM)', () => {
    const melody = makeMelody([
      note({ startTick: 0, durationTicks: 4 }),
      note({ startTick: 4, durationTicks: 4 }),
    ]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 0.5, loopCount: 1, metronomeOn: false, countInBars: 0 });
    expect(schedule.effectiveBpm).toBe(60);
    expect(schedule.notes[1].startTime - schedule.notes[0].startTime).toBeCloseTo(1.0, 6);
  });

  it('125% playback speed is proportionally faster', () => {
    const melody = makeMelody([note({ startTick: 0, durationTicks: 4 }), note({ startTick: 4, durationTicks: 4 })]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1.25, loopCount: 1, metronomeOn: false, countInBars: 0 });
    expect(schedule.effectiveBpm).toBe(150);
    expect(schedule.notes[1].startTime - schedule.notes[0].startTime).toBeCloseTo(0.4, 6);
  });
});

describe('buildPlaybackSchedule - rests produce no scheduled audio', () => {
  it('a rest event is entirely absent from the notes to play', () => {
    const melody = makeMelody([
      note({ startTick: 0, durationTicks: 4 }),
      note({ startTick: 4, durationTicks: 4, isRest: true, stringIndex: null, fret: null, pitchClass: undefined }),
      note({ startTick: 8, durationTicks: 4 }),
    ]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 1, metronomeOn: false, countInBars: 0 });
    expect(schedule.notes.length).toBe(2);
    expect(schedule.notes.map((n) => n.noteIndex)).toEqual([0, 2]);
  });
});

describe('buildPlaybackSchedule - syncopation (exact off-beat start positions)', () => {
  it('a note starting on tick 2 (an eighth-note anticipation) schedules at exactly half a beat early, not quantised to the beat', () => {
    const melody = makeMelody([note({ startTick: 2, durationTicks: 6 })]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 1, metronomeOn: false, countInBars: 0 });
    // tick 2 = 0.5 beats = 0.25s at 120 BPM
    expect(schedule.notes[0].startTime).toBeCloseTo(0.25, 6);
  });
});

describe('buildPlaybackSchedule - looping', () => {
  it('each loop iteration starts exactly loopDurationSeconds after the previous - no accumulated drift', () => {
    const melody = makeMelody([note({ startTick: 0, durationTicks: 4 })]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 4, metronomeOn: false, countInBars: 0 });
    expect(schedule.notes.length).toBe(4);
    for (let i = 1; i < 4; i++) {
      const gap = schedule.notes[i].startTime - schedule.notes[i - 1].startTime;
      expect(gap).toBeCloseTo(schedule.loopDurationSeconds, 9); // exact, not approximately-accumulating
    }
    // And a much later loop iteration is still exactly loopIteration * loopDuration - no drift build-up.
    expect(schedule.notes[3].startTime).toBeCloseTo(3 * schedule.loopDurationSeconds, 9);
  });
});

describe('buildPlaybackSchedule - count-in', () => {
  it('shifts every note later by exactly one bar of count-in, and produces one click per beat of that bar', () => {
    const melody = makeMelody([note({ startTick: 0, durationTicks: 4 })]);
    const withCountIn = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 1, metronomeOn: true, countInBars: 1 });
    const without = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 1, metronomeOn: false, countInBars: 0 });
    expect(withCountIn.notes[0].startTime - without.notes[0].startTime).toBeCloseTo(withCountIn.countInSeconds, 9);
    // 4/4: one bar of count-in = 4 clicks, all tagged loopIteration -1.
    const countInClicks = withCountIn.clicks.filter((c) => c.loopIteration === -1);
    expect(countInClicks.length).toBe(4);
    expect(countInClicks[0].accented).toBe(true);
    expect(countInClicks.slice(1).every((c) => !c.accented)).toBe(true);
  });

  it('produces no count-in seconds/clicks when count-in is off', () => {
    const melody = makeMelody([note({ startTick: 0, durationTicks: 4 })]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 1, metronomeOn: true, countInBars: 0 });
    expect(schedule.countInSeconds).toBe(0);
    expect(schedule.clicks.some((c) => c.loopIteration === -1)).toBe(false);
  });
});

describe('buildPlaybackSchedule - metronome', () => {
  it('produces displayBeatsPerBar clicks per bar per loop, downbeat accented', () => {
    const melody = makeMelody([note({ startTick: 0, durationTicks: 4 })], { lengthBars: 2 });
    const schedule = buildPlaybackSchedule(
      { ...melody, totalTicks: 32 },
      referenceOpenMidi,
      { playbackSpeed: 1, loopCount: 1, metronomeOn: true, countInBars: 0 },
    );
    // 2 bars x 4 beats (4/4) = 8 clicks
    expect(schedule.clicks.length).toBe(8);
    expect(schedule.clicks.filter((c) => c.accented).length).toBe(2); // one downbeat per bar
  });

  it('produces no clicks at all when the metronome is off', () => {
    const melody = makeMelody([note({ startTick: 0, durationTicks: 4 })]);
    const schedule = buildPlaybackSchedule(melody, referenceOpenMidi, { playbackSpeed: 1, loopCount: 1, metronomeOn: false, countInBars: 0 });
    expect(schedule.clicks.length).toBe(0);
  });
});

describe('loopRelativeElapsedSeconds', () => {
  it('returns null while still within the count-in window', () => {
    expect(loopRelativeElapsedSeconds(0.5, 2, 4)).toBeNull();
  });

  it('returns the elapsed time within the phrase once past count-in', () => {
    expect(loopRelativeElapsedSeconds(2.5, 2, 4)).toBeCloseTo(0.5, 9);
  });

  it('wraps correctly across loop boundaries', () => {
    expect(loopRelativeElapsedSeconds(2 + 4 + 1.5, 2, 4)).toBeCloseTo(1.5, 9);
    expect(loopRelativeElapsedSeconds(2 + 4 * 3 + 0.25, 2, 4)).toBeCloseTo(0.25, 9);
  });
});
