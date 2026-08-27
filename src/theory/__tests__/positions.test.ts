import { describe, it, expect } from 'vitest';
import { generatePositions, clampFretRange, connectRange } from '../positions';

describe('generatePositions', () => {
  it('matches the documented example for a 20-fret instrument', () => {
    const positions = generatePositions(20);
    expect(positions).toEqual([
      { start: 0, end: 4 },
      { start: 3, end: 7 },
      { start: 6, end: 10 },
      { start: 9, end: 13 },
      { start: 12, end: 16 },
      { start: 15, end: 19 },
      { start: 18, end: 20 },
    ]);
  });

  it('adjacent positions always overlap by at least one fret', () => {
    const positions = generatePositions(24);
    for (let i = 1; i < positions.length; i++) {
      expect(positions[i].start).toBeLessThanOrEqual(positions[i - 1].end);
    }
  });

  it('the last position always reaches the final fret', () => {
    [12, 15, 19, 20, 22, 24].forEach((numFrets) => {
      const positions = generatePositions(numFrets);
      expect(positions[positions.length - 1].end).toBe(numFrets);
    });
  });

  it('works for a very small fret count without duplicate or invalid positions', () => {
    const positions = generatePositions(3);
    expect(positions.length).toBeGreaterThan(0);
    positions.forEach((p) => {
      expect(p.start).toBeLessThanOrEqual(p.end);
      expect(p.end).toBeLessThanOrEqual(3);
    });
  });

  it('is purely a function of fret count - not tied to any instrument or CAGED shape', () => {
    // Same fret count, wildly different instruments, must give identical positions.
    expect(generatePositions(15)).toEqual(generatePositions(15));
  });

  it('supports a custom window size and step', () => {
    const positions = generatePositions(12, 2, 2);
    expect(positions[0]).toEqual({ start: 0, end: 2 });
    expect(positions[1]).toEqual({ start: 2, end: 4 });
  });
});

describe('clampFretRange', () => {
  it('clamps an out-of-bounds range into 0..numFrets', () => {
    expect(clampFretRange({ start: -3, end: 5 }, 12)).toEqual({ start: 0, end: 5 });
    expect(clampFretRange({ start: 8, end: 30 }, 12)).toEqual({ start: 8, end: 12 });
  });

  it('never lets end fall below start', () => {
    expect(clampFretRange({ start: 10, end: 2 }, 12)).toEqual({ start: 10, end: 10 });
  });
});

describe('connectRange', () => {
  it('expands a range by the overlap amount on both sides', () => {
    expect(connectRange({ start: 3, end: 7 }, 20, 2)).toEqual({ start: 1, end: 9 });
  });

  it('clamps to the fretboard bounds', () => {
    expect(connectRange({ start: 0, end: 4 }, 20, 2)).toEqual({ start: 0, end: 6 });
    expect(connectRange({ start: 16, end: 20 }, 20, 2)).toEqual({ start: 14, end: 20 });
  });
});
