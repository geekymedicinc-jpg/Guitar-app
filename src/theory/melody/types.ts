/**
 * Shared types for the Melody & Riff Creator. This module is deliberately
 * separate from theory/types.ts - it's a distinct subsystem layered on top
 * of the core pitch-class/fretboard engine, not a change to it.
 */
import type { PitchClass, ScaleDegree, ScaleFormula } from '../types';

export type TimeSignatureId = '4/4' | '3/4' | '6/8';

/** A time signature's rhythmic geometry, expressed in sixteenth-note
 *  "ticks" - the finest subdivision the rhythm generator supports. Using a
 *  single universal tick size lets 4/4, 3/4 and 6/8 share one algorithm. */
export interface TimeSignatureProfile {
  id: TimeSignatureId;
  /** How many ticks make up one bar. */
  ticksPerBar: number;
  /** How many "beats" to show/count in the UI (e.g. 6/8 counts 6 eighth-notes). */
  displayBeatsPerBar: number;
  /** How many ticks make up one displayed beat. */
  ticksPerDisplayBeat: number;
  /** Ticks (within a bar) that fall on a strong metric position. */
  strongTicks: number[];
  /** Ticks that fall on a moderately strong position (weaker than strongTicks, stronger than the rest). */
  mediumTicks: number[];
}

export type GenerationMode = 'scaleOnly' | 'overProgression';

export type StyleId =
  | 'pop' | 'rock' | 'blues' | 'funk' | 'rnb' | 'hiphop' | 'lofi'
  | 'country' | 'metal' | 'jazz' | 'classical' | 'cinematic';

export type DifficultyId = 'beginner' | 'intermediate' | 'advanced';
export type RhythmComplexityId = 'simple' | 'moderate' | 'complex';
export type MelodyLengthBars = 1 | 2 | 4 | 8;

export type ContourShape = 'ascending' | 'descending' | 'arch' | 'valley' | 'wave' | 'gradualRise' | 'gradualFall';

/** One rhythmic slot before any pitch has been assigned. */
export interface RhythmEvent {
  /** Absolute tick position from the start of the whole phrase. */
  startTick: number;
  durationTicks: number;
  isRest: boolean;
  bar: number; // 0-indexed
  /** Tick position within the bar (0..ticksPerBar-1). */
  tickInBar: number;
  /** How metrically strong this event's start position is. */
  strength: 'strong' | 'medium' | 'weak';
}

/** One chord in a progression pattern, resolved from the Roman-numeral
 *  engine (see romanNumerals.ts/progressions.ts) but not yet stamped to a
 *  specific bar - the same short pattern (e.g. I-V-vi-IV) cycles across
 *  however many bars the melody spans. */
export interface ChordProgressionSlot {
  roman: string;
  root: PitchClass;
  formulaId: string;
  name: string;
}

/** Chord active during a given bar, resolved from the progression engine. */
export interface MelodyChordContext {
  bar: number;
  roman: string;
  root: PitchClass;
  chordPitchClasses: PitchClass[];
  name: string;
}

/** One note/rest in the abstract musical plan - scale-degree space, no
 *  fretboard position yet (see fretboardMapper.ts for that step). */
export interface MelodyPlanNote {
  id: string;
  bar: number;
  tickInBar: number;
  startTick: number;
  durationTicks: number;
  isRest: boolean;
  /** Index into an unbounded diatonic "ladder" built from the scale's
   *  intervals (can be negative or exceed the scale length - see scaleLadder.ts). */
  stepIndex?: number;
  pitchClass?: PitchClass;
  degree?: ScaleDegree;
  isRoot?: boolean;
  isChordTone?: boolean;
  chordContext?: MelodyChordContext;
  locked: boolean;
}

/** A fully resolved note, mapped onto a real string/fret. */
export interface MelodyNoteEvent extends MelodyPlanNote {
  stringIndex: number | null; // null only for rests
  fret: number | null;
  /** Absolute pitch on the fretboard's own axis (see fretboardMapper.ts) - null for rests. */
  absolutePitch: number | null;
}

export interface FretRangeOption {
  mode: 'auto' | 'custom';
  start: number;
  end: number;
}

export interface MelodyGenerationOptions {
  root: PitchClass;
  scaleFormula: ScaleFormula;
  mode: GenerationMode;
  style: StyleId;
  lengthBars: MelodyLengthBars;
  timeSignature: TimeSignatureId;
  bpm: number;
  difficulty: DifficultyId;
  rhythmComplexity: RhythmComplexityId;
  fretRange: FretRangeOption;
  /** 0 = fully familiar/safe, 1 = fully adventurous. Default leans familiar (~0.35). */
  adventurousness: number;
  seed: number;
  /** Chord pattern for 'overProgression' mode - cycles across however many bars are generated. */
  chordProgression?: ChordProgressionSlot[];
}

export interface MotifDescription {
  /** Scale-step deltas relative to the motif's own first note. */
  steps: number[];
  /** Human-readable degree labels for the motif's notes, e.g. "1 - b3 - 4 - b3". */
  degreeLabels: string[];
}

export interface GeneratedMelody {
  options: MelodyGenerationOptions;
  notes: MelodyNoteEvent[];
  motif: MotifDescription;
  totalTicks: number;
  ticksPerBar: number;
}

export const TIME_SIGNATURES: Record<TimeSignatureId, TimeSignatureProfile> = {
  '4/4': {
    id: '4/4', ticksPerBar: 16, displayBeatsPerBar: 4, ticksPerDisplayBeat: 4,
    strongTicks: [0, 8], mediumTicks: [4, 12],
  },
  '3/4': {
    id: '3/4', ticksPerBar: 12, displayBeatsPerBar: 3, ticksPerDisplayBeat: 4,
    strongTicks: [0], mediumTicks: [4, 8],
  },
  '6/8': {
    id: '6/8', ticksPerBar: 12, displayBeatsPerBar: 6, ticksPerDisplayBeat: 2,
    strongTicks: [0, 6], mediumTicks: [2, 4, 8, 10],
  },
};

/** Ticks per quarter-note beat (the universal tick is a sixteenth note) - used to convert to real time via BPM (quarter notes per minute). */
export const TICKS_PER_QUARTER_NOTE = 4;
