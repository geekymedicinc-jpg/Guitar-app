import { useMemo } from 'react';
import Fretboard from '../Fretboard';
import type { CellView } from '../Fretboard';
import { getScaleTones } from '../../theory/scaleTones';
import { scaleCellCategory } from '../scales/scaleCellStyle';
import { scaleDisplayText } from '../scales/scaleDisplay';
import type { ScaleDisplayMode } from '../scales/scaleDisplay';
import type { PitchClass, ScaleFormula } from '../../theory/types';
import type { MelodyNoteEvent } from '../../theory/melody';

interface MelodyFretboardPlayerProps {
  tuning: PitchClass[];
  stringNames: string[];
  numFrets: number;
  root: PitchClass;
  scaleFormula: ScaleFormula;
  notes: MelodyNoteEvent[];
  currentIndex: number | null;
  displayMode: ScaleDisplayMode;
}

export default function MelodyFretboardPlayer({
  tuning, stringNames, numFrets, root, scaleFormula, notes, currentIndex, displayMode,
}: MelodyFretboardPlayerProps) {
  const toneByPc = useMemo(() => new Map(getScaleTones(root, scaleFormula).map((t) => [t.pitchClass, t])), [root, scaleFormula]);

  const notesByPosition = useMemo(() => {
    const map = new Map<string, { note: MelodyNoteEvent; index: number }[]>();
    notes.forEach((note, index) => {
      if (note.isRest || note.stringIndex === null || note.fret === null) return;
      const key = `${note.stringIndex}-${note.fret}`;
      const list = map.get(key) ?? [];
      list.push({ note, index });
      map.set(key, list);
    });
    return map;
  }, [notes]);

  const nextIndex = useMemo(() => {
    if (currentIndex === null) return null;
    for (let i = currentIndex + 1; i < notes.length; i++) if (!notes[i].isRest) return i;
    return null;
  }, [currentIndex, notes]);

  function cellFor(stringIndex: number, fret: number): CellView {
    const entries = notesByPosition.get(`${stringIndex}-${fret}`);
    if (!entries || entries.length === 0) return { show: false, text: '', category: 'neutral' };

    const currentEntry = entries.find((e) => e.index === currentIndex);
    const nextEntry = entries.find((e) => e.index === nextIndex);
    const chosen = currentEntry ?? nextEntry ?? entries[0];
    const tone = toneByPc.get(chosen.note.pitchClass!);
    if (!tone) return { show: false, text: '', category: 'neutral' };

    const text = scaleDisplayText(tone, displayMode);
    if (currentEntry) return { show: true, text, category: 'melody-current' };
    if (nextEntry) return { show: true, text, category: 'melody-next' };
    return { show: true, text, category: scaleCellCategory(tone), dim: true };
  }

  return (
    <Fretboard
      tuning={tuning}
      stringNames={stringNames}
      numFrets={numFrets}
      mutedStrings={stringNames.map(() => false)}
      cellFor={cellFor}
    />
  );
}
