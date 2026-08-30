import { describe, it, expect } from 'vitest';
import { generateMelodyPlan } from '../melodyGenerator';
import { getScaleFormulaById } from '../../scaleFormulas';
import { getScalePitchClasses } from '../../scaleTones';
import { getFormulaById } from '../../chordFormulas';
import { parseNoteName } from '../../notes';
import type { MelodyGenerationOptions } from '../types';

function baseOptions(overrides: Partial<MelodyGenerationOptions> = {}): MelodyGenerationOptions {
  return {
    root: parseNoteName('C')!,
    scaleFormula: getScaleFormulaById('major')!,
    mode: 'scaleOnly',
    style: 'pop',
    lengthBars: 4,
    timeSignature: '4/4',
    bpm: 100,
    difficulty: 'intermediate',
    rhythmComplexity: 'moderate',
    fretRange: { mode: 'auto', start: 0, end: 12 },
    adventurousness: 0.35,
    seed: 12345,
    ...overrides,
  };
}

describe('generateMelodyPlan - scale membership', () => {
  it('every generated (non-rest) note belongs to the selected scale', () => {
    const options = baseOptions();
    const scalePcs = getScalePitchClasses(options.root, options.scaleFormula);
    for (let seed = 0; seed < 20; seed++) {
      const { notes } = generateMelodyPlan({ ...options, seed });
      notes.filter((n) => !n.isRest).forEach((n) => {
        expect(scalePcs.has(n.pitchClass!)).toBe(true);
      });
    }
  });

  it('works for an unusual scale (minor blues) too - no notes fall outside it', () => {
    const options = baseOptions({ scaleFormula: getScaleFormulaById('minor-blues')!, root: parseNoteName('G')! });
    const scalePcs = getScalePitchClasses(options.root, options.scaleFormula);
    const { notes } = generateMelodyPlan(options);
    notes.filter((n) => !n.isRest).forEach((n) => expect(scalePcs.has(n.pitchClass!)).toBe(true));
  });
});

describe('generateMelodyPlan - determinism', () => {
  it('the same seed + options produce the exact same plan', () => {
    const options = baseOptions();
    const a = generateMelodyPlan(options);
    const b = generateMelodyPlan(options);
    expect(a).toEqual(b);
  });

  it('different seeds usually produce different plans', () => {
    const a = generateMelodyPlan(baseOptions({ seed: 1 }));
    const b = generateMelodyPlan(baseOptions({ seed: 2 }));
    expect(a.notes.map((n) => n.pitchClass)).not.toEqual(b.notes.map((n) => n.pitchClass));
  });
});

describe('generateMelodyPlan - length matches requested bars', () => {
  it('total ticks match lengthBars x ticksPerBar for every supported length', () => {
    ([1, 2, 4, 8] as const).forEach((lengthBars) => {
      const { notes } = generateMelodyPlan(baseOptions({ lengthBars, seed: lengthBars * 7 }));
      const totalTicks = notes.reduce((sum, n) => sum + n.durationTicks, 0);
      expect(totalTicks).toBe(lengthBars * 16);
    });
  });
});

describe('generateMelodyPlan - motif structure', () => {
  it('produces a short (2-5 note) motif with matching degree labels', () => {
    const { motif } = generateMelodyPlan(baseOptions());
    expect(motif.steps.length).toBeGreaterThanOrEqual(2);
    expect(motif.steps.length).toBeLessThanOrEqual(5);
    expect(motif.degreeLabels.length).toBe(motif.steps.length);
  });
});

describe('generateMelodyPlan - chord-context weighting (Over Progression mode)', () => {
  it('strong-beat notes land on chord tones more often when a progression is active', () => {
    const chordProgression = [
      { roman: 'I', root: parseNoteName('C')!, formulaId: 'major', name: 'C' },
      { roman: 'V', root: parseNoteName('G')!, formulaId: 'major', name: 'G' },
      { roman: 'vi', root: parseNoteName('A')!, formulaId: 'minor', name: 'Am' },
      { roman: 'IV', root: parseNoteName('F')!, formulaId: 'major', name: 'F' },
    ];

    function strongBeatChordToneRate(mode: 'scaleOnly' | 'overProgression'): number {
      let strongCount = 0;
      let chordToneCount = 0;
      for (let seed = 0; seed < 25; seed++) {
        const options = baseOptions({ mode, chordProgression, seed, style: 'jazz' }); // jazz has a high chord-tone weight
        const { notes } = generateMelodyPlan(options);
        notes.filter((n) => !n.isRest && n.tickInBar === 0).forEach((n) => {
          strongCount++;
          const formula = getFormulaById(chordProgression[n.bar % 4].formulaId)!;
          const tones = new Set(formula.intervals.map((iv) => (chordProgression[n.bar % 4].root + iv) % 12));
          if (tones.has(n.pitchClass!)) chordToneCount++;
        });
      }
      return chordToneCount / strongCount;
    }

    const withProgression = strongBeatChordToneRate('overProgression');
    const scaleOnly = strongBeatChordToneRate('scaleOnly');
    expect(withProgression).toBeGreaterThan(scaleOnly);
  });
});

describe('generateMelodyPlan - style affects output', () => {
  it('Jazz allows larger average melodic leaps than Pop, across many seeds', () => {
    function avgLeap(style: 'pop' | 'jazz'): number {
      let total = 0;
      let count = 0;
      for (let seed = 0; seed < 25; seed++) {
        const { notes } = generateMelodyPlan(baseOptions({ style, seed, difficulty: 'advanced' }));
        const pitched = notes.filter((n) => !n.isRest);
        for (let i = 1; i < pitched.length; i++) {
          total += Math.abs(pitched[i].stepIndex! - pitched[i - 1].stepIndex!);
          count++;
        }
      }
      return count > 0 ? total / count : 0;
    }
    expect(avgLeap('jazz')).toBeGreaterThan(avgLeap('pop'));
  });
});
