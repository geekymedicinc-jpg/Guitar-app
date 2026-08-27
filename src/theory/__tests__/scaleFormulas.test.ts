import { describe, it, expect } from 'vitest';
import { SCALE_LIBRARY, getScaleFormulaById } from '../scaleFormulas';

describe('SCALE_LIBRARY', () => {
  it('every formula starts on the root (interval 0) and has one degree label per interval', () => {
    SCALE_LIBRARY.forEach((f) => {
      expect(f.intervals[0]).toBe(0);
      expect(f.degrees.length).toBe(f.intervals.length);
    });
  });

  it('every formula has unique, ascending, in-range intervals', () => {
    SCALE_LIBRARY.forEach((f) => {
      const sorted = [...f.intervals].sort((a, b) => a - b);
      expect(f.intervals).toEqual(sorted);
      expect(new Set(f.intervals).size).toBe(f.intervals.length);
      f.intervals.forEach((i) => {
        expect(i).toBeGreaterThanOrEqual(0);
        expect(i).toBeLessThanOrEqual(11);
      });
    });
  });

  it('has unique ids', () => {
    const ids = SCALE_LIBRARY.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('includes the required beginner set as "common"', () => {
    const commonIds = SCALE_LIBRARY.filter((f) => f.category === 'common').map((f) => f.id);
    ['major', 'natural-minor', 'major-pentatonic', 'minor-pentatonic', 'minor-blues'].forEach((id) => {
      expect(commonIds).toContain(id);
    });
  });

  it('includes all seven modes', () => {
    const modeIds = SCALE_LIBRARY.filter((f) => f.category === 'modes').map((f) => f.id);
    expect(modeIds.sort()).toEqual(
      ['aeolian', 'dorian', 'ionian', 'locrian', 'lydian', 'mixolydian', 'phrygian'].sort(),
    );
  });

  it('modes are rotations of the major scale intervals', () => {
    const majorSteps = [0, 2, 4, 5, 7, 9, 11];
    const rotationStartIndex: Record<string, number> = {
      ionian: 0, dorian: 1, phrygian: 2, lydian: 3, mixolydian: 4, aeolian: 5, locrian: 6,
    };
    Object.entries(rotationStartIndex).forEach(([id, startIndex]) => {
      const formula = getScaleFormulaById(id)!;
      const rotated = majorSteps.map((_, i) => {
        const step = majorSteps[(startIndex + i) % 7];
        const wrapped = step - majorSteps[startIndex];
        return ((wrapped % 12) + 12) % 12;
      });
      expect(formula.intervals).toEqual(rotated);
    });
  });

  it('includes harmonic and melodic minor', () => {
    expect(getScaleFormulaById('harmonic-minor')?.intervals).toEqual([0, 2, 3, 5, 7, 8, 11]);
    expect(getScaleFormulaById('melodic-minor')?.intervals).toEqual([0, 2, 3, 5, 7, 9, 11]);
  });

  it('includes additional scales: major blues, chromatic, whole tone, diminished', () => {
    expect(getScaleFormulaById('major-blues')).toBeTruthy();
    expect(getScaleFormulaById('chromatic')?.intervals.length).toBe(12);
    expect(getScaleFormulaById('whole-tone')?.intervals).toEqual([0, 2, 4, 6, 8, 10]);
    expect(getScaleFormulaById('diminished')?.intervals.length).toBe(8);
  });

  it('getScaleFormulaById returns undefined for an unknown id', () => {
    expect(getScaleFormulaById('nonexistent')).toBeUndefined();
  });
});
