import { describe, it, expect } from 'vitest';
import { identifyChord } from '../identify';
import { parseNoteName } from '../notes';
import { getChordPitchClasses } from '../chordTones';

const pc = (name: string) => parseNoteName(name)!;

describe('identifyChord', () => {
  it('identifies C - E - G as C major', () => {
    const results = identifyChord([pc('C'), pc('E'), pc('G')], pc('C'));
    expect(results[0].name).toBe('C');
    expect(results[0].formula.id).toBe('major');
    expect(results[0].missingCount).toBe(0);
  });

  it('identifies A - C - E - G as Am7 (top result)', () => {
    const results = identifyChord([pc('A'), pc('C'), pc('E'), pc('G')], pc('A'));
    expect(results[0].name).toBe('Am7');
    expect(results[0].formula.id).toBe('minor7');
  });

  it('also lists C6/A as a reasonable alternative interpretation for A-C-E-G', () => {
    const results = identifyChord([pc('A'), pc('C'), pc('E'), pc('G')], pc('A'));
    const altNames = results.map((r) => r.name);
    expect(altNames).toContain('C6/A');
  });

  it('returns multiple candidates, not just one, for an ambiguous set of notes', () => {
    const results = identifyChord([pc('A'), pc('C'), pc('E'), pc('G')], pc('A'));
    expect(results.length).toBeGreaterThan(1);
  });

  it('identifies a bare root+3rd+5th+7th minor chord even without specifying bass explicitly (defaults sensibly)', () => {
    const results = identifyChord([pc('D'), pc('F'), pc('A')], null);
    expect(results[0].name).toBe('Dm');
  });

  it('detects inversions via the bass note (C major with E in the bass = C/E)', () => {
    const results = identifyChord([pc('C'), pc('E'), pc('G')], pc('E'));
    expect(results[0].name).toBe('C/E');
    expect(results[0].isInversion).toBe(true);
  });

  it('root position (bass = root) is not flagged as an inversion', () => {
    const results = identifyChord([pc('C'), pc('E'), pc('G')], pc('C'));
    expect(results[0].isInversion).toBe(false);
  });

  it('never proposes a chord that omits a note the player actually played (no foreign notes)', () => {
    const results = identifyChord([pc('C'), pc('E'), pc('G'), pc('Bb')], pc('C'));
    results.forEach((r) => {
      const chordPcs: Set<number> = getChordPitchClasses(r.rootPitchClass, r.formula);
      expect(chordPcs.has(pc('C'))).toBe(true);
      expect(chordPcs.has(pc('E'))).toBe(true);
      expect(chordPcs.has(pc('G'))).toBe(true);
      expect(chordPcs.has(pc('Bb'))).toBe(true);
    });
  });

  it('identifies a full dominant 7 chord (G - B - D - F) as G7', () => {
    const results = identifyChord([pc('G'), pc('B'), pc('D'), pc('F')], pc('G'));
    expect(results[0].name).toBe('G7');
  });

  it('returns an empty array for no notes played', () => {
    expect(identifyChord([], null)).toEqual([]);
  });

  it('handles a single note (root only) without crashing, ranking simple chords first', () => {
    const results = identifyChord([pc('C')], pc('C'));
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].rootPitchClass).toBe(pc('C'));
  });

  it('enharmonic input (Db vs C#) identifies the same chord', () => {
    const a = identifyChord([pc('Db'), pc('F'), pc('Ab')], pc('Db'));
    const b = identifyChord([pc('C#'), pc('F'), pc('G#')], pc('C#'));
    expect(a[0].rootPitchClass).toBe(b[0].rootPitchClass);
    expect(a[0].formula.id).toBe(b[0].formula.id);
  });
});
