/**
 * Progression-aware voicing optimisation.
 *
 * This is the heart of the Chord Progressions feature. Given a sequence of
 * chords (already resolved from Roman numerals for a key), it does NOT just
 * pick the "best" voicing of each chord independently. Instead:
 *
 *   1. Generate a pool of candidate PLAYABLE voicings for each chord
 *      (reusing the existing findVoicings() search engine - genuinely
 *      calculated from the instrument's tuning, same as the rest of the app).
 *   2. Score each candidate on its own merits (reusing Voicing.score),
 *      adjusted per voicing-style "mode".
 *   3. Score the TRANSITION between every pair of candidates for adjacent
 *      chords (fret movement, common tones, bass movement...).
 *   4. Run a shortest-path search (dynamic programming over a small graph:
 *      chords x candidates-per-chord) to find the sequence of voicings that
 *      minimises combined node + transition cost.
 *
 * This keeps the search small and fast (tens of candidates per chord, not
 * thousands) while still genuinely optimising across the whole progression,
 * for ANY tuning/instrument - nothing here is guitar-specific.
 */
import type { ChordFormula, PitchClass, Tuning, Voicing } from './types';
import { getChordTones } from './chordTones';
import { findVoicings, buildStringPitchOffsets } from './voicing';
import type { VoicingFilterOptions } from './voicing';

export interface ChordSlot {
  root: PitchClass;
  formula: ChordFormula;
  /** Free-form label carried through untouched, e.g. the Roman numeral. */
  label: string;
}

export type VoicingModeKey =
  | 'recommended' | 'easiest' | 'open' | 'closed' | 'smoothVoiceLeading'
  | 'rootPosition' | 'inversions' | 'lowestRegister';

export interface VoicingModeInfo {
  key: VoicingModeKey;
  label: string;
  description: string;
}

export const VOICING_MODES: VoicingModeInfo[] = [
  { key: 'recommended', label: 'Recommended', description: 'Best overall balance of easy playing and smooth transitions.' },
  { key: 'easiest', label: 'Easiest', description: 'Smallest fret stretches and simplest shapes, even if transitions jump around a bit.' },
  { key: 'open', label: 'Open Chords', description: 'Prefer voicings that use open strings.' },
  { key: 'closed', label: 'Closed Chords', description: 'Prefer fully-fretted voicings (no open strings).' },
  { key: 'smoothVoiceLeading', label: 'Smoothest Voice Leading', description: 'Minimise finger movement and keep common notes in place between chords.' },
  { key: 'rootPosition', label: 'Root Position', description: 'Prefer the root note as the lowest-sounding note of every chord.' },
  { key: 'inversions', label: 'Inversions / Musical', description: 'Allow inversions when they make the progression flow better.' },
  { key: 'lowestRegister', label: 'Lowest Register', description: 'Favour the lowest practical, musically sensible voicings.' },
];

interface ModeProfile {
  filter?: (v: Voicing) => boolean;
  nodeCost: (v: Voicing) => number;
  edgeScale: number;
}

function profileFor(mode: VoicingModeKey): ModeProfile {
  switch (mode) {
    case 'easiest':
      return { nodeCost: (v) => -v.score + v.fretSpan * 1.5 + (v.stringsPlayed - 0) * 0.1, edgeScale: 0.5 };
    case 'open':
      return { filter: (v) => v.hasOpenString, nodeCost: (v) => -v.score, edgeScale: 1 };
    case 'closed':
      return { filter: (v) => !v.hasOpenString, nodeCost: (v) => -v.score, edgeScale: 1 };
    case 'smoothVoiceLeading':
      return { nodeCost: (v) => -v.score * 0.3, edgeScale: 3 };
    case 'rootPosition':
      return { nodeCost: (v) => -v.score - (v.rootInBass ? 8 : 0), edgeScale: 1 };
    case 'inversions':
      return { nodeCost: (v) => -v.score + (v.rootInBass ? 1.5 : 0), edgeScale: 2 };
    case 'lowestRegister':
      return { nodeCost: (v) => -v.score + (v.approxBassPitch ?? 0) * 0.15, edgeScale: 1 };
    case 'recommended':
    default:
      return { nodeCost: (v) => -v.score, edgeScale: 1.2 };
  }
}

export interface TransitionInfo {
  totalMovement: number;
  maxMovement: number;
  commonTones: number;
  bassMovement: number;
  changedStrings: number;
  cost: number;
}

function transitionBetween(a: Voicing, b: Voicing, numStrings: number): TransitionInfo {
  let totalMovement = 0;
  let maxMovement = 0;
  let changedStrings = 0;
  for (let i = 0; i < numStrings; i++) {
    const as = a.strings[i]?.selection;
    const bs = b.strings[i]?.selection;
    const aFret = !as ? null : as.type === 'muted' ? null : as.type === 'open' ? 0 : as.fret;
    const bFret = !bs ? null : bs.type === 'muted' ? null : bs.type === 'open' ? 0 : bs.fret;
    if (aFret !== null && bFret !== null) {
      const d = Math.abs(aFret - bFret);
      totalMovement += d;
      if (d > maxMovement) maxMovement = d;
      if (d > 0) changedStrings++;
    } else if ((aFret === null) !== (bFret === null)) {
      totalMovement += 1.5; // a finger has to lift off or land on this string
      changedStrings++;
    }
  }
  const aPcs = new Set(a.strings.filter((s) => s.pitchClass !== null).map((s) => s.pitchClass));
  let commonTones = 0;
  b.strings.forEach((s) => { if (s.pitchClass !== null && aPcs.has(s.pitchClass)) commonTones++; });
  const bassMovement = a.approxBassPitch !== null && b.approxBassPitch !== null
    ? Math.abs(a.approxBassPitch - b.approxBassPitch) : 0;

  const cost = totalMovement * 1.0 + maxMovement * 1.5 - commonTones * 2.0 + bassMovement * 0.3;
  return { totalMovement, maxMovement, commonTones, bassMovement, changedStrings, cost };
}

const CANDIDATE_POOL_SIZE = 18;

/** Generate playable candidates for one chord, widening the search if the
 *  instrument genuinely can't produce enough (or any) options - e.g. very
 *  few strings, or a filtered mode like "open" with no open-string option. */
function generateCandidates(
  tuning: Tuning, numFrets: number, root: PitchClass, formula: ChordFormula,
  profile: ModeProfile, baseMaxFretSpan: number,
): { candidates: Voicing[]; usedFallback: boolean } {
  const tones = getChordTones(root, formula);
  let span = baseMaxFretSpan;
  let pool: Voicing[] = [];
  for (let attempt = 0; attempt < 4; attempt++) {
    pool = findVoicings(tuning, numFrets, tones, root, { maxFretSpan: span, maxResults: 60 });
    if (pool.length > 0) break;
    span += 3; // widen the stretch allowance and try again
  }

  let filtered = profile.filter ? pool.filter(profile.filter) : pool;
  let usedFallback = false;
  if (filtered.length === 0 && pool.length > 0) {
    filtered = pool; // nothing matched the preferred style - fall back to any playable voicing
    usedFallback = true;
  }

  const sorted = [...filtered].sort((a, b) => profile.nodeCost(a) - profile.nodeCost(b));
  return { candidates: sorted.slice(0, CANDIDATE_POOL_SIZE), usedFallback };
}

export interface OptimizedChord {
  slot: ChordSlot;
  chosen: Voicing | null;
  alternatives: Voicing[];
  locked: boolean;
  usedFallback: boolean;
}

export interface OptimizedProgression {
  chords: OptimizedChord[];
  transitions: (TransitionInfo | null)[]; // length chords.length - 1
}

export interface OptimizeOptions {
  mode: VoicingModeKey;
  maxFretSpan?: number;
  /** Per-chord locked voicing (same length/order as `slots`), or undefined/null for "let the optimiser choose". */
  locked?: (Voicing | null | undefined)[];
}

/**
 * The main entry point: turn a sequence of chords into an optimised
 * sequence of voicings for the given instrument.
 */
export function optimizeProgression(
  tuning: Tuning, numFrets: number, slots: ChordSlot[], options: OptimizeOptions,
): OptimizedProgression {
  const profile = profileFor(options.mode);
  const baseSpan = options.maxFretSpan ?? 4;
  const numStrings = tuning.length;

  const perChord = slots.map((slot, i) => {
    const lockedVoicing = options.locked?.[i];
    if (lockedVoicing) {
      return { candidates: [lockedVoicing], usedFallback: false, locked: true };
    }
    const { candidates, usedFallback } = generateCandidates(tuning, numFrets, slot.root, slot.formula, profile, baseSpan);
    return { candidates, usedFallback, locked: false };
  });

  // Dynamic programming over chords x candidates: dp[i][k] = cheapest total
  // cost of a path ending at candidate k of chord i.
  const dp: number[][] = [];
  const backpointer: number[][] = [];

  perChord.forEach((chordData, i) => {
    const costs: number[] = [];
    const backs: number[] = [];
    chordData.candidates.forEach((cand) => {
      const node = profile.nodeCost(cand);
      if (i === 0) {
        costs.push(node);
        backs.push(-1);
        return;
      }
      let best = Infinity;
      let bestJ = -1;
      perChord[i - 1].candidates.forEach((prevCand, j) => {
        const edge = transitionBetween(prevCand, cand, numStrings).cost * profile.edgeScale;
        const total = dp[i - 1][j] + edge + node;
        if (total < best) { best = total; bestJ = j; }
      });
      costs.push(best);
      backs.push(bestJ);
    });
    dp.push(costs);
    backpointer.push(backs);
  });

  // Backtrack from the cheapest final candidate.
  const n = slots.length;
  const chosenIndices: number[] = new Array(n).fill(-1);
  if (n > 0) {
    const lastCosts = dp[n - 1];
    let bestK = 0;
    let bestCost = Infinity;
    lastCosts.forEach((c, k) => { if (c < bestCost) { bestCost = c; bestK = k; } });
    chosenIndices[n - 1] = lastCosts.length > 0 ? bestK : -1;
    for (let i = n - 1; i > 0; i--) {
      chosenIndices[i - 1] = chosenIndices[i] >= 0 ? backpointer[i][chosenIndices[i]] : -1;
    }
  }

  const chords: OptimizedChord[] = slots.map((slot, i) => {
    const chordData = perChord[i];
    const idx = chosenIndices[i];
    const chosen = idx >= 0 && chordData.candidates[idx] ? chordData.candidates[idx] : null;
    return {
      slot,
      chosen,
      alternatives: chordData.candidates,
      locked: chordData.locked,
      usedFallback: chordData.usedFallback,
    };
  });

  const transitions: (TransitionInfo | null)[] = [];
  for (let i = 0; i < chords.length - 1; i++) {
    const a = chords[i].chosen;
    const b = chords[i + 1].chosen;
    transitions.push(a && b ? transitionBetween(a, b, numStrings) : null);
  }

  return { chords, transitions };
}

/** Handy re-export so UI code doesn't need to import from voicing.ts separately. */
export { buildStringPitchOffsets };
export type { VoicingFilterOptions };
