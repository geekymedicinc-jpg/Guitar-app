import type { ChordMatch } from '../theory/types';

interface IdentifyPanelProps {
  matches: ChordMatch[];
  notesPlayedCount: number;
}

export default function IdentifyPanel({ matches, notesPlayedCount }: IdentifyPanelProps) {
  return (
    <section className="panel">
      <h2>What chord is this?</h2>
      {notesPlayedCount === 0 && (
        <p className="hint">Tap notes on the fretboard below to hear what chord they form.</p>
      )}
      {notesPlayedCount > 0 && matches.length === 0 && (
        <p className="hint">No clean chord match for these notes yet - try adding or removing one.</p>
      )}
      {matches.length > 0 && (
        <ol className="match-list">
          {matches.map((m, i) => (
            <li key={`${m.rootPitchClass}-${m.formula.id}-${m.bassPitchClass}`} className={i === 0 ? 'top-match' : ''}>
              <span className="match-name">{m.name}</span>
              <span className="match-detail">
                {m.formula.name}
                {m.isInversion && ' · inversion'}
                {m.missingCount > 0 && ` · ${m.missingCount} note${m.missingCount > 1 ? 's' : ''} omitted`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
