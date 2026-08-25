/**
 * A compact chord diagram for one chord in a progression - same horizontal
 * orientation (strings as rows, frets left-to-right) and colour system as
 * the main Fretboard component (reuses the fb-degree-* / fb-note classes),
 * just windowed to the frets actually used so several can sit side by side.
 * Each row starts with a small O/X indicator for open/muted strings, the
 * same layout idiom the main Fretboard uses (string, then its frets) so the
 * two views read consistently.
 */
import type { Voicing } from '../../theory/types';
import { pitchClassToName } from '../../theory/notes';
import { degreeCategory } from '../degreeStyle';

interface MiniChordDiagramProps {
  voicing: Voicing;
  stringNames: string[];
  chordName: string;
  roman: string;
  active?: boolean;
  onClick?: () => void;
}

export default function MiniChordDiagram({
  voicing, stringNames, chordName, roman, active, onClick,
}: MiniChordDiagramProps) {
  const numStrings = voicing.strings.length;
  const displayOrder = [...Array(numStrings).keys()].reverse();

  const hasFretted = voicing.minFret !== null && voicing.maxFret !== null;
  const windowStart = hasFretted ? Math.max(1, voicing.minFret! - (voicing.maxFret! - voicing.minFret! < 3 ? 1 : 0)) : 1;
  const visibleFrets = hasFretted ? Math.max(4, voicing.maxFret! - windowStart + 2) : 1;

  return (
    <button type="button" className={`mini-chord${active ? ' active' : ''}`} onClick={onClick}>
      <div className="mini-chord-name">{chordName}</div>
      <div className="mini-chord-roman">{roman}</div>

      {hasFretted && windowStart > 1 && <div className="mini-chord-position">{windowStart}fr</div>}

      <div className="mini-chord-grid" style={{ gridTemplateColumns: `16px repeat(${visibleFrets}, 1fr)` }}>
        {displayOrder.map((i) => {
          const sel = voicing.strings[i]?.selection;
          const pc = voicing.strings[i]?.pitchClass;
          const degree = voicing.strings[i]?.degree;
          const indicator = sel?.type === 'muted' ? '✕' : sel?.type === 'open' ? 'O' : '';
          return (
            <div className="mini-chord-row" key={i}>
              <span className={`mini-chord-indicator${sel?.type === 'muted' ? ' muted' : ''}${sel?.type === 'open' ? ' open' : ''}`}>
                {indicator}
              </span>
              {hasFretted && Array.from({ length: visibleFrets }, (_, col) => {
                const fret = windowStart + col;
                const show = sel?.type === 'fretted' && sel.fret === fret;
                return (
                  <div className="mini-chord-cell" key={fret}>
                    <div className="mini-chord-line" />
                    {show && pc !== null && pc !== undefined && (
                      <span className={`mini-chord-dot fb-degree-${degree ? degreeCategory(degree) : 'neutral'}`}>
                        {pitchClassToName(pc)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="mini-chord-strings">{displayOrder.map((i) => stringNames[i]).join(' ')}</div>
    </button>
  );
}
