import { useState } from 'react';
import type { ProgressionCategory, ProgressionDefinition } from '../../theory/progressions';
import type { Key, KeyMode, PitchClass } from '../../theory/types';
import { pitchClassToName } from '../../theory/notes';
import ProgressionLibraryPicker from '../progressions/ProgressionLibraryPicker';
import ProgressionBuilder from '../progressions/ProgressionBuilder';

const ROOTS: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

interface ProgressionModePanelProps {
  keyRoot: PitchClass;
  onKeyRootChange: (pc: PitchClass) => void;
  keyMode: KeyMode;
  onKeyModeChange: (m: KeyMode) => void;
  workingProgression: string[];
  onWorkingProgressionChange: (tokens: string[]) => void;
  activeLibraryId: string | null;
  onActiveLibraryIdChange: (id: string | null) => void;
}

/**
 * "Over Progression" mode reuses the EXISTING chord-progression engine and
 * picker/builder UI verbatim (see components/progressions/) rather than
 * duplicating it - this is just a thin wrapper that also lets the melody
 * generator know which key/progression is active.
 */
export default function ProgressionModePanel({
  keyRoot, onKeyRootChange, keyMode, onKeyModeChange,
  workingProgression, onWorkingProgressionChange, activeLibraryId, onActiveLibraryIdChange,
}: ProgressionModePanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<ProgressionCategory | 'All'>('All');
  const [builderOpen, setBuilderOpen] = useState(false);
  const musicKey: Key = { tonic: keyRoot, mode: keyMode };

  function handleSelectProgression(p: ProgressionDefinition) {
    onWorkingProgressionChange([...p.chords]);
    onActiveLibraryIdChange(p.id);
  }
  function handleBuilderChange(tokens: string[]) {
    onWorkingProgressionChange(tokens);
    onActiveLibraryIdChange(null);
  }

  return (
    <section className="panel">
      <h2>Progression</h2>
      <div className="field">
        <span>Key root</span>
        <div className="root-grid">
          {ROOTS.map((pc) => (
            <button key={pc} type="button" className={`root-btn${pc === keyRoot ? ' active' : ''}`} onClick={() => onKeyRootChange(pc)}>
              {pitchClassToName(pc)}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>Key mode</span>
        <div className="toggle-group">
          <button type="button" className={keyMode === 'major' ? 'active' : ''} onClick={() => onKeyModeChange('major')}>Major</button>
          <button type="button" className={keyMode === 'minor' ? 'active' : ''} onClick={() => onKeyModeChange('minor')}>Minor</button>
        </div>
      </div>

      <ProgressionLibraryPicker
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        activeLibraryId={activeLibraryId}
        onSelectProgression={handleSelectProgression}
        musicKey={musicKey}
      />

      <button
        type="button"
        className="disclosure-toggle"
        onClick={() => setBuilderOpen((v) => !v)}
        aria-expanded={builderOpen}
        style={{ marginTop: 10 }}
      >
        <span>Build your own progression</span>
        <span className="disclosure-arrow">{builderOpen ? '▲' : '▼'}</span>
      </button>
      {builderOpen && (
        <div className="disclosure-body">
          <ProgressionBuilder romanTokens={workingProgression} onChange={handleBuilderChange} musicKey={musicKey} />
        </div>
      )}
      {workingProgression.length === 0 && (
        <p className="hint">Pick a progression above (or build your own) so the melody knows which chords to target.</p>
      )}
    </section>
  );
}
