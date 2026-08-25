/**
 * Core shared types for the music-theory engine.
 *
 * IMPORTANT ARCHITECTURE NOTE:
 * Nothing in this folder knows about "guitar", "6 strings", or any specific
 * instrument. Everything is expressed generically in terms of:
 *   - pitch classes (0-11, the 12 notes of the chromatic scale)
 *   - a tuning (an ordered list of open-string pitch classes)
 *   - a fret count
 * Instrument presets (guitar, bass, ukulele, etc.) live in src/instruments
 * and are just convenient starting values for these generic inputs.
 */

/** A pitch class is one of the 12 notes of the chromatic scale, 0 = C, 1 = C#/Db, ... 11 = B */
export type PitchClass = number;

/** A musical key: a tonic pitch class plus major/minor mode. Used by the
 *  Roman-numeral progression system. */
export type KeyMode = 'major' | 'minor';
export interface Key {
  tonic: PitchClass;
  mode: KeyMode;
}

/** How a single string is currently played. */
export type StringSelection =
  | { type: 'muted' }
  | { type: 'open' }
  | { type: 'fretted'; fret: number };

/** A tuning is simply the open-string pitch class for every string, ordered from
 *  the lowest-pitched string (index 0) to the highest-pitched string (last index). */
export type Tuning = PitchClass[];

/** One note found on the fretboard, plus where it lives. */
export interface FretboardNote {
  stringIndex: number;
  fret: number;
  pitchClass: PitchClass;
}

/** Describes the harmonic function of a chord tone relative to the chord's root. */
export type ChordDegree =
  | '1' | 'b2' | '2' | 'b3' | '3' | '4' | 'b5' | '5' | '#5'
  | '6' | 'bb7' | 'b7' | '7' | 'b9' | '9' | '#9' | '11' | '#11' | 'b13' | '13';

/** A chord formula, defined purely by intervals (in semitones from the root).
 *  Intervals are NOT reduced mod 12 - e.g. a 9th is stored as 14, not 2 - so we can
 *  tell the difference between "2" and "9" when labelling degrees, even though they
 *  are the same pitch class. */
export interface ChordFormula {
  id: string;
  name: string;
  /** Symbol appended directly after the root note name, e.g. "m7", "sus4", "maj7" */
  symbol: string;
  /** Semitone offsets from the root, always includes 0 (the root itself). */
  intervals: number[];
  /** Degree label for each entry in `intervals`, same order/length. */
  degrees: ChordDegree[];
  /** Rough "how common/simple is this chord" weight, lower = more common.
   *  Used only to rank ambiguous chord-identification results. */
  commonness: number;
}

/** One resolved tone of a chord: a concrete pitch class plus its harmonic role. */
export interface ChordTone {
  pitchClass: PitchClass;
  degree: ChordDegree;
  /** True for the root/3rd/5th/7th - the "core" tones. False for 9/11/13 extensions. */
  isCore: boolean;
}

/** One candidate way to play a chord across the strings. */
export interface Voicing {
  /** Per string, in the same order as the tuning (index 0 = lowest string). */
  strings: VoicedString[];
  /** Lowest fretted fret used (ignoring open strings), or null if none fretted. */
  minFret: number | null;
  /** Highest fretted fret used (ignoring open strings), or null if none fretted. */
  maxFret: number | null;
  /** maxFret - minFret, or 0 if 0/1 fretted notes. */
  fretSpan: number;
  /** How many distinct required chord tones (by degree) this voicing sounds. */
  distinctDegreesCovered: number;
  /** Total number of required chord tones in the formula (core tones only). */
  totalRequiredDegrees: number;
  /** True if the lowest-sounding played string's pitch class equals the chord root. */
  rootInBass: boolean;
  /** True if at least one string is played open. */
  hasOpenString: boolean;
  /** Number of strings actually played (not muted). */
  stringsPlayed: number;
  /** Pitch class of the lowest-sounding played string (the "bass note" of this voicing). */
  bassPitchClass: PitchClass | null;
  /** Rough, instrument-relative absolute pitch of the bass note (higher = higher pitch).
   *  Not a real MIDI number - see buildStringPitchOffsets() for how/why it's approximated. */
  approxBassPitch: number | null;
  /** Lowest fretted position, or 0 if the voicing uses only open/muted strings. */
  position: number;
  /** A rough ranking score, higher is "better"/more useful. Used for default sort. */
  score: number;
}

export interface VoicedString {
  stringIndex: number;
  selection: StringSelection;
  pitchClass: PitchClass | null;
  degree: ChordDegree | null;
}

/** One candidate interpretation of a set of notes picked on the fretboard. */
export interface ChordMatch {
  rootPitchClass: PitchClass;
  formula: ChordFormula;
  /** Chord name, e.g. "C", "Am7", "G7/B" */
  name: string;
  /** True if the bass (lowest-sounding played) note is not the root - shown as a slash chord. */
  isInversion: boolean;
  bassPitchClass: PitchClass;
  /** How many chord tones from the formula were NOT played (omitted notes, e.g. missing 5th). */
  missingCount: number;
  /** Ranking score, higher = more likely to be "the" intended chord. */
  score: number;
}
