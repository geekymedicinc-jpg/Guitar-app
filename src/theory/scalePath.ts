/**
 * "Scale Path" - a practical, playable route through a scale within a given
 * fret range, calculated from the actual tuning rather than any stored
 * guitar-scale shape.
 *
 * Approach: collect every (string, fret) in the range that sounds a scale
 * tone, work out its approximate absolute pitch (using the same string
 * pitch-offset trick the chord-voicing engine uses to compare notes across
 * different strings), then walk that list in pitch order - always moving to
 * the next-higher (or next-lower) pitch that is a genuinely new note, never
 * jumping backwards. That keeps fret movement sensible, hand stretches
 * small (bounded by the range itself), and string changes natural, while
 * guaranteeing strictly ascending (or descending) pitch throughout.
 *
 * "Next Path" cycles through the different root occurrences available in
 * the range as alternative starting points, which naturally produces a
 * different practical fingering each time without inventing anything - it's
 * the same algorithm, just anchored at a different root.
 */
import type { FretRange, PitchClass, ScaleDegree, ScaleFormula, Tuning } from './types';
import { noteAtFret } from './fretboard';
import { buildStringPitchOffsets } from './voicing';
import { getScaleTones } from './scaleTones';

export interface ScalePathNote {
  stringIndex: number;
  fret: number;
  pitchClass: PitchClass;
  degree: ScaleDegree;
  name: string;
  isRoot: boolean;
  absolutePitch: number;
}

export type ScalePathDirection = 'ascending' | 'descending' | 'both';

export interface ScalePathOptions {
  direction: ScalePathDirection;
  /** Which root occurrence to start from (0 = first available), cycled
   *  modulo the number of root occurrences in range - used to produce
   *  "Next Path" alternatives. */
  startIndex?: number;
}

function collectCandidates(
  tuning: Tuning,
  range: FretRange,
  root: PitchClass,
  formula: ScaleFormula,
): ScalePathNote[] {
  const toneByPc = new Map(getScaleTones(root, formula).map((t) => [t.pitchClass, t]));
  const offsets = buildStringPitchOffsets(tuning);
  const candidates: ScalePathNote[] = [];
  tuning.forEach((openPc, stringIndex) => {
    for (let fret = Math.max(0, range.start); fret <= range.end; fret++) {
      const pc = noteAtFret(openPc, fret);
      const tone = toneByPc.get(pc);
      if (!tone) continue;
      candidates.push({
        stringIndex,
        fret,
        pitchClass: tone.pitchClass,
        degree: tone.degree,
        name: tone.name,
        isRoot: tone.isRoot,
        absolutePitch: offsets[stringIndex] + fret,
      });
    }
  });
  return candidates;
}

/** How many distinct root occurrences exist in this range - the number of
 *  meaningfully different starting points "Next Path" can cycle through. */
export function countScalePathStarts(
  tuning: Tuning,
  range: FretRange,
  root: PitchClass,
  formula: ScaleFormula,
): number {
  const candidates = collectCandidates(tuning, range, root, formula);
  const rootCount = candidates.filter((c) => c.isRoot).length;
  return Math.max(1, rootCount);
}

function walk(candidates: ScalePathNote[], start: ScalePathNote, ascending: boolean): ScalePathNote[] {
  const sorted = [...candidates].sort((a, b) =>
    (ascending ? a.absolutePitch - b.absolutePitch : b.absolutePitch - a.absolutePitch)
    || a.stringIndex - b.stringIndex);
  const path: ScalePathNote[] = [start];
  let current = start;
  for (const candidate of sorted) {
    const isFurther = ascending ? candidate.absolutePitch > current.absolutePitch : candidate.absolutePitch < current.absolutePitch;
    if (!isFurther) continue;
    if (candidate.pitchClass === current.pitchClass) continue; // same note again on another string - not a new step
    path.push(candidate);
    current = candidate;
    if (candidate.isRoot) break; // completed one octave run - a practical, learnable unit
  }
  return path;
}

/**
 * Build one practical path through the scale within `range`. Returns an
 * empty array if the range contains no scale notes at all.
 */
export function buildScalePath(
  tuning: Tuning,
  range: FretRange,
  root: PitchClass,
  formula: ScaleFormula,
  options: ScalePathOptions,
): ScalePathNote[] {
  const candidates = collectCandidates(tuning, range, root, formula);
  if (candidates.length === 0) return [];

  const byPitchAsc = [...candidates].sort((a, b) => a.absolutePitch - b.absolutePitch);
  const roots = byPitchAsc.filter((c) => c.isRoot);
  // Ascending paths naturally start low; descending paths naturally start high.
  const anchorPool = options.direction === 'descending' ? [...roots].reverse() : roots;
  const fallback = options.direction === 'descending' ? byPitchAsc[byPitchAsc.length - 1] : byPitchAsc[0];
  const pool = anchorPool.length > 0 ? anchorPool : [fallback];
  const startIndex = ((options.startIndex ?? 0) % pool.length + pool.length) % pool.length;
  const anchor = pool[startIndex];

  if (options.direction === 'ascending') return walk(candidates, anchor, true);
  if (options.direction === 'descending') return walk(candidates, anchor, false);

  const ascentPath = walk(candidates, anchor, true);
  const peak = ascentPath[ascentPath.length - 1];
  const descentPath = walk(candidates, peak, false);
  return [...ascentPath, ...descentPath.slice(1)];
}
