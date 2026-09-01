import { useState } from 'react';
import { SOUND_PRESETS, SOUND_PRESET_ORDER } from '../../audio/soundPresets';
import type { SoundPresetId } from '../../audio/soundPresets';
import type { CountInOption, PlaybackSpeed } from '../../audio/useMelodyPlayback';

const SPEEDS: PlaybackSpeed[] = [0.5, 0.75, 1, 1.25];

interface PlaybackOptionsPanelProps {
  loop: boolean;
  onLoopChange: (v: boolean) => void;
  soundPreset: SoundPresetId;
  onSoundPresetChange: (v: SoundPresetId) => void;
  volume: number;
  onVolumeChange: (v: number) => void;
  muted: boolean;
  onMutedChange: (v: boolean) => void;
  playbackSpeed: PlaybackSpeed;
  onPlaybackSpeedChange: (v: PlaybackSpeed) => void;
  metronomeOn: boolean;
  onMetronomeOnChange: (v: boolean) => void;
  countIn: CountInOption;
  onCountInChange: (v: CountInOption) => void;
}

export default function PlaybackOptionsPanel({
  loop, onLoopChange, soundPreset, onSoundPresetChange, volume, onVolumeChange, muted, onMutedChange,
  playbackSpeed, onPlaybackSpeedChange, metronomeOn, onMetronomeOnChange, countIn, onCountInChange,
}: PlaybackOptionsPanelProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  return (
    <section className="panel">
      <div className="audio-controls-row">
        <button
          type="button"
          className={`secondary-btn loop-btn${loop ? ' active' : ''}`}
          onClick={() => onLoopChange(!loop)}
          aria-pressed={loop}
        >
          ↻ Loop {loop ? 'On' : 'Off'}
        </button>

        <label className="audio-control sound-control">
          <span>Sound</span>
          <select value={soundPreset} onChange={(e) => onSoundPresetChange(e.target.value as SoundPresetId)}>
            {SOUND_PRESET_ORDER.map((id) => <option key={id} value={id}>{SOUND_PRESETS[id].label}</option>)}
          </select>
        </label>

        <div className="audio-control volume-control">
          <span>Volume</span>
          <div className="volume-row">
            <button
              type="button"
              className={`mute-btn${muted ? ' active' : ''}`}
              onClick={() => onMutedChange(!muted)}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
            <input
              type="range" min={0} max={100} value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume"
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        className="disclosure-toggle"
        onClick={() => setAdvancedOpen((v) => !v)}
        aria-expanded={advancedOpen}
        style={{ marginTop: 10 }}
      >
        <span>Playback Options</span>
        <span className="disclosure-arrow">{advancedOpen ? '▲' : '▼'}</span>
      </button>
      {advancedOpen && (
        <div className="disclosure-body">
          <div className="field">
            <span>Playback speed</span>
            <div className="toggle-group">
              {SPEEDS.map((s) => (
                <button key={s} type="button" className={playbackSpeed === s ? 'active' : ''} onClick={() => onPlaybackSpeedChange(s)}>
                  {Math.round(s * 100)}%
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Count-in</span>
            <div className="toggle-group">
              <button type="button" className={countIn === 'off' ? 'active' : ''} onClick={() => onCountInChange('off')}>Off</button>
              <button type="button" className={countIn === '1bar' ? 'active' : ''} onClick={() => onCountInChange('1bar')}>1 bar</button>
            </div>
          </div>
          <div className="field">
            <span>Metronome</span>
            <div className="toggle-group">
              <button type="button" className={!metronomeOn ? 'active' : ''} onClick={() => onMetronomeOnChange(false)}>Off</button>
              <button type="button" className={metronomeOn ? 'active' : ''} onClick={() => onMetronomeOnChange(true)}>On</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
