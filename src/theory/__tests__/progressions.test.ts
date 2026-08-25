import { describe, it, expect } from 'vitest';
import { PROGRESSION_LIBRARY, resolveProgression } from '../progressions';
import { parseNoteName } from '../notes';
import type { Key } from '../types';

const pc = (name: string) => parseNoteName(name)!;

describe('progression library', () => {
  it('has no duplicate ids', () => {
    const ids = PROGRESSION_LIBRARY.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every progression has at least 2 chords and at least one category', () => {
    PROGRESSION_LIBRARY.forEach((p) => {
      expect(p.chords.length).toBeGreaterThanOrEqual(2);
      expect(p.categories.length).toBeGreaterThan(0);
    });
  });

  it('every progression is made of parseable Roman numerals', () => {
    const CMaj: Key = { tonic: pc('C'), mode: 'major' };
    PROGRESSION_LIBRARY.forEach((p) => {
      const resolved = resolveProgression(CMaj, p.chords);
      expect(resolved.length).toBe(p.chords.length);
    });
  });
});

describe('resolveProgression - the worked example from the spec', () => {
  it('I-vi-V-IV in C major = C, Am, G, F', () => {
    const key: Key = { tonic: pc('C'), mode: 'major' };
    const resolved = resolveProgression(key, ['I', 'vi', 'V', 'IV']);
    expect(resolved.map((c) => c.name)).toEqual(['C', 'Am', 'G', 'F']);
  });

  it('the same progression in G major = G, Em, D, C', () => {
    const key: Key = { tonic: pc('G'), mode: 'major' };
    const resolved = resolveProgression(key, ['I', 'vi', 'V', 'IV']);
    expect(resolved.map((c) => c.name)).toEqual(['G', 'Em', 'D', 'C']);
  });
});
