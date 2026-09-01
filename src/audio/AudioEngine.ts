/**
 * A small, reusable Web Audio service. One shared AudioContext for the
 * whole app (created lazily, only from a user gesture - required by mobile
 * browsers' autoplay policies), one master gain stage (volume + mute), and
 * a scheduling API (`playNote`/`scheduleClick`/`stopAll`) that anything can
 * call with an ABSOLUTE AudioContext time. Nothing here is specific to the
 * Melody & Riff Creator - Chords/Progressions/Scales can reuse the same
 * `audioEngine` singleton later (e.g. "click chord -> hear chord") without
 * any changes to this module; multiple overlapping `playNote()` calls
 * already behave as independent voices, which is what chord playback needs.
 *
 * Synthesis: Karplus-Strong plucked-string samples (see karplusStrong.ts)
 * rendered once per note into a short AudioBuffer, played via
 * AudioBufferSourceNode. This avoids needing an AudioWorklet module (no
 * extra asset to load, no worklet lifecycle/browser-support edge cases -
 * notably simpler and more reliable on iOS Safari) while still producing a
 * genuine plucked-string decay rather than an oscillator approximation.
 */
import { synthesizePluck, synthesizeSustainedTone } from './karplusStrong';
import { SOUND_PRESETS } from './soundPresets';
import type { SoundPresetId } from './soundPresets';

interface ActiveVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const MAX_BUFFER_SECONDS = 8; // generous safety cap; normal BPM/duration ranges never approach this

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.8;
  private muted = false;
  private preset: SoundPresetId = 'cleanPluck';
  private activeVoices: ActiveVoice[] = [];
  private activeClicks: OscillatorNode[] = [];

  /** Create (first time) or resume (if suspended) the AudioContext. MUST be
   *  called synchronously from within a user-gesture event handler (e.g. the
   *  Play button's onClick) - never on page load, per mobile browser policy. */
  ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor: typeof AudioContext = window.AudioContext
        ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  get isReady(): boolean {
    return this.ctx !== null;
  }

  /** The audio clock - the single source of truth callers derive playback position from. Undefined until ensureContext() has run once. */
  get currentTime(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** Pause: freezes the audio clock and silences output immediately; already-scheduled notes resume correctly on resume(). */
  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyGain();
  }

  /** Clamped 0-1 volume - exposed (read-only) mainly so clamping behaviour is unit-testable without a real AudioContext. */
  get currentVolume(): number {
    return this.volume;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGain();
  }

  get isMuted(): boolean {
    return this.muted;
  }

  private applyGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.01);
  }

  setPreset(id: SoundPresetId): void {
    this.preset = id;
  }

  /**
   * Schedule one note at an ABSOLUTE AudioContext time (seconds). Safe to
   * call many times with overlapping [when, when+duration] windows - each
   * call is an independent voice, which is what both "let the previous note
   * ring into the next" and future chord playback both need.
   */
  playNote(frequency: number, when: number, durationSeconds: number, presetOverride?: SoundPresetId): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const preset = SOUND_PRESETS[presetOverride ?? this.preset];
    const sampleRate = ctx.sampleRate;
    const tailSeconds = preset.releaseSeconds + (preset.synthesis === 'pluck' ? 1.2 : 0.1);
    const bufferSeconds = Math.min(MAX_BUFFER_SECONDS, Math.max(0.05, durationSeconds) + tailSeconds);

    const samples = preset.synthesis === 'pluck'
      ? synthesizePluck({ sampleRate, frequency, durationSeconds: bufferSeconds, damping: preset.damping, brightness: preset.brightness })
      : synthesizeSustainedTone({ sampleRate, frequency, durationSeconds: bufferSeconds });

    const buffer = ctx.createBuffer(1, samples.length, sampleRate);
    // TS's lib.dom types pin copyToChannel to Float32Array<ArrayBuffer>; our
    // synthesised samples are a plain Float32Array backed by a real ArrayBuffer
    // (never a SharedArrayBuffer), so this is a safe, narrow cast.
    buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = preset.lowpassHz;
    filter.Q.value = preset.filterQ;

    const gain = ctx.createGain();
    const peak = 0.9 * preset.gainTrim;
    const stopTime = when + bufferSeconds;
    const releaseStart = Math.max(when + preset.attackSeconds, stopTime - preset.releaseSeconds);

    // Uniform envelope for every preset: fast attack, hold (the KS waveform
    // itself supplies the perceived decay for plucks), then an always-smooth
    // fade to silence before the source stops - this is what prevents
    // clicking/popping regardless of preset, frequency or duration.
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak, when + preset.attackSeconds);
    gain.gain.setValueAtTime(peak, releaseStart);
    gain.gain.linearRampToValueAtTime(0.0001, stopTime);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    source.start(when);
    source.stop(stopTime + 0.02);

    const voice: ActiveVoice = { source, gain };
    this.activeVoices.push(voice);
    source.onended = () => {
      this.activeVoices = this.activeVoices.filter((v) => v !== voice);
    };
  }

  /** A short metronome click - always quieter than the generated riff, and the downbeat is distinguishable (higher pitch, louder). */
  scheduleClick(when: number, accented: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = accented ? 1500 : 1000;
    const gain = ctx.createGain();
    const peak = accented ? 0.32 : 0.2;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak, when + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.06);
    this.activeClicks.push(osc);
    osc.onended = () => {
      this.activeClicks = this.activeClicks.filter((o) => o !== osc);
    };
  }

  /** Stop everything immediately (no click) - used on Restart, seeking, and whenever a new melody is generated/regenerated. */
  stopAll(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    [...this.activeVoices].forEach(({ source, gain }) => {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.008);
        source.stop(now + 0.05);
      } catch {
        // already stopped/ended - safe to ignore
      }
    });
    [...this.activeClicks].forEach((osc) => {
      try { osc.stop(now); } catch { /* already stopped */ }
    });
    this.activeVoices = [];
    this.activeClicks = [];
  }
}

/** One shared instance for the whole app - see module doc comment above. */
export const audioEngine = new AudioEngine();
export type { AudioEngine };
