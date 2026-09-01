import { useEffect, useRef } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);

  // Follow playback, but gently - only scroll when the current note has
  // actually drifted out of view, never on every tick.
  useEffect(() => {
    if (currentIndex === null) return;
    const active = containerRef.current?.querySelector('.tab-cell.active');
    active?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  }, [currentIndex]);

  return (
    <div className="tab-scroll" ref={containerRef}>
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
