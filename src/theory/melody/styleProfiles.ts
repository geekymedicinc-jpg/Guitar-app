/**
 * Style/difficulty/rhythm-complexity are all implemented as tunable NUMERIC
 * weighting profiles that the generator actually reads - not cosmetic
 * labels. Each profile nudges probabilities in rhythm.ts, motif.ts and
 * melodyGenerator.ts. Numbers are deliberately modular/simple so they can be
 * refined later without touching the generation algorithms themselves.
 */
import type { ContourShape, DifficultyId, RhythmComplexityId, StyleId } from './types';

export interface StyleProfile {
  id: StyleId;
  label: string;
  description: string;
  /** 0-1: how readily the generator reaches for shorter note subdivisions. */
  rhythmicDensity: number;
  /** 0-1: chance a note starts on an off-beat tick (anticipating the next strong beat). */
  syncopationChance: number;
  /** 0-1: chance a rhythmic slot becomes a rest. */
  restChance: number;
  /** 0-1: chance a duration is dotted where the bar allows it. */
  dottedChance: number;
  /** 0-1: chance the next note simply repeats the previous pitch. */
  repeatedNoteChance: number;
  /** 0-1: how strongly new material reuses/varies the established motif vs. drifting free. */
  motifRepetitionBias: number;
  /** 0-1: chance of stepwise (adjacent scale degree) movement vs. a leap. */
  stepwiseBias: number;
  /** Preferred cap on leap size, in scale steps (further limited by difficulty). */
  maxLeapSteps: number;
  /** 0-1: probability a strong-beat note is snapped to a chord tone (progression mode only). */
  chordToneStrongBeatWeight: number;
  /** 0-1: chance of deliberately using a passing/neighbour tone on a weak beat. */
  passingToneChance: number;
  /** Melodic contour shapes this style favours (equally weighted). */
  contours: ContourShape[];
  /** Preferred total scale-step spread of a phrase (register range). */
  registerSpanSteps: number;
}

export const STYLE_PROFILES: Record<StyleId, StyleProfile> = {
  pop: {
    id: 'pop', label: 'Pop', description: 'Memorable repeated motifs, mostly stepwise, strong endings.',
    rhythmicDensity: 0.45, syncopationChance: 0.15, restChance: 0.10, dottedChance: 0.15,
    repeatedNoteChance: 0.35, motifRepetitionBias: 0.75, stepwiseBias: 0.75, maxLeapSteps: 3,
    chordToneStrongBeatWeight: 0.7, passingToneChance: 0.3,
    contours: ['ascending', 'arch', 'gradualRise'], registerSpanSteps: 8,
  },
  rock: {
    id: 'rock', label: 'Rock', description: 'Repeated riffs, strong rhythmic motifs, moderate jumps.',
    rhythmicDensity: 0.5, syncopationChance: 0.25, restChance: 0.15, dottedChance: 0.15,
    repeatedNoteChance: 0.45, motifRepetitionBias: 0.8, stepwiseBias: 0.55, maxLeapSteps: 4,
    chordToneStrongBeatWeight: 0.55, passingToneChance: 0.25,
    contours: ['arch', 'wave', 'ascending'], registerSpanSteps: 7,
  },
  blues: {
    id: 'blues', label: 'Blues', description: 'Blue-note emphasis, call-and-response, rhythmic gaps.',
    rhythmicDensity: 0.45, syncopationChance: 0.35, restChance: 0.3, dottedChance: 0.3,
    repeatedNoteChance: 0.45, motifRepetitionBias: 0.7, stepwiseBias: 0.5, maxLeapSteps: 4,
    chordToneStrongBeatWeight: 0.55, passingToneChance: 0.35,
    contours: ['wave', 'valley', 'descending'], registerSpanSteps: 6,
  },
  funk: {
    id: 'funk', label: 'Funk', description: 'Short motifs, heavy syncopation, rests, tight range.',
    rhythmicDensity: 0.8, syncopationChance: 0.7, restChance: 0.35, dottedChance: 0.1,
    repeatedNoteChance: 0.6, motifRepetitionBias: 0.8, stepwiseBias: 0.5, maxLeapSteps: 3,
    chordToneStrongBeatWeight: 0.5, passingToneChance: 0.2,
    contours: ['wave'], registerSpanSteps: 4,
  },
  rnb: {
    id: 'rnb', label: 'R&B / Soul', description: 'Smooth syncopated phrasing over chord tones.',
    rhythmicDensity: 0.6, syncopationChance: 0.5, restChance: 0.2, dottedChance: 0.25,
    repeatedNoteChance: 0.4, motifRepetitionBias: 0.65, stepwiseBias: 0.6, maxLeapSteps: 4,
    chordToneStrongBeatWeight: 0.6, passingToneChance: 0.3,
    contours: ['wave', 'arch'], registerSpanSteps: 6,
  },
  hiphop: {
    id: 'hiphop', label: 'Hip-hop', description: 'Repeated-note grooves, syncopated, tight range.',
    rhythmicDensity: 0.65, syncopationChance: 0.6, restChance: 0.3, dottedChance: 0.1,
    repeatedNoteChance: 0.55, motifRepetitionBias: 0.85, stepwiseBias: 0.5, maxLeapSteps: 3,
    chordToneStrongBeatWeight: 0.45, passingToneChance: 0.2,
    contours: ['wave'], registerSpanSteps: 4,
  },
  lofi: {
    id: 'lofi', label: 'Lo-fi', description: 'Relaxed, stepwise, gently off-beat phrasing.',
    rhythmicDensity: 0.35, syncopationChance: 0.3, restChance: 0.25, dottedChance: 0.2,
    repeatedNoteChance: 0.35, motifRepetitionBias: 0.55, stepwiseBias: 0.7, maxLeapSteps: 5,
    chordToneStrongBeatWeight: 0.45, passingToneChance: 0.35,
    contours: ['gradualFall', 'wave', 'valley'], registerSpanSteps: 7,
  },
  country: {
    id: 'country', label: 'Country / Folk', description: 'Simple, singable, mostly stepwise phrasing.',
    rhythmicDensity: 0.45, syncopationChance: 0.1, restChance: 0.1, dottedChance: 0.15,
    repeatedNoteChance: 0.3, motifRepetitionBias: 0.6, stepwiseBias: 0.7, maxLeapSteps: 4,
    chordToneStrongBeatWeight: 0.6, passingToneChance: 0.25,
    contours: ['ascending', 'arch', 'gradualRise'], registerSpanSteps: 7,
  },
  metal: {
    id: 'metal', label: 'Metal', description: 'Driving repeated riffs, wider register, dense rhythm.',
    rhythmicDensity: 0.75, syncopationChance: 0.3, restChance: 0.1, dottedChance: 0.1,
    repeatedNoteChance: 0.5, motifRepetitionBias: 0.85, stepwiseBias: 0.4, maxLeapSteps: 5,
    chordToneStrongBeatWeight: 0.5, passingToneChance: 0.2,
    contours: ['descending', 'wave', 'valley'], registerSpanSteps: 8,
  },
  jazz: {
    id: 'jazz', label: 'Jazz', description: 'Strong chord-tone targeting, approach tones, rhythmic variety.',
    rhythmicDensity: 0.6, syncopationChance: 0.45, restChance: 0.15, dottedChance: 0.25,
    repeatedNoteChance: 0.2, motifRepetitionBias: 0.4, stepwiseBias: 0.45, maxLeapSteps: 6,
    chordToneStrongBeatWeight: 0.75, passingToneChance: 0.5,
    contours: ['arch', 'wave', 'gradualFall'], registerSpanSteps: 10,
  },
  classical: {
    id: 'classical', label: 'Classical', description: 'Smooth contour, motivic development, voice-leading logic.',
    rhythmicDensity: 0.45, syncopationChance: 0.1, restChance: 0.1, dottedChance: 0.2,
    repeatedNoteChance: 0.2, motifRepetitionBias: 0.6, stepwiseBias: 0.75, maxLeapSteps: 5,
    chordToneStrongBeatWeight: 0.6, passingToneChance: 0.35,
    contours: ['arch', 'gradualRise', 'gradualFall', 'wave'], registerSpanSteps: 9,
  },
  cinematic: {
    id: 'cinematic', label: 'Cinematic', description: 'Spacious, slower-moving, wide expressive register.',
    rhythmicDensity: 0.3, syncopationChance: 0.1, restChance: 0.2, dottedChance: 0.3,
    repeatedNoteChance: 0.25, motifRepetitionBias: 0.5, stepwiseBias: 0.7, maxLeapSteps: 6,
    chordToneStrongBeatWeight: 0.55, passingToneChance: 0.3,
    contours: ['gradualRise', 'arch', 'gradualFall'], registerSpanSteps: 9,
  },
};

export const STYLE_ORDER: StyleId[] = [
  'pop', 'rock', 'blues', 'funk', 'rnb', 'hiphop', 'lofi', 'country', 'metal', 'jazz', 'classical', 'cinematic',
];

export interface DifficultyProfile {
  id: DifficultyId;
  label: string;
  /** Fret-distance-from-previous-note beyond which movement is heavily penalised. */
  maxFretSpanFromPrevious: number;
  /** Hard cap on melodic leap size, in semitones. */
  maxLeapSemitoneCap: number;
  /** 0-1: how strongly the fretboard mapper avoids changing strings. */
  preferAdjacentStrings: number;
  /** Multiplies style rhythmicDensity (fewer subdivisions for beginners). */
  densityScale: number;
}

export const DIFFICULTY_PROFILES: Record<DifficultyId, DifficultyProfile> = {
  beginner: { id: 'beginner', label: 'Beginner', maxFretSpanFromPrevious: 3, maxLeapSemitoneCap: 7, preferAdjacentStrings: 0.9, densityScale: 0.7 },
  intermediate: { id: 'intermediate', label: 'Intermediate', maxFretSpanFromPrevious: 5, maxLeapSemitoneCap: 12, preferAdjacentStrings: 0.55, densityScale: 1 },
  advanced: { id: 'advanced', label: 'Advanced', maxFretSpanFromPrevious: 9, maxLeapSemitoneCap: 19, preferAdjacentStrings: 0.25, densityScale: 1.25 },
};

export interface RhythmComplexityProfile {
  id: RhythmComplexityId;
  label: string;
  /** Shortest note duration allowed, in ticks (1=sixteenth, 2=eighth, 4=quarter). */
  shortestDurationTicks: number;
  restChanceMultiplier: number;
  syncopationMultiplier: number;
  dottedChanceMultiplier: number;
  /** 0-1: chance a bar reuses the previous bar's rhythmic pattern outright. */
  patternRepeatChance: number;
}

export const RHYTHM_COMPLEXITY_PROFILES: Record<RhythmComplexityId, RhythmComplexityProfile> = {
  simple: { id: 'simple', label: 'Simple', shortestDurationTicks: 4, restChanceMultiplier: 0.5, syncopationMultiplier: 0.3, dottedChanceMultiplier: 0.5, patternRepeatChance: 0.6 },
  moderate: { id: 'moderate', label: 'Moderate', shortestDurationTicks: 2, restChanceMultiplier: 1, syncopationMultiplier: 1, dottedChanceMultiplier: 1, patternRepeatChance: 0.4 },
  complex: { id: 'complex', label: 'Complex', shortestDurationTicks: 1, restChanceMultiplier: 1.3, syncopationMultiplier: 1.5, dottedChanceMultiplier: 1.3, patternRepeatChance: 0.25 },
};
