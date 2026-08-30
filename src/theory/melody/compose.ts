/**
 * Top-level orchestration: pitch/rhythm generation (melodyGenerator.ts) +
 * fretboard placement (fretboardMapper.ts) = a fully playable GeneratedMelody
 * for a specific tuning/fret count. Kept as a thin composition layer so each
 * stage stays independently testable.
 */
import type { FretRange, Tuning } from '../types';
import { generateMelodyPlan, regeneratePlanKeepNotes, regeneratePlanKeepRhythm } from './melodyGenerator';
import { autoFretRange, clampFretRangeToInstrument, mapPlanToFretboard } from './fretboardMapper';
import { DIFFICULTY_PROFILES } from './styleProfiles';
import { TIME_SIGNATURES } from './types';
import type { GeneratedMelody, MelodyGenerationOptions } from './types';

function resolveFretRange(options: MelodyGenerationOptions, numFrets: number): FretRange {
  const difficulty = DIFFICULTY_PROFILES[options.difficulty];
  if (options.fretRange.mode === 'custom') {
    return clampFretRangeToInstrument({ start: options.fretRange.start, end: options.fretRange.end }, numFrets);
  }
  return autoFretRange(numFrets, difficulty);
}

function finish(options: MelodyGenerationOptions, plan: ReturnType<typeof generateMelodyPlan>['notes'], motif: ReturnType<typeof generateMelodyPlan>['motif'], tuning: Tuning, numFrets: number): GeneratedMelody {
  const range = resolveFretRange(options, numFrets);
  const difficulty = DIFFICULTY_PROFILES[options.difficulty];
  const notes = mapPlanToFretboard(plan, tuning, numFrets, range, difficulty);
  const ticksPerBar = TIME_SIGNATURES[options.timeSignature].ticksPerBar;
  return { options, notes, motif, totalTicks: options.lengthBars * ticksPerBar, ticksPerBar };
}

/** Generate a brand-new melody ("Generate" / "Generate Again"). */
export function composeMelody(tuning: Tuning, numFrets: number, options: MelodyGenerationOptions): GeneratedMelody {
  const { notes: plan, motif } = generateMelodyPlan(options);
  return finish(options, plan, motif, tuning, numFrets);
}

/** "Keep Rhythm, New Notes": same rhythmic skeleton, freshly generated pitches. */
export function composeKeepRhythm(previous: GeneratedMelody, tuning: Tuning, numFrets: number, newSeed: number): GeneratedMelody {
  const options = { ...previous.options, seed: newSeed };
  const { notes: plan, motif } = regeneratePlanKeepRhythm(previous.notes, options, newSeed);
  return finish(options, plan, motif, tuning, numFrets);
}

/** "Keep Notes, New Rhythm": same pitch sequence, freshly generated rhythm. */
export function composeKeepNotes(previous: GeneratedMelody, tuning: Tuning, numFrets: number, newSeed: number): GeneratedMelody {
  const options = { ...previous.options, seed: newSeed };
  const { notes: plan, motif } = regeneratePlanKeepNotes(previous.notes, options, newSeed);
  return finish(options, plan, motif, tuning, numFrets);
}
