import { describe, it, expect } from 'vitest';
import { findVoicings, sortVoicings, filterVoicings, buildStringPitchOffsets } from '../voicing';
import { getChordTones } from '../chordTones';
import { getFormulaById } from '../chordFormulas';
import { parseNoteName } from '../notes';
import { tuningToPitchClasses } from '../../instruments/presets';

const GUITAR = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
const CIGAR_BOX_GDG = tuningToPitchClasses(['G', 'D', 'G']);

describe('findVoicings - standard 6-string guitar', () => {
  const cMajorTones = getChordTones(parseNoteName('C')!, getFormulaById('major')!);
  const eMajorTones = getChordTones(parseNoteName('E')!, getFormulaById('major')!);

  it('finds at least one playable C major voicing', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    expect(voicings.length).toBeGreaterThan(0);
  });

  it('every returned voicing only sounds chord tones (C, E or G)', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    const allowed = new Set([0, 4, 7]);
    voicings.forEach((v) => {
      v.strings.forEach((s) => {
        if (s.pitchClass !== null) expect(allowed.has(s.pitchClass)).toBe(true);
      });
    });
  });

  it('respects the default minimum fret span (no voicing stretches more than 4 frets)', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    voicings.forEach((v) => expect(v.fretSpan).toBeLessThanOrEqual(4));
  });

  it('reproduces the classic open-position E major shape (0,2,2,1,0,0) as a top-scoring, fully-covering voicing', () => {
    const voicings = findVoicings(GUITAR, 15, eMajorTones, parseNoteName('E')!);
    const expectedFrets = [0, 2, 2, 1, 0, 0];
    const openE = voicings.find((v) =>
      v.strings.every((s, i) => {
        const expected = expectedFrets[i];
        const actualFret = s.selection.type === 'open' ? 0 : s.selection.type === 'fretted' ? s.selection.fret : null;
        return actualFret === expected;
      }),
    );
    expect(openE).toBeDefined();
    expect(openE!.distinctDegreesCovered).toBe(3);
    expect(openE!.rootInBass).toBe(true);
  });

  it('a fully-covering voicing (root, 3rd and 5th all present) exists and scores at/near the top', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    const best = sortVoicings(voicings, 'best')[0];
    expect(best.distinctDegreesCovered).toBe(3);
  });

  it('smallestSpan sort actually returns non-decreasing spans', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    const sorted = sortVoicings(voicings, 'smallestSpan');
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i].fretSpan).toBeGreaterThanOrEqual(sorted[i - 1].fretSpan);
    }
  });

  it('lowestPosition sort returns non-decreasing positions', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    const sorted = sortVoicings(voicings, 'lowestPosition');
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i].position).toBeGreaterThanOrEqual(sorted[i - 1].position);
    }
  });

  it('rootInBassOnly filter only keeps voicings whose bass note is the root', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    const filtered = filterVoicings(voicings, { rootInBassOnly: true });
    expect(filtered.length).toBeGreaterThan(0);
    filtered.forEach((v) => expect(v.rootInBass).toBe(true));
  });

  it('openOnly / closedOnly filters partition correctly', () => {
    const voicings = findVoicings(GUITAR, 15, cMajorTones, parseNoteName('C')!);
    const open = filterVoicings(voicings, { openOnly: true });
    const closed = filterVoicings(voicings, { closedOnly: true });
    open.forEach((v) => expect(v.hasOpenString).toBe(true));
    closed.forEach((v) => expect(v.hasOpenString).toBe(false));
  });
});

describe('findVoicings - does not assume six-string guitar (3-string G D G cigar box)', () => {
  it('finds a full-coverage G major voicing using only 3 strings', () => {
    const gMajorTones = getChordTones(parseNoteName('G')!, getFormulaById('major')!);
    const voicings = findVoicings(CIGAR_BOX_GDG, 15, gMajorTones, parseNoteName('G')!);
    expect(voicings.length).toBeGreaterThan(0);
    // Open G D G alone only gives the root and 5th (no 3rd) - a full triad requires fretting.
    const fullyCovered = voicings.filter((v) => v.distinctDegreesCovered === 3);
    expect(fullyCovered.length).toBeGreaterThan(0);
    // No voicing should have more than 3 strings played, because there are only 3 strings.
    voicings.forEach((v) => expect(v.stringsPlayed).toBeLessThanOrEqual(3));
  });

  it('open G-D-G strings alone (all open) form root+5th only, not a full triad', () => {
    const gMajorTones = getChordTones(parseNoteName('G')!, getFormulaById('major')!);
    const voicings = findVoicings(CIGAR_BOX_GDG, 15, gMajorTones, parseNoteName('G')!);
    const allOpen = voicings.find((v) => v.strings.every((s) => s.selection.type === 'open'));
    expect(allOpen).toBeDefined();
    expect(allOpen!.distinctDegreesCovered).toBe(2); // root + 5th only, third is missing
  });
});

describe('buildStringPitchOffsets', () => {
  it('produces strictly increasing offsets for a standard ascending tuning', () => {
    const offsets = buildStringPitchOffsets(GUITAR);
    for (let i = 1; i < offsets.length; i++) {
      expect(offsets[i]).toBeGreaterThan(offsets[i - 1]);
    }
  });
});
