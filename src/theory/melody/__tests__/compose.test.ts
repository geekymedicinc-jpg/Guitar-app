import { describe, it, expect } from 'vitest';
import { composeMelody, composeKeepNotes, composeKeepRhythm } from '../compose';
import { getScaleFormulaById } from '../../scaleFormulas';
import { getScalePitchClasses } from '../../scaleTones';
import { tuningToPitchClasses } from '../../../instruments/presets';
import { parseNoteName } from '../../notes';
import { noteAtFret } from '../../fretboard';
import type { MelodyGenerationOptions } from '../types';

function options(overrides: Partial<MelodyGenerationOptions> = {}): MelodyGenerationOptions {
  return {
    root: parseNoteName('G')!,
    scaleFormula: getScaleFormulaById('minor-blues')!,
    mode: 'scaleOnly',
    style: 'blues',
    lengthBars: 4,
    timeSignature: '4/4',
    bpm: 100,
    difficulty: 'beginner',
    rhythmComplexity: 'moderate',
    fretRange: { mode: 'auto', start: 0, end: 15 },
    adventurousness: 0.35,
    seed: 777,
    ...overrides,
  };
}

describe('composeMelody - end-to-end scenario: 3-string cigar box guitar', () => {
  it('generates a fully playable G Minor Blues riff on a G-D-G tuning', () => {
    const tuning = tuningToPitchClasses(['G', 'D', 'G']);
    const melody = composeMelody(tuning, 15, options());
    expect(melody.notes.length).toBeGreaterThan(0);
    const scalePcs = getScalePitchClasses(parseNoteName('G')!, getScaleFormulaById('minor-blues')!);
    melody.notes.filter((n) => !n.isRest).forEach((n) => {
      expect(scalePcs.has(n.pitchClass!)).toBe(true);
      expect(noteAtFret(tuning[n.stringIndex!], n.fret!)).toBe(n.pitchClass);
    });
  });
});

describe('composeMelody - determinism / seed reproducibility', () => {
  it('the same seed reproduces an identical composed melody (theory + fretboard mapping)', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const a = composeMelody(tuning, 22, options());
    const b = composeMelody(tuning, 22, options());
    expect(a.notes).toEqual(b.notes);
  });
});

describe('regeneration: Keep Rhythm, New Notes', () => {
  it('preserves every note\'s timing exactly, while pitches are free to change', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const original = composeMelody(tuning, 22, options());
    const regenerated = composeKeepRhythm(original, tuning, 22, 999);
    expect(regenerated.notes.map((n) => ({ bar: n.bar, startTick: n.startTick, durationTicks: n.durationTicks, isRest: n.isRest })))
      .toEqual(original.notes.map((n) => ({ bar: n.bar, startTick: n.startTick, durationTicks: n.durationTicks, isRest: n.isRest })));
  });
});

describe('regeneration: Keep Notes, New Rhythm', () => {
  it('reuses the same underlying pitch sequence over a freshly generated rhythm', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const original = composeMelody(tuning, 22, options());
    const regenerated = composeKeepNotes(original, tuning, 22, 999);
    // Total duration (bars) is unchanged even though the rhythmic pattern is new.
    expect(regenerated.totalTicks).toBe(original.totalTicks);
    // At least the pitch-class sequence should still draw from the same original notes.
    const originalSteps = original.notes.filter((n) => !n.isRest).map((n) => n.stepIndex);
    const regeneratedSteps = regenerated.notes.filter((n) => !n.isRest).map((n) => n.stepIndex);
    expect(regeneratedSteps.length).toBeGreaterThan(0);
    regeneratedSteps.forEach((s) => expect(originalSteps).toContain(s));
  });
});

describe('composeMelody - Over Progression mode uses the existing progression engine', () => {
  it('honours the supplied chord pattern by bar', () => {
    const tuning = tuningToPitchClasses(['E', 'A', 'D', 'G', 'B', 'E']);
    const chordProgression = [
      { roman: 'I', root: parseNoteName('C')!, formulaId: 'major', name: 'C' },
      { roman: 'V', root: parseNoteName('G')!, formulaId: 'major', name: 'G' },
      { roman: 'vi', root: parseNoteName('A')!, formulaId: 'minor', name: 'Am' },
      { roman: 'IV', root: parseNoteName('F')!, formulaId: 'major', name: 'F' },
    ];
    const melody = composeMelody(tuning, 22, options({
      mode: 'overProgression', chordProgression, root: parseNoteName('C')!, scaleFormula: getScaleFormulaById('major')!, style: 'jazz',
    }));
    // Every note should carry the chord context matching its bar.
    melody.notes.forEach((n) => {
      expect(n.chordContext?.roman).toBe(chordProgression[n.bar % 4].roman);
    });
  });
});
