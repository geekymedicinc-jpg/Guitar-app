import { useEffect, useMemo, useState } from 'react';
import MelodyControls from './MelodyControls';
import ProgressionModePanel from './ProgressionModePanel';
import GenerationOptionsPanel from './GenerationOptionsPanel';
import type { FretRangeState } from './GenerationOptionsPanel';
import MelodyInfoPanel from './MelodyInfoPanel';
import ChordContextStrip from './ChordContextStrip';
import MelodyFretboardPlayer from './MelodyFretboardPlayer';
import MelodyLegend from './MelodyLegend';
import PlaybackControls from './PlaybackControls';
import TimelineView from './TimelineView';
import TabView from './TabView';
import RegenerateControls from './RegenerateControls';
import type { ScaleDisplayMode } from '../scales/scaleDisplay';
import { getScaleFormulaById, SCALE_LIBRARY } from '../../theory/scaleFormulas';
import { pitchClassToName } from '../../theory/notes';
import { resolveProgression } from '../../theory/progressions';
import { PROGRESSION_LIBRARY } from '../../theory/progressions';
import type { Key, KeyMode, PitchClass } from '../../theory/types';
import {
  composeKeepNotes, composeKeepRhythm, composeMelody, randomSeed, secondsPerBeat, ticksToBeats,
  TIME_SIGNATURES,
} from '../../theory/melody';
import type {
  ChordProgressionSlot, DifficultyId, GeneratedMelody, GenerationMode,
  MelodyGenerationOptions, MelodyLengthBars, RhythmComplexityId, StyleId, TimeSignatureId,
} from '../../theory/melody';

interface MelodyTabProps {
  tuning: PitchClass[];
  stringNames: string[];
  numFrets: number;
}

export default function MelodyTab({ tuning, stringNames, numFrets }: MelodyTabProps) {
  const [root, setRoot] = useState<PitchClass>(0);
  const [scaleId, setScaleId] = useState(SCALE_LIBRARY.find((f) => f.id === 'minor-pentatonic') ? 'minor-pentatonic' : 'major');
  const [mode, setMode] = useState<GenerationMode>('scaleOnly');
  const [style, setStyle] = useState<StyleId>('pop');
  const [lengthBars, setLengthBars] = useState<MelodyLengthBars>(4);
  const [difficulty, setDifficulty] = useState<DifficultyId>('intermediate');

  const [bpm, setBpm] = useState(100);
  const [timeSignature, setTimeSignature] = useState<TimeSignatureId>('4/4');
  const [rhythmComplexity, setRhythmComplexity] = useState<RhythmComplexityId>('moderate');
  const [fretRange, setFretRange] = useState<FretRangeState>({ mode: 'auto', start: 0, end: Math.min(4, numFrets) });
  const [adventurousness, setAdventurousness] = useState(0.35);
  const [lastSeed, setLastSeed] = useState(0);

  const [keyRoot, setKeyRoot] = useState<PitchClass>(0);
  const [keyMode, setKeyMode] = useState<KeyMode>('major');
  const [workingProgression, setWorkingProgression] = useState<string[]>([...PROGRESSION_LIBRARY[0].chords]);
  const [activeLibraryId, setActiveLibraryId] = useState<string | null>(PROGRESSION_LIBRARY[0].id);

  const [displayMode, setDisplayMode] = useState<ScaleDisplayMode>('names');
  const [melody, setMelody] = useState<GeneratedMelody | null>(null);
  const [positionIndex, setPositionIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepMode, setStepMode] = useState(false);

  useEffect(() => {
    setFretRange((r) => ({ ...r, end: Math.min(r.end, numFrets), start: Math.min(r.start, numFrets) }));
  }, [numFrets]);

  // The instrument changed under us - a previously generated phrase's
  // fret/string positions would no longer be valid, so ask for a fresh one.
  useEffect(() => {
    setMelody(null);
    setPositionIndex(0);
    setIsPlaying(false);
  }, [tuning.join(','), numFrets]); // eslint-disable-line react-hooks/exhaustive-deps

  const musicKey: Key = useMemo(() => ({ tonic: keyRoot, mode: keyMode }), [keyRoot, keyMode]);
  const chordProgressionSlots: ChordProgressionSlot[] = useMemo(() => {
    const resolved = resolveProgression(musicKey, workingProgression);
    return resolved.map((c) => ({ roman: c.roman, root: c.root, formulaId: c.formulaId, name: c.name }));
  }, [musicKey, workingProgression]);

  const scaleFormula = getScaleFormulaById(scaleId) ?? SCALE_LIBRARY[0];

  function buildOptions(seed: number): MelodyGenerationOptions {
    return {
      root, scaleFormula, mode, style, lengthBars, timeSignature, bpm, difficulty, rhythmComplexity,
      fretRange, adventurousness, seed,
      chordProgression: mode === 'overProgression' ? chordProgressionSlots : undefined,
    };
  }

  function applyNewMelody(next: GeneratedMelody) {
    setMelody(next);
    setPositionIndex(0);
    setIsPlaying(false);
    setStepMode(false);
  }

  function handleGenerate() {
    const seed = randomSeed();
    setLastSeed(seed);
    applyNewMelody(composeMelody(tuning, numFrets, buildOptions(seed)));
  }
  function handleGenerateAgain() { handleGenerate(); }
  function handleKeepRhythmNewNotes() {
    if (!melody) return handleGenerate();
    const seed = randomSeed();
    setLastSeed(seed);
    applyNewMelody(composeKeepRhythm(melody, tuning, numFrets, seed));
  }
  function handleKeepNotesNewRhythm() {
    if (!melody) return handleGenerate();
    const seed = randomSeed();
    setLastSeed(seed);
    applyNewMelody(composeKeepNotes(melody, tuning, numFrets, seed));
  }

  // --- Playback: schedule the advance to the next note based on its own duration ---
  useEffect(() => {
    if (!isPlaying || !melody || stepMode) return;
    if (positionIndex >= melody.notes.length) { setIsPlaying(false); return; }
    const note = melody.notes[positionIndex];
    const ms = Math.max(30, ticksToBeats(note.durationTicks) * secondsPerBeat(melody.options.bpm) * 1000);
    const timer = setTimeout(() => setPositionIndex((i) => i + 1), ms);
    return () => clearTimeout(timer);
  }, [isPlaying, positionIndex, melody, stepMode]);

  function handlePlayPause() {
    if (!melody) return;
    if (!isPlaying && positionIndex >= melody.notes.length) setPositionIndex(0);
    setIsPlaying((v) => !v);
  }
  function handleRestart() { setPositionIndex(0); }
  function handlePrevNote() { setIsPlaying(false); setPositionIndex((i) => Math.max(0, i - 1)); }
  function handleNextNote() {
    setIsPlaying(false);
    setPositionIndex((i) => Math.min((melody?.notes.length ?? 1) - 1, i + 1));
  }
  function handleStepModeToggle() { setStepMode((v) => !v); setIsPlaying(false); }

  const currentIndex = melody && positionIndex < melody.notes.length ? positionIndex : null;
  const currentNote = currentIndex !== null ? melody!.notes[currentIndex] : null;
  const sig = TIME_SIGNATURES[timeSignature];
  const bar = currentNote ? currentNote.bar + 1 : 1;
  const beat = currentNote ? Math.floor(currentNote.tickInBar / sig.ticksPerDisplayBeat) + 1 : 1;

  const stepInfo = currentNote ? {
    index: positionIndex + 1,
    total: melody!.notes.length,
    stringName: currentNote.stringIndex !== null ? stringNames[currentNote.stringIndex] : '-',
    fret: currentNote.fret,
    degree: currentNote.degree ?? '-',
    durationLabel: `${currentNote.durationTicks}/16 beat`,
    isRest: currentNote.isRest,
  } : null;

  const contextsByBar = useMemo(() => {
    if (!melody) return [];
    return Array.from({ length: melody.options.lengthBars }, (_, bar2) => melody.notes.find((n) => n.bar === bar2)?.chordContext);
  }, [melody]);

  return (
    <div className="melody-tab">
      <MelodyControls
        root={root} onRootChange={setRoot}
        scaleId={scaleId} onScaleIdChange={setScaleId}
        mode={mode} onModeChange={setMode}
        style={style} onStyleChange={setStyle}
        lengthBars={lengthBars} onLengthBarsChange={setLengthBars}
        difficulty={difficulty} onDifficultyChange={setDifficulty}
        onGenerate={handleGenerate}
      />

      {mode === 'overProgression' && (
        <ProgressionModePanel
          keyRoot={keyRoot} onKeyRootChange={setKeyRoot}
          keyMode={keyMode} onKeyModeChange={setKeyMode}
          workingProgression={workingProgression} onWorkingProgressionChange={setWorkingProgression}
          activeLibraryId={activeLibraryId} onActiveLibraryIdChange={setActiveLibraryId}
        />
      )}

      <GenerationOptionsPanel
        bpm={bpm} onBpmChange={setBpm}
        timeSignature={timeSignature} onTimeSignatureChange={setTimeSignature}
        rhythmComplexity={rhythmComplexity} onRhythmComplexityChange={setRhythmComplexity}
        fretRange={fretRange} onFretRangeChange={setFretRange}
        numFrets={numFrets}
        adventurousness={adventurousness} onAdventurousnessChange={setAdventurousness}
        seed={lastSeed}
      />

      {!melody && (
        <p className="hint">Choose your key, scale and style above, then press "Generate Melody" to create a phrase for {pitchClassToName(root)} on your configured instrument.</p>
      )}

      {melody && (
        <>
          <MelodyInfoPanel root={root} scaleFormula={scaleFormula} melody={melody} />

          {mode === 'overProgression' && (
            <ChordContextStrip contextsByBar={contextsByBar} currentBar={currentNote ? currentNote.bar : null} />
          )}

          <section className="panel">
            <div className="field">
              <span>Display</span>
              <div className="toggle-group">
                <button type="button" className={displayMode === 'names' ? 'active' : ''} onClick={() => setDisplayMode('names')}>Note Names</button>
                <button type="button" className={displayMode === 'degrees' ? 'active' : ''} onClick={() => setDisplayMode('degrees')}>Scale Degrees</button>
                <button type="button" className={displayMode === 'both' ? 'active' : ''} onClick={() => setDisplayMode('both')}>Both</button>
              </div>
            </div>
            <MelodyFretboardPlayer
              tuning={tuning} stringNames={stringNames} numFrets={numFrets}
              root={root} scaleFormula={scaleFormula} notes={melody.notes}
              currentIndex={currentIndex} displayMode={displayMode}
            />
            <MelodyLegend />
          </section>

          <PlaybackControls
            isPlaying={isPlaying} onPlayPause={handlePlayPause} onRestart={handleRestart}
            onPrevNote={handlePrevNote} onNextNote={handleNextNote}
            bar={bar} totalBars={melody.options.lengthBars} beat={beat}
            stepMode={stepMode} onStepModeToggle={handleStepModeToggle} stepInfo={stepInfo}
          />

          <section className="panel">
            <h2>Timeline</h2>
            <TimelineView
              notes={melody.notes} timeSignature={timeSignature} currentIndex={currentIndex}
              root={root} scaleFormula={scaleFormula} displayMode={displayMode}
            />
          </section>

          <section className="panel">
            <h2>Tablature</h2>
            <TabView tuning={tuning} stringNames={stringNames} notes={melody.notes} currentIndex={currentIndex} />
          </section>

          <RegenerateControls
            onGenerateAgain={handleGenerateAgain}
            onKeepRhythmNewNotes={handleKeepRhythmNewNotes}
            onKeepNotesNewRhythm={handleKeepNotesNewRhythm}
          />
        </>
      )}
    </div>
  );
}
