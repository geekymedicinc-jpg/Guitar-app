/**
 * Purely presentational, generic fretboard grid. It knows nothing about
 * chords or music theory - it just draws `numStrings` rows and
 * `numFrets + 1` columns (fret 0 = open string) and asks the parent, via
 * `cellFor`, what to draw in each cell. This is what lets the exact same
 * component render a 3-string cigar box or a 7-string guitar correctly.
 */
import { Fragment } from 'react';
import type { PitchClass } from '../theory/types';
import type { DegreeCategory } from './degreeStyle';

export interface CellView {
  show: boolean;
  text: string;
  /** Any DegreeCategory (chords), a scale-specific category (see
   *  scaleDegreeStyle.ts), or another string - just becomes `fb-degree-<category>`.
   *  Fretboard itself has no opinion on what categories mean. */
  category: DegreeCategory | 'selected' | 'neutral' | string;
  /** Visually de-emphasise this note (e.g. outside the active learning position). */
  dim?: boolean;
  /** Small order badge (e.g. Scale Path step number), shown in the corner of the marker. */
  order?: number;
}

const SINGLE_MARKER_FRETS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);
const DOUBLE_MARKER_FRETS = new Set([12, 24]);

export interface FretboardProps {
  tuning: PitchClass[];
  stringNames: string[];
  numFrets: number;
  mutedStrings: boolean[];
  cellFor: (stringIndex: number, fret: number) => CellView;
  interactive?: boolean;
  onFretClick?: (stringIndex: number, fret: number) => void;
  onOpenClick?: (stringIndex: number) => void;
  onMuteToggle?: (stringIndex: number) => void;
}

export default function Fretboard({
  tuning,
  stringNames,
  numFrets,
  mutedStrings,
  cellFor,
  interactive = false,
  onFretClick,
  onOpenClick,
  onMuteToggle,
}: FretboardProps) {
  const numStrings = tuning.length;
  // Display highest-pitched string at the top, lowest at the bottom (like looking at a real neck).
  const displayOrder = [...Array(numStrings).keys()].reverse();
  const fretNumbers = Array.from({ length: numFrets + 1 }, (_, i) => i);

  return (
    <div className="fretboard-scroll">
      <div
        className="fretboard-grid"
        style={{ gridTemplateColumns: `88px 56px repeat(${numFrets}, 48px)` }}
      >
        {/* Fret number header row */}
        <div className="fb-corner" />
        <div className="fb-fretnum">0</div>
        {fretNumbers.slice(1).map((f) => (
          <div className="fb-fretnum" key={`num-${f}`}>{f}</div>
        ))}

        {displayOrder.map((stringIndex) => {
          const muted = mutedStrings[stringIndex];
          return (
            <Fragment key={`string-${stringIndex}`}>
              <button
                type="button"
                className={`fb-string-label${muted ? ' fb-muted' : ''}${interactive ? ' fb-interactive' : ''}`}
                onClick={interactive ? () => onMuteToggle?.(stringIndex) : undefined}
                aria-label={`String ${stringIndex + 1}, tuned to ${stringNames[stringIndex]}${muted ? ', muted' : ''}`}
              >
                {stringNames[stringIndex]}
                {muted && <span className="fb-mute-x">✕</span>}
              </button>
              {fretNumbers.map((fret) => {
                const cell = cellFor(stringIndex, fret);
                const isOpen = fret === 0;
                return (
                  <div
                    key={`cell-${stringIndex}-${fret}`}
                    className={`fb-cell${isOpen ? ' fb-open-cell' : ''}${interactive ? ' fb-interactive' : ''}`}
                    onClick={
                      interactive
                        ? () => (isOpen ? onOpenClick?.(stringIndex) : onFretClick?.(stringIndex, fret))
                        : undefined
                    }
                    role={interactive ? 'button' : undefined}
                    aria-label={interactive ? `String ${stringIndex + 1}, fret ${fret}` : undefined}
                  >
                    <div className="fb-string-line" />
                    {cell.show && (
                      <span className={`fb-note fb-degree-${cell.category}${cell.dim ? ' fb-dim' : ''}${cell.text.includes('\n') ? ' fb-note-multiline' : ''}`}>
                        {cell.text}
                        {cell.order !== undefined && <span className="fb-order-badge">{cell.order}</span>}
                      </span>
                    )}
                  </div>
                );
              })}
            </Fragment>
          );
        })}

        {/* Fret position markers */}
        <div className="fb-corner" />
        <div className="fb-marker-cell" />
        {fretNumbers.slice(1).map((f) => (
          <div className="fb-marker-cell" key={`mk-${f}`}>
            {DOUBLE_MARKER_FRETS.has(f) && <span className="fb-marker-dot fb-double" />}
            {SINGLE_MARKER_FRETS.has(f) && <span className="fb-marker-dot" />}
          </div>
        ))}
      </div>
    </div>
  );
}
