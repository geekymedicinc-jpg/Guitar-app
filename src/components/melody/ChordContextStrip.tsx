import type { MelodyChordContext } from '../../theory/melody';

interface ChordContextStripProps {
  contextsByBar: (MelodyChordContext | undefined)[];
  currentBar: number | null;
}

export default function ChordContextStrip({ contextsByBar, currentBar }: ChordContextStripProps) {
  if (contextsByBar.every((c) => !c)) return null;
  return (
    <div className="chord-context-strip">
      {contextsByBar.map((ctx, bar) => (
        <div key={bar} className={`chord-context-cell${bar === currentBar ? ' active' : ''}`}>
          <span className="chord-context-bar">Bar {bar + 1}</span>
          <span className="chord-context-name">{ctx ? ctx.name : '—'}</span>
          <span className="chord-context-roman">{ctx ? ctx.roman : ''}</span>
        </div>
      ))}
    </div>
  );
}
