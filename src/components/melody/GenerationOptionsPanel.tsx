import { useState } from 'react';
import type { RhythmComplexityId, TimeSignatureId } from '../../theory/melody';
import { RHYTHM_COMPLEXITY_PROFILES, TIME_SIGNATURES } from '../../theory/melody';

const TIME_SIGS: TimeSignatureId[] = ['4/4', '3/4', '6/8'];

export interface FretRangeState {
  mode: 'auto' | 'custom';
  start: number;
  end: number;
}

interface GenerationOptionsPanelProps {
  bpm: number;
  onBpmChange: (n: number) => void;
  timeSignature: TimeSignatureId;
  onTimeSignatureChange: (t: TimeSignatureId) => void;
  rhythmComplexity: RhythmComplexityId;
  onRhythmComplexityChange: (r: RhythmComplexityId) => void;
  fretRange: FretRangeState;
  onFretRangeChange: (r: FretRangeState) => void;
  numFrets: number;
  adventurousness: number;
  onAdventurousnessChange: (n: number) => void;
  seed: number;
}

export default function GenerationOptionsPanel({
  bpm, onBpmChange, timeSignature, onTimeSignatureChange,
  rhythmComplexity, onRhythmComplexityChange, fretRange, onFretRangeChange, numFrets,
  adventurousness, onAdventurousnessChange, seed,
}: GenerationOptionsPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="panel">
      <button type="button" className="disclosure-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span>Generation Options</span>
        <span className="disclosure-arrow">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="disclosure-body">
          <label className="field">
            <span>Tempo: {bpm} BPM</span>
            <input type="range" min={40} max={240} value={bpm} onChange={(e) => onBpmChange(Number(e.target.value))} />
          </label>

          <div className="field">
            <span>Time signature</span>
            <div className="toggle-group">
              {TIME_SIGS.map((t) => (
                <button key={t} type="button" className={timeSignature === t ? 'active' : ''} onClick={() => onTimeSignatureChange(t)}>{t}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <span>Rhythmic complexity</span>
            <div className="toggle-group">
              {(['simple', 'moderate', 'complex'] as RhythmComplexityId[]).map((r) => (
                <button key={r} type="button" className={rhythmComplexity === r ? 'active' : ''} onClick={() => onRhythmComplexityChange(r)}>
                  {RHYTHM_COMPLEXITY_PROFILES[r].label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span>Fret range</span>
            <div className="toggle-group">
              <button type="button" className={fretRange.mode === 'auto' ? 'active' : ''} onClick={() => onFretRangeChange({ ...fretRange, mode: 'auto' })}>Automatic</button>
              <button type="button" className={fretRange.mode === 'custom' ? 'active' : ''} onClick={() => onFretRangeChange({ ...fretRange, mode: 'custom' })}>Custom</button>
            </div>
            {fretRange.mode === 'custom' && (
              <div className="custom-range-row" style={{ marginTop: 8 }}>
                <input
                  type="number" min={0} max={numFrets} value={fretRange.start}
                  onChange={(e) => onFretRangeChange({ ...fretRange, start: Number(e.target.value) })}
                  aria-label="Fret range start"
                />
                <span>to</span>
                <input
                  type="number" min={0} max={numFrets} value={fretRange.end}
                  onChange={(e) => onFretRangeChange({ ...fretRange, end: Number(e.target.value) })}
                  aria-label="Fret range end"
                />
              </div>
            )}
          </div>

          <label className="field">
            <span>Familiar ↔ Adventurous</span>
            <input
              type="range" min={0} max={100} value={Math.round(adventurousness * 100)}
              onChange={(e) => onAdventurousnessChange(Number(e.target.value) / 100)}
            />
          </label>

          <p className="hint">Seed: {seed} (regenerating with the same settings and seed reproduces this exact phrase)</p>
        </div>
      )}
      {!open && <p className="hint" style={{ marginTop: 8 }}>{TIME_SIGNATURES[timeSignature].id} · {bpm} BPM · {RHYTHM_COMPLEXITY_PROFILES[rhythmComplexity].label} rhythm</p>}
    </section>
  );
}
