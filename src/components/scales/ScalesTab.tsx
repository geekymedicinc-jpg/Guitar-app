import { useEffect, useMemo, useState } from 'react';
import Fretboard from '../Fretboard';
import type { CellView } from '../Fretboard';
import ScaleControls from './ScaleControls';
import ScaleInfoPanel from './ScaleInfoPanel';
import ScaleLegend from './ScaleLegend';
import PositionControls from './PositionControls';
import type { RangeMode, OutsideMode } from './PositionControls';
import ScalePathControls from './ScalePathControls';
import PracticePanel from './PracticePanel';
import { scaleCellCategory } from './scaleCellStyle';
import { scaleDisplayText } from './scaleDisplay';
import type { ScaleDisplayMode } from './scaleDisplay';
import { getScaleFormulaById, SCALE_LIBRARY } from '../../theory/scaleFormulas';
import { getScaleTones, findScaleNotesOnFretboard, scaleLabel } from '../../theory/scaleTones';
import { generatePositions, clampFretRange, connectRange } from '../../theory/positions';
import { buildScalePath, countScalePathStarts } from '../../theory/scalePath';
import type { ScalePathDirection } from '../../theory/scalePath';
import { noteAtFret } from '../../theory/fretboard';
import type { FretRange, PitchClass } from '../../theory/types';

interface ScalesTabProps {
  tuning: PitchClass[];
  stringNames: string[];
  numFrets: number;
}

type ViewMode = 'full' | 'position' | 'path' | 'practice';
type GuessResult = 'correct' | 'incorrect';

export default function ScalesTab({ tuning, stringNames, numFrets }: ScalesTabProps) {
  // --- Root + scale + display -------------------------------------------
  const [root, setRoot] = useState<PitchClass>(0);
  const [scaleId, setScaleId] = useState('major');
  const [displayMode, setDisplayMode] = useState<ScaleDisplayMode>('names');

  // --- View mode + shared fret-range state --------------------------------
  const [viewMode, setViewMode] = useState<ViewMode>('full');
  const [rangeMode, setRangeMode] = useState<RangeMode>('generated');
  const [positionIndex, setPositionIndex] = useState(0);
  const [customRange, setCustomRange] = useState<FretRange>({ start: 0, end: Math.min(4, numFrets) });
  const [connectPositions, setConnectPositions] = useState(false);
  const [outsideMode, setOutsideMode] = useState<OutsideMode>('dim');

  // --- Scale Path state ---------------------------------------------------
  const [pathDirection, setPathDirection] = useState<ScalePathDirection>('ascending');
  const [pathStartIndex, setPathStartIndex] = useState(0);

  // --- Practice mode state -------------------------------------------------
  const [practiceGuesses, setPracticeGuesses] = useState<Record<string, GuessResult>>({});
  const [practiceRevealed, setPracticeRevealed] = useState(false);

  const formula = getScaleFormulaById(scaleId) ?? SCALE_LIBRARY[0];
  const tones = useMemo(() => getScaleTones(root, formula), [root, formula]);
  const toneByPc = useMemo(() => new Map(tones.map((t) => [t.pitchClass, t])), [tones]);
  const label = scaleLabel(root, formula);

  const positions = useMemo(() => generatePositions(numFrets), [numFrets]);

  useEffect(() => {
    setPositionIndex((i) => Math.min(i, positions.length - 1));
  }, [positions.length]);
  useEffect(() => {
    setCustomRange((r) => clampFretRange(r, numFrets));
  }, [numFrets]);

  const activeRange: FretRange = useMemo(() => {
    if (viewMode === 'full') return { start: 0, end: numFrets };
    if (rangeMode === 'custom') return clampFretRange(customRange, numFrets);
    return positions[Math.min(positionIndex, positions.length - 1)] ?? { start: 0, end: numFrets };
  }, [viewMode, rangeMode, customRange, positions, positionIndex, numFrets]);

  const displayRange = useMemo(
    () => (connectPositions ? connectRange(activeRange, numFrets, 2) : activeRange),
    [connectPositions, activeRange, numFrets],
  );

  const rangeKey = `${activeRange.start}-${activeRange.end}`;

  // Scale Path and Practice are both scoped to the current range - reset
  // their progress whenever the root, scale, or range changes underneath them.
  useEffect(() => { setPathStartIndex(0); }, [root, scaleId, rangeKey, pathDirection]);
  useEffect(() => { setPracticeGuesses({}); setPracticeRevealed(false); }, [root, scaleId, rangeKey]);

  const scalePath = useMemo(
    () => buildScalePath(tuning, activeRange, root, formula, { direction: pathDirection, startIndex: pathStartIndex }),
    [tuning, activeRange, root, formula, pathDirection, pathStartIndex],
  );
  const pathAltCount = useMemo(
    () => countScalePathStarts(tuning, activeRange, root, formula),
    [tuning, activeRange, root, formula],
  );
  const pathOrderByKey = useMemo(() => {
    const map = new Map<string, number>();
    scalePath.forEach((n, i) => {
      const key = `${n.stringIndex}-${n.fret}`;
      if (!map.has(key)) map.set(key, i + 1);
    });
    return map;
  }, [scalePath]);

  const practiceTargets = useMemo(
    () => findScaleNotesOnFretboard(tuning, numFrets, root, formula, activeRange),
    [tuning, numFrets, root, formula, activeRange],
  );
  const correctCount = Object.values(practiceGuesses).filter((g) => g === 'correct').length;
  const incorrectCount = Object.values(practiceGuesses).filter((g) => g === 'incorrect').length;

  function handlePracticeGuess(stringIndex: number, fret: number) {
    if (fret < activeRange.start || fret > activeRange.end) return;
    const key = `${stringIndex}-${fret}`;
    if (practiceGuesses[key]) return;
    const pc = noteAtFret(tuning[stringIndex], fret);
    const result: GuessResult = toneByPc.has(pc) ? 'correct' : 'incorrect';
    setPracticeGuesses((g) => ({ ...g, [key]: result }));
  }

  function cellFor(stringIndex: number, fret: number): CellView {
    const pc = noteAtFret(tuning[stringIndex], fret);
    const tone = toneByPc.get(pc);

    if (viewMode === 'practice') {
      const key = `${stringIndex}-${fret}`;
      const guess = practiceGuesses[key];
      if (practiceRevealed) {
        if (!tone) return { show: false, text: '', category: 'neutral' };
        const inRange = fret >= activeRange.start && fret <= activeRange.end;
        return { show: true, text: scaleDisplayText(tone, displayMode), category: scaleCellCategory(tone), dim: !inRange };
      }
      if (guess === 'correct' && tone) {
        return { show: true, text: scaleDisplayText(tone, displayMode), category: 'practice-correct' };
      }
      if (guess === 'incorrect') {
        return { show: true, text: '✕', category: 'practice-incorrect' };
      }
      return { show: false, text: '', category: 'neutral' };
    }

    if (!tone) return { show: false, text: '', category: 'neutral' };
    const text = scaleDisplayText(tone, displayMode);
    const category = scaleCellCategory(tone);

    if (viewMode === 'full') {
      return { show: true, text, category };
    }

    if (viewMode === 'path') {
      const order = pathOrderByKey.get(`${stringIndex}-${fret}`);
      if (order === undefined) return { show: false, text: '', category: 'neutral' };
      return { show: true, text, category, order };
    }

    // 'position' view
    const inDisplayRange = fret >= displayRange.start && fret <= displayRange.end;
    if (!inDisplayRange) {
      if (outsideMode === 'hide') return { show: false, text: '', category: 'neutral' };
      if (outsideMode === 'dim') return { show: true, text, category, dim: true };
    }
    return { show: true, text, category };
  }

  const noMuted = stringNames.map(() => false);

  return (
    <div className="scales-tab">
      <ScaleControls
        root={root}
        onRootChange={setRoot}
        scaleId={scaleId}
        onScaleIdChange={setScaleId}
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
      />

      <ScaleInfoPanel label={label} tones={tones} formula={formula} />

      <section className="panel">
        <div className="toggle-group">
          <button type="button" className={viewMode === 'full' ? 'active' : ''} onClick={() => setViewMode('full')}>Full Fretboard</button>
          <button type="button" className={viewMode === 'position' ? 'active' : ''} onClick={() => setViewMode('position')}>Learn by Position</button>
          <button type="button" className={viewMode === 'path' ? 'active' : ''} onClick={() => setViewMode('path')}>Scale Path</button>
          <button type="button" className={viewMode === 'practice' ? 'active' : ''} onClick={() => setViewMode('practice')}>Practice</button>
        </div>
      </section>

      {viewMode === 'position' && (
        <PositionControls
          numFrets={numFrets}
          positions={positions}
          positionIndex={positionIndex}
          onPositionIndexChange={setPositionIndex}
          rangeMode={rangeMode}
          onRangeModeChange={setRangeMode}
          customRange={customRange}
          onCustomRangeChange={setCustomRange}
          connectPositions={connectPositions}
          onConnectPositionsChange={setConnectPositions}
          outsideMode={outsideMode}
          onOutsideModeChange={setOutsideMode}
        />
      )}

      {viewMode === 'path' && (
        <ScalePathControls
          direction={pathDirection}
          onDirectionChange={setPathDirection}
          onNextPath={() => setPathStartIndex((i) => i + 1)}
          pathLength={scalePath.length}
          altCount={pathAltCount}
          range={activeRange}
        />
      )}

      {viewMode === 'practice' && (
        <PracticePanel
          correctCount={correctCount}
          incorrectCount={incorrectCount}
          totalToFind={practiceTargets.length}
          revealed={practiceRevealed}
          onReveal={() => setPracticeRevealed((v) => !v)}
          onReset={() => { setPracticeGuesses({}); setPracticeRevealed(false); }}
          range={activeRange}
        />
      )}

      <Fretboard
        tuning={tuning}
        stringNames={stringNames}
        numFrets={numFrets}
        mutedStrings={noMuted}
        cellFor={cellFor}
        interactive={viewMode === 'practice'}
        onFretClick={viewMode === 'practice' ? handlePracticeGuess : undefined}
        onOpenClick={viewMode === 'practice' ? (s) => handlePracticeGuess(s, 0) : undefined}
      />
      <ScaleLegend />
      {(viewMode === 'position' || viewMode === 'path' || viewMode === 'practice') && (
        <p className="hint">
          {viewMode === 'position' && `Showing frets ${displayRange.start}–${displayRange.end}${connectPositions ? ' (connected)' : ''}.`}
          {viewMode === 'path' && 'Numbers show the practical playing order through this range.'}
          {viewMode === 'practice' && 'Tap a string\'s open-fret column for an open string, or any fret to guess.'}
        </p>
      )}
    </div>
  );
}
