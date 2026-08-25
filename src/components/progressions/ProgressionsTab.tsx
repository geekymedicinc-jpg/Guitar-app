import { useEffect, useMemo, useState } from 'react';
import type { PitchClass } from '../../theory/types';
import type { KeyMode } from '../../theory/scales';
import { keyLabel } from '../../theory/scales';
import { pitchClassToName } from '../../theory/notes';
import { getFormulaById } from '../../theory/chordFormulas';
import { PROGRESSION_LIBRARY, resolveProgression } from '../../theory/progressions';
import type { ProgressionCategory, ProgressionDefinition } from '../../theory/progressions';
import { optimizeProgression } from '../../theory/voiceLeading';
import type { ChordSlot, VoicingModeKey } from '../../theory/voiceLeading';
import type { Voicing } from '../../theory/types';
import ProgressionLibraryPicker from './ProgressionLibraryPicker';
import ProgressionBuilder from './ProgressionBuilder';
import VoicingOptionsPanel from './VoicingOptionsPanel';
import ProgressionStrip from './ProgressionStrip';
import PlayView from './PlayView';
import Legend from '../Legend';

interface ProgressionsTabProps {
  tuning: PitchClass[];
  stringNames: string[];
  numFrets: number;
}

const ROOTS: PitchClass[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export default function ProgressionsTab({ tuning, stringNames, numFrets }: ProgressionsTabProps) {
  const [keyRoot, setKeyRoot] = useState<PitchClass>(0);
  const [keyMode, setKeyMode] = useState<KeyMode>('major');
  const [categoryFilter, setCategoryFilter] = useState<ProgressionCategory | 'All'>('All');
  const [activeLibraryId, setActiveLibraryId] = useState<string | null>(PROGRESSION_LIBRARY[0].id);
  const [workingProgression, setWorkingProgression] = useState<string[]>([...PROGRESSION_LIBRARY[0].chords]);
  const [builderOpen, setBuilderOpen] = useState(false);

  const [mode, setMode] = useState<VoicingModeKey>('recommended');
  const [maxFretSpan, setMaxFretSpan] = useState(4);
  const [lockedByIndex, setLockedByIndex] = useState<Record<number, Voicing>>({});

  const [viewMode, setViewMode] = useState<'progression' | 'play'>('progression');
  const [playIndex, setPlayIndex] = useState(0);

  const musicKey = useMemo(() => ({ tonic: keyRoot, mode: keyMode }), [keyRoot, keyMode]);

  const slots: ChordSlot[] = useMemo(() => {
    const resolved = resolveProgression(musicKey, workingProgression);
    return resolved.map((c) => ({ root: c.root, formula: getFormulaById(c.formulaId)!, label: c.roman }));
  }, [musicKey, workingProgression]);

  // Locked voicings only make sense for the chord sequence they were chosen
  // against - if the key or the progression itself changes, start fresh.
  const progressionSignature = workingProgression.join('|');
  useEffect(() => {
    setLockedByIndex({});
    setPlayIndex(0);
  }, [progressionSignature, keyRoot, keyMode]);

  const lockedArray = useMemo(
    () => slots.map((_, i) => lockedByIndex[i]),
    [slots, lockedByIndex],
  );

  const optimized = useMemo(
    () => optimizeProgression(tuning, numFrets, slots, { mode, maxFretSpan, locked: lockedArray }),
    [tuning, numFrets, slots, mode, maxFretSpan, lockedArray],
  );

  function handleSelectProgression(p: ProgressionDefinition) {
    setWorkingProgression([...p.chords]);
    setActiveLibraryId(p.id);
  }
  function handleBuilderChange(tokens: string[]) {
    setWorkingProgression(tokens);
    setActiveLibraryId(null);
  }
  function handleSelectAlternative(chordIndex: number, voicing: Voicing) {
    setLockedByIndex((prev) => ({ ...prev, [chordIndex]: voicing }));
  }
  function handleToggleLock(chordIndex: number) {
    setLockedByIndex((prev) => {
      if (prev[chordIndex]) {
        const next = { ...prev };
        delete next[chordIndex];
        return next;
      }
      const chosen = optimized.chords[chordIndex]?.chosen;
      if (!chosen) return prev;
      return { ...prev, [chordIndex]: chosen };
    });
  }

  return (
    <div className="progressions-tab">
      <section className="panel">
        <h2>Key: {keyLabel(musicKey, (pc) => pitchClassToName(pc))}</h2>
        <div className="field">
          <span>Key root</span>
          <div className="root-grid">
            {ROOTS.map((pc) => (
              <button
                key={pc}
                type="button"
                className={`root-btn${pc === keyRoot ? ' active' : ''}`}
                onClick={() => setKeyRoot(pc)}
              >
                {pitchClassToName(pc)}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>Mode</span>
          <div className="toggle-group">
            <button type="button" className={keyMode === 'major' ? 'active' : ''} onClick={() => setKeyMode('major')}>Major</button>
            <button type="button" className={keyMode === 'minor' ? 'active' : ''} onClick={() => setKeyMode('minor')}>Minor</button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Progression</h2>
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
          onClick={() => setBuilderOpen((e) => !e)}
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
      </section>

      <VoicingOptionsPanel
        mode={mode}
        onModeChange={setMode}
        maxFretSpan={maxFretSpan}
        onMaxFretSpanChange={setMaxFretSpan}
        chords={optimized.chords}
        onSelectAlternative={handleSelectAlternative}
        onToggleLock={handleToggleLock}
      />

      <section className="panel progression-display-panel">
        {slots.length === 0 ? (
          <p className="hint">Add some chords above (pick a progression, or build your own) to see how to play them.</p>
        ) : (
          <>
            <div className="toggle-group" style={{ marginBottom: 12 }}>
              <button type="button" className={viewMode === 'progression' ? 'active' : ''} onClick={() => setViewMode('progression')}>
                Progression View
              </button>
              <button type="button" className={viewMode === 'play' ? 'active' : ''} onClick={() => setViewMode('play')}>
                Play View
              </button>
            </div>

            {viewMode === 'progression' ? (
              <ProgressionStrip
                chords={optimized.chords}
                transitions={optimized.transitions}
                stringNames={stringNames}
                activeIndex={playIndex}
                onSelectChord={(i) => { setPlayIndex(i); setViewMode('play'); }}
              />
            ) : (
              <PlayView
                chords={optimized.chords}
                tuning={tuning}
                stringNames={stringNames}
                numFrets={numFrets}
                playIndex={Math.min(playIndex, optimized.chords.length - 1)}
                onPlayIndexChange={setPlayIndex}
              />
            )}
            <Legend />
          </>
        )}
      </section>
    </div>
  );
}
