import type { FretRange } from '../../theory/types';

export type RangeMode = 'generated' | 'custom';
export type OutsideMode = 'dim' | 'hide' | 'show';

interface PositionControlsProps {
  numFrets: number;
  positions: FretRange[];
  positionIndex: number;
  onPositionIndexChange: (i: number) => void;
  rangeMode: RangeMode;
  onRangeModeChange: (m: RangeMode) => void;
  customRange: FretRange;
  onCustomRangeChange: (r: FretRange) => void;
  connectPositions: boolean;
  onConnectPositionsChange: (v: boolean) => void;
  outsideMode: OutsideMode;
  onOutsideModeChange: (m: OutsideMode) => void;
}

export default function PositionControls({
  numFrets, positions, positionIndex, onPositionIndexChange,
  rangeMode, onRangeModeChange, customRange, onCustomRangeChange,
  connectPositions, onConnectPositionsChange,
  outsideMode, onOutsideModeChange,
}: PositionControlsProps) {
  const active = positions[positionIndex] ?? { start: 0, end: numFrets };

  return (
    <section className="panel">
      <h2>Learn by Position</h2>

      <div className="field">
        <div className="toggle-group">
          <button type="button" className={rangeMode === 'generated' ? 'active' : ''} onClick={() => onRangeModeChange('generated')}>
            Positions
          </button>
          <button type="button" className={rangeMode === 'custom' ? 'active' : ''} onClick={() => onRangeModeChange('custom')}>
            Custom fret range
          </button>
        </div>
      </div>

      {rangeMode === 'generated' ? (
        <div className="field">
          <span>Frets {active.start}–{active.end}</span>
          <div className="position-nav">
            <button type="button" onClick={() => onPositionIndexChange(positionIndex - 1)} disabled={positionIndex <= 0}>
              ← Previous
            </button>
            <span className="position-nav-count">Position {positionIndex + 1} of {positions.length}</span>
            <button type="button" onClick={() => onPositionIndexChange(positionIndex + 1)} disabled={positionIndex >= positions.length - 1}>
              Next →
            </button>
          </div>
        </div>
      ) : (
        <div className="field">
          <span>Show frets</span>
          <div className="custom-range-row">
            <input
              type="number" min={0} max={numFrets} value={customRange.start}
              onChange={(e) => onCustomRangeChange({ start: Number(e.target.value), end: customRange.end })}
              aria-label="Custom range start fret"
            />
            <span>to</span>
            <input
              type="number" min={0} max={numFrets} value={customRange.end}
              onChange={(e) => onCustomRangeChange({ start: customRange.start, end: Number(e.target.value) })}
              aria-label="Custom range end fret"
            />
          </div>
        </div>
      )}

      <div className="field">
        <label className="checkbox-field">
          <input type="checkbox" checked={connectPositions} onChange={(e) => onConnectPositionsChange(e.target.checked)} />
          <span>Connect Positions (show a small overlap into neighbouring frets)</span>
        </label>
      </div>

      <div className="field">
        <span>Notes outside this range</span>
        <div className="toggle-group">
          <button type="button" className={outsideMode === 'dim' ? 'active' : ''} onClick={() => onOutsideModeChange('dim')}>Dim</button>
          <button type="button" className={outsideMode === 'hide' ? 'active' : ''} onClick={() => onOutsideModeChange('hide')}>Position Only</button>
          <button type="button" className={outsideMode === 'show' ? 'active' : ''} onClick={() => onOutsideModeChange('show')}>Show all</button>
        </div>
      </div>
    </section>
  );
}
