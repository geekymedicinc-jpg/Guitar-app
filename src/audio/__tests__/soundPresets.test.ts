import { describe, it, expect } from 'vitest';
import { SOUND_PRESETS, SOUND_PRESET_ORDER, defaultSoundPresetForInstrument } from '../soundPresets';

describe('SOUND_PRESETS', () => {
  it('every preset in the display order has a full, sane configuration', () => {
    SOUND_PRESET_ORDER.forEach((id) => {
      const p = SOUND_PRESETS[id];
      expect(p).toBeTruthy();
      expect(p.id).toBe(id);
      expect(['pluck', 'sustain']).toContain(p.synthesis);
      expect(p.attackSeconds).toBeGreaterThan(0);
      expect(p.releaseSeconds).toBeGreaterThan(0);
      expect(p.lowpassHz).toBeGreaterThan(0);
      expect(p.gainTrim).toBeGreaterThan(0);
      if (p.synthesis === 'pluck') {
        expect(p.damping).toBeGreaterThan(0);
        expect(p.damping).toBeLessThanOrEqual(1);
        expect(p.brightness).toBeGreaterThanOrEqual(0);
        expect(p.brightness).toBeLessThanOrEqual(1);
      }
    });
  });

  it('"Simple Synth" is the only sustained (non-plucked) preset', () => {
    const sustained = SOUND_PRESET_ORDER.filter((id) => SOUND_PRESETS[id].synthesis === 'sustain');
    expect(sustained).toEqual(['simpleSynth']);
  });

  it('Bass has a longer release than Clean Pluck (softer attack/longer body)', () => {
    expect(SOUND_PRESETS.bass.releaseSeconds).toBeGreaterThan(SOUND_PRESETS.cleanPluck.releaseSeconds);
  });

  it('Lo-fi is darker (lower lowpass cutoff) than Clean Pluck', () => {
    expect(SOUND_PRESETS.lofi.lowpassHz).toBeLessThan(SOUND_PRESETS.cleanPluck.lowpassHz);
  });
});

describe('defaultSoundPresetForInstrument', () => {
  it('maps known bass presets to the Bass sound', () => {
    expect(defaultSoundPresetForInstrument('bass-4', 28)).toBe('bass');
    expect(defaultSoundPresetForInstrument('bass-5', 23)).toBe('bass');
  });

  it('maps known guitar/cigar-box presets to Warm Pluck', () => {
    expect(defaultSoundPresetForInstrument('guitar-6', 40)).toBe('warmPluck');
    expect(defaultSoundPresetForInstrument('cigar-3-gdg', 55)).toBe('warmPluck');
  });

  it('maps known brighter instruments (ukulele, mandolin, banjo) to Clean Pluck', () => {
    expect(defaultSoundPresetForInstrument('ukulele', 60)).toBe('cleanPluck');
    expect(defaultSoundPresetForInstrument('mandolin', 55)).toBe('cleanPluck');
  });

  it('falls back to a register-based guess for an unrecognised/custom instrument, never by name', () => {
    // A custom tuning with a very low reference register should still suggest Bass...
    expect(defaultSoundPresetForInstrument('custom', 30)).toBe('bass');
    // ...while a custom tuning in a normal guitar-ish register should not.
    expect(defaultSoundPresetForInstrument('custom', 55)).toBe('cleanPluck');
    expect(defaultSoundPresetForInstrument('saved:my-tuning-abc123', 52)).toBe('cleanPluck');
  });
});
