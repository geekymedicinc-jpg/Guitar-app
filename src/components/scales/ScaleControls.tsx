import { useState } from 'react';
import { SCALE_LIBRARY } from '../../theory/scaleFormulas';
import type { ScaleCategory } from '../../theory/types';
import { pitchClassToName } from '../../theory/notes';
import type { PitchClass } from '../../theory/types';
import type { ScaleDisplayMode } from './scaleDisplay';

const ROOTS: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const COMMON_SCALES = SCALE_LIBRARY.filter((f) => f.category === 'common');
const MORE_CATEGORIES: { key: ScaleCategory; label: string }[] = [
  { key: 'modes', label: 'Modes' },
  { key: 'minor', label: 'Minor scales' },
  { key: 'additional', label: 'Additional' },
];

interface ScaleControlsProps {
  root: PitchClass;
  onRootChange: (pc: PitchClass) => void;
  scaleId: string;
  onScaleIdChange: (id: string) => void;
  displayMode: ScaleDisplayMode;
  onDisplayModeChange: (m: ScaleDisplayMode) => void;
}

export default function ScaleControls({
  root, onRootChange, scaleId, onScaleIdChange, displayMode, onDisplayModeChange,
}: ScaleControlsProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<ScaleCategory | 'All'>('All');
  const [search, setSearch] = useState('');

  const activeScale = SCALE_LIBRARY.find((f) => f.id === scaleId);
  const activeIsCommon = activeScale?.category === 'common';

  const morePool = SCALE_LIBRARY.filter((f) => f.category !== 'common');
  const searchLower = search.trim().toLowerCase();
  const moreVisible = morePool.filter((f) => {
    if (categoryFilter !== 'All' && f.category !== categoryFilter) return false;
    if (searchLower && !f.name.toLowerCase().includes(searchLower)) return false;
    return true;
  });

  return (
    <section className="panel">
      <h2>Choose a scale</h2>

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

      <div className="field">
        <span>Scale</span>
        <div className="scale-chip-list">
          {COMMON_SCALES.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip${scaleId === f.id ? ' active' : ''}`}
              onClick={() => onScaleIdChange(f.id)}
            >
              {f.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="disclosure-toggle"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          style={{ marginTop: 10 }}
        >
          <span>{!activeIsCommon && activeScale ? `More scales (${activeScale.name} selected)` : 'More scales'}</span>
          <span className="disclosure-arrow">{moreOpen ? '▲' : '▼'}</span>
        </button>

        {moreOpen && (
          <div className="disclosure-body">
            <div className="category-chips">
              <button
                type="button"
                className={`chip${categoryFilter === 'All' ? ' active' : ''}`}
                onClick={() => setCategoryFilter('All')}
              >
                All
              </button>
              {MORE_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`chip${categoryFilter === c.key ? ' active' : ''}`}
                  onClick={() => setCategoryFilter(categoryFilter === c.key ? 'All' : c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Search scales…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '9px 10px', border: '1px solid #cfcfdb', borderRadius: 8, marginBottom: 10, minHeight: 40 }}
            />
            <div className="scale-chip-list">
              {moreVisible.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip${scaleId === f.id ? ' active' : ''}`}
                  onClick={() => onScaleIdChange(f.id)}
                  title={f.description}
                >
                  {f.name}
                </button>
              ))}
              {moreVisible.length === 0 && <p className="hint">No scales match that search.</p>}
            </div>
          </div>
        )}
      </div>

      <div className="field">
        <span>Display</span>
        <div className="toggle-group">
          <button type="button" className={displayMode === 'names' ? 'active' : ''} onClick={() => onDisplayModeChange('names')}>Note Names</button>
          <button type="button" className={displayMode === 'degrees' ? 'active' : ''} onClick={() => onDisplayModeChange('degrees')}>Scale Degrees</button>
          <button type="button" className={displayMode === 'both' ? 'active' : ''} onClick={() => onDisplayModeChange('both')}>Both</button>
        </div>
      </div>
    </section>
  );
}
