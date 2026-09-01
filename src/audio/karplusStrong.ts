/**
 * Karplus-Strong plucked-string synthesis: pure sample generation, no
 * AudioContext involved, so it's trivially unit-testable. The classic
 * algorithm - a noise burst circulating through a short delay line with a
 * simple averaging (lowpass) filter - naturally produces a convincing
 * plucked-string decay from a tiny amount of computation, with the pitch
 * set exactly by the delay line's length (sampleRate / frequency).
 */

export interface PluckSynthesisOptions {
  sampleRate: number;
  frequency: number;
  durationSeconds: number;
  /** 0-1: how much energy survives each loop around the delay line - higher = longer sustain. */
  damping: number;
  /** 0-1: how much high-frequency content the initial pluck excitation has - higher = brighter/twangier attack. */
  brightness: number;
}

/**
 * Render one plucked-string note as raw samples in [-1, 1]. The returned
 * buffer is exactly `durationSeconds` long; by the end of a normal note the
 * signal has usually decayed close to silence already (true Karplus-Strong
 * behaviour), which is what gives a plucked (not sustained) character.
 */
export function synthesizePluck({ sampleRate, frequency, durationSeconds, damping, brightness }: PluckSynthesisOptions): Float32Array {
  const period = Math.max(2, Math.round(sampleRate / Math.max(20, frequency)));
  const line = new Float32Array(period);

  // Excite the delay line with noise, pre-shaped by a one-pole lowpass so
  // `brightness` controls how much high-frequency energy the pluck starts with.
  const brightnessClamped = Math.max(0, Math.min(1, brightness));
  let shaped = 0;
  for (let i = 0; i < period; i++) {
    const noise = Math.random() * 2 - 1;
    shaped = shaped + (noise - shaped) * brightnessClamped;
    line[i] = shaped;
  }

  const totalSamples = Math.max(1, Math.round(sampleRate * durationSeconds));
  const out = new Float32Array(totalSamples);
  const dampingClamped = Math.max(0, Math.min(1, damping));
  let prev = line[period - 1];
  for (let i = 0; i < totalSamples; i++) {
    const idx = i % period;
    const current = line[idx];
    out[i] = current;
    // Classic Karplus-Strong averaging filter: blends each sample with the
    // one before it, then scales by `damping` - this is what makes the
    // string's energy (and therefore its volume) decay realistically over time.
    line[idx] = (current + prev) * 0.5 * dampingClamped;
    prev = current;
  }
  return out;
}

/**
 * A plain (non-plucked) tone for the "Simple Synth" preset - a sustained
 * triangle-ish wave, useful as a clearly different character from the
 * Karplus-Strong presets without needing a second synthesis engine: the
 * caller still applies its own attack/decay/sustain/release envelope on
 * top via a GainNode, same as the pluck presets.
 */
export function synthesizeSustainedTone({ sampleRate, frequency, durationSeconds }: Pick<PluckSynthesisOptions, 'sampleRate' | 'frequency' | 'durationSeconds'>): Float32Array {
  const totalSamples = Math.max(1, Math.round(sampleRate * durationSeconds));
  const out = new Float32Array(totalSamples);
  const twoPiF = 2 * Math.PI * frequency;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    // A couple of harmonics summed (poor man's triangle-ish wave) - simple, cheap, and distinct from the pluck timbre.
    out[i] = Math.sin(twoPiF * t) * 0.6 + Math.sin(twoPiF * 3 * t) * 0.6 / 9 + Math.sin(twoPiF * 5 * t) * 0.6 / 25;
  }
  return out;
}
