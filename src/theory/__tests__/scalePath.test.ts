import { describe, it, expect } from 'vitest';
import { buildScalePath, countScalePathStarts } from '../scalePath';
import { getScaleFormulaById } from '../scaleFormulas';
import { parseNoteName } from '../notes';
import { tuningToPitchClasses } from '../../instruments/presets';

describe('buildScalePath - ascending pitch', () => {
  it('produces a strictly ascending sequence of absolute pitches', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('major')!;
    const path = buildScalePath(tuning, { start: 0, end: 5 }, parseNoteName('C')!, formula, { direction: 'ascending' });
    expect(path.length).toBeGreaterThan(1);
    for (let i = 1; i < path.length; i++) {
      expect(path[i].absolutePitch).toBeGreaterThan(path[i - 1].absolutePitch);
    }
  });

  it('starts on the root', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('minor-pentatonic')!;
    const path = buildScalePath(tuning, { start: 0, end: 5 }, parseNoteName('A')!, formula, { direction: 'ascending' });
    expect(path[0].isRoot).toBe(true);
    expect(path[0].pitchClass).toBe(parseNoteName('A'));
  });

  it('every note in the path lies within the requested fret range', () => {
    const tuning = tuningToPitchClasses(['G', 'D', 'G']);
    const formula = getScaleFormulaById('minor-blues')!;
    const path = buildScalePath(tuning, { start: 3, end: 7 }, parseNoteName('G')!, formula, { direction: 'ascending' });
    path.forEach((n) => {
      expect(n.fret).toBeGreaterThanOrEqual(3);
      expect(n.fret).toBeLessThanOrEqual(7);
    });
  });
});

describe('buildScalePath - descending pitch', () => {
  it('produces a strictly descending sequence of absolute pitches', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('major')!;
    const path = buildScalePath(tuning, { start: 0, end: 5 }, parseNoteName('C')!, formula, { direction: 'descending' });
    expect(path.length).toBeGreaterThan(1);
    for (let i = 1; i < path.length; i++) {
      expect(path[i].absolutePitch).toBeLessThan(path[i - 1].absolutePitch);
    }
  });
});

describe('buildScalePath - ascending + descending', () => {
  it('ascends then descends back down, sharing the peak note once', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('major')!;
    const path = buildScalePath(tuning, { start: 0, end: 5 }, parseNoteName('C')!, formula, { direction: 'both' });
    const peakIndex = path.reduce((best, n, i) => (n.absolutePitch > path[best].absolutePitch ? i : best), 0);
    for (let i = 1; i <= peakIndex; i++) expect(path[i].absolutePitch).toBeGreaterThan(path[i - 1].absolutePitch);
    for (let i = peakIndex + 1; i < path.length; i++) expect(path[i].absolutePitch).toBeLessThan(path[i - 1].absolutePitch);
  });
});

describe('buildScalePath - works for arbitrary tunings/instruments, not guitar-specific', () => {
  it('G Minor Blues on 3-string D-G-D cigar box guitar', () => {
    const tuning = tuningToPitchClasses(['D', 'G', 'D']);
    const formula = getScaleFormulaById('minor-blues')!;
    const path = buildScalePath(tuning, { start: 0, end: 7 }, parseNoteName('G')!, formula, { direction: 'ascending' });
    expect(path.length).toBeGreaterThan(1);
    const expectedPcs = new Set(['G', 'Bb', 'C', 'Db', 'D', 'F'].map((n) => parseNoteName(n)));
    path.forEach((n) => expect(expectedPcs.has(n.pitchClass)).toBe(true));
  });

  it('returns an empty path when the range has no scale notes at all', () => {
    const tuning = tuningToPitchClasses(['E']);
    const formula = getScaleFormulaById('major')!;
    // A single-string instrument tuned to a note nowhere near the scale's
    // pitch classes within a laughably tiny range is a contrived edge case,
    // but the engine must not crash on it.
    const path = buildScalePath(tuning, { start: 100, end: 100 }, parseNoteName('C')!, formula, { direction: 'ascending' });
    expect(path).toEqual([]);
  });
});

describe('countScalePathStarts / Next Path alternates', () => {
  it('counts multiple root occurrences across a wide range, enabling alternate paths', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('major')!;
    const count = countScalePathStarts(tuning, { start: 0, end: 12 }, parseNoteName('C')!, formula);
    expect(count).toBeGreaterThan(1);
  });

  it('different start indices produce different paths', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('major')!;
    const range = { start: 0, end: 12 };
    const path0 = buildScalePath(tuning, range, parseNoteName('C')!, formula, { direction: 'ascending', startIndex: 0 });
    const path1 = buildScalePath(tuning, range, parseNoteName('C')!, formula, { direction: 'ascending', startIndex: 1 });
    expect(path0[0]).not.toEqual(path1[0]);
  });

  it('never returns a start index count of zero, even with no roots in range', () => {
    const tuning = tuningToPitchClasses(['D', 'G', 'D']);
    const formula = getScaleFormulaById('major')!;
    // C major has no root (C) note anywhere near fret 0 on a D-G-D tuning within a 1-fret window.
    const count = countScalePathStarts(tuning, { start: 0, end: 1 }, parseNoteName('C')!, formula);
    expect(count).toBeGreaterThanOrEqual(1);
  });
});
