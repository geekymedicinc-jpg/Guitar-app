import { describe, it, expect } from 'vitest';
import {
  A4_HZ, A4_MIDI, midiToFrequency, midiNoteLabel, resolveReferenceOpenMidi, midiForPosition, frequencyForPosition,
} from '../pitchFrequency';
import { parseNoteName } from '../notes';
import { tuningToPitchClasses } from '../../instruments/presets';

describe('midiToFrequency', () => {
  it('A4 = 440 Hz', () => {
    expect(midiToFrequency(A4_MIDI)).toBeCloseTo(440, 5);
    expect(A4_HZ).toBe(440);
  });

  it('one octave up doubles the frequency', () => {
    expect(midiToFrequency(A4_MIDI + 12)).toBeCloseTo(880, 5);
    expect(midiToFrequency(A4_MIDI - 12)).toBeCloseTo(220, 5);
  });

  it('two octaves up quadruples the frequency', () => {
    expect(midiToFrequency(A4_MIDI + 24)).toBeCloseTo(1760, 5);
  });

  it('a semitone step matches the equal-temperament ratio (2^(1/12))', () => {
    const ratio = midiToFrequency(A4_MIDI + 1) / midiToFrequency(A4_MIDI);
    expect(ratio).toBeCloseTo(2 ** (1 / 12), 6);
  });

  it('middle C (MIDI 60) is approximately 261.63 Hz', () => {
    expect(midiToFrequency(60)).toBeCloseTo(261.63, 1);
  });
});

describe('midiNoteLabel', () => {
  it('labels well-known notes correctly (middle C = C4, A4 = 440Hz reference)', () => {
    expect(midiNoteLabel(60)).toBe('C4');
    expect(midiNoteLabel(69)).toBe('A4');
    expect(midiNoteLabel(48)).toBe('C3');
    expect(midiNoteLabel(40)).toBe('E2'); // standard guitar low E
  });

  it('produces distinct labels for different octaves of the same pitch class', () => {
    expect(midiNoteLabel(48)).not.toBe(midiNoteLabel(60));
    expect(midiNoteLabel(60)).not.toBe(midiNoteLabel(72));
  });
});

describe('resolveReferenceOpenMidi', () => {
  it('uses an explicit reference when provided and it matches the string count', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const explicit = [40, 45, 50, 55, 59, 64];
    expect(resolveReferenceOpenMidi(tuning, explicit)).toEqual(explicit);
  });

  it('falls back to an inferred default when no explicit reference is given', () => {
    const tuning = tuningToPitchClasses(['D', 'G', 'D']); // 3-string cigar box guitar
    const resolved = resolveReferenceOpenMidi(tuning);
    expect(resolved.length).toBe(3);
    // Ascending assumption: each subsequent string is tuned to the nearest higher pitch class.
    expect(resolved[1]).toBeGreaterThan(resolved[0]);
    expect(resolved[2]).toBeGreaterThan(resolved[1]);
    // Every string actually sounds the pitch class it was tuned to.
    resolved.forEach((midi, i) => expect(((midi % 12) + 12) % 12).toBe(tuning[i]));
  });

  it('falls back when the explicit reference length does not match the tuning (e.g. string count changed)', () => {
    const tuning = tuningToPitchClasses(['G', 'D', 'G']);
    const mismatched = [40, 45, 50, 55, 59, 64]; // a 6-string reference on a 3-string tuning
    const resolved = resolveReferenceOpenMidi(tuning, mismatched);
    expect(resolved.length).toBe(3);
  });

  it('respects a genuinely re-entrant explicit tuning (ukulele) rather than assuming ascending order', () => {
    const tuning = tuningToPitchClasses(['G', 'C', 'E', 'A']);
    const ukulele = [67, 60, 64, 69]; // G4 C4 E4 A4 - NOT ascending
    const resolved = resolveReferenceOpenMidi(tuning, ukulele);
    expect(resolved).toEqual(ukulele);
    expect(resolved[0]).toBeGreaterThan(resolved[1]); // G4 is higher than C4, unlike a plain ascending guess
  });
});

describe('midiForPosition / frequencyForPosition', () => {
  it('adds the fret number to the open-string reference', () => {
    const ref = [40, 45, 50, 55, 59, 64];
    expect(midiForPosition(ref, 0, 3)).toBe(43);
    expect(midiForPosition(ref, 3, 0)).toBe(55);
  });

  it('produces different frequencies for the same pitch class in different octaves (C3 vs C4 vs C5)', () => {
    const ref = [36]; // C2
    const c3 = frequencyForPosition(ref, 0, 12);
    const c4 = frequencyForPosition(ref, 0, 24);
    const c5 = frequencyForPosition(ref, 0, 36);
    expect(c4).toBeCloseTo(c3 * 2, 4);
    expect(c5).toBeCloseTo(c4 * 2, 4);
    expect(c3).not.toBeCloseTo(c4, 1);
  });

  it('uses actual pitch, not just pitch class - two frets an octave apart never read as "the same note" for audio', () => {
    const ref = resolveReferenceOpenMidi(tuningToPitchClasses(['E']));
    const freqAt0 = frequencyForPosition(ref, 0, 0);
    const freqAt12 = frequencyForPosition(ref, 0, 12);
    expect(freqAt12).toBeCloseTo(freqAt0 * 2, 4);
    expect(parseNoteName('E')).toBe(4); // sanity: same pitch class...
    expect(freqAt0).not.toBeCloseTo(freqAt12, 0); // ...but very much not the same frequency
  });
});
