import type { ScalePathDirection } from '../../theory/scalePath';
import type { FretRange } from '../../theory/types';

interface ScalePathControlsProps {
  direction: ScalePathDirection;
  onDirectionChange: (d: ScalePathDirection) => void;
  onNextPath: () => void;
  pathLength: number;
  altCount: number;
  range: FretRange;
}

export default function ScalePathControls({
  direction, onDirectionChange, onNextPath, pathLength, altCount, range,
}: ScalePathControlsProps) {
  return (
    <section className="panel">
      <h2>Scale Path</h2>
      <p className="hint">One practical route through the scale across frets {range.start}–{range.end}, ascending pitch throughout.</p>

      <div className="field">
        <span>Direction</span>
        <div className="toggle-group">
          <button type="button" className={direction === 'ascending' ? 'active' : ''} onClick={() => onDirectionChange('ascending')}>Ascending</button>
          <button type="button" className={direction === 'descending' ? 'active' : ''} onClick={() => onDirectionChange('descending')}>Descending</button>
          <button type="button" className={direction === 'both' ? 'active' : ''} onClick={() => onDirectionChange('both')}>Both</button>
        </div>
      </div>

      <div className="field">
        <button type="button" className="secondary-btn" onClick={onNextPath} disabled={altCount <= 1}>
          Next Path
        </button>
        {altCount > 1 && <span className="path-alt-count"> ({altCount} fingerings available in this range)</span>}
      </div>

      {pathLength === 0 && <p className="hint">No scale notes found in this fret range - try a wider range.</p>}
    </section>
  );
}
