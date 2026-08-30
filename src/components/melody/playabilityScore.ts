/**
 * A simple, deliberately coarse "how hard is this to play" summary for
 * beginners - Easy / Moderate / Advanced - derived from the composed
 * melody's actual fret movement. Presentation-only rounding of numbers the
 * theory layer already computed; no new music theory here.
 */
import type { MelodyNoteEvent } from '../../theory/melody';

export type PlayabilityLabel = 'Easy' | 'Moderate' | 'Advanced';

export function playabilityScore(notes: MelodyNoteEvent[]): PlayabilityLabel {
  const pitched = notes.filter((n) => !n.isRest && n.fret !== null);
  if (pitched.length < 2) return 'Easy';

  let totalMovement = 0;
  let maxJump = 0;
  let stringChanges = 0;
  const frets = pitched.map((n) => n.fret!);
  for (let i = 1; i < pitched.length; i++) {
    const d = Math.abs(frets[i] - frets[i - 1]);
    totalMovement += d;
    if (d > maxJump) maxJump = d;
    if (pitched[i].stringIndex !== pitched[i - 1].stringIndex) stringChanges++;
  }
  const avgMovement = totalMovement / (pitched.length - 1);
  const fretSpan = Math.max(...frets) - Math.min(...frets);
  const stringChangeRate = stringChanges / (pitched.length - 1);

  const score = avgMovement * 1.2 + maxJump * 0.8 + fretSpan * 0.3 + stringChangeRate * 6;
  if (score < 9) return 'Easy';
  if (score < 18) return 'Moderate';
  return 'Advanced';
}
