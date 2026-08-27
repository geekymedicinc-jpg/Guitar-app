export default function ScaleLegend() {
  return (
    <div className="legend">
      <span className="legend-item">
        <span className="legend-dot fb-degree-scale-root" />
        Root
      </span>
      <span className="legend-item">
        <span className="legend-dot fb-degree-scale-tone" />
        Other scale tones
      </span>
      <span className="legend-item">
        <span className="legend-dot fb-degree-scale-characteristic" />
        Characteristic note
      </span>
    </div>
  );
}
