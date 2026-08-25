import { useState } from 'react';
import { CHORD_FORMULAS } from '../../theory/chordFormulas';
import { parseRomanNumeral, chordToRomanNumeral, romanChordLabel } from '../../theory/romanNumerals';
import { pitchClassToName } from '../../theory/notes';
import type { Key, PitchClass } from '../../theory/types';

const ROOTS: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

interface ProgressionBuilderProps {
  romanTokens: string[];
  onChange: (tokens: string[]) => void;
  musicKey: Key;
}

export default function ProgressionBuilder({ romanTokens, onChange, musicKey }: ProgressionBuilderProps) {
  const [entryMode, setEntryMode] = useState<'roman' | 'chords'>('roman');
  const [romanInput, setRomanInput] = useState('');
  const [romanError, setRomanError] = useState<string | null>(null);
  const [chordRoot, setChordRoot] = useState<PitchClass>(0);
  const [chordFormulaId, setChordFormulaId] = useState('major');
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  function addRoman() {
    const parsed = parseRomanNumeral(romanInput);
    if (!parsed) {
      setRomanError(`"${romanInput}" isn't a Roman numeral I recognise (try things like V, ii7, bVII, vii°).`);
      return;
    }
    onChange([...romanTokens, parsed.display]);
    setRomanInput('');
    setRomanError(null);
  }

  function addChord() {
    const formula = CHORD_FORMULAS.find((f) => f.id === chordFormulaId)!;
    const roman = chordToRomanNumeral(musicKey, chordRoot, formula);
    if (!roman) return;
    onChange([...romanTokens, roman]);
    setLastAdded(`Added as ${roman} in the current key`);
  }

  function removeAt(i: number) {
    onChange(romanTokens.filter((_, idx) => idx !== i));
  }
  function duplicateAt(i: number) {
    const next = [...romanTokens];
    next.splice(i + 1, 0, romanTokens[i]);
    onChange(next);
  }
  function moveAt(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= romanTokens.length) return;
    const next = [...romanTokens];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <div className="progression-builder">
      <div className="toggle-group">
        <button type="button" className={entryMode === 'roman' ? 'active' : ''} onClick={() => setEntryMode('roman')}>
          Roman numeral entry
        </button>
        <button type="button" className={entryMode === 'chords' ? 'active' : ''} onClick={() => setEntryMode('chords')}>
          Chord entry
        </button>
      </div>

      {entryMode === 'roman' ? (
        <div className="save-row" style={{ marginTop: 8 }}>
          <input
            type="text"
            placeholder="e.g. V7, bVII, ii, vii°"
            value={romanInput}
            onChange={(e) => { setRomanInput(e.target.value); setRomanError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') addRoman(); }}
          />
          <button type="button" className="secondary-btn" onClick={addRoman}>Add chord</button>
        </div>
      ) : (
        <div style={{ marginTop: 8 }}>
          <div className="root-grid">
            {ROOTS.map((pc) => (
              <button
                key={pc}
                type="button"
                className={`root-btn${pc === chordRoot ? ' active' : ''}`}
                onClick={() => setChordRoot(pc)}
              >
                {pitchClassToName(pc)}
              </button>
            ))}
          </div>
          <div className="save-row" style={{ marginTop: 8 }}>
            <select value={chordFormulaId} onChange={(e) => setChordFormulaId(e.target.value)}>
              {CHORD_FORMULAS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <button type="button" className="secondary-btn" onClick={addChord}>Add chord</button>
          </div>
          {lastAdded && <p className="hint">{lastAdded}</p>}
        </div>
      )}
      {romanError && <p className="hint" style={{ color: '#dc2626' }}>{romanError}</p>}

      <div className="builder-chip-list">
        {romanTokens.map((token, i) => (
          <div className="builder-chip" key={`${token}-${i}`}>
            <span className="builder-chip-roman">{token}</span>
            <span className="builder-chip-name">{romanChordLabel(musicKey, token)}</span>
            <span className="builder-chip-controls">
              <button type="button" disabled={i === 0} onClick={() => moveAt(i, -1)} aria-label="Move earlier">←</button>
              <button type="button" disabled={i === romanTokens.length - 1} onClick={() => moveAt(i, 1)} aria-label="Move later">→</button>
              <button type="button" onClick={() => duplicateAt(i)} aria-label="Duplicate">⧉</button>
              <button type="button" onClick={() => removeAt(i)} aria-label="Remove" className="danger">✕</button>
            </span>
          </div>
        ))}
        {romanTokens.length === 0 && <p className="hint">No chords yet - add some above.</p>}
      </div>
      {romanTokens.length > 0 && (
        <button type="button" className="text-btn danger" onClick={() => onChange([])}>Clear progression</button>
      )}
    </div>
  );
}
