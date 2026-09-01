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
import PlaybackOptionsPanel from './PlaybackOptionsPanel';
import TimelineView from './TimelineView';
import TabView from './TabView';
import RegenerateControls from './RegenerateControls';
import { durationTicksToLabel } from './durationLabel';
import type { ScaleDisplayMode } from '../scales/scaleDisplay';
import { getScaleFormulaById, SCALE_LIBRARY } from '../../theory/scaleFormulas';
import { pitchClassToName } from '../../theory/notes';
import { midiForPosition, midiNoteLabel } from '../../theory/pitchFrequency';
import { resolveProgression } from '../../theory/progressions';
import { PROGRESSION_LIBRARY } from '../../theory/progressions';
import type { Key, KeyMode, PitchClass } from '../../theory/types';
import {
  composeKeepNotes, composeKeepRhythm, composeMelody, randomSeed,
  TIME_SIGNATURES,
} from '../../theory/melody';
import type {
  ChordProgressionSlot, DifficultyId, GeneratedMelody, GenerationMode,
  MelodyGenerationOptions, MelodyLengthBars, RhythmComplexityId, StyleId, TimeSignatureId,
} from '../../theory/melody';
import { useMelodyPlayback } from '../../audio/useMelodyPlayback';

interface MelodyTabProps {
  tuning: PitchClass[];
  stringNames: string[];
  numFrets: number;
  referenceOpenMidi: number[];
  instrumentPresetId: string;
}

export default function MelodyTab({ tuning, stringNames, numFrets, referenceOpenMidi, instrumentPresetId }: MelodyTabProps) {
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
  const [stepMode, setStepMode] = useState(false);

  const playback = useMelodyPlayback(melody, referenceOpenMidi, instrumentPresetId);

  useEffect(() => {
    setFretRange((r) => ({ ...r, end: Math.min(r.end, numFrets), start: Math.min(r.start, numFrets) }));
  }, [numFrets]);

  // The instrument changed under us - a previously generated phrase's
  // fret/string positions would no longer be valid, so ask for a fresh one.
  // (useMelodyPlayback stops any playing audio and resets position on its own
  // whenever `melody` changes, including this reset to null.)
  useEffect(() => {
    setMelody(null);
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
    // Assigning a new melody OBJECT triggers useMelodyPlayback's own reset
    // effect (stops any currently-scheduled audio, clears position) - see
    // that hook's [melody] effect. We only need to reset our own local UI state here.
    setMelody(next);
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

  // Playback (audio + fretboard/timeline/tab animation) is driven entirely by
  // useMelodyPlayback - a single clock (the Web Audio AudioContext) that both
  // schedules sound and derives `currentIndex` for every visual component below.
  function handleStepModeToggle() {
    setStepMode((v) => !v);
    if (playback.isPlaying) playback.pause();
  }

  const currentIndex = playback.currentIndex;
  const currentNote = currentIndex !== null && melody ? melody.notes[currentIndex] : null;
  const sig = TIME_SIGNATURES[timeSignature];
  const bar = currentNote ? currentNote.bar + 1 : 1;
  const beat = currentNote ? Math.floor(currentNote.tickInBar / sig.ticksPerDisplayBeat) + 1 : 1;

  const stepInfo = currentNote && currentIndex !== null ? {
    index: currentIndex + 1,
    total: melody!.notes.length,
    noteLabel: !currentNote.isRest && currentNote.stringIndex !== null && currentNote.fret !== null
      ? midiNoteLabel(midiForPosition(referenceOpenMidi, currentNote.stringIndex, currentNote.fret))
      : '',
    stringName: currentNote.stringIndex !== null ? stringNames[currentNote.stringIndex] : '-',
    fret: currentNote.fret,
    degree: currentNote.degree ?? '-',
    durationLabel: durationTicksToLabel(currentNote.durationTicks),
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
            isPlaying={playback.isPlaying}
            onPlayPause={() => (playback.isPlaying ? playback.pause() : playback.play())}
            onRestart={playback.restart}
            onPrevNote={playback.prevNote} onNextNote={playback.nextNote}
            bar={bar} totalBars={melody.options.lengthBars} beat={beat}
            stepMode={stepMode} onStepModeToggle={handleStepModeToggle} stepInfo={stepInfo}
          />

          <PlaybackOptionsPanel
            loop={playback.loop} onLoopChange={playback.setLoop}
            soundPreset={playback.soundPreset} onSoundPresetChange={playback.setSoundPreset}
            volume={playback.volume} onVolumeChange={playback.setVolume}
            muted={playback.muted} onMutedChange={playback.setMuted}
            playbackSpeed={playback.playbackSpeed} onPlaybackSpeedChange={playback.setPlaybackSpeed}
            metronomeOn={playback.metronomeOn} onMetronomeOnChange={playback.setMetronomeOn}
            countIn={playback.countIn} onCountInChange={playback.setCountIn}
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
