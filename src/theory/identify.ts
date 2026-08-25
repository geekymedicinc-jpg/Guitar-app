/**
 * Chord identification: given a set of notes actually being played (e.g.
 * tapped on the fretboard), work out what chord(s) they could be.
 *
 * This is deliberately generic: it tries every one of the played notes as a
 * possible root, against every known chord formula, and keeps the
 * interpretations where every played note is explained by the formula (no
 * "wrong" notes). Multiple reasonable interpretations are returned, ranked,
 * rather than pretending there's one right answer.
 */
import type { ChordFormula, ChordMatch, PitchClass } from './types';
import { CHORD_FORMULAS } from './chordFormulas';
import { getChordPitchClasses } from './chordTones';
import { pitchClassToName } from './notes';

export interface IdentifyOptions {
  /** Extra pitch classes to also try as roots even if not played (rare "rootless voicing" case). Off by default. */
  allowUnplayedRoot?: boolean;
  maxResults?: number;
}

/**
 * @param playedPitchClasses distinct pitch classes currently sounding (any order)
 * @param bassPitchClass the lowest-sounding played note, used to detect inversions/slash chords
 */
export function identifyChord(
  playedPitchClasses: PitchClass[],
  bassPitchClass: PitchClass | null,
  options: IdentifyOptions = {},
): ChordMatch[] {
  const played = new Set(playedPitchClasses);
  if (played.size === 0) return [];

  const candidateRoots = options.allowUnplayedRoot
    ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    : [...played];

  const matches: ChordMatch[] = [];

  for (const root of candidateRoots) {
    for (const formula of CHORD_FORMULAS) {
      const chordPcs = getChordPitchClasses(root, formula);
      // Every played note must be explained by the chord - no foreign notes allowed.
      let hasForeignNote = false;
      for (const pc of played) {
        if (!chordPcs.has(pc)) { hasForeignNote = true; break; }
      }
      if (hasForeignNote) continue;

      const missingCount = chordPcs.size - played.size;
      if (missingCount < 0) continue; // shouldn't happen, guards against duplicate-pc formulas

      const rootPlayed = played.has(root);
      const bassIsRoot = bassPitchClass !== null && bassPitchClass === root;

      // Scoring: prefer fewer omitted notes, more common chord types, root actually sounding,
      // and (mildly) the root being in the bass. All heuristic - see identify.test.ts for
      // concrete expected rankings on standard examples.
      const score =
        -missingCount * 6 -
        formula.commonness * 2 +
        (rootPlayed ? 3 : 0) +
        (bassIsRoot ? 2 : 0) +
        played.size * 1;

      matches.push({
        rootPitchClass: root,
        formula,
        name: buildChordName(root, formula, bassPitchClass),
        isInversion: bassPitchClass !== null && bassPitchClass !== root,
        bassPitchClass: bassPitchClass ?? root,
        missingCount,
        score,
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);

  // De-duplicate by resulting name (root+formula pairs are already unique, but keep this robust).
  const seen = new Set<string>();
  const deduped = matches.filter((m) => {
    const key = `${m.rootPitchClass}-${m.formula.id}-${m.bassPitchClass}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return deduped.slice(0, options.maxResults ?? 5);
}

function buildChordName(root: PitchClass, formula: ChordFormula, bassPitchClass: PitchClass | null): string {
  const rootName = pitchClassToName(root);
  const base = `${rootName}${formula.symbol}`;
  if (bassPitchClass !== null && bassPitchClass !== root) {
    return `${base}/${pitchClassToName(bassPitchClass)}`;
  }
  return base;
}
