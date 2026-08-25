import { describe, it, expect } from 'vitest';
import { CHORD_FORMULAS, getFormulaById } from '../chordFormulas';

describe('chord formulas', () => {
  it('every formula starts on the root (interval 0)', () => {
    CHORD_FORMULAS.forEach((f) => {
      expect(f.intervals[0]).toBe(0);
      expect(f.degrees[0]).toBe('1');
    });
  });

  it('every formula has matching intervals/degrees array lengths', () => {
    CHORD_FORMULAS.forEach((f) => {
      expect(f.intervals.length).toBe(f.degrees.length);
    });
  });

  it('has no duplicate ids', () => {
    const ids = CHORD_FORMULAS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('defines expected core triads correctly', () => {
    expect(getFormulaById('major')!.intervals).toEqual([0, 4, 7]);
    expect(getFormulaById('minor')!.intervals).toEqual([0, 3, 7]);
    expect(getFormulaById('diminished')!.intervals).toEqual([0, 3, 6]);
    expect(getFormulaById('augmented')!.intervals).toEqual([0, 4, 8]);
  });

  it('defines expected seventh chords correctly', () => {
    expect(getFormulaById('major7')!.intervals).toEqual([0, 4, 7, 11]);
    expect(getFormulaById('minor7')!.intervals).toEqual([0, 3, 7, 10]);
    expect(getFormulaById('dominant7')!.intervals).toEqual([0, 4, 7, 10]);
    expect(getFormulaById('diminished7')!.intervals).toEqual([0, 3, 6, 9]);
    expect(getFormulaById('half-diminished7')!.intervals).toEqual([0, 3, 6, 10]);
  });

  it('getFormulaById returns undefined for unknown ids', () => {
    expect(getFormulaById('not-a-real-chord')).toBeUndefined();
  });
});
