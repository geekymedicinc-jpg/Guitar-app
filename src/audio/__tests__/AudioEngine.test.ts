import { describe, it, expect } from 'vitest';
import { audioEngine } from '../AudioEngine';

/**
 * AudioEngine's context-creation/scheduling paths need a real (or heavily
 * mocked) browser AudioContext, which this Node test environment doesn't
 * provide - so, per the brief, we test the logic that's independent of the
 * browser API directly: volume/mute clamping. setVolume/setMuted never
 * touch the AudioContext when one hasn't been created yet (ensureContext()
 * is never called here), so this is safe to run with no mocking at all.
 */
describe('AudioEngine - volume clamping', () => {
  it('clamps volume into 0-1 regardless of input', () => {
    audioEngine.setVolume(0.5);
    expect(audioEngine.currentVolume).toBe(0.5);

    audioEngine.setVolume(1.5);
    expect(audioEngine.currentVolume).toBe(1);

    audioEngine.setVolume(-0.3);
    expect(audioEngine.currentVolume).toBe(0);

    audioEngine.setVolume(0.8);
    expect(audioEngine.currentVolume).toBe(0.8);
  });

  it('tracks mute state independently of the stored volume', () => {
    audioEngine.setVolume(0.7);
    audioEngine.setMuted(true);
    expect(audioEngine.isMuted).toBe(true);
    expect(audioEngine.currentVolume).toBe(0.7); // muting doesn't discard the volume to restore later

    audioEngine.setMuted(false);
    expect(audioEngine.isMuted).toBe(false);
    expect(audioEngine.currentVolume).toBe(0.7);
  });

  it('has no AudioContext until ensureContext() is called (no autoplay on load)', () => {
    expect(audioEngine.isReady).toBe(false);
    expect(audioEngine.currentTime).toBe(0);
  });
});
