/**
 * The chord voicing engine.
 *
 * Given a tuning, a fret count, and a chord's tones, this SEARCHES for
 * playable ways to finger that chord - it does not look anything up in a
 * database. That's what makes it work for any instrument/tuning: the same
 * algorithm produces guitar chord shapes, ukulele shapes, cigar-box shapes,
 * whatever - purely from the tuning's math.
 *
 * Approach (backtracking search):
 *  1. For every string, list the candidate frets that sound a chord tone
 *     (plus always "muted" as an option). Only chord-tone frets are
 *     considered, so every produced voicing sounds ONLY notes belonging to
 *     the chord (no accidental wrong notes).
 *  2. Recursively choose one candidate per string, pruning any branch whose
 *     fretted notes already span more than `maxFretSpan` frets.
 *  3. Score/annotate each complete combination and return the pool, sorted
 *     by a general-purpose "usefulness" score. The UI can re-sort/filter
 *     this pool by other criteria (lowest position, root in bass, etc).
 */
import type { ChordTone, PitchClass, StringSelection, Tuning, Voicing, VoicedString } from './types';
import { noteAtFret } from './fretboard';
import { mod12 } from './notes';

export interface VoicingSearchOptions {
  /** Maximum distance in frets between the lowest and highest FRETTED note. Open strings don't count. */
  maxFretSpan?: number;
  /** Minimum number of strings that must be played (not muted). */
  minStringsPlayed?: number;
  /** Stop collecting once this many raw candidates are found, to keep the search fast. */
  searchCap?: number;
  /** Keep only the top N results after scoring. */
  maxResults?: number;
}

const BASE_DEFAULTS = {
  maxFretSpan: 4,
  searchCap: 6000,
  maxResults: 60,
};

/**
 * Builds a rough, per-string "pitch offset" so we can compare which of two
 * played notes sounds lower/higher across DIFFERENT strings (not just within
 * one string). This assumes the tuning is entered lowest-string-first and
 * that each successive string is tuned to the closest higher pitch (true for
 * every standard tuning we ship as a preset). It will misjudge *absolute*
 * register for a deliberately "re-entrant" tuning (e.g. a 5-string banjo's
 * short drone string, or some ukulele/banjo high-G setups) - pitch-class
 * math (which notes/chords exist) is completely unaffected either way, only
 * the "lowest sounding" ranking heuristic could be off for such tunings.
 */
export function buildStringPitchOffsets(tuning: Tuning): number[] {
  const offsets: number[] = [];
  let running = 0;
  tuning.forEach((pc, i) => {
    if (i === 0) {
      running = pc;
    } else {
      const prevPc = mod12(tuning[i - 1]);
      const step = mod12(pc - prevPc) || 12; // smallest positive step up, treat unison as +12
      running += step;
    }
    offsets.push(running);
  });
  return offsets;
}

function toneMapByPitchClass(tones: ChordTone[]): Map<PitchClass, ChordTone> {
  const map = new Map<PitchClass, ChordTone>();
  // Prefer core tones if a pitch class is somehow listed twice.
  [...tones].sort((a, b) => Number(b.isCore) - Number(a.isCore)).forEach((t) => {
    if (!map.has(t.pitchClass)) map.set(t.pitchClass, t);
  });
  return map;
}

export function findVoicings(
  tuning: Tuning,
  numFrets: number,
  chordTones: ChordTone[],
  rootPitchClass: PitchClass,
  options: VoicingSearchOptions = {},
): Voicing[] {
  const numStrings = tuning.length;
  const opts = {
    ...BASE_DEFAULTS,
    minStringsPlayed: options.minStringsPlayed ?? Math.min(3, numStrings),
    ...options,
  };
  const toneByPc = toneMapByPitchClass(chordTones);
  const allowedPcs = new Set(toneByPc.keys());
  const coreDegreeCount = new Set(chordTones.filter((t) => t.isCore).map((t) => t.degree)).size;
  const minDegreesRequired = Math.min(2, coreDegreeCount);
  const pitchOffsets = buildStringPitchOffsets(tuning);

  // Precompute candidate frets (or "muted") per string.
  const candidatesByString: Array<Array<number | null>> = [];
  for (let s = 0; s < numStrings; s++) {
    const candidates: Array<number | null> = [null]; // muted is always an option
    for (let fret = 0; fret <= numFrets; fret++) {
      if (allowedPcs.has(noteAtFret(tuning[s], fret))) candidates.push(fret);
    }
    candidatesByString.push(candidates);
  }

  const raw: Array<Array<number | null>> = [];
  const chosen: Array<number | null> = new Array(numStrings).fill(null);

  function backtrack(stringIndex: number, minFretted: number, maxFretted: number) {
    if (raw.length >= opts.searchCap) return;
    if (stringIndex === numStrings) {
      raw.push([...chosen]);
      return;
    }
    for (const candidate of candidatesByString[stringIndex]) {
      if (candidate !== null && candidate > 0) {
        const newMin = Math.min(minFretted, candidate);
        const newMax = Math.max(maxFretted, candidate);
        if (newMax - newMin > opts.maxFretSpan) continue; // prune: stretch too wide
        chosen[stringIndex] = candidate;
        backtrack(stringIndex + 1, newMin, newMax);
      } else {
        chosen[stringIndex] = candidate; // null (muted) or 0 (open) never affects span
        backtrack(stringIndex + 1, minFretted, maxFretted);
      }
      if (raw.length >= opts.searchCap) return;
    }
  }
  backtrack(0, Infinity, -Infinity);

  const voicings: Voicing[] = [];
  for (const combo of raw) {
    const playedIdx = combo
      .map((f, i) => ({ f, i }))
      .filter((x) => x.f !== null) as Array<{ f: number; i: number }>;
    if (playedIdx.length < opts.minStringsPlayed) continue;

    const degreesCovered = new Set<string>();
    let minFret: number | null = null;
    let maxFret: number | null = null;
    let hasOpenString = false;
    let bassPc: PitchClass | null = null;
    let bassOffset = Infinity;

    const strings: VoicedString[] = combo.map((f, i) => {
      let selection: StringSelection;
      let pc: PitchClass | null = null;
      let degree = null as VoicedString['degree'];
      if (f === null) {
        selection = { type: 'muted' };
      } else {
        pc = noteAtFret(tuning[i], f);
        const tone = toneByPc.get(pc);
        if (tone) {
          degree = tone.degree;
          if (tone.isCore) degreesCovered.add(tone.degree);
        }
        if (f === 0) {
          selection = { type: 'open' };
          hasOpenString = true;
        } else {
          selection = { type: 'fretted', fret: f };
          minFret = minFret === null ? f : Math.min(minFret, f);
          maxFret = maxFret === null ? f : Math.max(maxFret, f);
        }
        const absPitch = pitchOffsets[i] + f;
        if (absPitch < bassOffset) {
          bassOffset = absPitch;
          bassPc = pc;
        }
      }
      return { stringIndex: i, selection, pitchClass: pc, degree };
    });

    if (degreesCovered.size < minDegreesRequired) continue;

    const fretSpan = minFret !== null && maxFret !== null ? maxFret - minFret : 0;
    const rootInBass = bassPc === rootPitchClass;
    const mutedCount = numStrings - playedIdx.length;

    // Muting a string sandwiched between two played strings is physically awkward
    // (you can't just avoid it by not strumming that far) - penalise those more
    // heavily than muting an outer/edge string, so familiar "skip the low string
    // only" shapes are preferred over shapes with muted gaps in the middle.
    const firstPlayed = playedIdx[0]?.i ?? -1;
    const lastPlayed = playedIdx[playedIdx.length - 1]?.i ?? -1;
    let interiorMutedCount = 0;
    for (let i = firstPlayed + 1; i < lastPlayed; i++) {
      if (combo[i] === null) interiorMutedCount++;
    }

    const score =
      degreesCovered.size * 10 +
      (rootInBass ? 4 : 0) +
      (hasOpenString ? 1 : 0) -
      fretSpan * 1.2 -
      mutedCount * 0.6 -
      interiorMutedCount * 1.5 +
      Math.min(playedIdx.length, 6) * 0.5;

    voicings.push({
      strings,
      minFret,
      maxFret,
      fretSpan,
      distinctDegreesCovered: degreesCovered.size,
      totalRequiredDegrees: coreDegreeCount,
      rootInBass,
      hasOpenString,
      stringsPlayed: playedIdx.length,
      bassPitchClass: bassPc,
      approxBassPitch: bassOffset === Infinity ? null : bassOffset,
      position: minFret ?? 0,
      score,
    });
  }

  voicings.sort((a, b) => b.score - a.score);

  // De-duplicate identical shapes (can happen if two search branches land on the same combo).
  const seen = new Set<string>();
  const deduped: Voicing[] = [];
  for (const v of voicings) {
    const key = v.strings.map((s) => (s.selection.type === 'fretted' ? s.selection.fret : s.selection.type)).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(v);
    if (deduped.length >= opts.maxResults) break;
  }
  return deduped;
}

export type VoicingSortKey = 'best' | 'lowestPosition' | 'lowestSounding' | 'highest' | 'smallestSpan' | 'mostNotes';

export function sortVoicings(voicings: Voicing[], key: VoicingSortKey): Voicing[] {
  const list = [...voicings];
  switch (key) {
    case 'lowestPosition':
      return list.sort((a, b) => a.position - b.position || b.score - a.score);
    case 'lowestSounding':
      return list.sort((a, b) => (a.approxBassPitch ?? Infinity) - (b.approxBassPitch ?? Infinity));
    case 'highest':
      return list.sort((a, b) => (b.approxBassPitch ?? -Infinity) - (a.approxBassPitch ?? -Infinity));
    case 'smallestSpan':
      return list.sort((a, b) => a.fretSpan - b.fretSpan || b.score - a.score);
    case 'mostNotes':
      return list.sort((a, b) => b.stringsPlayed - a.stringsPlayed || b.score - a.score);
    case 'best':
    default:
      return list.sort((a, b) => b.score - a.score);
  }
}

export interface VoicingFilterOptions {
  openOnly?: boolean;
  closedOnly?: boolean;
  rootInBassOnly?: boolean;
  nearFret?: number;
  nearFretTolerance?: number;
}

export function filterVoicings(voicings: Voicing[], opts: VoicingFilterOptions): Voicing[] {
  return voicings.filter((v) => {
    if (opts.openOnly && !v.hasOpenString) return false;
    if (opts.closedOnly && v.hasOpenString) return false;
    if (opts.rootInBassOnly && !v.rootInBass) return false;
    if (opts.nearFret !== undefined) {
      const tolerance = opts.nearFretTolerance ?? 3;
      if (Math.abs(v.position - opts.nearFret) > tolerance) return false;
    }
    return true;
  });
}
