/**
 * Scale math for the diatonic system - just enough to support Roman-numeral
 * progressions (major and natural-minor keys). Pure pitch-class arithmetic,
 * same as the rest of theory/ - no instrument knowledge.
 */
import type { Key, KeyMode, PitchClass } from './types';
import { mod12 } from './notes';

export type { Key, KeyMode };

/** Semitone offsets of each scale degree (1st..7th) from the tonic. */
export const MAJOR_SCALE_STEPS = [0, 2, 4, 5, 7, 9, 11];
/** Natural minor (Aeolian). Progressions commonly borrow the major/dominant
 *  7th chord on the 5th degree (harmonic-minor "V") - that's handled at the
 *  Roman-numeral level (see romanNumerals.ts), not baked into this scale. */
export const NATURAL_MINOR_SCALE_STEPS = [0, 2, 3, 5, 7, 8, 10];

export function scaleSteps(mode: KeyMode): number[] {
  return mode === 'major' ? MAJOR_SCALE_STEPS : NATURAL_MINOR_SCALE_STEPS;
}

/**
 * Pitch class of a given scale degree (1-7) in a key, plus an optional
 * chromatic shift in semitones (e.g. -1 for a flattened/borrowed degree
 * like bVII, +1 for a raised degree).
 */
export function scaleDegreePitchClass(key: Key, degree: number, accidentalSemitones = 0): PitchClass {
  const steps = scaleSteps(key.mode);
  const idx = ((degree - 1) % 7 + 7) % 7;
  return mod12(key.tonic + steps[idx] + accidentalSemitones);
}

export function keyLabel(key: Key, noteName: (pc: PitchClass) => string): string {
  return `${noteName(key.tonic)} ${key.mode === 'major' ? 'Major' : 'Minor'}`;
}
