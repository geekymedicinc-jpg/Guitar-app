import { describe, it, expect } from 'vitest';
import { createRng } from '../seededRandom';
import {
  alterFinalNote, extendMotif, generateMotif, invertMotif, repeatMotif, retrogradeMotif, shortenMotif, transposeMotif,
} from '../motif';
import { STYLE_PROFILES } from '../styleProfiles';

describe('motif transforms', () => {
  const motif = { steps: [0, 2, 1, 3] };

  it('repeatMotif returns an equal but distinct copy', () => {
    const r = repeatMotif(motif);
    expect(r.steps).toEqual(motif.steps);
    expect(r).not.toBe(motif);
  });

  it('transposeMotif shifts every step by the same amount', () => {
    expect(transposeMotif(motif, 3).steps).toEqual([3, 5, 4, 6]);
    expect(transposeMotif(motif, -2).steps).toEqual([-2, 0, -1, 1]);
  });

  it('invertMotif mirrors the contour around the first note', () => {
    expect(invertMotif(motif).steps).toEqual([0, -2, -1, -3]);
  });

  it('retrogradeMotif plays the shape backwards but keeps the starting note', () => {
    // deltas: +2, -1, +2 -> reversed: +2, -1, +2 (palindromic here); use an asymmetric motif to be sure
    const asym = { steps: [0, 1, 3] }; // deltas +1, +2
    expect(retrogradeMotif(asym).steps).toEqual([0, 2, 3]); // reversed deltas: +2, +1
  });

  it('alterFinalNote changes only the last step', () => {
    const rng = createRng(1);
    const altered = alterFinalNote(motif, rng);
    expect(altered.steps.slice(0, -1)).toEqual(motif.steps.slice(0, -1));
    expect(altered.steps[altered.steps.length - 1]).not.toBe(motif.steps[motif.steps.length - 1]);
  });

  it('shortenMotif drops the final note', () => {
    expect(shortenMotif(motif).steps).toEqual([0, 2, 1]);
  });

  it('shortenMotif never goes below 1 note', () => {
    expect(shortenMotif({ steps: [5] }).steps).toEqual([5]);
  });

  it('extendMotif adds the requested number of extra notes', () => {
    const rng = createRng(7);
    const extended = extendMotif(motif, rng, STYLE_PROFILES.pop, 2);
    expect(extended.steps.length).toBe(motif.steps.length + 2);
    expect(extended.steps.slice(0, motif.steps.length)).toEqual(motif.steps);
  });
});

describe('generateMotif', () => {
  it('always starts at step 0 and has between 2 and 5 notes by default', () => {
    for (let seed = 0; seed < 20; seed++) {
      const m = generateMotif(createRng(seed), STYLE_PROFILES.rock);
      expect(m.steps[0]).toBe(0);
      expect(m.steps.length).toBeGreaterThanOrEqual(2);
      expect(m.steps.length).toBeLessThanOrEqual(5);
    }
  });

  it('respects an explicit length', () => {
    const m = generateMotif(createRng(3), STYLE_PROFILES.jazz, 4);
    expect(m.steps.length).toBe(4);
  });

  it('is deterministic for a given seed', () => {
    const a = generateMotif(createRng(555), STYLE_PROFILES.blues);
    const b = generateMotif(createRng(555), STYLE_PROFILES.blues);
    expect(a).toEqual(b);
  });
});
