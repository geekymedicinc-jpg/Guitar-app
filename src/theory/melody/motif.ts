/**
 * Small motif generation and development. A "motif" here is just a short
 * sequence of scale-step DELTAS (relative movement, first entry always 0) -
 * genuinely diatonic, not raw semitones - which the melody generator can
 * repeat, transpose, invert, reverse or vary to give a phrase recognisable
 * internal structure instead of independently-chosen notes.
 */
import type { StyleProfile } from './styleProfiles';
import { chance, pickOne, randInt } from './seededRandom';
import type { Rng } from './seededRandom';

export interface Motif {
  /** Cumulative scale-step positions relative to the motif's own start (steps[0] === 0). */
  steps: number[];
}

function leapChoices(maxLeapSteps: number): number[] {
  const choices = [-4, -3, -2, 2, 3, 4].filter((d) => Math.abs(d) <= Math.max(2, maxLeapSteps));
  return choices.length > 0 ? choices : [2, -2];
}

/** Generate a short (2-5 note) motif, biased by the style's stepwise/leap and repeated-note tendencies. */
export function generateMotif(rng: Rng, style: StyleProfile, length?: number): Motif {
  const len = length ?? (2 + randInt(rng, 4)); // 2..5 notes
  const steps = [0];
  for (let i = 1; i < len; i++) {
    let delta: number;
    if (chance(rng, style.repeatedNoteChance * 0.5)) {
      delta = 0;
    } else if (chance(rng, style.stepwiseBias)) {
      delta = pickOne(rng, [-1, 1]);
    } else {
      delta = pickOne(rng, leapChoices(style.maxLeapSteps));
    }
    steps.push(steps[i - 1] + delta);
  }
  return { steps };
}

/** Exact repetition. */
export function repeatMotif(motif: Motif): Motif {
  return { steps: [...motif.steps] };
}

/** Transpose the whole motif up/down by a fixed number of scale steps (used for "sequence" development). */
export function transposeMotif(motif: Motif, amount: number): Motif {
  return { steps: motif.steps.map((s) => s + amount) };
}

/** Mirror the motif's contour around its first note (turns rises into falls and back). */
export function invertMotif(motif: Motif): Motif {
  const base = motif.steps[0];
  return { steps: motif.steps.map((s) => base - (s - base)) };
}

/** Play the motif's shape backwards (retrograde), keeping its starting note. */
export function retrogradeMotif(motif: Motif): Motif {
  const deltas: number[] = [];
  for (let i = 1; i < motif.steps.length; i++) deltas.push(motif.steps[i] - motif.steps[i - 1]);
  deltas.reverse();
  const steps = [motif.steps[0]];
  for (const d of deltas) steps.push(steps[steps.length - 1] + d);
  return { steps };
}

/** Same shape, but nudge the final note - useful for "answering" a call phrase without repeating it exactly. */
export function alterFinalNote(motif: Motif, rng: Rng): Motif {
  if (motif.steps.length === 0) return motif;
  const steps = [...motif.steps];
  const nudge = pickOne(rng, [-2, -1, 1, 2]);
  steps[steps.length - 1] += nudge;
  return { steps };
}

/** Drop the last note (a shortened restatement). */
export function shortenMotif(motif: Motif): Motif {
  return { steps: motif.steps.slice(0, Math.max(1, motif.steps.length - 1)) };
}

/** Add `extra` more notes continuing the motif's general movement tendency. */
export function extendMotif(motif: Motif, rng: Rng, style: StyleProfile, extra: number): Motif {
  const steps = [...motif.steps];
  for (let i = 0; i < extra; i++) {
    const delta = chance(rng, style.stepwiseBias) ? pickOne(rng, [-1, 1]) : pickOne(rng, leapChoices(style.maxLeapSteps));
    steps.push(steps[steps.length - 1] + delta);
  }
  return { steps };
}

export type MotifTransform = 'repeat' | 'transposeUp' | 'transposeDown' | 'invert' | 'retrograde' | 'alterEnding' | 'shorten' | 'extend';

/** Pick a development technique, weighted by the style's motif-repetition bias
 *  (styles with a high bias lean toward exact/near-exact repetition; a low
 *  bias explores more variation - matching e.g. jazz vs. hip-hop). */
export function pickMotifTransform(rng: Rng, style: StyleProfile): MotifTransform {
  const bias = style.motifRepetitionBias;
  const options: { value: MotifTransform; weight: number }[] = [
    { value: 'repeat', weight: bias * 3 },
    { value: 'transposeUp', weight: 0.6 + (1 - bias) },
    { value: 'transposeDown', weight: 0.6 + (1 - bias) },
    { value: 'invert', weight: 0.3 + (1 - bias) },
    { value: 'retrograde', weight: 0.2 + (1 - bias) },
    { value: 'alterEnding', weight: 0.8 },
    { value: 'shorten', weight: 0.3 },
    { value: 'extend', weight: 0.3 },
  ];
  const total = options.reduce((s, o) => s + o.weight, 0);
  let r = rng() * total;
  for (const o of options) {
    r -= o.weight;
    if (r <= 0) return o.value;
  }
  return 'repeat';
}

export function applyMotifTransform(
  transform: MotifTransform, motif: Motif, rng: Rng, style: StyleProfile, sequenceStep: number,
): Motif {
  switch (transform) {
    case 'repeat': return repeatMotif(motif);
    case 'transposeUp': return transposeMotif(motif, sequenceStep);
    case 'transposeDown': return transposeMotif(motif, -sequenceStep);
    case 'invert': return invertMotif(motif);
    case 'retrograde': return retrogradeMotif(motif);
    case 'alterEnding': return alterFinalNote(motif, rng);
    case 'shorten': return shortenMotif(motif);
    case 'extend': return extendMotif(motif, rng, style, 1);
    default: return repeatMotif(motif);
  }
}
