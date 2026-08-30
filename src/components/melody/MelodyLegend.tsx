export default function MelodyLegend() {
  return (
    <div className="legend">
      <span className="legend-item"><span className="legend-dot fb-degree-melody-current" />Now playing</span>
      <span className="legend-item"><span className="legend-dot fb-degree-melody-next" />Next note</span>
      <span className="legend-item"><span className="legend-dot fb-degree-scale-root" />Root</span>
      <span className="legend-item"><span className="legend-dot fb-degree-scale-tone" />Other note in the phrase</span>
    </div>
  );
}
