/** How a scale note marker's label is rendered. Presentation-only. */
export type ScaleDisplayMode = 'names' | 'degrees' | 'both';

export function scaleDisplayText(tone: { name: string; degree: string }, mode: ScaleDisplayMode): string {
  if (mode === 'names') return tone.name;
  if (mode === 'degrees') return tone.degree;
  return `${tone.name}\n${tone.degree}`; // rendered as two lines, see .fb-note-both in App.css
}
