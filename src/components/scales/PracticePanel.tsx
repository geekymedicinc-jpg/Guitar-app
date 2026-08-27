interface PracticePanelProps {
  correctCount: number;
  incorrectCount: number;
  totalToFind: number;
  revealed: boolean;
  onReveal: () => void;
  onReset: () => void;
  range: { start: number; end: number };
}

export default function PracticePanel({
  correctCount, incorrectCount, totalToFind, revealed, onReveal, onReset, range,
}: PracticePanelProps) {
  return (
    <section className="panel">
      <h2>Practice Position</h2>
      <p className="hint">
        Tap the fretboard where you think a scale note is, within frets {range.start}–{range.end}.
      </p>
      <div className="practice-score">
        <span className="practice-score-value">{correctCount} / {totalToFind}</span>
        <span className="practice-score-label">found{incorrectCount > 0 ? ` · ${incorrectCount} incorrect guess${incorrectCount === 1 ? '' : 'es'}` : ''}</span>
      </div>
      <div className="toggle-group">
        <button type="button" className="secondary-btn" onClick={onReset}>Reset</button>
        <button type="button" className={revealed ? 'active' : ''} onClick={onReveal}>
          {revealed ? 'Hide Scale' : 'Reveal Scale'}
        </button>
      </div>
    </section>
  );
}
