/**
 * Instrument presets - just convenient starting points for the generic
 * (tuning + fret count) inputs the theory engine actually needs. None of
 * this is special-cased anywhere else in the app; add a new instrument by
 * adding an entry here.
 */
import { parseNoteName } from '../theory/notes';
import type { PitchClass } from '../theory/types';

export interface InstrumentPreset {
  id: string;
  name: string;
  /** Note names, lowest-pitched string first, e.g. ["E","A","D","G","B","E"] */
  tuningNoteNames: string[];
  defaultFrets: number;
  note?: string;
  /** Real-world reference MIDI note for each open string (low to high) -
   *  purely descriptive, used only so audio playback (see theory/pitchFrequency.ts)
   *  sounds in the instrument's actual register. Never required: any tuning
   *  without this gets a sensible inferred default. */
  referenceOpenMidi?: number[];
}

export const INSTRUMENT_PRESETS: InstrumentPreset[] = [
  { id: 'guitar-6', name: '6-string Guitar (Standard E)', tuningNoteNames: ['E', 'A', 'D', 'G', 'B', 'E'], defaultFrets: 22, referenceOpenMidi: [40, 45, 50, 55, 59, 64] },
  { id: 'guitar-7', name: '7-string Guitar', tuningNoteNames: ['B', 'E', 'A', 'D', 'G', 'B', 'E'], defaultFrets: 22, referenceOpenMidi: [35, 40, 45, 50, 55, 59, 64] },
  { id: 'bass-4', name: '4-string Bass', tuningNoteNames: ['E', 'A', 'D', 'G'], defaultFrets: 20, referenceOpenMidi: [28, 33, 38, 43] },
  { id: 'bass-5', name: '5-string Bass', tuningNoteNames: ['B', 'E', 'A', 'D', 'G'], defaultFrets: 20, referenceOpenMidi: [23, 28, 33, 38, 43] },
  { id: 'ukulele', name: 'Ukulele (Standard, re-entrant G)', tuningNoteNames: ['G', 'C', 'E', 'A'], defaultFrets: 15,
    note: 'The G string is actually tuned an octave higher than its letter suggests ("re-entrant" tuning). Note names and chords are unaffected; only "lowest sounding" ranking treats strings as if pitch rises string-to-string.',
    referenceOpenMidi: [67, 60, 64, 69] }, // re-entrant: G4 C4 E4 A4, not ascending
  { id: 'cigar-3-gdg', name: '3-string Cigar Box Guitar (G D G)', tuningNoteNames: ['G', 'D', 'G'], defaultFrets: 15, referenceOpenMidi: [55, 62, 67] },
  { id: 'cigar-3-dgd', name: '3-string Cigar Box Guitar (D G D)', tuningNoteNames: ['D', 'G', 'D'], defaultFrets: 15, referenceOpenMidi: [50, 55, 62] },
  { id: 'mandolin', name: 'Mandolin (GDAE courses)', tuningNoteNames: ['G', 'D', 'A', 'E'], defaultFrets: 20,
    note: 'Each course is a pair of strings tuned in unison, modelled here as one string.',
    referenceOpenMidi: [55, 62, 69, 76] },
  { id: 'banjo-tenor', name: 'Tenor Banjo (4-string, CGDA)', tuningNoteNames: ['C', 'G', 'D', 'A'], defaultFrets: 19, referenceOpenMidi: [48, 55, 62, 69] },
  { id: 'baritone-ukulele', name: 'Baritone Ukulele', tuningNoteNames: ['D', 'G', 'B', 'E'], defaultFrets: 19, referenceOpenMidi: [50, 55, 59, 64] },
];

export function tuningToPitchClasses(names: string[]): PitchClass[] {
  return names.map((n) => {
    const pc = parseNoteName(n);
    if (pc === null) throw new Error(`Invalid note name in tuning: "${n}"`);
    return pc;
  });
}
