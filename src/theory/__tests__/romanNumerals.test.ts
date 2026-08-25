import { describe, it, expect } from 'vitest';
import { parseRomanNumeral, romanNumeralToChord, chordToRomanNumeral } from '../romanNumerals';
import { getFormulaById } from '../chordFormulas';
import { parseNoteName } from '../notes';
import type { Key } from '../types';

const pc = (name: string) => parseNoteName(name)!;
const C_MAJOR: Key = { tonic: pc('C'), mode: 'major' };
const A_MINOR: Key = { tonic: pc('A'), mode: 'minor' };
const G_MAJOR: Key = { tonic: pc('G'), mode: 'major' };

describe('parseRomanNumeral', () => {
  it('parses plain triads with case deciding quality', () => {
    expect(parseRomanNumeral('I')?.formula.id).toBe('major');
    expect(parseRomanNumeral('i')?.formula.id).toBe('minor');
    expect(parseRomanNumeral('vi')?.formula.id).toBe('minor');
    expect(parseRomanNumeral('IV')?.formula.id).toBe('major');
  });

  it('parses degrees correctly for all seven scale degrees', () => {
    const expected = [1, 2, 3, 4, 5, 6, 7];
    ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].forEach((token, i) => {
      expect(parseRomanNumeral(token)?.degree).toBe(expected[i]);
    });
  });

  it('parses accidentals (borrowed chords)', () => {
    const bVII = parseRomanNumeral('bVII')!;
    expect(bVII.degree).toBe(7);
    expect(bVII.accidentalSemitones).toBe(-1);
    const sharpIV = parseRomanNumeral('#IV')!;
    expect(sharpIV.accidentalSemitones).toBe(1);
  });

  it('parses seventh chords with case-dependent quality', () => {
    expect(parseRomanNumeral('V7')?.formula.id).toBe('dominant7');
    expect(parseRomanNumeral('ii7')?.formula.id).toBe('minor7');
    expect(parseRomanNumeral('Imaj7')?.formula.id).toBe('major7');
  });

  it('parses diminished and half-diminished markers', () => {
    expect(parseRomanNumeral('vii°')?.formula.id).toBe('diminished');
    expect(parseRomanNumeral('viidim')?.formula.id).toBe('diminished');
    expect(parseRomanNumeral('iiø7')?.formula.id).toBe('half-diminished7');
    expect(parseRomanNumeral('iim7b5')?.formula.id).toBe('half-diminished7');
  });

  it('returns null for garbage input', () => {
    expect(parseRomanNumeral('')).toBeNull();
    expect(parseRomanNumeral('XYZ')).toBeNull();
    expect(parseRomanNumeral('Ixyzzy')).toBeNull();
  });
});

describe('romanNumeralToChord - major keys', () => {
  it('I-vi-V-IV in C major = C, Am, G, F', () => {
    const chords = ['I', 'vi', 'V', 'IV'].map((r) => romanNumeralToChord(C_MAJOR, r)!);
    expect(chords.map((c) => c.root)).toEqual([pc('C'), pc('A'), pc('G'), pc('F')]);
    expect(chords.map((c) => c.formula.id)).toEqual(['major', 'minor', 'major', 'major']);
  });

  it('the same progression transposes correctly to G major = G, Em, D, C', () => {
    const chords = ['I', 'vi', 'V', 'IV'].map((r) => romanNumeralToChord(G_MAJOR, r)!);
    expect(chords.map((c) => c.root)).toEqual([pc('G'), pc('E'), pc('D'), pc('C')]);
  });

  it('ii-V-I in C major = Dm, G, C', () => {
    const chords = ['ii', 'V', 'I'].map((r) => romanNumeralToChord(C_MAJOR, r)!);
    expect(chords.map((c) => c.root)).toEqual([pc('D'), pc('G'), pc('C')]);
  });
});

describe('romanNumeralToChord - minor keys', () => {
  it('i-iv-v in A minor = Am, Dm, Em', () => {
    const chords = ['i', 'iv', 'v'].map((r) => romanNumeralToChord(A_MINOR, r)!);
    expect(chords.map((c) => c.root)).toEqual([pc('A'), pc('D'), pc('E')]);
    expect(chords.map((c) => c.formula.id)).toEqual(['minor', 'minor', 'minor']);
  });

  it('i-iv-V uses a MAJOR dominant even in a minor key (harmonic-minor convention)', () => {
    const chords = ['i', 'iv', 'V'].map((r) => romanNumeralToChord(A_MINOR, r)!);
    expect(chords[2].root).toBe(pc('E'));
    expect(chords[2].formula.id).toBe('major');
  });

  it('VII (no accidental) in A minor is already G - the natural-minor 7th degree', () => {
    const chord = romanNumeralToChord(A_MINOR, 'VII')!;
    expect(chord.root).toBe(pc('G'));
  });

  it('bVII (borrowed) in C MAJOR resolves to Bb - a whole step below the tonic', () => {
    const chord = romanNumeralToChord(C_MAJOR, 'bVII')!;
    expect(chord.root).toBe(pc('Bb'));
  });
});

describe('chordToRomanNumeral (reverse direction)', () => {
  it('identifies Dm as ii in C major', () => {
    expect(chordToRomanNumeral(C_MAJOR, pc('D'), getFormulaById('minor')!)).toBe('ii');
  });

  it('identifies Am7 as vi7 in C major', () => {
    expect(chordToRomanNumeral(C_MAJOR, pc('A'), getFormulaById('minor7')!)).toBe('vi7');
  });

  it('identifies Bb major as bVII in C major (borrowed chord)', () => {
    expect(chordToRomanNumeral(C_MAJOR, pc('Bb'), getFormulaById('major')!)).toBe('bVII');
  });

  it('round-trips: roman -> chord -> roman gives back an equivalent numeral', () => {
    const original = 'IV';
    const chord = romanNumeralToChord(C_MAJOR, original)!;
    const back = chordToRomanNumeral(C_MAJOR, chord.root, chord.formula);
    expect(back).toBe('IV');
  });
});
