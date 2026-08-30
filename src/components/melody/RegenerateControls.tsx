interface RegenerateControlsProps {
  onGenerateAgain: () => void;
  onKeepRhythmNewNotes: () => void;
  onKeepNotesNewRhythm: () => void;
}

export default function RegenerateControls({ onGenerateAgain, onKeepRhythmNewNotes, onKeepNotesNewRhythm }: RegenerateControlsProps) {
  return (
    <div className="regenerate-row">
      <button type="button" className="secondary-btn" onClick={onGenerateAgain}>Generate Again</button>
      <button type="button" className="secondary-btn" onClick={onKeepRhythmNewNotes}>Keep Rhythm, New Notes</button>
      <button type="button" className="secondary-btn" onClick={onKeepNotesNewRhythm}>Keep Notes, New Rhythm</button>
    </div>
  );
}
