import { getScaleTones } from '../../theory/scaleTones';
import { pitchClassToName } from '../../theory/notes';
import type { PitchClass, ScaleFormula } from '../../theory/types';
import type { GeneratedMelody } from '../../theory/melody';
import { STYLE_PROFILES, TIME_SIGNATURES, DIFFICULTY_PROFILES } from '../../theory/melody';
import { playabilityScore } from './playabilityScore';

interface MelodyInfoPanelProps {
  root: PitchClass;
  scaleFormula: ScaleFormula;
  melody: GeneratedMelody;
}

export default function MelodyInfoPanel({ root, scaleFormula, melody }: MelodyInfoPanelProps) {
  const tones = getScaleTones(root, scaleFormula);
  const style = STYLE_PROFILES[melody.options.style];
  const difficulty = DIFFICULTY_PROFILES[melody.options.difficulty];
  const timeSig = TIME_SIGNATURES[melody.options.timeSignature];
  const score = playabilityScore(melody.notes);

  return (
    <section className="panel scale-info-panel">
      <h2 className="scale-info-heading">{pitchClassToName(root)} {scaleFormula.name}</h2>
      <div className="scale-info-row">
        <span className="scale-info-label">Notes</span>
        <span className="scale-info-value">{tones.map((t) => t.name).join(' – ')}</span>
      </div>
      <div className="scale-info-row">
        <span className="scale-info-label">Formula</span>
        <span className="scale-info-value">{tones.map((t) => t.degree).join(' – ')}</span>
      </div>
      <div className="scale-info-row">
        <span className="scale-info-label">Motif</span>
        <span className="scale-info-value">{melody.motif.degreeLabels.join(' – ')}</span>
      </div>
      {style.description && <p className="scale-info-description">{style.label}: {style.description}</p>}

      <div className="melody-meta-chips">
        <span className="chip-static">{melody.options.lengthBars} bar{melody.options.lengthBars > 1 ? 's' : ''}</span>
        <span className="chip-static">{timeSig.id}</span>
        <span className="chip-static">{melody.options.bpm} BPM</span>
        <span className="chip-static">{difficulty.label}</span>
        <span className={`chip-static playability-${score.toLowerCase()}`}>Playability: {score}</span>
      </div>
    </section>
  );
}
