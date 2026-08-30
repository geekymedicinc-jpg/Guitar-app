import { describe, it, expect } from 'vitest';
import { createRng } from '../seededRandom';
import { generateRhythm } from '../rhythm';
import { TIME_SIGNATURES } from '../types';
import { STYLE_PROFILES } from '../styleProfiles';
import { RHYTHM_COMPLEXITY_PROFILES } from '../styleProfiles';

function ticksInBar(events: ReturnType<typeof generateRhythm>, bar: number): number {
  return events.filter((e) => e.bar === bar).reduce((sum, e) => sum + e.durationTicks, 0);
}

describe('generateRhythm - bar durations', () => {
  it('4/4: every bar sums to exactly ticksPerBar, rests included', () => {
    const rng = createRng(42);
    const events = generateRhythm(rng, 4, TIME_SIGNATURES['4/4'], STYLE_PROFILES.pop, RHYTHM_COMPLEXITY_PROFILES.moderate);
    for (let bar = 0; bar < 4; bar++) {
      expect(ticksInBar(events, bar)).toBe(16);
    }
  });

  it('3/4: every bar sums to exactly ticksPerBar', () => {
    const rng = createRng(7);
    const events = generateRhythm(rng, 4, TIME_SIGNATURES['3/4'], STYLE_PROFILES.jazz, RHYTHM_COMPLEXITY_PROFILES.complex);
    for (let bar = 0; bar < 4; bar++) {
      expect(ticksInBar(events, bar)).toBe(12);
    }
  });

  it('6/8: every bar sums to exactly ticksPerBar', () => {
    const rng = createRng(99);
    const events = generateRhythm(rng, 4, TIME_SIGNATURES['6/8'], STYLE_PROFILES.blues, RHYTHM_COMPLEXITY_PROFILES.simple);
    for (let bar = 0; bar < 4; bar++) {
      expect(ticksInBar(events, bar)).toBe(12);
    }
  });

  it('total phrase length matches the requested number of bars', () => {
    [1, 2, 4, 8].forEach((bars) => {
      const rng = createRng(bars * 1000 + 1);
      const events = generateRhythm(rng, bars, TIME_SIGNATURES['4/4'], STYLE_PROFILES.rock, RHYTHM_COMPLEXITY_PROFILES.moderate);
      const totalTicks = events.reduce((sum, e) => sum + e.durationTicks, 0);
      expect(totalTicks).toBe(bars * 16);
    });
  });

  it('events do not overlap and are contiguous (no gaps, no double-booked ticks)', () => {
    const rng = createRng(123);
    const events = generateRhythm(rng, 4, TIME_SIGNATURES['4/4'], STYLE_PROFILES.funk, RHYTHM_COMPLEXITY_PROFILES.complex);
    let expectedStart = 0;
    for (const e of events) {
      expect(e.startTick).toBe(expectedStart);
      expect(e.durationTicks).toBeGreaterThan(0);
      expectedStart += e.durationTicks;
    }
    expect(expectedStart).toBe(4 * 16);
  });

  it('rests count toward the bar total (a bar is not silently shorter)', () => {
    const rng = createRng(55);
    // A very high rest chance still must fill every bar exactly.
    const restHeavyStyle = { ...STYLE_PROFILES.funk, restChance: 0.9 };
    const events = generateRhythm(rng, 2, TIME_SIGNATURES['4/4'], restHeavyStyle, RHYTHM_COMPLEXITY_PROFILES.complex);
    expect(events.some((e) => e.isRest)).toBe(true);
    for (let bar = 0; bar < 2; bar++) {
      expect(ticksInBar(events, bar)).toBe(16);
    }
  });
});

describe('generateRhythm - determinism', () => {
  it('the same seed produces the exact same rhythm', () => {
    const a = generateRhythm(createRng(2024), 4, TIME_SIGNATURES['4/4'], STYLE_PROFILES.pop, RHYTHM_COMPLEXITY_PROFILES.moderate);
    const b = generateRhythm(createRng(2024), 4, TIME_SIGNATURES['4/4'], STYLE_PROFILES.pop, RHYTHM_COMPLEXITY_PROFILES.moderate);
    expect(a).toEqual(b);
  });

  it('different seeds usually produce different rhythms', () => {
    const a = generateRhythm(createRng(1), 4, TIME_SIGNATURES['4/4'], STYLE_PROFILES.pop, RHYTHM_COMPLEXITY_PROFILES.moderate);
    const b = generateRhythm(createRng(2), 4, TIME_SIGNATURES['4/4'], STYLE_PROFILES.pop, RHYTHM_COMPLEXITY_PROFILES.moderate);
    expect(a).not.toEqual(b);
  });
});

describe('generateRhythm - style/complexity actually change output', () => {
  it('Complex rhythm complexity produces shorter average note durations than Simple, across many seeds', () => {
    function avgDuration(complexityId: 'simple' | 'complex'): number {
      let total = 0;
      let count = 0;
      for (let seed = 0; seed < 40; seed++) {
        const events = generateRhythm(createRng(seed), 4, TIME_SIGNATURES['4/4'], STYLE_PROFILES.pop, RHYTHM_COMPLEXITY_PROFILES[complexityId]);
        events.forEach((e) => { total += e.durationTicks; count++; });
      }
      return total / count;
    }
    expect(avgDuration('complex')).toBeLessThan(avgDuration('simple'));
  });

  it('Funk (high syncopation/rest style) produces more rests on average than Classical', () => {
    function avgRestFraction(style: typeof STYLE_PROFILES.funk): number {
      let restTicks = 0;
      let total = 0;
      for (let seed = 0; seed < 40; seed++) {
        const events = generateRhythm(createRng(seed), 4, TIME_SIGNATURES['4/4'], style, RHYTHM_COMPLEXITY_PROFILES.moderate);
        events.forEach((e) => { total += e.durationTicks; if (e.isRest) restTicks += e.durationTicks; });
      }
      return restTicks / total;
    }
    expect(avgRestFraction(STYLE_PROFILES.funk)).toBeGreaterThan(avgRestFraction(STYLE_PROFILES.classical));
  });
});
