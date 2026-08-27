/**
 * "Learn by position" fret-range generation. This has zero knowledge of
 * scales, chords, or any particular instrument's box shapes (no CAGED, no
 * guitar-specific patterns) - it just divides an arbitrary fret count into
 * overlapping, manageable regions, purely from numbers. The same function
 * works identically for a 12-fret ukulele, a 15-fret cigar box guitar, or a
 * 24-fret guitar.
 */
import type { FretRange } from './types';

export type { FretRange };

const DEFAULT_WINDOW_SPAN = 4; // a position covers `windowSpan + 1` frets (e.g. 0-4 = 5 frets)
const DEFAULT_STEP = 3; // each successive position starts this many frets later

/**
 * Divide 0..numFrets into overlapping fret regions, e.g. for a 20-fret
 * instrument (defaults): [0-4], [3-7], [6-10], [9-13], [12-16], [15-19],
 * [16-20]. Adjacent positions always share a couple of frets so the player
 * can see how one position connects into the next.
 */
export function generatePositions(
  numFrets: number,
  windowSpan: number = DEFAULT_WINDOW_SPAN,
  step: number = DEFAULT_STEP,
): FretRange[] {
  if (numFrets <= 0) return [{ start: 0, end: 0 }];
  const positions: FretRange[] = [];
  let start = 0;
  for (;;) {
    const end = Math.min(start + windowSpan, numFrets);
    const previous = positions[positions.length - 1];
    if (!previous || previous.start !== start || previous.end !== end) {
      positions.push({ start, end });
    }
    if (end >= numFrets) break;
    start += step;
    if (start > numFrets) break;
  }
  return positions;
}

/** Clamp an arbitrary user-chosen fret range to a valid, ordered range within 0..numFrets. */
export function clampFretRange(range: FretRange, numFrets: number): FretRange {
  const start = Math.max(0, Math.min(range.start, numFrets));
  const end = Math.max(start, Math.min(range.end, numFrets));
  return { start, end };
}

/**
 * "Connect Positions": expand a fret range by a small overlap into the
 * neighbouring region(s) on either side, clamped to the fretboard itself.
 * Purely arithmetic on fret numbers - no per-instrument special-casing.
 */
export function connectRange(range: FretRange, numFrets: number, overlap = 2): FretRange {
  return {
    start: Math.max(0, range.start - overlap),
    end: Math.min(numFrets, range.end + overlap),
  };
}
