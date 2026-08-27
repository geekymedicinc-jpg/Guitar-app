/**
 * UI-only helper: maps a scale tone to a visual category so the fretboard
 * can colour-code root vs. other scale tones consistently. Presentation
 * logic only (mirrors components/degreeStyle.ts for chords) - the actual
 * music theory lives in theory/scaleTones.ts.
 *
 * Kept deliberately simple: the spec calls for the visual hierarchy to
 * primarily distinguish Root vs. Other scale tones, with characteristic
 * notes (e.g. the #4 in Lydian) only subtly identified.
 */
import type { ScaleTone } from '../../theory/types';

export type ScaleCellCategory = 'scale-root' | 'scale-tone' | 'scale-characteristic';

export function scaleCellCategory(tone: Pick<ScaleTone, 'isRoot' | 'isCharacteristic'>): ScaleCellCategory {
  if (tone.isRoot) return 'scale-root';
  if (tone.isCharacteristic) return 'scale-characteristic';
  return 'scale-tone';
}
