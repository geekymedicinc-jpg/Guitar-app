import { describe, it, expect } from 'vitest';
import { noteAtFret, buildFretboardGrid, findFretsForPitchClass } from '../fretboard';
import { parseNoteName } from '../notes';
import { tuningToPitchClasses } from '../../instruments/presets';

describe('noteAtFret', () => {
  it('matches standard 6-string guitar low-E string note names', () => {
    const E = parseNoteName('E')!;
    // Frets 0-12 on the low E string: E F F# G G# A A# B C C# D D# E
    const expectedNames = ['E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E'];
    const expectedPcs = expectedNames.map((n) => parseNoteName(n));
    expectedPcs.forEach((pc, fret) => {
      expect(noteAtFret(E, fret)).toBe(pc);
    });
  });

  it('wraps around the octave correctly', () => {
    const B = parseNoteName('B')!;
    expect(noteAtFret(B, 1)).toBe(parseNoteName('C'));
  });
});

describe('buildFretboardGrid - does NOT assume six-string guitar', () => {
  it('works for a 3-string G D G cigar box guitar', () => {
    const tuning = tuningToPitchClasses(['G', 'D', 'G']);
    const grid = buildFretboardGrid(tuning, 12);
    expect(grid.length).toBe(3); // exactly 3 strings, not 6
    // String 0 open = G, fret 5 = C
    expect(grid[0][0]).toBe(parseNoteName('G'));
    expect(grid[0][5]).toBe(parseNoteName('C'));
    // String 1 open = D, fret 7 = A
    expect(grid[1][0]).toBe(parseNoteName('D'));
    expect(grid[1][7]).toBe(parseNoteName('A'));
    // String 2 open = G (same as string 0)
    expect(grid[2][0]).toBe(parseNoteName('G'));
  });

  it('works for a 3-string D G D cigar box guitar (different from G D G)', () => {
    const tuning = tuningToPitchClasses(['D', 'G', 'D']);
    const grid = buildFretboardGrid(tuning, 12);
    expect(grid[0][0]).toBe(parseNoteName('D'));
    expect(grid[1][0]).toBe(parseNoteName('G'));
    expect(grid[2][0]).toBe(parseNoteName('D'));
  });

  it('works for a 4-string bass (E A D G)', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G']);
    const grid = buildFretboardGrid(tuning, 12);
    expect(grid.length).toBe(4);
    expect(grid[3][0]).toBe(parseNoteName('G'));
  });

  it('works for ukulele (G C E A)', () => {
    const tuning = tuningToPitchClasses(['G', 'C', 'E', 'A']);
    const grid = buildFretboardGrid(tuning, 12);
    expect(grid.length).toBe(4);
    expect(grid[0][0]).toBe(parseNoteName('G'));
    expect(grid[1][0]).toBe(parseNoteName('C'));
    expect(grid[2][0]).toBe(parseNoteName('E'));
    expect(grid[3][0]).toBe(parseNoteName('A'));
  });

  it('grid width is numFrets + 1 (fret 0 = open string included)', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const grid = buildFretboardGrid(tuning, 24);
    grid.forEach((row) => expect(row.length).toBe(25));
  });
});

describe('findFretsForPitchClass', () => {
  it('finds every fret on a string that plays a given note', () => {
    const E = parseNoteName('E')!;
    const C = parseNoteName('C')!;
    const frets = findFretsForPitchClass(E, 24, C);
    expect(frets).toEqual([8, 20]);
  });
});
