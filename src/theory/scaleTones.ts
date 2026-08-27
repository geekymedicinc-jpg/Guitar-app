/**
 * Turns a (root, formula) pair into concrete scale tones - pitch classes with
 * their scale degree and a display name - and finds where those tones live
 * on ANY fretboard. This is the bridge between an abstract scale formula and
 * actual notes, exactly as chordTones.ts is for chords.
 *
 * Note spelling: wherever practical, a scale tone is spelled to use the same
 * letter as its degree number would suggest (so a 3rd is always some spelling
 * of the "third letter" above the root), which is what makes e.g. F# major
 * come out as F# G# A# B C# D# E# instead of F# G# A# B C# D# F. This is a
 * generic algorithm driven entirely by the root's own spelling and each
 * degree's numeral - nothing here is specific to any one key or scale.
 */
import type { PitchClass, ScaleFormula, ScaleTone, Tuning } from './types';
import { mod12, pitchClassToName } from './notes';
import { noteAtFret } from './fretboard';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_LETTER_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11];

/** Parse a plain letter-name spelling like "F#" or "Bb" into a letter index
 *  (0=C..6=B) plus an accidental count (+1 = one sharp, -2 = double flat).
 *  Returns null for anything that isn't a simple letter+accidentals name. */
function parseLetterSpelling(name: string): { letterIndex: number; accidental: number } | null {
  const match = /^([A-G])([#b]*)$/.exec(name);
  if (!match) return null;
  const letterIndex = LETTERS.indexOf(match[1]);
  let accidental = 0;
  for (const ch of match[2]) accidental += ch === '#' ? 1 : -1;
  return { letterIndex, accidental };
}

/**
 * Spell a single scale tone's pitch class as a letter name, using the same
 * letter that `degree` numerically implies relative to the root's own
 * letter (e.g. a "3" is always two letters above the root's letter). Falls
 * back to the generic sharp/flat-preferred spelling if the result would need
 * more than a double sharp/flat (shouldn't happen for any of the built-in
 * scales, but keeps this safe for arbitrary future formulas).
 */
function spellDegree(
  rootSpelling: { letterIndex: number; accidental: number } | null,
  degree: string,
  pitchClass: PitchClass,
): string {
  if (!rootSpelling) return pitchClassToName(pitchClass);
  const numeralMatch = /(\d+)/.exec(degree);
  const numeral = numeralMatch ? parseInt(numeralMatch[1], 10) : NaN;
  if (!(numeral >= 1 && numeral <= 7)) return pitchClassToName(pitchClass);

  const letterIndex = (rootSpelling.letterIndex + (numeral - 1)) % 7;
  const naturalPc = NATURAL_LETTER_PITCH_CLASSES[letterIndex];
  let diff = mod12(pitchClass - naturalPc);
  if (diff > 6) diff -= 12;
  if (Math.abs(diff) > 2) return pitchClassToName(pitchClass); // unreasonable double-accidental - bail out

  const accidental = diff === 0 ? '' : diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff);
  return `${LETTERS[letterIndex]}${accidental}`;
}

/**
 * Compute the scale tones for a root + formula: every note of the scale,
 * ascending from the root, with its degree label and a key-respecting
 * display name.
 */
export function getScaleTones(root: PitchClass, formula: ScaleFormula): ScaleTone[] {
  const rootSpelling = parseLetterSpelling(pitchClassToName(root));
  return formula.intervals.map((interval, i) => {
    const pitchClass = mod12(root + interval);
    const degree = formula.degrees[i];
    return {
      pitchClass,
      degree,
      name: spellDegree(rootSpelling, degree, pitchClass),
      isRoot: interval === 0,
      isCharacteristic: formula.characteristicInterval !== undefined && interval === formula.characteristicInterval,
    };
  });
}

/** Just the set of pitch classes in a scale - handy for quick membership checks. */
export function getScalePitchClasses(root: PitchClass, formula: ScaleFormula): Set<PitchClass> {
  return new Set(getScaleTones(root, formula).map((t) => t.pitchClass));
}

/** Human-readable scale label, e.g. "G" + Minor Blues -> "G Minor Blues". */
export function scaleLabel(root: PitchClass, formula: ScaleFormula): string {
  return `${pitchClassToName(root)} ${formula.name}`;
}

/** One scale tone located at a specific fretboard position. */
export interface ScaleFretNote extends ScaleTone {
  stringIndex: number;
  fret: number;
}

/**
 * Find every occurrence of a scale's notes across an ENTIRE fretboard, for
 * any tuning/fret count/string count - calculated purely from open-string
 * pitches + fret math + the scale formula, never from a stored diagram.
 */
export function findScaleNotesOnFretboard(
  tuning: Tuning,
  numFrets: number,
  root: PitchClass,
  formula: ScaleFormula,
  fretRange?: { start: number; end: number },
): ScaleFretNote[] {
  const toneByPc = new Map(getScaleTones(root, formula).map((t) => [t.pitchClass, t]));
  const start = fretRange?.start ?? 0;
  const end = fretRange?.end ?? numFrets;
  const notes: ScaleFretNote[] = [];
  tuning.forEach((openPc, stringIndex) => {
    for (let fret = Math.max(0, start); fret <= Math.min(numFrets, end); fret++) {
      const tone = toneByPc.get(noteAtFret(openPc, fret));
      if (tone) notes.push({ ...tone, stringIndex, fret });
    }
  });
  return notes;
}
