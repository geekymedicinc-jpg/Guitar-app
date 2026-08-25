import { describe, it, expect } from 'vitest';
import { getChordTones, getChordPitchClasses, chordName } from '../chordTones';
import { getFormulaById } from '../chordFormulas';
import { parseNoteName } from '../notes';

describe('getChordTones', () => {
  it('C major = C, E, G', () => {
    const C = parseNoteName('C')!;
    const tones = getChordTones(C, getFormulaById('major')!);
    expect(tones.map((t) => t.pitchClass)).toEqual([0, 4, 7]);
    expect(tones.map((t) => t.degree)).toEqual(['1', '3', '5']);
    expect(tones.every((t) => t.isCore)).toBe(true);
  });

  it('A minor = A, C, E', () => {
    const A = parseNoteName('A')!;
    const tones = getChordTones(A, getFormulaById('minor')!);
    const names = tones.map((t) => t.pitchClass).sort((a, b) => a - b);
    expect(names).toEqual([0, 4, 9].sort((a, b) => a - b)); // C, E, A
  });

  it('A minor 7 = A, C, E, G', () => {
    const A = parseNoteName('A')!;
    const tones = getChordTones(A, getFormulaById('minor7')!);
    const pcs = new Set(tones.map((t) => t.pitchClass));
    expect(pcs).toEqual(new Set([parseNoteName('A'), parseNoteName('C'), parseNoteName('E'), parseNoteName('G')]));
  });

  it('marks 9/11/13 as non-core extensions', () => {
    const C = parseNoteName('C')!;
    const tones = getChordTones(C, getFormulaById('dominant9')!);
    const ninth = tones.find((t) => t.degree === '9')!;
    expect(ninth.isCore).toBe(false);
    const third = tones.find((t) => t.degree === '3')!;
    expect(third.isCore).toBe(true);
  });

  it('de-duplicates pitch classes (e.g. dim7 stacked minor thirds never collide, but guards regardless)', () => {
    const C = parseNoteName('C')!;
    const tones = getChordTones(C, getFormulaById('dominant13')!);
    const pcs = tones.map((t) => t.pitchClass);
    expect(new Set(pcs).size).toBe(pcs.length);
  });
});

describe('getChordPitchClasses', () => {
  it('returns a Set usable for membership checks', () => {
    const set = getChordPitchClasses(parseNoteName('C')!, getFormulaById('major')!);
    expect(set.has(parseNoteName('E')!)).toBe(true);
    expect(set.has(parseNoteName('F')!)).toBe(false);
  });
});

describe('chordName', () => {
  it('builds simple names', () => {
    expect(chordName('C', getFormulaById('major')!)).toBe('C');
    expect(chordName('A', getFormulaById('minor7')!)).toBe('Am7');
    expect(chordName('G', getFormulaById('dominant7')!)).toBe('G7');
  });
});
