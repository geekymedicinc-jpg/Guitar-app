import { useState } from 'react';
import { INSTRUMENT_PRESETS } from '../instruments/presets';
import type { CustomTuning } from '../storage/settings';
import { parseNoteName } from '../theory/notes';

const NOTE_OPTIONS = ['C', 'C#/Db', 'D', 'D#/Eb', 'E', 'F', 'F#/Gb', 'G', 'G#/Ab', 'A', 'A#/Bb', 'B'];
const NOTE_VALUES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

interface InstrumentSetupProps {
  tuningNames: string[];
  onTuningNamesChange: (names: string[]) => void;
  numFrets: number;
  onNumFretsChange: (n: number) => void;
  presetId: string;
  onPresetSelect: (presetId: string) => void;
  customTunings: CustomTuning[];
  onSaveCustom: (name: string) => void;
  onDeleteCustom: (id: string) => void;
  onLoadCustom: (tuning: CustomTuning) => void;
  presetNote?: string;
}

export default function InstrumentSetup({
  tuningNames,
  onTuningNamesChange,
  numFrets,
  onNumFretsChange,
  presetId,
  onPresetSelect,
  customTunings,
  onSaveCustom,
  onDeleteCustom,
  onLoadCustom,
  presetNote,
}: InstrumentSetupProps) {
  const [saveName, setSaveName] = useState('');
  const [showSave, setShowSave] = useState(false);

  function setStringNote(index: number, note: string) {
    const next = [...tuningNames];
    next[index] = note;
    onTuningNamesChange(next);
  }

  function setStringCount(count: number) {
    const clamped = Math.max(1, Math.min(12, count));
    const next = [...tuningNames];
    while (next.length < clamped) next.push(next[next.length - 1] ?? 'E');
    while (next.length > clamped) next.pop();
    onTuningNamesChange(next);
  }

  return (
    <section className="panel">
      <h2>Instrument &amp; Tuning</h2>

      <label className="field">
        <span>Preset</span>
        <select
          value={presetId}
          onChange={(e) => onPresetSelect(e.target.value)}
        >
          <option value="custom">Custom</option>
          <optgroup label="Presets">
            {INSTRUMENT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </optgroup>
          {customTunings.length > 0 && (
            <optgroup label="Your saved tunings">
              {customTunings.map((t) => (
                <option key={t.id} value={`saved:${t.id}`}>{t.name}</option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      {presetNote && <p className="hint">{presetNote}</p>}

      <div className="field">
        <span>Number of strings: {tuningNames.length}</span>
        <div className="stepper">
          <button type="button" onClick={() => setStringCount(tuningNames.length - 1)} aria-label="Fewer strings">−</button>
          <span>{tuningNames.length}</span>
          <button type="button" onClick={() => setStringCount(tuningNames.length + 1)} aria-label="More strings">+</button>
        </div>
      </div>

      <div className="field">
        <span>Tuning (lowest string first)</span>
        <div className="tuning-row">
          {tuningNames.map((note, i) => {
            const valid = parseNoteName(note) !== null;
            return (
              <select
                key={i}
                className={valid ? '' : 'invalid'}
                value={NOTE_VALUES.includes(note) ? note : (parseNoteName(note) !== null ? NOTE_VALUES[parseNoteName(note)!] : note)}
                onChange={(e) => setStringNote(i, e.target.value)}
                aria-label={`String ${i + 1} tuning`}
              >
                {NOTE_VALUES.map((v, vi) => (
                  <option key={v} value={v}>{NOTE_OPTIONS[vi]}</option>
                ))}
              </select>
            );
          })}
        </div>
      </div>

      <label className="field">
        <span>Number of frets: {numFrets}</span>
        <input
          type="range"
          min={4}
          max={36}
          value={numFrets}
          onChange={(e) => onNumFretsChange(Number(e.target.value))}
        />
      </label>

      <div className="field">
        {!showSave ? (
          <button type="button" className="secondary-btn" onClick={() => setShowSave(true)}>
            Save this tuning
          </button>
        ) : (
          <div className="save-row">
            <input
              type="text"
              placeholder="Name this tuning"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
            />
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                if (!saveName.trim()) return;
                onSaveCustom(saveName.trim());
                setSaveName('');
                setShowSave(false);
              }}
            >
              Save
            </button>
            <button type="button" className="text-btn" onClick={() => setShowSave(false)}>Cancel</button>
          </div>
        )}
      </div>

      {customTunings.length > 0 && (
        <ul className="saved-list">
          {customTunings.map((t) => (
            <li key={t.id}>
              <button type="button" className="text-btn" onClick={() => onLoadCustom(t)}>{t.name}</button>
              <button type="button" className="text-btn danger" onClick={() => onDeleteCustom(t.id)} aria-label={`Delete ${t.name}`}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
