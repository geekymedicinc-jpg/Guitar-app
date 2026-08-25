/**
 * Turns a (root, formula) pair into concrete chord tones - pitch classes with
 * their harmonic degree (root/3rd/5th/7th/9th...). This is the bridge between
 * the abstract chord formula and actual notes.
 */
import type { ChordDegree, ChordFormula, ChordTone, PitchClass } from './types';
import { mod12 } from './notes';

/** Degrees beyond the octave (9/11/13, incl. altered) count as "extensions", not core tones. */
const EXTENSION_DEGREES = new Set<ChordDegree>(['b9', '9', '#9', '11', '#11', 'b13', '13']);

export function isCoreDegree(degree: ChordDegree): boolean {
  return !EXTENSION_DEGREES.has(degree);
}

/**
 * Compute the chord tones for a root + formula. Pitch classes are de-duplicated
 * (e.g. a 9th and a 2nd are the same pitch class, so only one entry is kept -
 * whichever the formula lists; formulas never mix both for the same chord).
 */
export function getChordTones(root: PitchClass, formula: ChordFormula): ChordTone[] {
  const seen = new Set<PitchClass>();
  const tones: ChordTone[] = [];
  formula.intervals.forEach((interval, i) => {
    const pc = mod12(root + interval);
    if (seen.has(pc)) return;
    seen.add(pc);
    const degree = formula.degrees[i];
    tones.push({ pitchClass: pc, degree, isCore: isCoreDegree(degree) });
  });
  return tones;
}

/** Just the set of pitch classes for a chord (no degree info) - handy for quick membership checks. */
export function getChordPitchClasses(root: PitchClass, formula: ChordFormula): Set<PitchClass> {
  return new Set(getChordTones(root, formula).map((t) => t.pitchClass));
}

/** Human-readable chord name, e.g. "C" + major -> "C", "A" + minor7 -> "Am7". */
export function chordName(rootName: string, formula: ChordFormula): string {
  return `${rootName}${formula.symbol}`;
}
