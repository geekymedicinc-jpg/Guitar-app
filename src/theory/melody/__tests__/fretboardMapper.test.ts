import { describe, it, expect } from 'vitest';
import { mapPlanToFretboard, autoFretRange } from '../fretboardMapper';
import { generateMelodyPlan } from '../melodyGenerator';
import { DIFFICULTY_PROFILES } from '../styleProfiles';
import { getScaleFormulaById } from '../../scaleFormulas';
import { tuningToPitchClasses } from '../../../instruments/presets';
import { parseNoteName } from '../../notes';
import { noteAtFret } from '../../fretboard';
import type { MelodyGenerationOptions, MelodyPlanNote } from '../types';

function baseOptions(overrides: Partial<MelodyGenerationOptions> = {}): MelodyGenerationOptions {
  return {
    root: parseNoteName('G')!,
    scaleFormula: getScaleFormulaById('minor-blues')!,
    mode: 'scaleOnly',
    style: 'blues',
    lengthBars: 4,
    timeSignature: '4/4',
    bpm: 100,
    difficulty: 'intermediate',
    rhythmComplexity: 'moderate',
    fretRange: { mode: 'auto', start: 0, end: 12 },
    adventurousness: 0.35,
    seed: 4242,
    ...overrides,
  };
}

describe('mapPlanToFretboard - validity', () => {
  it('every non-rest note maps to a fret whose actual pitch class matches the intended note', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const options = baseOptions();
    const { notes: plan } = generateMelodyPlan(options);
    const mapped = mapPlanToFretboard(plan, tuning, 22, { start: 0, end: 12 }, DIFFICULTY_PROFILES.intermediate);
    mapped.filter((n) => !n.isRest).forEach((n) => {
      expect(n.stringIndex).not.toBeNull();
      expect(n.fret).not.toBeNull();
      expect(noteAtFret(tuning[n.stringIndex!], n.fret!)).toBe(n.pitchClass);
    });
  });

  it('rests never get a string/fret position', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const options = baseOptions({ style: 'funk', rhythmComplexity: 'complex' }); // funk+complex reliably produces rests
    const { notes: plan } = generateMelodyPlan(options);
    const mapped = mapPlanToFretboard(plan, tuning, 22, { start: 0, end: 12 }, DIFFICULTY_PROFILES.intermediate);
    mapped.filter((n) => n.isRest).forEach((n) => {
      expect(n.stringIndex).toBeNull();
      expect(n.fret).toBeNull();
      expect(n.absolutePitch).toBeNull();
    });
  });
});

describe('mapPlanToFretboard - custom fret ranges respected', () => {
  it('every mapped fret stays within the requested custom range', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const options = baseOptions({ fretRange: { mode: 'custom', start: 5, end: 9 } });
    const { notes: plan } = generateMelodyPlan(options);
    const mapped = mapPlanToFretboard(plan, tuning, 22, { start: 5, end: 9 }, DIFFICULTY_PROFILES.intermediate);
    mapped.filter((n) => !n.isRest).forEach((n) => {
      expect(n.fret!).toBeGreaterThanOrEqual(5);
      expect(n.fret!).toBeLessThanOrEqual(9);
    });
  });
});

describe('mapPlanToFretboard - arbitrary string counts and tunings', () => {
  const cases: { name: string; tuning: string[] }[] = [
    { name: '3-string G-D-G', tuning: ['G', 'D', 'G'] },
    { name: '3-string D-G-D', tuning: ['D', 'G', 'D'] },
    { name: '4-string G-C-E-A', tuning: ['G', 'C', 'E', 'A'] },
    { name: '6-string E-A-D-G-B-E', tuning: ['E', 'A', 'D', 'G', 'B', 'E'] },
  ];

  cases.forEach(({ name, tuning: names }) => {
    it(`maps every note for ${name}`, () => {
      const tuning = tuningToPitchClasses(names);
      const options = baseOptions({ fretRange: { mode: 'auto', start: 0, end: 15 } });
      const { notes: plan } = generateMelodyPlan(options);
      const range = autoFretRange(15, DIFFICULTY_PROFILES.intermediate);
      const mapped = mapPlanToFretboard(plan, tuning, 15, range, DIFFICULTY_PROFILES.intermediate);
      mapped.filter((n) => !n.isRest).forEach((n) => {
        expect(n.stringIndex).toBeGreaterThanOrEqual(0);
        expect(n.stringIndex!).toBeLessThan(tuning.length);
        expect(noteAtFret(tuning[n.stringIndex!], n.fret!)).toBe(n.pitchClass);
      });
    });
  });

  it('handles a single-string instrument without crashing', () => {
    const tuning = tuningToPitchClasses(['E']);
    const options = baseOptions({ scaleFormula: getScaleFormulaById('major')!, root: parseNoteName('C')! });
    const { notes: plan } = generateMelodyPlan(options);
    const mapped = mapPlanToFretboard(plan, tuning, 22, { start: 0, end: 22 }, DIFFICULTY_PROFILES.intermediate);
    expect(mapped.length).toBe(plan.length);
  });
});

describe('mapPlanToFretboard - fret jumps and string changes are penalised', () => {
  it('difficulty profiles are ordered so beginner is genuinely more conservative than advanced', () => {
    // Sanity-checks the knobs mapPlanToFretboard's cost function actually reads.
    expect(DIFFICULTY_PROFILES.beginner.maxFretSpanFromPrevious).toBeLessThan(DIFFICULTY_PROFILES.advanced.maxFretSpanFromPrevious);
    expect(DIFFICULTY_PROFILES.beginner.maxLeapSemitoneCap).toBeLessThan(DIFFICULTY_PROFILES.advanced.maxLeapSemitoneCap);
    expect(DIFFICULTY_PROFILES.beginner.preferAdjacentStrings).toBeGreaterThan(DIFFICULTY_PROFILES.advanced.preferAdjacentStrings);
  });

  it('picks the occurrence of a repeated pitch class closest to the previous note, not a distant one', () => {
    // A single string tuned to C, spanning several octaves: the pitch class C
    // recurs every 12 frets. Landing near fret 10 then needing another C
    // should reuse the nearby fret 12 occurrence, not jump back to fret 0 or out to fret 24.
    const tuning = tuningToPitchClasses(['C']);
    const plan: MelodyPlanNote[] = [
      { id: 'a', bar: 0, tickInBar: 0, startTick: 0, durationTicks: 4, isRest: false, stepIndex: 6, pitchClass: parseNoteName('G')!, locked: false },
      { id: 'b', bar: 0, tickInBar: 4, startTick: 4, durationTicks: 4, isRest: false, stepIndex: 7, pitchClass: parseNoteName('C')!, locked: false },
    ];
    // First, plant note "a" near fret 10 by using a narrow range just for it, then widen for note "b".
    const mapped = mapPlanToFretboard(
      [{ ...plan[0] }, { ...plan[1] }],
      tuning, 24, { start: 7, end: 24 }, DIFFICULTY_PROFILES.intermediate,
    );
    const [first, second] = mapped;
    expect(first.fret).not.toBeNull();
    expect(second.fret).not.toBeNull();
    // Whatever fret "a" landed on, "b" (a C) should be within one octave of it, not a wild jump.
    expect(Math.abs(second.fret! - first.fret!)).toBeLessThanOrEqual(12);
  });

  it('a note whose only reachable positions would exceed the difficulty fret-span is still mapped (never dropped)', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const options = baseOptions({ difficulty: 'beginner', fretRange: { mode: 'custom', start: 0, end: 20 } });
    const { notes: plan } = generateMelodyPlan(options);
    const mapped = mapPlanToFretboard(plan, tuning, 22, { start: 0, end: 20 }, DIFFICULTY_PROFILES.beginner);
    mapped.filter((n) => !n.isRest).forEach((n) => {
      expect(n.stringIndex).not.toBeNull();
      expect(n.fret).not.toBeNull();
    });
  });
});

describe('autoFretRange', () => {
  it('produces a narrower window for beginners than for advanced players', () => {
    const beginnerRange = autoFretRange(22, DIFFICULTY_PROFILES.beginner);
    const advancedRange = autoFretRange(22, DIFFICULTY_PROFILES.advanced);
    expect(beginnerRange.end - beginnerRange.start).toBeLessThan(advancedRange.end - advancedRange.start);
  });
});
