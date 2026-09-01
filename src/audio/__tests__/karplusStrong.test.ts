import { describe, it, expect } from 'vitest';
import { synthesizePluck, synthesizeSustainedTone } from '../karplusStrong';

function rms(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
}

describe('synthesizePluck - buffer shape', () => {
  it('produces exactly the requested duration worth of samples', () => {
    const sampleRate = 44100;
    const out = synthesizePluck({ sampleRate, frequency: 220, durationSeconds: 0.5, damping: 0.99, brightness: 0.5 });
    expect(out.length).toBe(Math.round(sampleRate * 0.5));
  });

  it('every sample stays within a sane audio range', () => {
    const out = synthesizePluck({ sampleRate: 44100, frequency: 440, durationSeconds: 0.2, damping: 0.99, brightness: 0.8 });
    out.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(-1.001);
      expect(v).toBeLessThanOrEqual(1.001);
    });
  });
});

describe('synthesizePluck - Karplus-Strong recursion correctness', () => {
  it('the sample exactly one period later equals the damped average of the excitation, per the classic KS averaging filter', () => {
    const sampleRate = 8000; // small period for a fast, precise test
    const frequency = 200; // period = 8000/200 = 40 samples
    const damping = 0.9;
    const out = synthesizePluck({ sampleRate, frequency, durationSeconds: 0.02, damping, brightness: 1 });
    const period = Math.round(sampleRate / frequency);
    expect(out.length).toBeGreaterThan(period * 2);
    // out[period] is line[0] after its first feedback update: damping * (out[0] + out[period-1]) / 2
    const expected = damping * (out[0] + out[period - 1]) * 0.5;
    expect(out[period]).toBeCloseTo(expected, 5);
  });
});

describe('synthesizePluck - natural decay', () => {
  it('energy (RMS) in the second half is lower than the first half for a sustained note', () => {
    const out = synthesizePluck({ sampleRate: 44100, frequency: 220, durationSeconds: 1.5, damping: 0.99, brightness: 0.7 });
    const half = Math.floor(out.length / 2);
    const firstHalfRms = rms(out.subarray(0, half));
    const secondHalfRms = rms(out.subarray(half));
    expect(secondHalfRms).toBeLessThan(firstHalfRms);
  });

  it('lower damping decays faster than higher damping, all else equal', () => {
    const common = { sampleRate: 44100, frequency: 220, durationSeconds: 1.5, brightness: 0.7 } as const;
    const fastDecay = synthesizePluck({ ...common, damping: 0.9 });
    const slowDecay = synthesizePluck({ ...common, damping: 0.999 });
    const tailStart = Math.floor(fastDecay.length * 0.7);
    expect(rms(fastDecay.subarray(tailStart))).toBeLessThan(rms(slowDecay.subarray(tailStart)));
  });
});

describe('synthesizePluck - brightness shapes the excitation', () => {
  it('low brightness produces a much smoother (less sample-to-sample jumpy) excitation than high brightness', () => {
    const common = { sampleRate: 44100, frequency: 220, durationSeconds: 0.05 } as const;
    const bright = synthesizePluck({ ...common, damping: 1, brightness: 1 });
    const dark = synthesizePluck({ ...common, damping: 1, brightness: 0.02 });
    function diffStdDev(samples: Float32Array): number {
      const diffs: number[] = [];
      for (let i = 1; i < samples.length; i++) diffs.push(samples[i] - samples[i - 1]);
      const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const variance = diffs.reduce((a, b) => a + (b - mean) ** 2, 0) / diffs.length;
      return Math.sqrt(variance);
    }
    expect(diffStdDev(dark)).toBeLessThan(diffStdDev(bright));
  });
});

describe('synthesizeSustainedTone', () => {
  it('produces the requested duration and stays in range', () => {
    const sampleRate = 44100;
    const out = synthesizeSustainedTone({ sampleRate, frequency: 440, durationSeconds: 0.3 });
    expect(out.length).toBe(Math.round(sampleRate * 0.3));
    out.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(-1.001);
      expect(v).toBeLessThanOrEqual(1.001);
    });
  });

  it('is periodic at the requested frequency (one period later, the waveform repeats closely)', () => {
    const sampleRate = 44100;
    const frequency = 440;
    const out = synthesizeSustainedTone({ sampleRate, frequency, durationSeconds: 0.05 });
    const period = sampleRate / frequency;
    const i = 100;
    const j = Math.round(i + period);
    expect(out[j]).toBeCloseTo(out[i], 1);
  });
});
