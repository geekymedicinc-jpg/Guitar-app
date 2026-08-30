/**
 * The rhythm generator: produces a sequence of note/rest slots (in
 * sixteenth-note "ticks", see types.ts) that exactly fills the requested
 * number of bars for the given time signature - independent of pitch. The
 * melody generator assigns pitches to these slots afterwards.
 */
import type { RhythmComplexityProfile } from './styleProfiles';
import type { StyleProfile } from './styleProfiles';
import type { RhythmEvent, TimeSignatureProfile } from './types';
import { chance, pickWeighted } from './seededRandom';
import type { Rng } from './seededRandom';

const DURATION_CANDIDATES = [16, 12, 8, 6, 4, 3, 2, 1]; // whole, dotted-half, half, dotted-quarter, quarter, dotted-eighth, eighth, sixteenth
const DOTTED_DURATIONS = new Set([12, 6, 3]);

function durationWeight(d: number, style: StyleProfile, complexity: RhythmComplexityProfile): number {
  const base = style.rhythmicDensity > 0.5 ? 1 / d : d / 16;
  const dottedFactor = DOTTED_DURATIONS.has(d)
    ? Math.max(0.05, style.dottedChance * complexity.dottedChanceMultiplier)
    : 1;
  return base * dottedFactor;
}

export function strengthAt(tickInBar: number, timeSig: TimeSignatureProfile): RhythmEvent['strength'] {
  if (timeSig.strongTicks.includes(tickInBar)) return 'strong';
  if (timeSig.mediumTicks.includes(tickInBar)) return 'medium';
  return 'weak';
}

interface BarShape {
  durationTicks: number;
  isRest: boolean;
}

function pickDuration(rng: Rng, remaining: number, style: StyleProfile, complexity: RhythmComplexityProfile): number {
  const preferred = DURATION_CANDIDATES.filter((d) => d <= remaining && d >= complexity.shortestDurationTicks);
  const pool = preferred.length > 0 ? preferred : DURATION_CANDIDATES.filter((d) => d <= remaining);
  return pickWeighted(rng, pool.map((d) => ({ value: d, weight: durationWeight(d, style, complexity) })));
}

function generateBarShape(rng: Rng, ticksPerBar: number, style: StyleProfile, complexity: RhythmComplexityProfile): BarShape[] {
  const shape: BarShape[] = [];
  let remaining = ticksPerBar;
  while (remaining > 0) {
    const isRest = chance(rng, style.restChance * complexity.restChanceMultiplier);
    const duration = pickDuration(rng, remaining, style, complexity);
    shape.push({ durationTicks: duration, isRest });
    remaining -= duration;
  }
  return shape;
}

function materializeBar(shape: BarShape[], bar: number, tickOffset: number, timeSig: TimeSignatureProfile): RhythmEvent[] {
  const events: RhythmEvent[] = [];
  let tickInBar = 0;
  for (const slot of shape) {
    events.push({
      startTick: tickOffset + tickInBar,
      durationTicks: slot.durationTicks,
      isRest: slot.isRest,
      bar,
      tickInBar,
      strength: strengthAt(tickInBar, timeSig),
    });
    tickInBar += slot.durationTicks;
  }
  return events;
}

/** Anticipate strong beats: steal a tick from the previous note so this one
 *  starts just before (and rings through) the beat. Total duration in the
 *  bar is unchanged - only the split between adjacent notes shifts. */
function applySyncopation(events: RhythmEvent[], style: StyleProfile, complexity: RhythmComplexityProfile, rng: Rng, timeSig: TimeSignatureProfile) {
  for (let i = 1; i < events.length; i++) {
    const ev = events[i];
    const prev = events[i - 1];
    if (ev.isRest || prev.isRest) continue;
    if (prev.durationTicks <= 1) continue;
    if (ev.strength !== 'strong') continue;
    if (!chance(rng, style.syncopationChance * complexity.syncopationMultiplier)) continue;
    prev.durationTicks -= 1;
    ev.startTick -= 1;
    ev.tickInBar -= 1;
    ev.durationTicks += 1;
    ev.strength = strengthAt(ev.tickInBar, timeSig);
  }
}

/**
 * Generate the full rhythmic skeleton for `lengthBars` bars. Bars sometimes
 * reuse the previous bar's exact rhythmic pattern (per
 * `complexity.patternRepeatChance` and the style's motif-repetition bias),
 * which is what gives riff-like styles their repeated groove.
 */
export function generateRhythm(
  rng: Rng,
  lengthBars: number,
  timeSig: TimeSignatureProfile,
  style: StyleProfile,
  complexity: RhythmComplexityProfile,
): RhythmEvent[] {
  const events: RhythmEvent[] = [];
  let lastShape: BarShape[] | null = null;
  for (let bar = 0; bar < lengthBars; bar++) {
    const reuse: boolean = bar > 0 && lastShape !== null && chance(rng, complexity.patternRepeatChance * style.motifRepetitionBias);
    const shape: BarShape[] = reuse && lastShape ? lastShape.map((s) => ({ ...s })) : generateBarShape(rng, timeSig.ticksPerBar, style, complexity);
    const barEvents = materializeBar(shape, bar, bar * timeSig.ticksPerBar, timeSig);
    applySyncopation(barEvents, style, complexity, rng, timeSig);
    events.push(...barEvents);
    lastShape = shape;
  }
  return events;
}

/** Total ticks a rhythm (or any bar count) spans. */
export function totalTicksFor(lengthBars: number, timeSig: TimeSignatureProfile): number {
  return lengthBars * timeSig.ticksPerBar;
}
