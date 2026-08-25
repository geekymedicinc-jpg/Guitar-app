/**
 * The chord-progression library. Progressions are stored as Roman-numeral
 * sequences (see romanNumerals.ts) - never as absolute chord names, and
 * never as instrument-specific shapes. Resolving a progression to real
 * chords for a given key happens in resolveProgression() below; turning
 * those chords into playable voicings for a given instrument happens in
 * voiceLeading.ts. This file only knows about "what chords, in what order".
 */
import type { Key } from './types';
import { romanNumeralToChord } from './romanNumerals';
import { pitchClassToName } from './notes';

export type ProgressionCategory =
  | 'Popular' | 'Pop' | 'Rock' | 'Blues' | 'Folk' | 'Country' | 'Jazz'
  | 'Soul / R&B' | 'Singer-songwriter' | 'Ballad' | 'Minor-key'
  | 'Three-chord' | 'Four-chord' | 'Cadences' | 'Modal / Borrowed';

export interface ProgressionDefinition {
  id: string;
  /** Beginner-friendly label - shown ABOVE the Roman numerals, never required reading. */
  name: string;
  /** Roman-numeral tokens in order, e.g. ["I","vi","V","IV"] */
  chords: string[];
  categories: ProgressionCategory[];
  description?: string;
}

export const PROGRESSION_CATEGORIES: ProgressionCategory[] = [
  'Popular', 'Pop', 'Rock', 'Blues', 'Folk', 'Country', 'Jazz',
  'Soul / R&B', 'Singer-songwriter', 'Ballad', 'Minor-key',
  'Three-chord', 'Four-chord', 'Cadences', 'Modal / Borrowed',
];

export const PROGRESSION_LIBRARY: ProgressionDefinition[] = [
  { id: 'I-IV-V', name: 'Three-chord classic', chords: ['I', 'IV', 'V'], categories: ['Popular', 'Rock', 'Blues', 'Folk', 'Country', 'Three-chord'] },
  { id: 'I-V-vi-IV', name: 'Classic four-chord progression', chords: ['I', 'V', 'vi', 'IV'], categories: ['Popular', 'Pop', 'Four-chord'] },
  { id: 'I-vi-IV-V', name: "'50s progression", chords: ['I', 'vi', 'IV', 'V'], categories: ['Popular', 'Pop', 'Soul / R&B', 'Ballad', 'Four-chord'] },
  { id: 'I-vi-V-IV', name: "'50s progression (variant)", chords: ['I', 'vi', 'V', 'IV'], categories: ['Pop', 'Four-chord'] },
  { id: 'ii-V-I', name: 'Jazz cadence (two-five-one)', chords: ['ii', 'V', 'I'], categories: ['Jazz', 'Cadences'] },
  { id: 'ii7-V7-Imaj7', name: 'Jazz two-five-one (with sevenths)', chords: ['ii7', 'V7', 'Imaj7'], categories: ['Jazz', 'Cadences'] },
  { id: 'I-IV-vi-V', name: 'Four-chord (IV before vi)', chords: ['I', 'IV', 'vi', 'V'], categories: ['Pop', 'Four-chord'] },
  { id: 'vi-IV-I-V', name: 'Sensitive songwriter progression', chords: ['vi', 'IV', 'I', 'V'], categories: ['Pop', 'Singer-songwriter', 'Four-chord'] },
  { id: 'I-V-IV', name: 'Simple three-chord (V before IV)', chords: ['I', 'V', 'IV'], categories: ['Rock', 'Folk', 'Three-chord'] },
  { id: 'I-iii-IV-V', name: 'Rising three-to-four', chords: ['I', 'iii', 'IV', 'V'], categories: ['Pop', 'Four-chord'] },
  { id: 'I-IV-I-V', name: 'Simple vamp', chords: ['I', 'IV', 'I', 'V'], categories: ['Blues', 'Folk', 'Three-chord'] },
  { id: 'I-bVII-IV-I', name: 'Mixolydian vamp (borrowed bVII)', chords: ['I', 'bVII', 'IV', 'I'], categories: ['Rock', 'Modal / Borrowed'] },
  { id: 'I7-IV7-V7', name: 'Blues turnaround (dominant sevenths)', chords: ['I7', 'IV7', 'V7'], categories: ['Blues', 'Three-chord'] },
  { id: 'i-iv-v', name: 'Minor-key three-chord', chords: ['i', 'iv', 'v'], categories: ['Minor-key', 'Rock', 'Folk'] },
  { id: 'i-iv-V', name: 'Minor-key with major dominant', chords: ['i', 'iv', 'V'], categories: ['Minor-key', 'Ballad', 'Cadences'] },
  { id: 'i-VI-III-VII', name: 'Minor-key rock progression', chords: ['i', 'VI', 'III', 'VII'], categories: ['Minor-key', 'Rock', 'Pop'] },
  { id: 'i-VII-VI-V', name: 'Minor-key descending progression', chords: ['i', 'VII', 'VI', 'V'], categories: ['Minor-key', 'Ballad'] },
  { id: 'I-vi-ii-V', name: 'Jazz standard turnaround', chords: ['I', 'vi', 'ii', 'V'], categories: ['Jazz', 'Cadences', 'Four-chord'] },
  { id: 'I-IV-V-IV', name: 'Rock vamp', chords: ['I', 'IV', 'V', 'IV'], categories: ['Rock', 'Folk'] },
  { id: 'vi-V-IV-V', name: 'Minor-start ballad progression', chords: ['vi', 'V', 'IV', 'V'], categories: ['Pop', 'Ballad'] },
  { id: 'I-V-vi-iii-IV-I-IV-V', name: 'Canon-style progression', chords: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'], categories: ['Popular', 'Ballad', 'Singer-songwriter'] },
  { id: 'I-VI7-ii7-V7', name: 'Secondary-dominant turnaround', chords: ['I', 'VI7', 'ii7', 'V7'], categories: ['Jazz', 'Modal / Borrowed'], description: 'VI7 is a "secondary dominant" - a chromatic chord borrowed to lead more strongly into ii7.' },
];

export interface ResolvedProgressionChord {
  roman: string;
  root: number;
  formulaId: string;
  formulaName: string;
  symbol: string;
  name: string; // e.g. "Am7"
}

/** Turn a Roman-numeral progression into concrete chords for a key. Invalid
 *  tokens are skipped (shouldn't happen for library entries; can happen
 *  while a user is still typing in the custom builder). */
export function resolveProgression(key: Key, romanTokens: string[]): ResolvedProgressionChord[] {
  const resolved: ResolvedProgressionChord[] = [];
  for (const roman of romanTokens) {
    const chord = romanNumeralToChord(key, roman);
    if (!chord) continue;
    resolved.push({
      roman,
      root: chord.root,
      formulaId: chord.formula.id,
      formulaName: chord.formula.name,
      symbol: chord.formula.symbol,
      name: `${pitchClassToName(chord.root)}${chord.formula.symbol}`,
    });
  }
  return resolved;
}
