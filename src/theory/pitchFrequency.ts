/**
 * Absolute pitch <-> frequency conversion for audio playback, layered on
 * top of the EXISTING relative pitch-offset system the app already uses to
 * compare "which note is higher" across strings (buildStringPitchOffsets in
 * voicing.ts, used by chord voicing, the bass-note ranking, and the melody
 * fretboard mapper). That system already produces internally-consistent
 * semitone math for any tuning; it just isn't anchored to a real-world
 * octave (string 0's own pitch class stands in for "zero"). This module
 * adds that anchor - additively, without changing anything the rest of the
 * app already depends on or requiring octave data to be entered anywhere.
 */
import type { Tuning } from './types';
import { buildStringPitchOffsets } from './voicing';

export const A4_HZ = 440;
export const A4_MIDI = 69; // MIDI note number for A4 (standard: middle C = C4 = MIDI 60)

/** Standard equal-temperament MIDI-note-number -> frequency (Hz), A4 = 440Hz. */
export function midiToFrequency(midi: number): number {
  return A4_HZ * 2 ** ((midi - A4_MIDI) / 12);
}

const LETTERS_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Scientific-pitch-notation label for a MIDI note number, e.g. 67 -> "G4". */
export function midiNoteLabel(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  return `${LETTERS_SHARP[pc]}${octave}`;
}

/** A comfortable default octave (in MIDI terms) for an unspecified instrument's lowest string. */
const DEFAULT_LOWEST_STRING_MIDI_BASE = 48; // roughly C3 - a typical mid-neck register

/**
 * Resolve a real-world reference MIDI note for each open string of a
 * tuning, for audio purposes only.
 *
 * - If the instrument provides an explicit, accurate register (e.g.
 *   standard guitar's low E = MIDI 40, bass's low E = MIDI 28), use it.
 * - Otherwise infer a sensible default octave for the lowest string and
 *   extend it string-to-string using the exact same "each string is tuned
 *   to the nearest higher pitch" assumption buildStringPitchOffsets already
 *   documents for the rest of the app - so a custom/home-made instrument's
 *   tuning still gets consistent, musically sensible playback pitches with
 *   zero required configuration.
 */
export function resolveReferenceOpenMidi(tuning: Tuning, explicitReferenceOpenMidi?: number[]): number[] {
  if (explicitReferenceOpenMidi && explicitReferenceOpenMidi.length === tuning.length) {
    return explicitReferenceOpenMidi;
  }
  // buildStringPitchOffsets anchors offset[0] to the pitch class itself (0-11),
  // so adding a flat, 12-aligned base both lands the lowest string in a
  // comfortable octave AND preserves every string's correct pitch class.
  const offsets = buildStringPitchOffsets(tuning);
  return offsets.map((o) => o + DEFAULT_LOWEST_STRING_MIDI_BASE);
}

/** Real MIDI note number sounded at a specific fretted position. */
export function midiForPosition(referenceOpenMidi: number[], stringIndex: number, fret: number): number {
  return referenceOpenMidi[stringIndex] + fret;
}

/** Real frequency (Hz) sounded at a specific fretted position. */
export function frequencyForPosition(referenceOpenMidi: number[], stringIndex: number, fret: number): number {
  return midiToFrequency(midiForPosition(referenceOpenMidi, stringIndex, fret));
}
