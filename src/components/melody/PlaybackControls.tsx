interface StepInfo {
  index: number;
  total: number;
  noteLabel: string; // e.g. "G3" - octave-aware pitch, blank for rests
  stringName: string;
  fret: number | null;
  degree: string;
  durationLabel: string;
  isRest: boolean;
}

interface PlaybackControlsProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  onRestart: () => void;
  onPrevNote: () => void;
  onNextNote: () => void;
  bar: number;
  totalBars: number;
  beat: number;
  stepMode: boolean;
  onStepModeToggle: () => void;
  stepInfo: StepInfo | null;
}

export default function PlaybackControls({
  isPlaying, onPlayPause, onRestart, onPrevNote, onNextNote,
  bar, totalBars, beat, stepMode, onStepModeToggle, stepInfo,
}: PlaybackControlsProps) {
  return (
    <section className="panel playback-panel">
      <div className="play-view-nav">
        <button type="button" onClick={onPrevNote} aria-label="Previous note">← Previous Note</button>
        <div className="play-view-heading">
          <span className="play-view-count">Bar {bar} of {totalBars} · Beat {beat}</span>
          {!stepMode && (
            <div className="playback-transport">
              <button type="button" className="secondary-btn playback-play-btn" onClick={onPlayPause}>{isPlaying ? '⏸ Pause' : '▶ Play'}</button>
              <button type="button" className="secondary-btn" onClick={onRestart}>⏮ Restart</button>
            </div>
          )}
        </div>
        <button type="button" onClick={onNextNote} aria-label="Next note">Next Note →</button>
      </div>

      <div className="toggle-group" style={{ marginTop: 10 }}>
        <button type="button" className={!stepMode ? 'active' : ''} onClick={() => stepMode && onStepModeToggle()}>Playback</button>
        <button type="button" className={stepMode ? 'active' : ''} onClick={() => !stepMode && onStepModeToggle()}>Step Through</button>
      </div>

      {stepInfo && (
        <div className="step-info">
          {stepMode && <p className="step-info-count">Note {stepInfo.index} / {stepInfo.total}</p>}
          {stepInfo.isRest ? (
            <>
              <p className="step-info-note">Rest</p>
              <p className="step-info-detail">Duration {stepInfo.durationLabel}</p>
            </>
          ) : (
            <>
              <p className="step-info-note">{stepInfo.noteLabel}</p>
              <p className="step-info-detail">
                String {stepInfo.stringName} · Fret {stepInfo.fret} · Scale degree {stepInfo.degree} · Duration {stepInfo.durationLabel}
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
