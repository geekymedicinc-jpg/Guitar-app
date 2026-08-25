/**
 * Generic fretboard math: given ANY tuning (list of open-string pitch classes)
 * and ANY number of frets, calculate the note at every position.
 * This file has zero knowledge of "guitar" - it works identically for
 * a 3-string cigar box, a 4-string bass, a 6-string guitar, or anything else.
 */
import type { FretboardNote, PitchClass, Tuning } from './types';
import { mod12 } from './notes';

/** The pitch class sounded by a given string at a given fret (fret 0 = open string). */
export function noteAtFret(openStringPitchClass: PitchClass, fret: number): PitchClass {
  return mod12(openStringPitchClass + fret);
}

/**
 * Build the full grid of notes for an instrument: notes[stringIndex][fret].
 * stringIndex 0 = lowest-pitched string (matches the `tuning` array order).
 */
export function buildFretboardGrid(tuning: Tuning, numFrets: number): PitchClass[][] {
  return tuning.map((openPc) => {
    const row: PitchClass[] = [];
    for (let fret = 0; fret <= numFrets; fret++) {
      row.push(noteAtFret(openPc, fret));
    }
    return row;
  });
}

/** Flat list of every note on the fretboard, with its position. */
export function listAllNotes(tuning: Tuning, numFrets: number): FretboardNote[] {
  const notes: FretboardNote[] = [];
  tuning.forEach((openPc, stringIndex) => {
    for (let fret = 0; fret <= numFrets; fret++) {
      notes.push({ stringIndex, fret, pitchClass: noteAtFret(openPc, fret) });
    }
  });
  return notes;
}

/**
 * Every fret (on a single string) at which a target pitch class occurs, within 0..numFrets.
 */
export function findFretsForPitchClass(openStringPitchClass: PitchClass, numFrets: number, target: PitchClass): number[] {
  const frets: number[] = [];
  for (let fret = 0; fret <= numFrets; fret++) {
    if (noteAtFret(openStringPitchClass, fret) === mod12(target)) frets.push(fret);
  }
  return frets;
}
