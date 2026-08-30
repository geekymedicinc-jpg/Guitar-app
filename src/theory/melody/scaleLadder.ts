/**
 * An unbounded "diatonic ladder" built from a ScaleFormula: step 0 is the
 * root, step 1 is the next scale tone above it, ..., step L wraps around to
 * the root an octave up, step -1 is the scale tone just below the root, etc.
 * This lets the melody generator talk about "stepwise motion" and "leaps"
 * in genuinely diatonic terms (adjacent scale degrees), independent of both
 * absolute pitch and the fretboard - octave/fretboard placement happens
 * later, in fretboardMapper.ts.
 */
import type { PitchClass, ScaleDegree, ScaleFormula } from '../types';
import { mod12 } from '../notes';

function wrapIndex(stepIndex: number, length: number): number {
  return ((stepIndex % length) + length) % length;
}

/** Semitone offset from the root for an arbitrary (possibly multi-octave, possibly negative) step index. */
export function stepSemitoneOffset(formula: ScaleFormula, stepIndex: number): number {
  const length = formula.intervals.length;
  const octave = Math.floor(stepIndex / length);
  const idx = wrapIndex(stepIndex, length);
  return formula.intervals[idx] + 12 * octave;
}

export function stepPitchClass(root: PitchClass, formula: ScaleFormula, stepIndex: number): PitchClass {
  return mod12(root + stepSemitoneOffset(formula, stepIndex));
}

export function stepDegree(formula: ScaleFormula, stepIndex: number): ScaleDegree {
  return formula.degrees[wrapIndex(stepIndex, formula.intervals.length)];
}

export function stepIsRoot(formula: ScaleFormula, stepIndex: number): boolean {
  return wrapIndex(stepIndex, formula.intervals.length) === 0;
}

/**
 * Find the step index nearest to `nearStep` whose pitch class matches
 * `targetPc`, searching outward alternately above/below. Returns null if
 * nothing is found within `maxSearch` steps in either direction (shouldn't
 * happen for a real pitch class against any non-empty scale/chord, since
 * every pitch class recurs at most an octave - i.e. `formula.intervals.length`
 * steps - away, but this keeps the function total).
 */
export function nearestStepForPitchClass(
  root: PitchClass,
  formula: ScaleFormula,
  targetPc: PitchClass,
  nearStep: number,
  maxSearch = 14,
): number | null {
  const target = mod12(targetPc);
  if (stepPitchClass(root, formula, nearStep) === target) return nearStep;
  for (let d = 1; d <= maxSearch; d++) {
    if (stepPitchClass(root, formula, nearStep + d) === target) return nearStep + d;
    if (stepPitchClass(root, formula, nearStep - d) === target) return nearStep - d;
  }
  return null;
}
