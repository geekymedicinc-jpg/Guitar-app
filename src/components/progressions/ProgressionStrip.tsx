import type { OptimizedChord, TransitionInfo } from '../../theory/voiceLeading';
import { pitchClassToName } from '../../theory/notes';
import MiniChordDiagram from './MiniChordDiagram';
import TransitionHint from './TransitionHint';

interface ProgressionStripProps {
  chords: OptimizedChord[];
  transitions: (TransitionInfo | null)[];
  stringNames: string[];
  activeIndex: number;
  onSelectChord: (i: number) => void;
}

export default function ProgressionStrip({
  chords, transitions, stringNames, activeIndex, onSelectChord,
}: ProgressionStripProps) {
  return (
    <div className="progression-strip-scroll">
      <div className="progression-strip">
        {chords.map((c, i) => {
          const chordName = `${pitchClassToName(c.slot.root)}${c.slot.formula.symbol}`;
          return (
            <div className="progression-strip-item" key={i}>
              {c.chosen ? (
                <MiniChordDiagram
                  voicing={c.chosen}
                  stringNames={stringNames}
                  chordName={chordName}
                  roman={c.slot.label}
                  active={i === activeIndex}
                  onClick={() => onSelectChord(i)}
                />
              ) : (
                <div className="mini-chord mini-chord-empty">
                  <div className="mini-chord-name">{chordName}</div>
                  <p className="hint">No playable voicing found on this instrument.</p>
                </div>
              )}
              {c.usedFallback && <p className="fallback-note">Nearest available shape shown</p>}
              {i < chords.length - 1 && <TransitionHint info={transitions[i]} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
