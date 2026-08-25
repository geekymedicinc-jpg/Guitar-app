import { CHORD_FORMULAS } from '../theory/chordFormulas';
import { pitchClassToName } from '../theory/notes';
import type { PitchClass } from '../theory/types';

const ROOTS: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const COMMON = CHORD_FORMULAS.filter((f) => f.commonness <= 2);
const ADVANCED = CHORD_FORMULAS.filter((f) => f.commonness > 2);

interface ChordControlsProps {
  root: PitchClass;
  onRootChange: (pc: PitchClass) => void;
  formulaId: string;
  onFormulaChange: (id: string) => void;
  showMode: 'tones' | 'shapes';
  onShowModeChange: (mode: 'tones' | 'shapes') => void;
}

export default function ChordControls({
  root, onRootChange, formulaId, onFormulaChange, showMode, onShowModeChange,
}: ChordControlsProps) {
  return (
    <section className="panel">
      <h2>Choose a chord</h2>

      <div className="field">
        <span>Root note</span>
        <div className="root-grid">
          {ROOTS.map((pc) => (
            <button
              key={pc}
              type="button"
              className={`root-btn${pc === root ? ' active' : ''}`}
              onClick={() => onRootChange(pc)}
            >
              {pitchClassToName(pc)}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Chord type</span>
        <select value={formulaId} onChange={(e) => onFormulaChange(e.target.value)}>
          <optgroup label="Common">
            {COMMON.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </optgroup>
          <optgroup label="Extended / advanced">
            {ADVANCED.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </optgroup>
        </select>
      </label>

      <div className="field">
        <span>Fretboard view</span>
        <div className="toggle-group">
          <button
            type="button"
            className={showMode === 'tones' ? 'active' : ''}
            onClick={() => onShowModeChange('tones')}
          >
            Show chord tones
          </button>
          <button
            type="button"
            className={showMode === 'shapes' ? 'active' : ''}
            onClick={() => onShowModeChange('shapes')}
          >
            Show playable shapes
          </button>
        </div>
      </div>
    </section>
  );
}
