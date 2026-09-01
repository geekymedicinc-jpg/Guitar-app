/**
 * The single musical timeline for the Melody & Riff Creator: this hook
 * drives BOTH audio and the visual playback state (currentIndex) from ONE
 * clock - the Web Audio AudioContext's own `currentTime`. There is no
 * separate setTimeout/rAF-based timer trying to independently stay in
 * sync; a requestAnimationFrame loop only asks "what does the audio clock
 * say right now?" (via audioEngine.currentTime) and derives the current
 * note from that, reusing the EXISTING theory/melody/playback.ts helpers
 * (ticksToBeats/secondsPerBeat/eventIndexAtBeat) that already do this
 * conversion for the rest of the app.
 *
 * Web Audio's own scheduling (source.start(when)/gain automation at exact
 * AudioContext times, see AudioEngine.ts) is what actually guarantees
 * sample-accurate, drift-free timing - the rAF loop here is purely a UI
 * refresh mechanism, never a timing source.
 */
import { useEffect, useRef, useState } from 'react';
import { audioEngine } from './AudioEngine';
import { buildPlaybackSchedule } from './playbackScheduling';
import { defaultSoundPresetForInstrument } from './soundPresets';
import type { SoundPresetId } from './soundPresets';
import { eventIndexAtBeat, secondsPerBeat, ticksToBeats, TICKS_PER_QUARTER_NOTE } from '../theory/melody';
import type { GeneratedMelody } from '../theory/melody';

export type PlaybackSpeed = 0.5 | 0.75 | 1 | 1.25;
export type CountInOption = 'off' | '1bar';

const LEAD_IN_SECONDS = 0.06; // small safety margin so Web Audio always schedules slightly ahead of "now"
const LOOP_SCHEDULE_BATCH = 12; // loop iterations scheduled per batch - large enough to rarely need topping up

interface PlaybackOrigin {
  audioTime: number; // AudioContext time corresponding to `tick`
  tick: number; // unified schedule tick (0 = start of count-in, if any)
  effectiveBpm: number;
  countInBars: number;
}

export interface MelodyPlaybackControls {
  isPlaying: boolean;
  currentIndex: number | null;
  play(): void;
  pause(): void;
  restart(): void;
  prevNote(): void;
  nextNote(): void;

  loop: boolean;
  setLoop(v: boolean): void;
  playbackSpeed: PlaybackSpeed;
  setPlaybackSpeed(v: PlaybackSpeed): void;
  soundPreset: SoundPresetId;
  setSoundPreset(v: SoundPresetId): void;
  volume: number; // 0-100
  setVolume(v: number): void;
  muted: boolean;
  setMuted(v: boolean): void;
  metronomeOn: boolean;
  setMetronomeOn(v: boolean): void;
  countIn: CountInOption;
  setCountIn(v: CountInOption): void;
}

export function useMelodyPlayback(
  melody: GeneratedMelody | null,
  referenceOpenMidi: number[],
  instrumentPresetId: string,
): MelodyPlaybackControls {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [loop, setLoop] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [soundPreset, setSoundPreset] = useState<SoundPresetId>('cleanPluck');
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [countIn, setCountIn] = useState<CountInOption>('off');

  // "Always latest" refs - read inside the rAF tick loop / scheduling calls,
  // which may be invoked from a closure created on an earlier render.
  const melodyRef = useRef(melody); melodyRef.current = melody;
  const referenceOpenMidiRef = useRef(referenceOpenMidi); referenceOpenMidiRef.current = referenceOpenMidi;
  const loopRef = useRef(loop); loopRef.current = loop;
  const playbackSpeedRef = useRef(playbackSpeed); playbackSpeedRef.current = playbackSpeed;
  const metronomeOnRef = useRef(metronomeOn); metronomeOnRef.current = metronomeOn;
  const countInRef = useRef(countIn); countInRef.current = countIn;
  const isPlayingRef = useRef(isPlaying);
  const lastReportedIndexRef = useRef<number | null>(null);

  const originRef = useRef<PlaybackOrigin | null>(null);
  const scheduledUpToLoopRef = useRef(0);
  const countInScheduledRef = useRef(false);
  const lastSeenLoopIndexRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  function setIndex(idx: number | null) {
    if (lastReportedIndexRef.current !== idx) {
      lastReportedIndexRef.current = idx;
      setCurrentIndex(idx);
    }
  }

  function cancelRaf() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function stopSession() {
    audioEngine.stopAll();
    cancelRaf();
    originRef.current = null;
    scheduledUpToLoopRef.current = 0;
    countInScheduledRef.current = false;
    lastSeenLoopIndexRef.current = 0;
  }

  function scheduleMore() {
    const m = melodyRef.current;
    const origin = originRef.current;
    if (!m || !origin) return;
    const targetLoopExclusive = loopRef.current ? scheduledUpToLoopRef.current + LOOP_SCHEDULE_BATCH : 1;
    if (scheduledUpToLoopRef.current >= targetLoopExclusive) return;

    const schedule = buildPlaybackSchedule(m, referenceOpenMidiRef.current, {
      playbackSpeed: playbackSpeedRef.current,
      loopCount: targetLoopExclusive,
      metronomeOn: metronomeOnRef.current,
      countInBars: origin.countInBars,
    });
    const spb = secondsPerBeat(origin.effectiveBpm);
    const originSeconds = ticksToBeats(origin.tick) * spb;
    const shift = origin.audioTime - originSeconds;

    schedule.notes.forEach((n) => {
      if (n.loopIteration < scheduledUpToLoopRef.current) return;
      audioEngine.playNote(n.frequency, n.startTime + shift, n.duration);
    });
    if (metronomeOnRef.current) {
      if (!countInScheduledRef.current) {
        schedule.clicks.filter((c) => c.loopIteration === -1).forEach((c) => audioEngine.scheduleClick(c.time + shift, c.accented));
        countInScheduledRef.current = true;
      }
      schedule.clicks
        .filter((c) => c.loopIteration >= scheduledUpToLoopRef.current && c.loopIteration < targetLoopExclusive)
        .forEach((c) => audioEngine.scheduleClick(c.time + shift, c.accented));
    }
    scheduledUpToLoopRef.current = targetLoopExclusive;
  }

  function tick() {
    const m = melodyRef.current;
    const origin = originRef.current;
    if (!isPlayingRef.current || !m || !origin) return;

    const elapsed = audioEngine.currentTime - origin.audioTime;
    const spb = secondsPerBeat(origin.effectiveBpm);
    const scheduleTick = origin.tick + (elapsed / spb) * TICKS_PER_QUARTER_NOTE;
    const countInTicksTotal = origin.countInBars * m.ticksPerBar;
    const pastCountInTick = scheduleTick - countInTicksTotal;

    if (pastCountInTick < 0) {
      setIndex(null); // still in count-in
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const loopIndex = Math.floor(pastCountInTick / m.totalTicks);
    if (loopIndex > lastSeenLoopIndexRef.current) {
      if (!loopRef.current) {
        endPlayback();
        return;
      }
      lastSeenLoopIndexRef.current = loopIndex;
    }

    const loopRelativeTick = pastCountInTick - loopIndex * m.totalTicks;
    const idx = eventIndexAtBeat(m.notes, loopRelativeTick / TICKS_PER_QUARTER_NOTE);
    setIndex(idx);

    if (loopRef.current && loopIndex >= scheduledUpToLoopRef.current - 2) {
      scheduleMore();
    }

    rafRef.current = requestAnimationFrame(tick);
  }

  function startRafLoop() {
    cancelRaf();
    rafRef.current = requestAnimationFrame(tick);
  }

  function endPlayback() {
    stopSession();
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIndex(null);
  }

  /** Begin a fresh playback session anchored at `targetTick` (0 = the very start). */
  function beginSession(targetTick: number, allowCountIn: boolean) {
    const m = melodyRef.current;
    if (!m) return;
    stopSession();
    const ctx = audioEngine.ensureContext(); // must be called from a user-gesture call stack (Play/Restart/Prev/Next click handlers)
    const effectiveBpm = m.options.bpm * playbackSpeedRef.current;
    const countInBars = allowCountIn && countInRef.current === '1bar' ? 1 : 0;
    originRef.current = { audioTime: ctx.currentTime + LEAD_IN_SECONDS, tick: targetTick, effectiveBpm, countInBars };
    scheduleMore();
    isPlayingRef.current = true;
    setIsPlaying(true);
    startRafLoop();
  }

  function play() {
    const m = melodyRef.current;
    if (!m || isPlayingRef.current) return;
    if (originRef.current) {
      // Paused mid-session - resume from exactly where we left off (AudioContext.resume() continues its own clock).
      audioEngine.ensureContext();
      isPlayingRef.current = true;
      setIsPlaying(true);
      startRafLoop();
    } else {
      beginSession(0, true);
    }
  }

  function pause() {
    if (!isPlayingRef.current) return;
    audioEngine.suspend();
    isPlayingRef.current = false;
    setIsPlaying(false);
    cancelRaf();
  }

  function restart() {
    const m = melodyRef.current;
    if (!m) return;
    if (isPlayingRef.current) {
      beginSession(0, true);
    } else {
      stopSession();
      setIndex(null);
    }
  }

  function seekToIndex(targetIndex: number) {
    const m = melodyRef.current;
    if (!m) return;
    const clamped = Math.max(0, Math.min(m.notes.length - 1, targetIndex));
    const targetTick = m.notes[clamped].startTick;
    if (isPlayingRef.current) {
      beginSession(targetTick, false);
    } else {
      stopSession();
      setIndex(clamped);
    }
  }

  function prevNote() { seekToIndex((currentIndex ?? 0) - 1); }
  function nextNote() { seekToIndex((currentIndex ?? -1) + 1); }

  // Regeneration (or a brand new melody object of any kind): stop everything
  // and reset - never let a previous riff's audio keep sounding.
  useEffect(() => {
    stopSession();
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIndex(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [melody]);

  // Changing playback speed mid-play reschedules smoothly from the current position at the new tempo.
  const prevSpeedRef = useRef(playbackSpeed);
  useEffect(() => {
    if (prevSpeedRef.current === playbackSpeed) return;
    prevSpeedRef.current = playbackSpeed;
    if (isPlayingRef.current && currentIndex !== null) {
      beginSession(melodyRef.current!.notes[currentIndex].startTick, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playbackSpeed]);

  useEffect(() => { audioEngine.setPreset(soundPreset); }, [soundPreset]);
  useEffect(() => { audioEngine.setVolume(volume / 100); }, [volume]);
  useEffect(() => { audioEngine.setMuted(muted); }, [muted]);

  // Pick a sensible default sound whenever the underlying instrument changes.
  useEffect(() => {
    const lowest = referenceOpenMidi.length > 0 ? Math.min(...referenceOpenMidi) : 48;
    setSoundPreset(defaultSoundPresetForInstrument(instrumentPresetId, lowest));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instrumentPresetId]);

  // Stop any sound if the component unmounts (e.g. switching away from the Melody tab).
  useEffect(() => () => { audioEngine.stopAll(); cancelRaf(); }, []);

  return {
    isPlaying, currentIndex, play, pause, restart, prevNote, nextNote,
    loop, setLoop, playbackSpeed, setPlaybackSpeed, soundPreset, setSoundPreset,
    volume, setVolume, muted, setMuted, metronomeOn, setMetronomeOn, countIn, setCountIn,
  };
}
