import { PROGRESSION_CATEGORIES, PROGRESSION_LIBRARY, resolveProgression } from '../../theory/progressions';
import type { ProgressionCategory, ProgressionDefinition } from '../../theory/progressions';
import type { Key } from '../../theory/types';

interface ProgressionLibraryPickerProps {
  categoryFilter: ProgressionCategory | 'All';
  onCategoryFilterChange: (c: ProgressionCategory | 'All') => void;
  activeLibraryId: string | null;
  onSelectProgression: (p: ProgressionDefinition) => void;
  musicKey: Key;
}

export default function ProgressionLibraryPicker({
  categoryFilter, onCategoryFilterChange, activeLibraryId, onSelectProgression, musicKey,
}: ProgressionLibraryPickerProps) {
  const visible = categoryFilter === 'All'
    ? PROGRESSION_LIBRARY
    : PROGRESSION_LIBRARY.filter((p) => p.categories.includes(categoryFilter));

  return (
    <div>
      <div className="category-chips">
        <button
          type="button"
          className={`chip${categoryFilter === 'All' ? ' active' : ''}`}
          onClick={() => onCategoryFilterChange('All')}
        >
          All
        </button>
        {PROGRESSION_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip${categoryFilter === cat ? ' active' : ''}`}
            onClick={() => onCategoryFilterChange(categoryFilter === cat ? 'All' : cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="progression-list">
        {visible.map((p) => {
          const resolved = resolveProgression(musicKey, p.chords);
          return (
            <button
              key={p.id}
              type="button"
              className={`progression-card${activeLibraryId === p.id ? ' active' : ''}`}
              onClick={() => onSelectProgression(p)}
            >
              <div className="progression-card-name">{p.name}</div>
              <div className="progression-card-roman">{p.chords.join(' – ')}</div>
              <div className="progression-card-chords">{resolved.map((c) => c.name).join(' – ')}</div>
              {p.description && <div className="progression-card-desc">{p.description}</div>}
            </button>
          );
        })}
        {visible.length === 0 && <p className="hint">No progressions in this category yet.</p>}
      </div>
    </div>
  );
}
