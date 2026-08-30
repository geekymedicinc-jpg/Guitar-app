import { SCALE_LIBRARY } from '../../theory/scaleFormulas';
import { pitchClassToName } from '../../theory/notes';
import type { PitchClass } from '../../theory/types';
import type { GenerationMode, MelodyLengthBars, StyleId, DifficultyId } from '../../theory/melody';
import { STYLE_ORDER, STYLE_PROFILES, DIFFICULTY_PROFILES } from '../../theory/melody';

const ROOTS: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LENGTHS: MelodyLengthBars[] = [1, 2, 4, 8];

interface MelodyControlsProps {
  root: PitchClass;
  onRootChange: (pc: PitchClass) => void;
  scaleId: string;
  onScaleIdChange: (id: string) => void;
  mode: GenerationMode;
  onModeChange: (m: GenerationMode) => void;
  style: StyleId;
  onStyleChange: (s: StyleId) => void;
  lengthBars: MelodyLengthBars;
  onLengthBarsChange: (n: MelodyLengthBars) => void;
  difficulty: DifficultyId;
  onDifficultyChange: (d: DifficultyId) => void;
  onGenerate: () => void;
}

export default function MelodyControls({
  root, onRootChange, scaleId, onScaleIdChange, mode, onModeChange,
  style, onStyleChange, lengthBars, onLengthBarsChange, difficulty, onDifficultyChange, onGenerate,
}: MelodyControlsProps) {
  return (
    <section className="panel">
      <h2>Melody &amp; Riff Creator</h2>

      <div className="field">
        <span>Key / root note</span>
        <div className="root-grid">
          {ROOTS.map((pc) => (
            <button key={pc} type="button" className={`root-btn${pc === root ? ' active' : ''}`} onClick={() => onRootChange(pc)}>
              {pitchClassToName(pc)}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Scale</span>
        <select value={scaleId} onChange={(e) => onScaleIdChange(e.target.value)}>
          <optgroup label="Common">
            {SCALE_LIBRARY.filter((f) => f.category === 'common').map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </optgroup>
          <optgroup label="Modes">
            {SCALE_LIBRARY.filter((f) => f.category === 'modes').map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </optgroup>
          <optgroup label="Minor scales">
            {SCALE_LIBRARY.filter((f) => f.category === 'minor').map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </optgroup>
          <optgroup label="Additional">
            {SCALE_LIBRARY.filter((f) => f.category === 'additional').map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </optgroup>
        </select>
      </label>

      <div className="field">
        <span>Mode</span>
        <div className="toggle-group">
          <button type="button" className={mode === 'scaleOnly' ? 'active' : ''} onClick={() => onModeChange('scaleOnly')}>Scale Only</button>
          <button type="button" className={mode === 'overProgression' ? 'active' : ''} onClick={() => onModeChange('overProgression')}>Over Progression</button>
        </div>
      </div>

      <label className="field">
        <span>Style</span>
        <select value={style} onChange={(e) => onStyleChange(e.target.value as StyleId)}>
          {STYLE_ORDER.map((id) => <option key={id} value={id}>{STYLE_PROFILES[id].label}</option>)}
        </select>
      </label>

      <div className="field">
        <span>Length</span>
        <div className="toggle-group">
          {LENGTHS.map((n) => (
            <button key={n} type="button" className={lengthBars === n ? 'active' : ''} onClick={() => onLengthBarsChange(n)}>
              {n} bar{n > 1 ? 's' : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Difficulty</span>
        <div className="toggle-group">
          {(['beginner', 'intermediate', 'advanced'] as DifficultyId[]).map((d) => (
            <button key={d} type="button" className={difficulty === d ? 'active' : ''} onClick={() => onDifficultyChange(d)}>
              {DIFFICULTY_PROFILES[d].label}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="secondary-btn generate-btn" onClick={onGenerate}>Generate Melody</button>
    </section>
  );
}
