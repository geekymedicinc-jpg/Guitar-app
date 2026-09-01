/**
 * Sound presets: one shared audio engine (AudioEngine.ts), configured by
 * these small parameter sets rather than separate playback systems per
 * sound. Four are Karplus-Strong plucks with different damping/brightness/
 * filtering; "Simple Synth" swaps in a sustained tone instead, still
 * scheduled and enveloped by the exact same engine code path.
 */
export type SoundPresetId = 'cleanPluck' | 'warmPluck' | 'bass' | 'lofi' | 'simpleSynth';

export interface SoundPreset {
  id: SoundPresetId;
  label: string;
  synthesis: 'pluck' | 'sustain';
  /** Karplus-Strong decay factor (0-1) - higher = longer sustain. Ignored for 'sustain' synthesis. */
  damping: number;
  /** Karplus-Strong excitation brightness (0-1). Ignored for 'sustain' synthesis. */
  brightness: number;
  attackSeconds: number;
  releaseSeconds: number;
  /** Post-synthesis tone shaping. */
  lowpassHz: number;
  filterQ: number;
  /** Per-preset loudness compensation so presets feel roughly equally loud. */
  gainTrim: number;
}

export const SOUND_PRESETS: Record<SoundPresetId, SoundPreset> = {
  cleanPluck: {
    id: 'cleanPluck', label: 'Clean Pluck', synthesis: 'pluck',
    damping: 0.995, brightness: 0.85, attackSeconds: 0.002, releaseSeconds: 0.05,
    lowpassHz: 9000, filterQ: 0.7, gainTrim: 1,
  },
  warmPluck: {
    id: 'warmPluck', label: 'Warm Pluck', synthesis: 'pluck',
    damping: 0.992, brightness: 0.55, attackSeconds: 0.004, releaseSeconds: 0.08,
    lowpassHz: 4200, filterQ: 0.7, gainTrim: 1.05,
  },
  bass: {
    id: 'bass', label: 'Bass', synthesis: 'pluck',
    damping: 0.997, brightness: 0.4, attackSeconds: 0.006, releaseSeconds: 0.12,
    lowpassHz: 1800, filterQ: 0.8, gainTrim: 1.15,
  },
  lofi: {
    id: 'lofi', label: 'Soft / Lo-fi', synthesis: 'pluck',
    damping: 0.985, brightness: 0.3, attackSeconds: 0.01, releaseSeconds: 0.15,
    lowpassHz: 1600, filterQ: 0.5, gainTrim: 0.95,
  },
  simpleSynth: {
    id: 'simpleSynth', label: 'Simple Synth', synthesis: 'sustain',
    damping: 0, brightness: 0, attackSeconds: 0.015, releaseSeconds: 0.06,
    lowpassHz: 6000, filterQ: 0.6, gainTrim: 0.85,
  },
};

export const SOUND_PRESET_ORDER: SoundPresetId[] = ['cleanPluck', 'warmPluck', 'bass', 'lofi', 'simpleSynth'];

/** A small convenience table for the app's built-in instrument presets - not
 *  required (custom instruments fall through to the register-based guess
 *  below), just a nicer out-of-the-box default. */
const PRESET_ID_SOUND_HINTS: Record<string, SoundPresetId> = {
  'bass-4': 'bass', 'bass-5': 'bass',
  ukulele: 'cleanPluck', 'baritone-ukulele': 'cleanPluck', mandolin: 'cleanPluck', 'banjo-tenor': 'cleanPluck',
  'guitar-6': 'warmPluck', 'guitar-7': 'warmPluck', 'cigar-3-gdg': 'warmPluck', 'cigar-3-dgd': 'warmPluck',
};

/**
 * Pick a sensible default sound for the CURRENT instrument. Known presets
 * get a curated match; anything else (custom tunings, saved tunings) falls
 * back to a register-based guess from the instrument's own lowest string,
 * so the choice generalises to any user-configured instrument rather than
 * being tied to specific instrument names.
 */
export function defaultSoundPresetForInstrument(presetId: string, lowestReferenceMidi: number): SoundPresetId {
  const hinted = PRESET_ID_SOUND_HINTS[presetId];
  if (hinted) return hinted;
  return lowestReferenceMidi < 45 ? 'bass' : 'cleanPluck'; // roughly below A2 -> bass register
}
