/**
 * Pitch-class utilities: parsing note names, naming pitch classes, and
 * handling enharmonic spelling (C#/Db etc). Everything here is pure math -
 * no instrument or fretboard knowledge at all.
 */
import type { PitchClass } from './types';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** For each pitch class, the conventionally-preferred spelling (matches common
 *  usage / circle-of-fifths convention: "flat" keys spell their notes with flats). */
const PREFERRED_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export const PITCH_CLASS_COUNT = 12;

/** Wrap any integer into the 0-11 pitch-class range. */
export function mod12(n: number): PitchClass {
  return ((n % 12) + 12) % 12;
}

/**
 * Parse a note name like "C", "c#", "Db", "F##"(rare) into a pitch class 0-11.
 * Accepts '#'/'♯' for sharp and 'b'/'♭' for flat, any number of accidentals.
 * Returns null if the string isn't a recognisable note name.
 */
export function parseNoteName(input: string): PitchClass | null {
  if (!input) return null;
  const trimmed = input.trim();
  const match = /^([A-Ga-g])([#♯b♭]*)$/.exec(trimmed);
  if (!match) return null;
  const letter = match[1].toUpperCase();
  const accidentals = match[2];

  const letterBase: Record<string, number> = {
    C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11,
  };
  let pc = letterBase[letter];
  for (const ch of accidentals) {
    if (ch === '#' || ch === '♯') pc += 1;
    else if (ch === 'b' || ch === '♭') pc -= 1;
  }
  return mod12(pc);
}

export type AccidentalPreference = 'sharp' | 'flat' | 'auto';

/** Turn a pitch class back into a display name. */
export function pitchClassToName(pc: PitchClass, preference: AccidentalPreference = 'auto'): string {
  const p = mod12(pc);
  if (preference === 'sharp') return SHARP_NAMES[p];
  if (preference === 'flat') return FLAT_NAMES[p];
  return PREFERRED_NAMES[p];
}

/** Both common spellings of a pitch class, e.g. { sharp: "C#", flat: "Db" }. Equal when unambiguous (e.g. C, D, E). */
export function enharmonicSpellings(pc: PitchClass): { sharp: string; flat: string } {
  const p = mod12(pc);
  return { sharp: SHARP_NAMES[p], flat: FLAT_NAMES[p] };
}

/** True if two note names refer to the same pitch class (e.g. "C#" and "Db"). */
export function isEnharmonicallyEqual(a: string, b: string): boolean {
  const pa = parseNoteName(a);
  const pb = parseNoteName(b);
  return pa !== null && pb !== null && pa === pb;
}
