import type { TransitionInfo } from '../../theory/voiceLeading';

/** Small, subtle indicator of how hard a chord change is - kept out of the
 *  way so it never clutters the beginner-facing view. */
export default function TransitionHint({ info }: { info: TransitionInfo | null }) {
  if (!info) return <div className="transition-hint" aria-hidden />;
  const label = info.changedStrings === 0
    ? 'No change'
    : `${info.changedStrings} string${info.changedStrings > 1 ? 's' : ''} move`;
  return (
    <div className="transition-hint" title={`Common tones: ${info.commonTones} · Max single move: ${info.maxMovement} frets`}>
      <span className="transition-arrow">→</span>
      <span className="transition-label">{label}</span>
      {info.commonTones > 0 && <span className="transition-common">{info.commonTones} common tone{info.commonTones > 1 ? 's' : ''}</span>}
    </div>
  );
}
