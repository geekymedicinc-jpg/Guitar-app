/** Presentation-only: turn a duration in sixteenth-note ticks into a
 *  readable note-value label (e.g. 4 -> "1/4", 2 -> "1/8"). */
const KNOWN_LABELS: Record<number, string> = {
  16: '1', 12: 'dotted 1/2', 8: '1/2', 6: 'dotted 1/4', 4: '1/4', 3: 'dotted 1/8', 2: '1/8', 1: '1/16',
};

export function durationTicksToLabel(ticks: number): string {
  return KNOWN_LABELS[ticks] ?? `${ticks}/16`;
}
