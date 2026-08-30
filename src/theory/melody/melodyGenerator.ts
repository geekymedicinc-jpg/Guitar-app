/**
 * The melody/pitch generator. Turns a rhythmic skeleton into a sequence of
 * scale-step choices (see scaleLadder.ts) using motif development, melodic
 * contour, chord-tone weighting and phrase-ending resolution - NOT
 * independent random note picks. Fretboard placement happens afterwards, in
 * fretboardMapper.ts.
 */
import type { ScaleFormula } from '../types';
import { getChordTones } from '../chordTones';
import { getFormulaById } from '../chordFormulas';
import { mod12 } from '../notes';
import { chance, createRng, pickOne, pickWeighted } from './seededRandom';
import type { Rng } from './seededRandom';
import { generateRhythm, strengthAt } from './rhythm';
import { generateMotif, applyMotifTransform, pickMotifTransform } from './motif';
import type { Motif } from './motif';
import { nearestStepForPitchClass, stepDegree, stepIsRoot, stepPitchClass, stepSemitoneOffset } from './scaleLadder';
import { STYLE_PROFILES, DIFFICULTY_PROFILES, RHYTHM_COMPLEXITY_PROFILES } from './styleProfiles';
import type { StyleProfile } from './styleProfiles';
import { TICKS_PER_QUARTER_NOTE, TIME_SIGNATURES } from './types';
import type {
  ChordProgressionSlot, ContourShape, MelodyChordContext, MelodyGenerationOptions,
  MelodyPlanNote, MotifDescription, RhythmEvent,
} from './types';

const SEQUENCE_STEP = 2; // default "sequence a third" shift used by transposeUp/Down motif development

/** Blend a style profile toward "familiar" (0) or "adventurous" (1). Kept as
 *  a single intuitive slider rather than exposing every knob individually. */
function applyAdventurousness(style: StyleProfile, amount: number): StyleProfile {
  const a = Math.max(0, Math.min(1, amount));
  const familiar = 1 - a;
  const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
  return {
    ...style,
    chordToneStrongBeatWeight: clamp01(style.chordToneStrongBeatWeight + familiar * 0.15 - a * 0.15),
    motifRepetitionBias: clamp01(style.motifRepetitionBias + familiar * 0.15 - a * 0.15),
    syncopationChance: clamp01(style.syncopationChance + a * 0.15 - familiar * 0.05),
    passingToneChance: clamp01(style.passingToneChance + a * 0.15),
    maxLeapSteps: Math.max(1, Math.round(style.maxLeapSteps * (0.7 + a * 0.6))),
  };
}

function expandChordProgression(pattern: ChordProgressionSlot[], lengthBars: number): MelodyChordContext[] {
  const out: MelodyChordContext[] = [];
  for (let bar = 0; bar < lengthBars; bar++) {
    const slot = pattern[bar % pattern.length];
    const formula = getFormulaById(slot.formulaId);
    const chordPitchClasses = formula ? getChordTones(slot.root, formula).map((t) => t.pitchClass) : [slot.root];
    out.push({ bar, roman: slot.roman, root: slot.root, chordPitchClasses, name: slot.name });
  }
  return out;
}

function contourTarget(shape: ContourShape, progress: number, half: number): number {
  switch (shape) {
    case 'ascending': return -half + progress * 2 * half;
    case 'descending': return half - progress * 2 * half;
    case 'gradualRise': return (-half + progress * 2 * half) * 0.5;
    case 'gradualFall': return (half - progress * 2 * half) * 0.5;
    case 'arch': return half * Math.sin(progress * Math.PI);
    case 'valley': return -half * Math.sin(progress * Math.PI);
    case 'wave': return half * Math.sin(progress * Math.PI * 2);
    default: return 0;
  }
}

/** Nearest step (searching outward from `nearStep`) whose pitch class is in `pcs`. */
function nearestStepForPitchClassSet(root: number, formula: ScaleFormula, pcs: number[], nearStep: number, maxSearch = 4): number | null {
  for (let d = 0; d <= maxSearch; d++) {
    for (const cand of d === 0 ? [nearStep] : [nearStep - d, nearStep + d]) {
      const pc = stepPitchClass(root, formula, cand);
      if (pcs.includes(pc)) return cand;
    }
  }
  return null;
}

function phraseEndingTargetPc(
  rng: Rng, root: number, formula: ScaleFormula, chordContext: MelodyChordContext | undefined,
): number {
  if (chordContext && chordContext.chordPitchClasses.length > 0) {
    const pcs = chordContext.chordPitchClasses;
    return pickWeighted(rng, [
      { value: pcs[0], weight: 0.55 },
      { value: pcs[Math.min(2, pcs.length - 1)], weight: 0.25 },
      { value: pickOne(rng, pcs), weight: 0.2 },
    ]);
  }
  const thirdIdx = formula.degrees.findIndex((d) => d.replace(/[#b]/g, '') === '3');
  const fifthIdx = formula.degrees.findIndex((d) => d.replace(/[#b]/g, '') === '5');
  const options: { value: number; weight: number }[] = [{ value: root, weight: 0.55 }];
  if (thirdIdx >= 0) options.push({ value: mod12(root + formula.intervals[thirdIdx]), weight: 0.25 });
  if (fifthIdx >= 0) options.push({ value: mod12(root + formula.intervals[fifthIdx]), weight: 0.2 });
  return pickWeighted(rng, options);
}

interface AssignResult {
  notes: MelodyPlanNote[];
  motif: MotifDescription;
}

/**
 * Assign scale-step pitches to an already-built rhythmic skeleton. Kept
 * separate from rhythm generation so "Keep Rhythm, New Notes" can reuse an
 * existing rhythm untouched, and "Keep Notes, New Rhythm" can reuse an
 * existing pitch sequence over a freshly generated rhythm.
 */
export function assignPitches(
  rhythmEvents: RhythmEvent[],
  options: MelodyGenerationOptions,
  rng: Rng,
  reusePitchSteps?: (number | null)[], // null = rest; when provided, reused instead of generating fresh pitches
): AssignResult {
  const baseStyle = STYLE_PROFILES[options.style];
  const style = applyAdventurousness(baseStyle, options.adventurousness);
  const { root, scaleFormula: formula } = options;

  const chordContexts = options.mode === 'overProgression' && options.chordProgression?.length
    ? expandChordProgression(options.chordProgression, options.lengthBars)
    : null;

  const nonRestEvents = rhythmEvents.filter((e) => !e.isRest);
  const half = Math.max(2, style.registerSpanSteps / 2);
  const contourShape = pickOne(rng, style.contours);
  const difficulty = DIFFICULTY_PROFILES[options.difficulty];

  const baseMotif = generateMotif(rng, style);
  const motifDegreeLabels = baseMotif.steps.map((s) => stepDegree(formula, s));

  const steps: number[] = [];
  let cursor = 0;
  let i = 0;
  while (i < nonRestEvents.length) {
    if (reusePitchSteps) {
      // "Keep Notes" mode: replay the previous pitch sequence, cycling if the
      // new rhythm has a different number of note slots.
      const source = reusePitchSteps.filter((s): s is number => s !== null);
      steps.push(source.length > 0 ? source[i % source.length] : 0);
      i++;
      continue;
    }
    const remaining = nonRestEvents.length - i;
    const transform = i === 0 ? 'repeat' : pickMotifTransform(rng, style);
    const segMotif: Motif = i === 0 ? baseMotif : applyMotifTransform(transform, baseMotif, rng, style, SEQUENCE_STEP);
    // Recompute from the segment's ACTUAL length - transforms like 'shorten'/'extend' change it. */
    const segLen = Math.min(segMotif.steps.length, remaining);

    for (let k = 0; k < segLen; k++, i++) {
      const progress = nonRestEvents.length <= 1 ? 0 : i / (nonRestEvents.length - 1);
      const target = contourTarget(contourShape, progress, half);
      const baseLevel = i === 0
        ? Math.round(target)
        : Math.round(cursor + Math.max(-style.maxLeapSteps, Math.min(style.maxLeapSteps, target - cursor)));
      let raw = baseLevel + (segMotif.steps[k] - segMotif.steps[0]);

      // Cap leap size (in scale steps) from the previous note.
      if (i > 0) {
        const delta = raw - cursor;
        if (Math.abs(delta) > style.maxLeapSteps) raw = cursor + Math.sign(delta) * style.maxLeapSteps;
        // Also respect the difficulty's semitone leap cap.
        const semitoneLeap = Math.abs(stepSemitoneOffset(formula, raw) - stepSemitoneOffset(formula, cursor));
        if (semitoneLeap > difficulty.maxLeapSemitoneCap) {
          const dir = Math.sign(raw - cursor) || 1;
          raw = cursor + dir; // fall back to a single stepwise move in the intended direction
        }
      }
      // Register clamp (soft bounce back toward centre if drifting too far).
      if (raw > half) raw = Math.round(half - (raw - half) * 0.5);
      if (raw < -half) raw = Math.round(-half + (-half - raw) * 0.5);

      const event = nonRestEvents[i];
      const chordContext = chordContexts ? chordContexts[event.bar] : undefined;

      // Strong/medium beats lean toward chord tones when a progression is active.
      if (chordContext && event.strength !== 'weak' && chance(rng, style.chordToneStrongBeatWeight)) {
        const snapped = nearestStepForPitchClassSet(root, formula, chordContext.chordPitchClasses, raw);
        if (snapped !== null) raw = snapped;
      } else if (event.strength === 'weak' && chance(rng, style.passingToneChance) && i > 0) {
        // Favour a smooth, purely diatonic passing motion between neighbours on weak beats.
        const dir = Math.sign(raw - cursor) || 1;
        raw = cursor + dir;
      }

      steps.push(raw);
      cursor = raw;
    }
  }

  // Phrase-ending resolution: bias (not force) the final note toward a
  // grounded landing (root/3rd/5th, or the closing chord's tone).
  if (!reusePitchSteps && steps.length > 0 && chance(rng, 0.75)) {
    const lastEvent = nonRestEvents[nonRestEvents.length - 1];
    const lastChord = chordContexts ? chordContexts[lastEvent.bar] : undefined;
    const targetPc = phraseEndingTargetPc(rng, root, formula, lastChord);
    const near = steps[steps.length - 1];
    const snapped = nearestStepForPitchClass(root, formula, targetPc, near);
    if (snapped !== null) steps[steps.length - 1] = snapped;
  }

  // Merge pitched steps back with the original rest slots to build the final plan.
  const notes: MelodyPlanNote[] = [];
  let stepCursor = 0;
  rhythmEvents.forEach((event, idx) => {
    const chordContext = chordContexts ? chordContexts[event.bar] : undefined;
    if (event.isRest) {
      notes.push({
        id: `note-${idx}`, bar: event.bar, tickInBar: event.tickInBar, startTick: event.startTick,
        durationTicks: event.durationTicks, isRest: true, chordContext, locked: false,
      });
      return;
    }
    const step = steps[stepCursor++];
    const pitchClass = stepPitchClass(root, formula, step);
    notes.push({
      id: `note-${idx}`, bar: event.bar, tickInBar: event.tickInBar, startTick: event.startTick,
      durationTicks: event.durationTicks, isRest: false, stepIndex: step, pitchClass,
      degree: stepDegree(formula, step), isRoot: stepIsRoot(formula, step),
      isChordTone: chordContext ? chordContext.chordPitchClasses.includes(pitchClass) : undefined,
      chordContext, locked: false,
    });
  });

  return { notes, motif: { steps: baseMotif.steps, degreeLabels: motifDegreeLabels } };
}

export function timeSigTicksPerBar(options: MelodyGenerationOptions): number {
  return TIME_SIGNATURES[options.timeSignature].ticksPerBar;
}

/** Generate a brand-new melody plan (rhythm + pitches) from scratch. */
export function generateMelodyPlan(options: MelodyGenerationOptions): AssignResult {
  const rng = createRng(options.seed);
  const timeSig = TIME_SIGNATURES[options.timeSignature];
  const baseStyle = STYLE_PROFILES[options.style];
  const difficulty = DIFFICULTY_PROFILES[options.difficulty];
  const complexity = RHYTHM_COMPLEXITY_PROFILES[options.rhythmComplexity];
  const rhythmStyle = { ...baseStyle, rhythmicDensity: Math.max(0, Math.min(1, baseStyle.rhythmicDensity * difficulty.densityScale)) };
  const rhythmEvents = generateRhythm(rng, options.lengthBars, timeSig, rhythmStyle, complexity);
  return assignPitches(rhythmEvents, options, rng);
}

/** Keep the existing rhythm untouched; generate a brand-new pitch sequence over it. */
export function regeneratePlanKeepRhythm(previousNotes: MelodyPlanNote[], options: MelodyGenerationOptions, newSeed: number): AssignResult {
  const rng = createRng(newSeed);
  const timeSig = TIME_SIGNATURES[options.timeSignature];
  const rhythmEvents: RhythmEvent[] = previousNotes.map((n) => ({
    startTick: n.startTick, durationTicks: n.durationTicks, isRest: n.isRest, bar: n.bar, tickInBar: n.tickInBar,
    strength: strengthAt(n.tickInBar, timeSig),
  }));
  return assignPitches(rhythmEvents, { ...options, seed: newSeed }, rng);
}

/** Keep the existing pitch sequence untouched; generate a brand-new rhythm and re-flow the same notes onto it. */
export function regeneratePlanKeepNotes(previousNotes: MelodyPlanNote[], options: MelodyGenerationOptions, newSeed: number): AssignResult {
  const rng = createRng(newSeed);
  const timeSig = TIME_SIGNATURES[options.timeSignature];
  const baseStyle = STYLE_PROFILES[options.style];
  const difficulty = DIFFICULTY_PROFILES[options.difficulty];
  const complexity = RHYTHM_COMPLEXITY_PROFILES[options.rhythmComplexity];
  const rhythmStyle = { ...baseStyle, rhythmicDensity: Math.max(0, Math.min(1, baseStyle.rhythmicDensity * difficulty.densityScale)) };
  const rhythmEvents = generateRhythm(rng, options.lengthBars, timeSig, rhythmStyle, complexity);
  const reuseSteps = previousNotes.map((n) => (n.isRest ? null : n.stepIndex ?? 0));
  return assignPitches(rhythmEvents, { ...options, seed: newSeed }, rng, reuseSteps);
}

export const TICKS_PER_BEAT = TICKS_PER_QUARTER_NOTE;
