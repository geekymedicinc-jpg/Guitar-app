/**
 * Roman numeral <-> chord conversion.
 *
 * A Roman numeral token like "V7", "bVII", "vii°", "ii7" encodes THREE
 * independent pieces of information, which we resolve separately:
 *   1. Which scale degree (1-7) - from the numeral letters (I..VII)
 *   2. A chromatic shift - from a leading b/# (borrowed/chromatic chords)
 *   3. The chord's quality/formula - from the numeral's case plus any suffix
 *
 * NOTE ON CONVENTION: in a minor key, "V" (uppercase) is conventionally
 * understood as the MAJOR dominant chord (borrowed from harmonic minor -
 * this is extremely common in real progressions, e.g. i-iv-V), while "v"
 * (lowercase) is the plain minor triad built on the natural-minor 5th
 * degree. We follow that convention: the numeral's letter CASE always
 * decides major-family vs minor-family quality, independent of the scale
 * the root came from. This is the standard convention in most chord/theory
 * references, but it is a convention, not the only one in use - worth
 * knowing if a progression's chords look different than expected.
 */
import type { ChordFormula, Key, PitchClass } from './types';
import { getFormulaById } from './chordFormulas';
import { scaleDegreePitchClass } from './scales';
import { pitchClassToName, mod12 } from './notes';

const DEGREE_BY_NUMERAL: Record<string, number> = {
  I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7,
};

/** suffix (lowercased, no spaces) -> explicit formula id, OR a function of case for case-dependent suffixes. */
const CASE_INDEPENDENT_SUFFIX: Record<string, string> = {
  'maj7': 'major7', 'δ': 'major7',
  'm7': 'minor7',
  'dim': 'diminished', '°': 'diminished', 'o': 'diminished',
  'dim7': 'diminished7', '°7': 'diminished7', 'o7': 'diminished7',
  'm7b5': 'half-diminished7', 'ø': 'half-diminished7', 'ø7': 'half-diminished7', 'ø7flat5': 'half-diminished7',
  'aug': 'augmented', '+': 'augmented',
  'sus2': 'sus2',
  'sus4': 'sus4',
  'maj9': 'major9',
  'add9': 'add9',
  '11': 'dominant11',
  '13': 'dominant13',
};
/** suffix that means "seventh, quality decided by case" */
const CASE_DEPENDENT_SUFFIX: Record<string, { upper: string; lower: string }> = {
  '7': { upper: 'dominant7', lower: 'minor7' },
  '6': { upper: 'major6', lower: 'minor6' },
  '9': { upper: 'dominant9', lower: 'minor9' },
};

export interface ParsedRomanNumeral {
  degree: number; // 1-7
  accidentalSemitones: number;
  formula: ChordFormula;
  /** Normalized display text, e.g. "bVII", "V7", "vii°" */
  display: string;
}

/**
 * Parse a Roman-numeral chord token. Returns null if the token isn't a
 * recognisable Roman numeral (used by the custom progression builder to
 * validate user input).
 */
export function parseRomanNumeral(token: string): ParsedRomanNumeral | null {
  const trimmed = token.trim();
  const match = /^([#b♯♭]*)([IiVv]+)(.*)$/.exec(trimmed);
  if (!match) return null;
  const [, accidentalStr, numeralStr, suffixRaw] = match;

  const upperNumeral = numeralStr.toUpperCase();
  const degree = DEGREE_BY_NUMERAL[upperNumeral];
  if (!degree) return null;
  const isUpperCase = numeralStr[0] === numeralStr[0].toUpperCase() && /[A-Z]/.test(numeralStr[0]);

  let accidentalSemitones = 0;
  for (const ch of accidentalStr) {
    if (ch === '#' || ch === '♯') accidentalSemitones += 1;
    else if (ch === 'b' || ch === '♭') accidentalSemitones -= 1;
  }

  const suffix = suffixRaw.trim().toLowerCase();
  let formulaId: string;
  if (suffix === '') {
    formulaId = isUpperCase ? 'major' : 'minor';
  } else if (suffix in CASE_INDEPENDENT_SUFFIX) {
    formulaId = CASE_INDEPENDENT_SUFFIX[suffix];
  } else if (suffix in CASE_DEPENDENT_SUFFIX) {
    formulaId = isUpperCase ? CASE_DEPENDENT_SUFFIX[suffix].upper : CASE_DEPENDENT_SUFFIX[suffix].lower;
  } else {
    return null; // unrecognised suffix
  }

  const formula = getFormulaById(formulaId);
  if (!formula) return null;

  const accidentalSymbol = accidentalSemitones < 0 ? 'b'.repeat(-accidentalSemitones) : '#'.repeat(accidentalSemitones);
  const display = `${accidentalSymbol}${numeralStr}${suffixRaw.trim()}`;

  return { degree, accidentalSemitones, formula, display };
}

/** Resolve a Roman-numeral token to a concrete chord in a given key. */
export function romanNumeralToChord(key: Key, token: string): { root: PitchClass; formula: ChordFormula; display: string } | null {
  const parsed = parseRomanNumeral(token);
  if (!parsed) return null;
  const root = scaleDegreePitchClass(key, parsed.degree, parsed.accidentalSemitones);
  return { root, formula: parsed.formula, display: parsed.display };
}

// --- Reverse direction: given a chord, describe it relative to a key -------

const MAJOR_FAMILY = new Set([
  'major', 'major7', 'dominant7', 'major6', 'add9', 'dominant9', 'major9',
  'dominant11', 'dominant13', 'sus2', 'sus4', 'augmented',
]);
const SUFFIX_BY_FORMULA: Record<string, string> = {
  major: '', minor: '',
  major7: 'maj7', minor7: '7', dominant7: '7',
  diminished: '°', augmented: '+',
  sus2: 'sus2', sus4: 'sus4',
  diminished7: '°7', 'half-diminished7': 'ø7',
  major6: '6', minor6: '6',
  add9: 'add9', 'minor-add9': 'add9',
  dominant9: '9', major9: 'maj9', minor9: '9',
  dominant11: '11', dominant13: '13',
};

/**
 * Describe a chord's relationship to a key as a Roman numeral, e.g.
 * chordToRomanNumeral({tonic: C, mode: major}, D, minor7) -> "ii7".
 * Picks the closest scale degree (natural first, then a single accidental).
 * Returns null only if the chord's formula has no Roman-numeral suffix
 * mapping yet (all 20 built-in formulas do).
 */
export function chordToRomanNumeral(key: Key, root: PitchClass, formula: ChordFormula): string | null {
  const suffix = SUFFIX_BY_FORMULA[formula.id];
  if (suffix === undefined) return null;

  // Find every (degree, accidental) that lands on this pitch class, then pick
  // the smallest accidental by magnitude - and on a tie (e.g. a borrowed
  // chord a whole step below the tonic could be spelled "bVII" or the
  // enharmonically identical "#VI"), prefer the flat spelling: that's the
  // conventional way borrowed/chromatic chords are named (bIII, bVI, bVII).
  let best: { degree: number; accidental: number } | null = null;
  for (let degree = 1; degree <= 7; degree++) {
    for (const accidental of [0, -1, 1, -2, 2]) {
      if (mod12(scaleDegreePitchClass(key, degree, accidental)) === mod12(root)) {
        const isBetter = best === null
          || Math.abs(accidental) < Math.abs(best.accidental)
          || (Math.abs(accidental) === Math.abs(best.accidental) && accidental < best.accidental);
        if (isBetter) best = { degree, accidental };
      }
    }
  }
  if (!best) return null;

  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const isUpper = MAJOR_FAMILY.has(formula.id);
  const numeralText = isUpper ? numerals[best.degree - 1] : numerals[best.degree - 1].toLowerCase();
  const accidentalSymbol = best.accidental < 0 ? 'b'.repeat(-best.accidental) : best.accidental > 0 ? '#'.repeat(best.accidental) : '';
  return `${accidentalSymbol}${numeralText}${suffix}`;
}

export function romanChordLabel(key: Key, token: string): string {
  const resolved = romanNumeralToChord(key, token);
  if (!resolved) return token;
  return `${pitchClassToName(resolved.root)}${resolved.formula.symbol}`;
}
