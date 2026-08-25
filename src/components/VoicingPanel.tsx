import type { Voicing } from '../theory/types';
import type { VoicingFilterOptions, VoicingSortKey } from '../theory/voicing';
import { pitchClassToName } from '../theory/notes';
import { degreeCategory } from './degreeStyle';

interface VoicingPanelProps {
  voicings: Voicing[];
  currentIndex: number;
  onIndexChange: (i: number) => void;
  sortKey: VoicingSortKey;
  onSortKeyChange: (k: VoicingSortKey) => void;
  filters: VoicingFilterOptions;
  onFiltersChange: (f: VoicingFilterOptions) => void;
  maxFretSpan: number;
  onMaxFretSpanChange: (n: number) => void;
  stringNames: string[];
  chordLabel: string;
}

const SORT_OPTIONS: { key: VoicingSortKey; label: string }[] = [
  { key: 'best', label: 'Best match' },
  { key: 'lowestPosition', label: 'Lowest position' },
  { key: 'lowestSounding', label: 'Lowest sounding' },
  { key: 'highest', label: 'Highest' },
  { key: 'smallestSpan', label: 'Smallest fret span (easiest)' },
  { key: 'mostNotes', label: 'Most strings played' },
];

export default function VoicingPanel({
  voicings, currentIndex, onIndexChange, sortKey, onSortKeyChange,
  filters, onFiltersChange, maxFretSpan, onMaxFretSpanChange, stringNames, chordLabel,
}: VoicingPanelProps) {
  const voicing = voicings[currentIndex];

  return (
    <section className="panel">
      <h2>Playable shapes for {chordLabel}</h2>

      <div className="field">
        <span>Sort by</span>
        <select value={sortKey} onChange={(e) => onSortKeyChange(e.target.value as VoicingSortKey)}>
          {SORT_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </div>

      <div className="field">
        <span>Filters</span>
        <div className="toggle-group">
          <button
            type="button"
            className={filters.openOnly ? 'active' : ''}
            onClick={() => onFiltersChange({ ...filters, openOnly: !filters.openOnly, closedOnly: false })}
          >
            Open position
          </button>
          <button
            type="button"
            className={filters.closedOnly ? 'active' : ''}
            onClick={() => onFiltersChange({ ...filters, closedOnly: !filters.closedOnly, openOnly: false })}
          >
            Closed position
          </button>
          <button
            type="button"
            className={filters.rootInBassOnly ? 'active' : ''}
            onClick={() => onFiltersChange({ ...filters, rootInBassOnly: !filters.rootInBassOnly })}
          >
            Root in bass
          </button>
        </div>
      </div>

      <label className="field">
        <span>Maximum fret stretch: {maxFretSpan}</span>
        <input
          type="range"
          min={1}
          max={8}
          value={maxFretSpan}
          onChange={(e) => onMaxFretSpanChange(Number(e.target.value))}
        />
      </label>

      {voicings.length === 0 ? (
        <p className="hint">No playable shapes found with the current filters/fret-span. Try loosening them.</p>
      ) : (
        <>
          <div className="voicing-nav">
            <button type="button" disabled={currentIndex === 0} onClick={() => onIndexChange(currentIndex - 1)}>← Prev</button>
            <span>Shape {currentIndex + 1} of {voicings.length}</span>
            <button type="button" disabled={currentIndex >= voicings.length - 1} onClick={() => onIndexChange(currentIndex + 1)}>Next →</button>
          </div>

          <table className="voicing-table">
            <thead>
              <tr><th>String</th><th>Tuning</th><th>Play</th><th>Note</th><th>Degree</th></tr>
            </thead>
            <tbody>
              {[...voicing.strings].reverse().map((s) => (
                <tr key={s.stringIndex}>
                  <td>{s.stringIndex + 1}</td>
                  <td>{stringNames[s.stringIndex]}</td>
                  <td>
                    {s.selection.type === 'muted' && 'Muted'}
                    {s.selection.type === 'open' && 'Open'}
                    {s.selection.type === 'fretted' && `Fret ${s.selection.fret}`}
                  </td>
                  <td>{s.pitchClass !== null ? pitchClassToName(s.pitchClass) : '—'}</td>
                  <td>
                    {s.degree ? (
                      <span className={`degree-pill fb-degree-${degreeCategory(s.degree)}`}>{s.degree}</span>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
