/**
 * Maps an abstract melody plan (pitch classes + scale steps, no fretboard
 * knowledge) onto real string/fret positions for ANY tuning/string count.
 *
 * A single pitch class can exist in many places on the neck, so this is a
 * path-optimisation problem: for every note, collect every playable
 * candidate (string, fret) within the chosen fret range, then run a
 * shortest-path search (dynamic programming, same shape as
 * voiceLeading.ts's chord-to-chord optimiser) over candidates x notes that
 * minimises fret movement, string changes and contour-breaking jumps while
 * respecting the difficulty's fret-span/leap tolerance.
 */
import type { FretRange, PitchClass, Tuning } from '../types';
import { noteAtFret } from '../fretboard';
import { buildStringPitchOffsets } from '../voicing';
import type { DifficultyProfile } from './styleProfiles';
import type { MelodyNoteEvent, MelodyPlanNote } from './types';

interface Candidate {
  stringIndex: number;
  fret: number;
  absolutePitch: number;
}

const MAX_CANDIDATES_PER_NOTE = 24;

function candidatesForPitchClass(tuning: Tuning, range: FretRange, pc: PitchClass, offsets: number[]): Candidate[] {
  const out: Candidate[] = [];
  tuning.forEach((openPc, stringIndex) => {
    for (let fret = range.start; fret <= range.end; fret++) {
      if (noteAtFret(openPc, fret) === pc) out.push({ stringIndex, fret, absolutePitch: offsets[stringIndex] + fret });
    }
  });
  return out;
}

/** Cap a candidate list to a manageable size, keeping an even spread across
 *  the fret range rather than an arbitrary prefix (only matters for large
 *  string counts x wide fret ranges - most real instruments never hit this). */
function capCandidates(candidates: Candidate[]): Candidate[] {
  if (candidates.length <= MAX_CANDIDATES_PER_NOTE) return candidates;
  const sorted = [...candidates].sort((a, b) => a.fret - b.fret);
  const step = sorted.length / MAX_CANDIDATES_PER_NOTE;
  const picked: Candidate[] = [];
  for (let i = 0; i < MAX_CANDIDATES_PER_NOTE; i++) picked.push(sorted[Math.floor(i * step)]);
  return picked;
}

/** A sensible default fret window when the user hasn't chosen a custom range. */
export function autoFretRange(numFrets: number, difficulty: DifficultyProfile): FretRange {
  const width = difficulty.id === 'beginner' ? 4 : difficulty.id === 'intermediate' ? 6 : 8;
  const start = 0;
  return { start, end: Math.max(start, Math.min(numFrets, start + width)) };
}

export function clampFretRangeToInstrument(range: FretRange, numFrets: number): FretRange {
  const start = Math.max(0, Math.min(range.start, numFrets));
  const end = Math.max(start, Math.min(range.end, numFrets));
  return { start, end };
}

/**
 * Resolve every non-rest note in `plan` to a concrete string/fret. Every
 * note is guaranteed a position: if its pitch class genuinely doesn't occur
 * anywhere in the requested range (a very narrow custom range, or a
 * single-string instrument), the search widens to the whole fretboard for
 * that one note only, rather than leaving a hole in the phrase.
 */
export function mapPlanToFretboard(
  plan: MelodyPlanNote[],
  tuning: Tuning,
  numFrets: number,
  fretRange: FretRange,
  difficulty: DifficultyProfile,
): MelodyNoteEvent[] {
  const range = clampFretRangeToInstrument(fretRange, numFrets);
  const offsets = buildStringPitchOffsets(tuning);
  const mid = (range.start + range.end) / 2;

  const pitched = plan.map((note, index) => ({ note, index })).filter((x) => !x.note.isRest);
  const candidateLists: Candidate[][] = pitched.map(({ note }) => {
    let list = candidatesForPitchClass(tuning, range, note.pitchClass!, offsets);
    if (list.length === 0) list = candidatesForPitchClass(tuning, { start: 0, end: numFrets }, note.pitchClass!, offsets);
    return capCandidates(list);
  });

  const dp: number[][] = [];
  const back: number[][] = [];
  pitched.forEach(({ note }, idx) => {
    const cands = candidateLists[idx];
    const costs: number[] = [];
    const backs: number[] = [];
    cands.forEach((cand) => {
      const nodeCost = Math.abs(cand.fret - mid) * 0.2;
      if (idx === 0) { costs.push(nodeCost); backs.push(-1); return; }
      const prevCands = candidateLists[idx - 1];
      const prevNote = pitched[idx - 1].note;
      const intendedDir = Math.sign((note.stepIndex ?? 0) - (prevNote.stepIndex ?? 0));
      let best = Infinity;
      let bestJ = -1;
      prevCands.forEach((prevCand, pj) => {
        const fretDist = Math.abs(cand.fret - prevCand.fret);
        const stringChange = cand.stringIndex !== prevCand.stringIndex ? 1 : 0;
        const actualDir = Math.sign(cand.absolutePitch - prevCand.absolutePitch);
        const contourPenalty = intendedDir !== 0 && actualDir !== 0 && actualDir !== intendedDir ? 3 : 0;
        const overSpan = Math.max(0, fretDist - difficulty.maxFretSpanFromPrevious);
        const edge = fretDist * 0.5 + stringChange * difficulty.preferAdjacentStrings * 1.5 + contourPenalty + overSpan * 2;
        const total = dp[idx - 1][pj] + edge + nodeCost;
        if (total < best) { best = total; bestJ = pj; }
      });
      costs.push(best);
      backs.push(bestJ);
    });
    dp.push(costs);
    back.push(backs);
  });

  const n = pitched.length;
  const chosenCandidateIndex: number[] = new Array(n).fill(-1);
  if (n > 0) {
    const lastCosts = dp[n - 1];
    let bestK = 0;
    let bestCost = Infinity;
    lastCosts.forEach((c, k) => { if (c < bestCost) { bestCost = c; bestK = k; } });
    chosenCandidateIndex[n - 1] = lastCosts.length > 0 ? bestK : -1;
    for (let idx = n - 1; idx > 0; idx--) {
      const cur = chosenCandidateIndex[idx];
      chosenCandidateIndex[idx - 1] = cur >= 0 && back[idx][cur] >= 0 ? back[idx][cur] : 0;
    }
  }

  const resolvedByPlanIndex = new Map<number, Candidate>();
  pitched.forEach(({ index }, idx) => {
    const ci = chosenCandidateIndex[idx];
    const cand = ci >= 0 ? candidateLists[idx][ci] : candidateLists[idx][0];
    if (cand) resolvedByPlanIndex.set(index, cand);
  });

  return plan.map((note, index) => {
    const cand = resolvedByPlanIndex.get(index);
    return {
      ...note,
      stringIndex: cand ? cand.stringIndex : null,
      fret: cand ? cand.fret : null,
      absolutePitch: cand ? cand.absolutePitch : null,
    };
  });
}
