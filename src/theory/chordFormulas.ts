/**
 * Chord formulas, defined as intervals (in semitones from the root) - NOT as
 * stored diagrams. Adding a new chord type is just adding one entry here;
 * every other part of the app (fretboard highlighting, voicing search, chord
 * identification) automatically understands it.
 */
import type { ChordFormula } from './types';

export const CHORD_FORMULAS: ChordFormula[] = [
  { id: 'major', name: 'Major', symbol: '', intervals: [0, 4, 7], degrees: ['1', '3', '5'], commonness: 0 },
  { id: 'minor', name: 'Minor', symbol: 'm', intervals: [0, 3, 7], degrees: ['1', 'b3', '5'], commonness: 0 },
  { id: 'diminished', name: 'Diminished', symbol: 'dim', intervals: [0, 3, 6], degrees: ['1', 'b3', 'b5'], commonness: 3 },
  { id: 'augmented', name: 'Augmented', symbol: 'aug', intervals: [0, 4, 8], degrees: ['1', '3', '#5'], commonness: 4 },
  { id: 'sus2', name: 'Suspended 2nd', symbol: 'sus2', intervals: [0, 2, 7], degrees: ['1', '2', '5'], commonness: 3 },
  { id: 'sus4', name: 'Suspended 4th', symbol: 'sus4', intervals: [0, 5, 7], degrees: ['1', '4', '5'], commonness: 2 },
  { id: 'major7', name: 'Major 7th', symbol: 'maj7', intervals: [0, 4, 7, 11], degrees: ['1', '3', '5', '7'], commonness: 1 },
  { id: 'minor7', name: 'Minor 7th', symbol: 'm7', intervals: [0, 3, 7, 10], degrees: ['1', 'b3', '5', 'b7'], commonness: 1 },
  { id: 'dominant7', name: 'Dominant 7th', symbol: '7', intervals: [0, 4, 7, 10], degrees: ['1', '3', '5', 'b7'], commonness: 1 },
  { id: 'diminished7', name: 'Diminished 7th', symbol: 'dim7', intervals: [0, 3, 6, 9], degrees: ['1', 'b3', 'b5', 'bb7'], commonness: 4 },
  { id: 'half-diminished7', name: 'Half-diminished 7th (m7b5)', symbol: 'm7b5', intervals: [0, 3, 6, 10], degrees: ['1', 'b3', 'b5', 'b7'], commonness: 4 },
  { id: 'major6', name: 'Major 6th', symbol: '6', intervals: [0, 4, 7, 9], degrees: ['1', '3', '5', '6'], commonness: 2 },
  { id: 'minor6', name: 'Minor 6th', symbol: 'm6', intervals: [0, 3, 7, 9], degrees: ['1', 'b3', '5', '6'], commonness: 3 },
  { id: 'add9', name: 'Add 9', symbol: 'add9', intervals: [0, 4, 7, 14], degrees: ['1', '3', '5', '9'], commonness: 3 },
  { id: 'minor-add9', name: 'Minor Add 9', symbol: 'm(add9)', intervals: [0, 3, 7, 14], degrees: ['1', 'b3', '5', '9'], commonness: 4 },
  { id: 'dominant9', name: '9th', symbol: '9', intervals: [0, 4, 7, 10, 14], degrees: ['1', '3', '5', 'b7', '9'], commonness: 2 },
  { id: 'major9', name: 'Major 9th', symbol: 'maj9', intervals: [0, 4, 7, 11, 14], degrees: ['1', '3', '5', '7', '9'], commonness: 3 },
  { id: 'minor9', name: 'Minor 9th', symbol: 'm9', intervals: [0, 3, 7, 10, 14], degrees: ['1', 'b3', '5', 'b7', '9'], commonness: 3 },
  { id: 'dominant11', name: '11th', symbol: '11', intervals: [0, 4, 7, 10, 14, 17], degrees: ['1', '3', '5', 'b7', '9', '11'], commonness: 4 },
  { id: 'dominant13', name: '13th', symbol: '13', intervals: [0, 4, 7, 10, 14, 17, 21], degrees: ['1', '3', '5', 'b7', '9', '11', '13'], commonness: 5 },
];

export function getFormulaById(id: string): ChordFormula | undefined {
  return CHORD_FORMULAS.find((f) => f.id === id);
}
