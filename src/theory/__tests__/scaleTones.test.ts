import { describe, it, expect } from 'vitest';
import { getScaleFormulaById } from '../scaleFormulas';
import { getScaleTones, getScalePitchClasses, scaleLabel, findScaleNotesOnFretboard } from '../scaleTones';
import { parseNoteName } from '../notes';
import { tuningToPitchClasses } from '../../instruments/presets';

function pcs(names: string[]): number[] {
  return names.map((n) => parseNoteName(n)!);
}

describe('getScaleTones - root transposition & note generation', () => {
  it('C Major produces the natural notes with plain-numeral degrees', () => {
    const tones = getScaleTones(parseNoteName('C')!, getScaleFormulaById('major')!);
    expect(tones.map((t) => t.name)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expect(tones.map((t) => t.degree)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(tones[0].isRoot).toBe(true);
    expect(tones.slice(1).every((t) => !t.isRoot)).toBe(true);
  });

  it('transposes the same formula to a different root purely by shifting pitch classes', () => {
    const cMajor = getScaleTones(parseNoteName('C')!, getScaleFormulaById('major')!).map((t) => t.pitchClass);
    const gMajor = getScaleTones(parseNoteName('G')!, getScaleFormulaById('major')!).map((t) => t.pitchClass);
    const shift = (parseNoteName('G')! - parseNoteName('C')! + 12) % 12;
    expect(gMajor).toEqual(cMajor.map((pc) => (pc + shift) % 12));
  });

  it('F# Major spells with sharps throughout (F# G# A# B C# D# E#), not a mixed bag', () => {
    const tones = getScaleTones(parseNoteName('F#')!, getScaleFormulaById('major')!);
    expect(tones.map((t) => t.name)).toEqual(['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#']);
  });

  it('respects the selected root/key spelling for a flat key (Eb Major)', () => {
    const tones = getScaleTones(parseNoteName('Eb')!, getScaleFormulaById('major')!);
    expect(tones.map((t) => t.name)).toEqual(['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D']);
  });
});

describe('modes', () => {
  it('D Dorian differs from D natural minor only by a natural 6th', () => {
    const dorian = getScaleTones(parseNoteName('D')!, getScaleFormulaById('dorian')!);
    const naturalMinor = getScaleTones(parseNoteName('D')!, getScaleFormulaById('natural-minor')!);
    expect(dorian.map((t) => t.pitchClass)).not.toEqual(naturalMinor.map((t) => t.pitchClass));
    expect(dorian[5].pitchClass).toBe(parseNoteName('B')); // natural 6th
    expect(naturalMinor[5].pitchClass).toBe(parseNoteName('Bb')); // flat 6th
  });

  it('G Mixolydian is G major with a flat 7th', () => {
    const tones = getScaleTones(parseNoteName('G')!, getScaleFormulaById('mixolydian')!);
    expect(tones.map((t) => t.name)).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F']);
  });

  it('Lydian raises the 4th relative to major', () => {
    const tones = getScaleTones(parseNoteName('C')!, getScaleFormulaById('lydian')!);
    expect(tones.map((t) => t.degree)).toEqual(['1', '2', '3', '#4', '5', '6', '7']);
    expect(tones[3].pitchClass).toBe(parseNoteName('F#'));
  });
});

describe('pentatonic scales', () => {
  it('A Minor Pentatonic gives A C D E G', () => {
    const tones = getScaleTones(parseNoteName('A')!, getScaleFormulaById('minor-pentatonic')!);
    expect(tones.map((t) => t.name)).toEqual(['A', 'C', 'D', 'E', 'G']);
    expect(tones.map((t) => t.degree)).toEqual(['1', 'b3', '4', '5', 'b7']);
  });

  it('C Major Pentatonic gives C D E G A', () => {
    const tones = getScaleTones(parseNoteName('C')!, getScaleFormulaById('major-pentatonic')!);
    expect(tones.map((t) => t.name)).toEqual(['C', 'D', 'E', 'G', 'A']);
  });
});

describe('blues scales', () => {
  it('G Minor Blues gives G Bb C Db D F, formula 1-b3-4-b5-5-b7', () => {
    const formula = getScaleFormulaById('minor-blues')!;
    const tones = getScaleTones(parseNoteName('G')!, formula);
    expect(tones.map((t) => t.name)).toEqual(['G', 'Bb', 'C', 'Db', 'D', 'F']);
    expect(tones.map((t) => t.degree)).toEqual(['1', 'b3', '4', 'b5', '5', 'b7']);
    expect(tones.map((t) => t.pitchClass)).toEqual(pcs(['G', 'Bb', 'C', 'Db', 'D', 'F']));
  });

  it('Major Blues adds a chromatic b3 passing tone to major pentatonic', () => {
    const tones = getScaleTones(parseNoteName('C')!, getScaleFormulaById('major-blues')!);
    expect(tones.map((t) => t.name)).toEqual(['C', 'D', 'Eb', 'E', 'G', 'A']);
  });
});

describe('getScalePitchClasses', () => {
  it('is a deduplicated set of pitch classes', () => {
    const set = getScalePitchClasses(parseNoteName('C')!, getScaleFormulaById('chromatic')!);
    expect(set.size).toBe(12);
  });
});

describe('scaleLabel', () => {
  it('formats "<root> <scale name>"', () => {
    expect(scaleLabel(parseNoteName('G')!, getScaleFormulaById('minor-blues')!)).toBe('G Minor Blues');
  });
});

describe('findScaleNotesOnFretboard - arbitrary tunings and string counts', () => {
  it('G Minor Blues on a 3-string D-G-D cigar box guitar (arbitrary string count + tuning)', () => {
    const tuning = tuningToPitchClasses(['D', 'G', 'D']);
    const formula = getScaleFormulaById('minor-blues')!;
    const root = parseNoteName('G')!;
    const expectedPcs = new Set(pcs(['G', 'Bb', 'C', 'Db', 'D', 'F']));

    const found = findScaleNotesOnFretboard(tuning, 15, root, formula);
    expect(found.length).toBeGreaterThan(0);
    // Every note the general algorithm finds must belong to the scale...
    found.forEach((n) => expect(expectedPcs.has(n.pitchClass)).toBe(true));
    // ...and every actual occurrence of a scale note on the fretboard must be found
    // (checked independently via the raw open-string + fret arithmetic, not by
    // re-using findScaleNotesOnFretboard itself).
    tuning.forEach((openPc, stringIndex) => {
      for (let fret = 0; fret <= 15; fret++) {
        const pc = (openPc + fret) % 12;
        if (expectedPcs.has(pc)) {
          expect(found.some((n) => n.stringIndex === stringIndex && n.fret === fret)).toBe(true);
        }
      }
    });
    // The D string's open note (fret 0) is the scale's 5th degree, not the root.
    const openOnString0 = found.find((n) => n.stringIndex === 0 && n.fret === 0)!;
    expect(openOnString0.degree).toBe('5');
    expect(openOnString0.isRoot).toBe(false);
  });

  it('C Major on a 3-string G-D-G tuning', () => {
    const tuning = tuningToPitchClasses(['G', 'D', 'G']);
    const formula = getScaleFormulaById('major')!;
    const root = parseNoteName('C')!;
    const expectedPcs = new Set(pcs(['C', 'D', 'E', 'F', 'G', 'A', 'B']));
    const found = findScaleNotesOnFretboard(tuning, 12, root, formula);
    found.forEach((n) => expect(expectedPcs.has(n.pitchClass)).toBe(true));
    // G open (string 0, fret 0) is the 5th degree of C major.
    expect(found.find((n) => n.stringIndex === 0 && n.fret === 0)?.degree).toBe('5');
    // C itself (fret 5 on the low G string) is the root.
    const rootNote = found.find((n) => n.stringIndex === 0 && n.fret === 5)!;
    expect(rootNote.isRoot).toBe(true);
    expect(rootNote.name).toBe('C');
  });

  it('A Minor Pentatonic on standard 6-string guitar tuning (E A D G B E)', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('minor-pentatonic')!;
    const root = parseNoteName('A')!;
    const expectedPcs = new Set(pcs(['A', 'C', 'D', 'E', 'G']));
    const found = findScaleNotesOnFretboard(tuning, 12, root, formula);
    found.forEach((n) => expect(expectedPcs.has(n.pitchClass)).toBe(true));
    // The classic "box 1" root is the A string open.
    expect(found.some((n) => n.stringIndex === 1 && n.fret === 0 && n.isRoot)).toBe(true);
  });

  it('D Dorian on a DADGAD tuning (6 strings, non-standard tuning)', () => {
    const tuning = tuningToPitchClasses(['D', 'A', 'D', 'G', 'A', 'D']);
    const formula = getScaleFormulaById('dorian')!;
    const root = parseNoteName('D')!;
    const expectedPcs = new Set(pcs(['D', 'E', 'F', 'G', 'A', 'B', 'C']));
    const found = findScaleNotesOnFretboard(tuning, 12, root, formula);
    expect(found.length).toBeGreaterThan(0);
    found.forEach((n) => expect(expectedPcs.has(n.pitchClass)).toBe(true));
    // Every open string in DADGAD is itself a scale tone (D Dorian contains D, A, G).
    tuning.forEach((_, stringIndex) => {
      expect(found.some((n) => n.stringIndex === stringIndex && n.fret === 0)).toBe(true);
    });
  });

  it('G Mixolydian on a 4-string G-C-E-A tuning', () => {
    const tuning = tuningToPitchClasses(['G', 'C', 'E', 'A']);
    const formula = getScaleFormulaById('mixolydian')!;
    const root = parseNoteName('G')!;
    const expectedPcs = new Set(pcs(['G', 'A', 'B', 'C', 'D', 'E', 'F']));
    const found = findScaleNotesOnFretboard(tuning, 15, root, formula);
    found.forEach((n) => expect(expectedPcs.has(n.pitchClass)).toBe(true));
    expect(found.some((n) => n.stringIndex === 0 && n.fret === 0 && n.isRoot)).toBe(true);
  });

  it('can be restricted to a fret range (e.g. a single learning position)', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const formula = getScaleFormulaById('major')!;
    const found = findScaleNotesOnFretboard(tuning, 22, parseNoteName('C')!, formula, { start: 3, end: 7 });
    expect(found.length).toBeGreaterThan(0);
    found.forEach((n) => {
      expect(n.fret).toBeGreaterThanOrEqual(3);
      expect(n.fret).toBeLessThanOrEqual(7);
    });
  });
});
