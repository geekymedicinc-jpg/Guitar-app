import type { ScaleFormula, ScaleTone } from '../../theory/types';

interface ScaleInfoPanelProps {
  label: string;
  tones: ScaleTone[];
  formula: ScaleFormula;
}

export default function ScaleInfoPanel({ label, tones, formula }: ScaleInfoPanelProps) {
  return (
    <section className="panel scale-info-panel">
      <h2 className="scale-info-heading">{label}</h2>
      <div className="scale-info-row">
        <span className="scale-info-label">Notes</span>
        <span className="scale-info-value">{tones.map((t) => t.name).join(' – ')}</span>
      </div>
      <div className="scale-info-row">
        <span className="scale-info-label">Formula</span>
        <span className="scale-info-value">{tones.map((t) => t.degree).join(' – ')}</span>
      </div>
      {formula.description && (
        <p className="scale-info-description">{formula.description}</p>
      )}
    </section>
  );
}
