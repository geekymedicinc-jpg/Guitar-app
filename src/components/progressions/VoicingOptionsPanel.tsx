import { useState } from 'react';
import type { Voicing } from '../../theory/types';
import type { OptimizedChord } from '../../theory/voiceLeading';
import { VOICING_MODES } from '../../theory/voiceLeading';
import type { VoicingModeKey } from '../../theory/voiceLeading';
import { pitchClassToName } from '../../theory/notes';

interface VoicingOptionsPanelProps {
  mode: VoicingModeKey;
  onModeChange: (m: VoicingModeKey) => void;
  maxFretSpan: number;
  onMaxFretSpanChange: (n: number) => void;
  chords: OptimizedChord[];
  onSelectAlternative: (chordIndex: number, voicing: Voicing) => void;
  onToggleLock: (chordIndex: number) => void;
}

function describeVoicing(v: Voicing): string {
  const position = v.minFret === null ? 'Open position' : v.maxFret === v.minFret ? `Fret ${v.minFret}` : `Frets ${v.minFret}-${v.maxFret}`;
  const bits = [position];
  if (v.rootInBass) bits.push('root in bass');
  else if (v.bassPitchClass !== null) bits.push(`${pitchClassToName(v.bassPitchClass)} in bass`);
  if (v.hasOpenString) bits.push('open strings');
  return bits.join(' · ');
}

export default function VoicingOptionsPanel({
  mode, onModeChange, maxFretSpan, onMaxFretSpanChange, chords, onSelectAlternative, onToggleLock,
}: VoicingOptionsPanelProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="panel voicing-options-panel">
      <button type="button" className="disclosure-toggle" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded}>
        <span>Voicing options</span>
        <span className="disclosure-arrow">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="disclosure-body">
          <div className="field">
            <span>Playing style</span>
            <div className="voicing-mode-grid">
              {VOICING_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  className={`voicing-mode-btn${mode === m.key ? ' active' : ''}`}
                  onClick={() => onModeChange(m.key)}
                  title={m.description}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <label className="field">
            <span>Maximum fret stretch per chord: {maxFretSpan}</span>
            <input
              type="range" min={2} max={8} value={maxFretSpan}
              onChange={(e) => onMaxFretSpanChange(Number(e.target.value))}
            />
          </label>

          <div className="field">
            <span>Alternative voicings &amp; locking</span>
            <p className="hint">
              Pick a different shape for any chord below - the rest of the progression will
              re-optimise around your choice. Lock a chord to keep it fixed even if you change
              the playing style.
            </p>
            <div className="alt-voicing-list">
              {chords.map((c, i) => {
                const chordName = `${pitchClassToName(c.slot.root)}${c.slot.formula.symbol}`;
                const chosenIndex = c.chosen ? c.alternatives.indexOf(c.chosen) : -1;
                return (
                  <div className="alt-voicing-row" key={i}>
                    <span className="alt-voicing-label">{chordName} <span className="alt-voicing-roman">({c.slot.label})</span></span>
                    <select
                      value={chosenIndex}
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        const v = c.alternatives[idx];
                        if (v) onSelectAlternative(i, v);
                      }}
                      disabled={c.alternatives.length === 0}
                    >
                      {c.alternatives.map((v, vi) => (
                        <option key={vi} value={vi}>{describeVoicing(v)}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={`lock-btn${c.locked ? ' active' : ''}`}
                      onClick={() => onToggleLock(i)}
                      title={c.locked ? 'Unlock - let the optimiser choose again' : 'Lock this voicing in place'}
                    >
                      {c.locked ? '🔒 Locked' : '🔓 Lock'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
