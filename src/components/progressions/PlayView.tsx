import Fretboard from '../Fretboard';
import type { CellView } from '../Fretboard';
import { degreeCategory } from '../degreeStyle';
import { pitchClassToName } from '../../theory/notes';
import type { OptimizedChord } from '../../theory/voiceLeading';
import type { PitchClass } from '../../theory/types';

interface PlayViewProps {
  chords: OptimizedChord[];
  tuning: PitchClass[];
  stringNames: string[];
  numFrets: number;
  playIndex: number;
  onPlayIndexChange: (i: number) => void;
}

export default function PlayView({
  chords, tuning, stringNames, numFrets, playIndex, onPlayIndexChange,
}: PlayViewProps) {
  const current = chords[playIndex];
  const chordName = current ? `${pitchClassToName(current.slot.root)}${current.slot.formula.symbol}` : '';

  function cellFor(stringIndex: number, fret: number): CellView {
    if (!current?.chosen) return { show: false, text: '', category: 'neutral' };
    const s = current.chosen.strings[stringIndex];
    const atThisFret = (s.selection.type === 'open' && fret === 0) || (s.selection.type === 'fretted' && s.selection.fret === fret);
    if (!atThisFret || s.pitchClass === null) return { show: false, text: '', category: 'neutral' };
    return { show: true, text: pitchClassToName(s.pitchClass), category: s.degree ? degreeCategory(s.degree) : 'neutral' };
  }

  const mutedStrings = current?.chosen
    ? current.chosen.strings.map((s) => s.selection.type === 'muted')
    : stringNames.map(() => false);

  return (
    <div className="play-view">
      <div className="play-view-nav">
        <button type="button" disabled={playIndex === 0} onClick={() => onPlayIndexChange(playIndex - 1)}>← Prev</button>
        <div className="play-view-heading">
          <span className="play-view-count">{playIndex + 1} / {chords.length}</span>
          <span className="play-view-chord">{chordName}</span>
          <span className="play-view-roman">{current?.slot.label}</span>
        </div>
        <button type="button" disabled={playIndex >= chords.length - 1} onClick={() => onPlayIndexChange(playIndex + 1)}>Next →</button>
      </div>

      {current?.chosen ? (
        <Fretboard
          tuning={tuning}
          stringNames={stringNames}
          numFrets={numFrets}
          mutedStrings={mutedStrings}
          cellFor={cellFor}
        />
      ) : (
        <p className="hint">No playable voicing was found for this chord on the current instrument.</p>
      )}

      <div className="play-view-strip">
        {chords.map((c, i) => (
          <button
            key={i}
            type="button"
            className={`play-view-dot${i === playIndex ? ' active' : ''}`}
            onClick={() => onPlayIndexChange(i)}
          >
            {`${pitchClassToName(c.slot.root)}${c.slot.formula.symbol}`}
          </button>
        ))}
      </div>
    </div>
  );
}
