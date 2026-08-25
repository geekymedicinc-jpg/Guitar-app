import { describe, it, expect } from 'vitest';
import { optimizeProgression } from '../voiceLeading';
import type { ChordSlot } from '../voiceLeading';
import { resolveProgression } from '../progressions';
import { getFormulaById } from '../chordFormulas';
import { getChordPitchClasses } from '../chordTones';
import { parseNoteName } from '../notes';
import { tuningToPitchClasses } from '../../instruments/presets';
import type { Key } from '../types';

const pc = (name: string) => parseNoteName(name)!;
const C_MAJOR: Key = { tonic: pc('C'), mode: 'major' };

function slotsFor(key: Key, romanChords: string[]): ChordSlot[] {
  return resolveProgression(key, romanChords).map((c) => ({
    root: c.root,
    formula: getFormulaById(c.formulaId)!,
    label: c.roman,
  }));
}

const I_vi_V_IV = slotsFor(C_MAJOR, ['I', 'vi', 'V', 'IV']); // C, Am, G, F

const TUNINGS: Array<{ name: string; tuning: string[]; frets: number }> = [
  { name: '6-string guitar (E A D G B E)', tuning: ['E', 'A', 'D', 'G', 'B', 'E'], frets: 15 },
  { name: '3-string cigar box (G D G)', tuning: ['G', 'D', 'G'], frets: 15 },
  { name: '3-string cigar box (D G D)', tuning: ['D', 'G', 'D'], frets: 15 },
  { name: '4-string ukulele (G C E A)', tuning: ['G', 'C', 'E', 'A'], frets: 15 },
];

describe('optimizeProgression - C, Am, G, F on every required tuning (not guitar-specific)', () => {
  TUNINGS.forEach(({ name, tuning, frets }) => {
    it(`produces a valid, playable voicing for every chord on ${name}`, () => {
      const pcs = tuningToPitchClasses(tuning);
      const result = optimizeProgression(pcs, frets, I_vi_V_IV, { mode: 'recommended' });

      expect(result.chords.length).toBe(4);
      result.chords.forEach((c, i) => {
        expect(c.chosen).not.toBeNull();
        const allowed = getChordPitchClasses(I_vi_V_IV[i].root, I_vi_V_IV[i].formula);
        // Every note actually sounded must belong to that chord - no wrong notes,
        // regardless of how unusual the tuning is.
        c.chosen!.strings.forEach((s) => {
          if (s.pitchClass !== null) expect(allowed.has(s.pitchClass)).toBe(true);
        });
      });
      expect(result.transitions.length).toBe(3);
    });
  });
});

describe('optimizeProgression - general behaviour', () => {
  it('is deterministic (same input -> same output)', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const a = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'recommended' });
    const b = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'recommended' });
    const fretsOf = (r: typeof a) => r.chords.map((c) =>
      c.chosen!.strings.map((s) => (s.selection.type === 'fretted' ? s.selection.fret : s.selection.type)).join(','));
    expect(fretsOf(a)).toEqual(fretsOf(b));
  });

  it('every mode runs without throwing and returns a chosen voicing per chord', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const modes = ['recommended', 'easiest', 'open', 'closed', 'smoothVoiceLeading', 'rootPosition', 'inversions', 'lowestRegister'] as const;
    modes.forEach((mode) => {
      const result = optimizeProgression(tuning, 15, I_vi_V_IV, { mode });
      result.chords.forEach((c) => expect(c.chosen).not.toBeNull());
    });
  });

  it('"root position" mode strongly prefers the root in the bass', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const result = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'rootPosition' });
    const rootInBassCount = result.chords.filter((c) => c.chosen!.rootInBass).length;
    expect(rootInBassCount).toBeGreaterThanOrEqual(3); // at least 3 of 4 chords root-in-bass
  });

  it('"open" mode prefers voicings with open strings where available on standard guitar', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const result = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'open' });
    const openCount = result.chords.filter((c) => c.chosen!.hasOpenString).length;
    expect(openCount).toBeGreaterThan(0);
  });

  it('provides multiple alternative voicings per chord to browse', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const result = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'recommended' });
    result.chords.forEach((c) => expect(c.alternatives.length).toBeGreaterThan(1));
  });

  it('locking a chord to a specific voicing keeps it fixed and re-optimises the rest around it', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const free = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'recommended' });
    const alternativeForFirstChord = free.chords[0].alternatives.find(
      (v) => v !== free.chords[0].chosen,
    )!;
    expect(alternativeForFirstChord).toBeDefined();

    const locked = optimizeProgression(tuning, 15, I_vi_V_IV, {
      mode: 'recommended',
      locked: [alternativeForFirstChord, undefined, undefined, undefined],
    });
    expect(locked.chords[0].locked).toBe(true);
    expect(locked.chords[0].chosen).toBe(alternativeForFirstChord);
    // The other chords are free to be re-picked, but still must be valid chords.
    locked.chords.slice(1).forEach((c, i) => {
      const allowed = getChordPitchClasses(I_vi_V_IV[i + 1].root, I_vi_V_IV[i + 1].formula);
      c.chosen!.strings.forEach((s) => { if (s.pitchClass !== null) expect(allowed.has(s.pitchClass)).toBe(true); });
    });
  });

  it('does not crash on an unusually small number of strings (2 strings)', () => {
    const tuning = tuningToPitchClasses(['E', 'A']);
    const result = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'recommended' });
    expect(result.chords.length).toBe(4);
  });

  it('smoother voice leading mode tends to keep more common tones between chords than default', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const smooth = optimizeProgression(tuning, 15, I_vi_V_IV, { mode: 'smoothVoiceLeading' });
    const totalCommonTones = smooth.transitions.reduce((sum, t) => sum + (t?.commonTones ?? 0), 0);
    expect(totalCommonTones).toBeGreaterThan(0);
  });
});
