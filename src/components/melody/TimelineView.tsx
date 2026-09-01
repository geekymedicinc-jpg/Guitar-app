import { useEffect, useRef } from 'react';
import { getScaleTones } from '../../theory/scaleTones';
import type { PitchClass, ScaleFormula } from '../../theory/types';
import type { MelodyNoteEvent } from '../../theory/melody';
import { TIME_SIGNATURES } from '../../theory/melody';
import type { TimeSignatureId } from '../../theory/melody';
import type { ScaleDisplayMode } from '../scales/scaleDisplay';
import { scaleDisplayText } from '../scales/scaleDisplay';

interface TimelineViewProps {
  notes: MelodyNoteEvent[];
  timeSignature: TimeSignatureId;
  currentIndex: number | null;
  root: PitchClass;
  scaleFormula: ScaleFormula;
  displayMode: ScaleDisplayMode;
}

function beatMarkers(ticksPerBar: number, ticksPerDisplayBeat: number): { tick: number; label: string }[] {
  const markers: { tick: number; label: string }[] = [];
  for (let tick = 0; tick < ticksPerBar; tick += 2) {
    const label = tick % ticksPerDisplayBeat === 0 ? String(tick / ticksPerDisplayBeat + 1) : '&';
    markers.push({ tick, label });
  }
  return markers;
}

export default function TimelineView({ notes, timeSignature, currentIndex, root, scaleFormula, displayMode }: TimelineViewProps) {
  const sig = TIME_SIGNATURES[timeSignature];
  const toneByPc = new Map(getScaleTones(root, scaleFormula).map((t) => [t.pitchClass, t]));
  const bars = Math.max(0, ...notes.map((n) => n.bar + 1));
  const markers = beatMarkers(sig.ticksPerBar, sig.ticksPerDisplayBeat);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentIndex === null) return;
    const active = containerRef.current?.querySelector('.timeline-segment.active');
    active?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  }, [currentIndex]);

  return (
    <div className="timeline-scroll" ref={containerRef}>
      <div className="timeline">
        {Array.from({ length: bars }, (_, bar) => {
          const barNotes = notes.filter((n) => n.bar === bar);
          return (
            <div className="timeline-bar" key={bar}>
              <div className="timeline-bar-label">Bar {bar + 1}</div>
              <div className="timeline-row">
                {barNotes.map((n, i) => {
                  const globalIndex = notes.indexOf(n);
                  const tone = !n.isRest ? toneByPc.get(n.pitchClass!) : undefined;
                  return (
                    <div
                      key={n.id ?? i}
                      className={`timeline-segment${n.isRest ? ' rest' : ''}${globalIndex === currentIndex ? ' active' : ''}`}
                      style={{ flexGrow: n.durationTicks }}
                    >
                      {!n.isRest && tone && <span>{scaleDisplayText(tone, displayMode)}</span>}
                      {n.isRest && <span className="timeline-rest-mark" aria-label="Rest">𝄽</span>}
                    </div>
                  );
                })}
              </div>
              <div className="timeline-beat-row">
                {markers.map((m) => (
                  <span key={m.tick} className="timeline-beat-marker" style={{ flexGrow: 2 }}>{m.label}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
