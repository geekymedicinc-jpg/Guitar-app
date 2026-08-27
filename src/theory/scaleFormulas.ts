/**
 * Scale formulas, defined as intervals (in semitones from the root) - NOT as
 * stored fretboard diagrams. Adding a new scale is just adding one entry
 * here; the fretboard display, position generator and scale-path finder all
 * work it out from the tuning automatically.
 *
 * Categories keep the beginner UI simple: "common" scales are offered
 * up-front, everything else sits behind "More scales" grouped by category.
 */
import type { ScaleFormula } from './types';

export const SCALE_LIBRARY: ScaleFormula[] = [
  // ---- Common ---------------------------------------------------------
  {
    id: 'major', name: 'Major (Ionian)', category: 'common', commonness: 0,
    intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'],
    description: 'The standard major-scale sound: bright and resolved.',
  },
  {
    id: 'natural-minor', name: 'Natural Minor (Aeolian)', category: 'common', commonness: 0,
    intervals: [0, 2, 3, 5, 7, 8, 10], degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
    description: 'The standard minor-scale sound.',
  },
  {
    id: 'major-pentatonic', name: 'Major Pentatonic', category: 'common', commonness: 0,
    intervals: [0, 2, 4, 7, 9], degrees: ['1', '2', '3', '5', '6'],
    description: 'Major scale with the 4th and 7th removed - no half-steps, hard to play "wrong".',
  },
  {
    id: 'minor-pentatonic', name: 'Minor Pentatonic', category: 'common', commonness: 0,
    intervals: [0, 3, 5, 7, 10], degrees: ['1', 'b3', '4', '5', 'b7'],
    description: 'Minor scale with the 2nd and 6th removed - the backbone of rock and blues soloing.',
  },
  {
    id: 'minor-blues', name: 'Minor Blues', category: 'common', commonness: 1,
    intervals: [0, 3, 5, 6, 7, 10], degrees: ['1', 'b3', '4', 'b5', '5', 'b7'],
    description: 'Minor pentatonic plus the "blue note" (b5) between the 4th and 5th.',
    characteristicInterval: 6,
  },

  // ---- Modes ------------------------------------------------------------
  {
    id: 'ionian', name: 'Ionian', category: 'modes', commonness: 2,
    intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'],
    description: 'Same notes as the major scale - the "home" mode of the major system.',
  },
  {
    id: 'dorian', name: 'Dorian', category: 'modes', commonness: 1,
    intervals: [0, 2, 3, 5, 7, 9, 10], degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'],
    description: 'Minor sound with a natural 6th.',
    characteristicInterval: 9,
  },
  {
    id: 'phrygian', name: 'Phrygian', category: 'modes', commonness: 2,
    intervals: [0, 1, 3, 5, 7, 8, 10], degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
    description: 'Minor sound with a flat 2nd - a dark, Spanish flavour.',
    characteristicInterval: 1,
  },
  {
    id: 'lydian', name: 'Lydian', category: 'modes', commonness: 2,
    intervals: [0, 2, 4, 6, 7, 9, 11], degrees: ['1', '2', '3', '#4', '5', '6', '7'],
    description: 'Major sound with a sharp 4th.',
    characteristicInterval: 6,
  },
  {
    id: 'mixolydian', name: 'Mixolydian', category: 'modes', commonness: 1,
    intervals: [0, 2, 4, 5, 7, 9, 10], degrees: ['1', '2', '3', '4', '5', '6', 'b7'],
    description: 'Major sound with a flat 7th.',
    characteristicInterval: 10,
  },
  {
    id: 'aeolian', name: 'Aeolian', category: 'modes', commonness: 2,
    intervals: [0, 2, 3, 5, 7, 8, 10], degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
    description: 'Same notes as the natural minor scale.',
  },
  {
    id: 'locrian', name: 'Locrian', category: 'modes', commonness: 3,
    intervals: [0, 1, 3, 5, 6, 8, 10], degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
    description: 'Diminished, unresolved sound with a flat 2nd and flat 5th.',
    characteristicInterval: 6,
  },

  // ---- Minor scales -------------------------------------------------------
  {
    id: 'harmonic-minor', name: 'Harmonic Minor', category: 'minor', commonness: 2,
    intervals: [0, 2, 3, 5, 7, 8, 11], degrees: ['1', '2', 'b3', '4', '5', 'b6', '7'],
    description: 'Natural minor with a raised 7th, giving it a strong pull back to the root.',
    characteristicInterval: 11,
  },
  {
    id: 'melodic-minor', name: 'Melodic Minor', category: 'minor', commonness: 2,
    intervals: [0, 2, 3, 5, 7, 9, 11], degrees: ['1', '2', 'b3', '4', '5', '6', '7'],
    description: 'Natural minor with a raised 6th and 7th (ascending/"jazz" form).',
  },

  // ---- Additional useful scales ------------------------------------------
  {
    id: 'major-blues', name: 'Major Blues', category: 'additional', commonness: 2,
    intervals: [0, 2, 3, 4, 7, 9], degrees: ['1', '2', 'b3', '3', '5', '6'],
    description: 'Major pentatonic with an added flat 3rd "blue note".',
    characteristicInterval: 3,
  },
  {
    id: 'chromatic', name: 'Chromatic', category: 'additional', commonness: 4,
    intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    degrees: ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'],
    description: 'Every semitone - useful for locating every note on the fretboard at once.',
  },
  {
    id: 'whole-tone', name: 'Whole Tone', category: 'additional', commonness: 3,
    intervals: [0, 2, 4, 6, 8, 10], degrees: ['1', '2', '3', '#4', '#5', '#6'],
    description: 'Six notes, all a whole step apart - a dreamy, ambiguous sound.',
  },
  {
    id: 'diminished', name: 'Diminished (Octatonic)', category: 'additional', commonness: 3,
    intervals: [0, 2, 3, 5, 6, 8, 9, 11], degrees: ['1', '2', 'b3', '4', 'b5', 'b6', '6', '7'],
    description: 'Eight notes alternating whole and half steps - a tense, symmetrical sound.',
  },
];

export function getScaleFormulaById(id: string): ScaleFormula | undefined {
  return SCALE_LIBRARY.find((f) => f.id === id);
}
