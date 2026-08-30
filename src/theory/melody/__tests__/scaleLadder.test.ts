import { describe, it, expect } from 'vitest';
import { nearestStepForPitchClass, stepDegree, stepIsRoot, stepPitchClass, stepSemitoneOffset } from '../scaleLadder';
import { getScaleFormulaById } from '../../scaleFormulas';
import { parseNoteName } from '../../notes';

describe('scaleLadder - unbounded diatonic step math', () => {
  const major = getScaleFormulaById('major')!;
  const C = parseNoteName('C')!;

  it('step 0 is the root, matching the scale formula', () => {
    expect(stepPitchClass(C, major, 0)).toBe(C);
    expect(stepIsRoot(major, 0)).toBe(true);
    expect(stepDegree(major, 0)).toBe('1');
  });

  it('steps within one octave match the formula intervals directly', () => {
    expect(stepPitchClass(C, major, 1)).toBe(parseNoteName('D'));
    expect(stepPitchClass(C, major, 4)).toBe(parseNoteName('G'));
    expect(stepDegree(major, 4)).toBe('5');
  });

  it('step 7 (one octave above the 7-note major scale) wraps back to the root pitch class', () => {
    expect(stepPitchClass(C, major, 7)).toBe(C);
    expect(stepIsRoot(major, 7)).toBe(true);
    expect(stepSemitoneOffset(major, 7)).toBe(12);
  });

  it('negative steps go below the root, still landing on real scale tones', () => {
    expect(stepPitchClass(C, major, -1)).toBe(parseNoteName('B')); // the 7th below the root
    expect(stepSemitoneOffset(major, -1)).toBe(-1);
  });

  it('works identically for a 5-note scale (pentatonic) - step 5 wraps the octave', () => {
    const pent = getScaleFormulaById('major-pentatonic')!;
    expect(stepPitchClass(C, pent, 5)).toBe(C);
    expect(stepIsRoot(pent, 5)).toBe(true);
  });

  it('nearestStepForPitchClass finds the closest occurrence of a target note', () => {
    // In C major, the note G occurs at step 4, -3, 11, etc. -3 is closer to step 0 than 4 is.
    const found = nearestStepForPitchClass(C, major, parseNoteName('G')!, 0);
    expect(found).toBe(-3);
    expect(stepPitchClass(C, major, found!)).toBe(parseNoteName('G'));
  });

  it('nearestStepForPitchClass searches both directions from an arbitrary anchor', () => {
    const found = nearestStepForPitchClass(C, major, C, 10); // nearest root to step 10
    expect(found).toBe(7); // the octave root, closer than 14
  });
});
