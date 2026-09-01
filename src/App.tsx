import { useEffect, useMemo, useState } from 'react';
import './App.css';
import Fretboard from './components/Fretboard';
import type { CellView } from './components/Fretboard';
import Legend from './components/Legend';
import InstrumentSetup from './components/InstrumentSetup';
import ChordControls from './components/ChordControls';
import VoicingPanel from './components/VoicingPanel';
import IdentifyPanel from './components/IdentifyPanel';
import ProgressionsTab from './components/progressions/ProgressionsTab';
import ScalesTab from './components/scales/ScalesTab';
import MelodyTab from './components/melody/MelodyTab';
import { degreeCategory } from './components/degreeStyle';
import { INSTRUMENT_PRESETS, tuningToPitchClasses } from './instruments/presets';
import {
  getFormulaById,
  getChordTones,
  noteAtFret,
  pitchClassToName,
  findVoicings,
  sortVoicings,
  filterVoicings,
  buildStringPitchOffsets,
  identifyChord,
  resolveReferenceOpenMidi,
} from './theory';
import type { StringSelection, PitchClass } from './theory/types';
import type { VoicingFilterOptions, VoicingSortKey } from './theory/voicing';
import {
  loadSettings, saveCustomTuning, deleteCustomTuning,
} from './storage/settings';
import type { CustomTuning } from './storage/settings';

const DEFAULT_PRESET = INSTRUMENT_PRESETS[0]; // 6-string guitar

type Mode = 'chordToFretboard' | 'fretboardToChord' | 'progressions' | 'scales' | 'melody';

export default function App() {
  const [mode, setMode] = useState<Mode>('chordToFretboard');

  // --- Instrument state -----------------------------------------------
  const [presetId, setPresetId] = useState(DEFAULT_PRESET.id);
  const [tuningNames, setTuningNamesRaw] = useState<string[]>(DEFAULT_PRESET.tuningNoteNames);
  const [numFrets, setNumFretsRaw] = useState(DEFAULT_PRESET.defaultFrets);
  const [customTunings, setCustomTunings] = useState<CustomTuning[]>(() => loadSettings().customTunings);

  // --- Mode 1: Chord -> Fretboard state --------------------------------
  const [root, setRoot] = useState<PitchClass>(0); // C
  const [formulaId, setFormulaId] = useState('major');
  const [showMode, setShowMode] = useState<'tones' | 'shapes'>('tones');
  const [maxFretSpan, setMaxFretSpan] = useState(4);
  const [sortKey, setSortKey] = useState<VoicingSortKey>('best');
  const [filters, setFilters] = useState<VoicingFilterOptions>({});
  const [voicingIndex, setVoicingIndex] = useState(0);

  // --- Mode 2: Fretboard -> Chord state ---------------------------------
  const [fretSelections, setFretSelections] = useState<StringSelection[]>(
    DEFAULT_PRESET.tuningNoteNames.map(() => ({ type: 'open' })),
  );

  const tuningPcs = useMemo(() => tuningToPitchClasses(tuningNames), [tuningNames]);
  const numStrings = tuningNames.length;

  function resizeSelections(names: string[], selections: StringSelection[]): StringSelection[] {
    const next = [...selections];
    while (next.length < names.length) next.push({ type: 'open' });
    while (next.length > names.length) next.pop();
    return next;
  }

  function handleTuningNamesChange(names: string[]) {
    setTuningNamesRaw(names);
    setFretSelections((prev) => resizeSelections(names, prev));
    setPresetId('custom');
  }

  function handleNumFretsChange(n: number) {
    setNumFretsRaw(n);
    setFretSelections((prev) =>
      prev.map((s) => (s.type === 'fretted' && s.fret > n ? { type: 'muted' } : s)),
    );
    setPresetId('custom');
  }

  function handlePresetSelect(id: string) {
    if (id === 'custom') {
      setPresetId('custom');
      return;
    }
    if (id.startsWith('saved:')) {
      const saved = customTunings.find((t) => t.id === id.slice(6));
      if (saved) {
        setTuningNamesRaw(saved.tuningNoteNames);
        setNumFretsRaw(saved.frets);
        setFretSelections((prev) => resizeSelections(saved.tuningNoteNames, prev));
        setPresetId(id);
      }
      return;
    }
    const preset = INSTRUMENT_PRESETS.find((p) => p.id === id);
    if (preset) {
      setTuningNamesRaw(preset.tuningNoteNames);
      setNumFretsRaw(preset.defaultFrets);
      setFretSelections((prev) => resizeSelections(preset.tuningNoteNames, prev));
      setPresetId(id);
    }
  }

  function handleSaveCustom(name: string) {
    const tuning: CustomTuning = {
      id: `custom-${Date.now()}`,
      name,
      tuningNoteNames: tuningNames,
      frets: numFrets,
    };
    const updated = saveCustomTuning(tuning);
    setCustomTunings(updated.customTunings);
    setPresetId(`saved:${tuning.id}`);
  }

  function handleDeleteCustom(id: string) {
    const updated = deleteCustomTuning(id);
    setCustomTunings(updated.customTunings);
    if (presetId === `saved:${id}`) setPresetId('custom');
  }

  function handleLoadCustom(t: CustomTuning) {
    handlePresetSelect(`saved:${t.id}`);
  }

  const presetNote = useMemo(() => {
    if (presetId.startsWith('saved:') || presetId === 'custom') return undefined;
    return INSTRUMENT_PRESETS.find((p) => p.id === presetId)?.note;
  }, [presetId]);

  // Real-world reference pitch per open string, for audio playback only (Melody & Riff Creator) -
  // uses a preset's known register when available, otherwise infers a sensible default.
  const referenceOpenMidi = useMemo(() => {
    const preset = INSTRUMENT_PRESETS.find((p) => p.id === presetId);
    return resolveReferenceOpenMidi(tuningPcs, preset?.referenceOpenMidi);
  }, [presetId, tuningPcs]);

  // --- Mode 1 derived data ----------------------------------------------
  const formula = getFormulaById(formulaId)!;
  const chordTones = useMemo(() => getChordTones(root, formula), [root, formula]);
  const chordLabel = `${pitchClassToName(root)}${formula.symbol || ' Major'}`.trim();

  const allVoicings = useMemo(
    () => findVoicings(tuningPcs, numFrets, chordTones, root, { maxFretSpan }),
    [tuningPcs, numFrets, chordTones, root, maxFretSpan],
  );
  const voicings = useMemo(
    () => sortVoicings(filterVoicings(allVoicings, filters), sortKey),
    [allVoicings, filters, sortKey],
  );

  useEffect(() => {
    setVoicingIndex(0);
  }, [root, formulaId, tuningNames, numFrets, maxFretSpan, filters, sortKey]);

  const currentVoicing = voicings[Math.min(voicingIndex, Math.max(voicings.length - 1, 0))];

  // --- Mode 2 derived data ----------------------------------------------
  const pitchOffsets = useMemo(() => buildStringPitchOffsets(tuningPcs), [tuningPcs]);

  const { playedPcs, bassPc } = useMemo(() => {
    let bass: PitchClass | null = null;
    let bassOffset = Infinity;
    const pcs: PitchClass[] = [];
    fretSelections.forEach((sel, i) => {
      if (sel.type === 'muted') return;
      const fret = sel.type === 'open' ? 0 : sel.fret;
      const pc = noteAtFret(tuningPcs[i], fret);
      pcs.push(pc);
      const offset = pitchOffsets[i] + fret;
      if (offset < bassOffset) { bassOffset = offset; bass = pc; }
    });
    return { playedPcs: [...new Set(pcs)], bassPc: bass };
  }, [fretSelections, tuningPcs, pitchOffsets]);

  const matches = useMemo(() => identifyChord(playedPcs, bassPc), [playedPcs, bassPc]);

  function handleFretClick(stringIndex: number, fret: number) {
    setFretSelections((prev) => {
      const next = [...prev];
      next[stringIndex] = { type: 'fretted', fret };
      return next;
    });
  }
  function handleOpenClick(stringIndex: number) {
    setFretSelections((prev) => {
      const next = [...prev];
      next[stringIndex] = { type: 'open' };
      return next;
    });
  }
  function handleMuteToggle(stringIndex: number) {
    setFretSelections((prev) => {
      const next = [...prev];
      next[stringIndex] = prev[stringIndex].type === 'muted' ? { type: 'open' } : { type: 'muted' };
      return next;
    });
  }

  // --- Fretboard cell rendering -------------------------------------
  function cellForTones(stringIndex: number, fret: number): CellView {
    const pc = noteAtFret(tuningPcs[stringIndex], fret);
    const tone = chordTones.find((t) => t.pitchClass === pc);
    if (!tone) return { show: false, text: '', category: 'neutral' };
    return { show: true, text: pitchClassToName(pc), category: degreeCategory(tone.degree) };
  }

  function cellForShape(stringIndex: number, fret: number): CellView {
    if (!currentVoicing) return { show: false, text: '', category: 'neutral' };
    const s = currentVoicing.strings[stringIndex];
    const atThisFret = (s.selection.type === 'open' && fret === 0) || (s.selection.type === 'fretted' && s.selection.fret === fret);
    if (!atThisFret || s.pitchClass === null) return { show: false, text: '', category: 'neutral' };
    return { show: true, text: pitchClassToName(s.pitchClass), category: s.degree ? degreeCategory(s.degree) : 'neutral' };
  }

  function cellForSelection(stringIndex: number, fret: number): CellView {
    const sel = fretSelections[stringIndex];
    const atThisFret = (sel.type === 'open' && fret === 0) || (sel.type === 'fretted' && sel.fret === fret);
    if (!atThisFret) return { show: false, text: '', category: 'neutral' };
    const pc = noteAtFret(tuningPcs[stringIndex], fret);
    return { show: true, text: pitchClassToName(pc), category: 'selected' };
  }

  const mutedForMode1 = showMode === 'shapes' && currentVoicing
    ? currentVoicing.strings.map((s) => s.selection.type === 'muted')
    : tuningNames.map(() => false);
  const mutedForMode2 = fretSelections.map((s) => s.type === 'muted');

  return (
    <div className="app">
      <header className="app-header">
        <h1>Fretboard Explorer</h1>
        <p className="tagline">A universal fretboard, chord finder &amp; chord identifier for any stringed instrument and tuning.</p>
      </header>

      <div className="mode-tabs">
        <button type="button" className={mode === 'chordToFretboard' ? 'active' : ''} onClick={() => setMode('chordToFretboard')}>
          Chord → Fretboard
        </button>
        <button type="button" className={mode === 'fretboardToChord' ? 'active' : ''} onClick={() => setMode('fretboardToChord')}>
          Fretboard → Chord
        </button>
        <button type="button" className={mode === 'progressions' ? 'active' : ''} onClick={() => setMode('progressions')}>
          Chord Progressions
        </button>
        <button type="button" className={mode === 'scales' ? 'active' : ''} onClick={() => setMode('scales')}>
          Scales
        </button>
        <button type="button" className={mode === 'melody' ? 'active' : ''} onClick={() => setMode('melody')}>
          Melody &amp; Riffs
        </button>
      </div>

      <div className="layout">
        <div className="sidebar">
          <InstrumentSetup
            tuningNames={tuningNames}
            onTuningNamesChange={handleTuningNamesChange}
            numFrets={numFrets}
            onNumFretsChange={handleNumFretsChange}
            presetId={presetId}
            onPresetSelect={handlePresetSelect}
            customTunings={customTunings}
            onSaveCustom={handleSaveCustom}
            onDeleteCustom={handleDeleteCustom}
            onLoadCustom={handleLoadCustom}
            presetNote={presetNote}
          />

          {mode === 'chordToFretboard' && (
            <ChordControls
              root={root}
              onRootChange={setRoot}
              formulaId={formulaId}
              onFormulaChange={setFormulaId}
              showMode={showMode}
              onShowModeChange={setShowMode}
            />
          )}
        </div>

        <div className="main">
          {mode === 'chordToFretboard' && (
            <>
              <h2 className="chord-heading">{chordLabel}</h2>
              <Fretboard
                tuning={tuningPcs}
                stringNames={tuningNames}
                numFrets={numFrets}
                mutedStrings={mutedForMode1}
                cellFor={showMode === 'tones' ? cellForTones : cellForShape}
              />
              <Legend />
              {showMode === 'shapes' && (
                <VoicingPanel
                  voicings={voicings}
                  currentIndex={Math.min(voicingIndex, Math.max(voicings.length - 1, 0))}
                  onIndexChange={setVoicingIndex}
                  sortKey={sortKey}
                  onSortKeyChange={setSortKey}
                  filters={filters}
                  onFiltersChange={setFilters}
                  maxFretSpan={maxFretSpan}
                  onMaxFretSpanChange={setMaxFretSpan}
                  stringNames={tuningNames}
                  chordLabel={chordLabel}
                />
              )}
            </>
          )}
          {mode === 'fretboardToChord' && (
            <>
              <IdentifyPanel matches={matches} notesPlayedCount={playedPcs.length} />
              <Fretboard
                tuning={tuningPcs}
                stringNames={tuningNames}
                numFrets={numFrets}
                mutedStrings={mutedForMode2}
                cellFor={cellForSelection}
                interactive
                onFretClick={handleFretClick}
                onOpenClick={handleOpenClick}
                onMuteToggle={handleMuteToggle}
              />
              <p className="hint">Tap a string's name to mute/unmute it. Tap the fretboard to choose a fret; tap the "0" column for an open string.</p>
            </>
          )}
          {mode === 'progressions' && (
            <ProgressionsTab tuning={tuningPcs} stringNames={tuningNames} numFrets={numFrets} />
          )}
          {mode === 'scales' && (
            <ScalesTab tuning={tuningPcs} stringNames={tuningNames} numFrets={numFrets} />
          )}
          {mode === 'melody' && (
            <MelodyTab
              tuning={tuningPcs} stringNames={tuningNames} numFrets={numFrets}
              referenceOpenMidi={referenceOpenMidi} instrumentPresetId={presetId}
            />
          )}
        </div>
      </div>

      <footer className="app-footer">
        <p>{numStrings}-string instrument · {numFrets} frets · all notes calculated live from your tuning, not looked up from a chord chart.</p>
      </footer>
    </div>
  );
}
