import type { PitchClass } from '../../theory/types';
import type { MelodyNoteEvent } from '../../theory/melody';

interface TabViewProps {
  tuning: PitchClass[];
  stringNames: string[];
  notes: MelodyNoteEvent[];
  currentIndex: number | null;
}

/**
 * A simple automatically-generated tablature - one line per string, the
 * fret number of each note placed at its actual timing position (width
 * proportional to duration, same layout as TimelineView so the two stay
 * visually aligned). Reflects exactly the fret positions the playability
 * mapper chose, not a stored/idealised fingering.
 */
export default function TabView({ tuning, stringNames, notes, currentIndex }: TabViewProps) {
  const numStrings = tuning.length;
  const displayOrder = [...Array(numStrings).keys()].reverse();

  return (
    <div className="tab-scroll">
      <div className="tab-view">
        {displayOrder.map((stringIndex) => (
          <div className="tab-row" key={stringIndex}>
            <span className="tab-string-label">{stringNames[stringIndex]}</span>
            <div className="tab-line">
              {notes.map((n, i) => (
                <span
                  key={n.id ?? i}
                  className={`tab-cell${i === currentIndex ? ' active' : ''}`}
                  style={{ flexGrow: n.durationTicks }}
                >
                  {!n.isRest && n.stringIndex === stringIndex ? n.fret : '—'}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
