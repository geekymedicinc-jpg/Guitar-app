import type { DegreeCategory } from './degreeStyle';

const ITEMS: { category: DegreeCategory; label: string }[] = [
  { category: 'root', label: 'Root' },
  { category: 'third', label: '3rd' },
  { category: 'fifth', label: '5th' },
  { category: 'seventh', label: '7th' },
  { category: 'sixth', label: '6th' },
  { category: 'sus', label: 'Sus (2nd/4th)' },
  { category: 'extension', label: 'Extension (9/11/13)' },
];

export default function Legend() {
  return (
    <div className="legend">
      {ITEMS.map((item) => (
        <span className="legend-item" key={item.category}>
          <span className={`legend-dot fb-degree-${item.category}`} />
          {item.label}
        </span>
      ))}
      <span className="legend-item">
        <span className="legend-dot fb-mute-swatch">✕</span>
        Muted string
      </span>
    </div>
  );
}
