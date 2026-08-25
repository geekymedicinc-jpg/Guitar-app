import { describe, it, expect } from 'vitest';
import { parseNoteName, pitchClassToName, enharmonicSpellings, isEnharmonicallyEqual, mod12 } from '../notes';

describe('mod12', () => {
  it('wraps negative and large numbers into 0-11', () => {
    expect(mod12(-1)).toBe(11);
    expect(mod12(12)).toBe(0);
    expect(mod12(25)).toBe(1);
    expect(mod12(0)).toBe(0);
  });
});

describe('parseNoteName', () => {
  it('parses natural notes', () => {
    expect(parseNoteName('C')).toBe(0);
    expect(parseNoteName('D')).toBe(2);
    expect(parseNoteName('E')).toBe(4);
    expect(parseNoteName('F')).toBe(5);
    expect(parseNoteName('G')).toBe(7);
    expect(parseNoteName('A')).toBe(9);
    expect(parseNoteName('B')).toBe(11);
  });

  it('parses sharps and flats to the same pitch classes as each other', () => {
    expect(parseNoteName('C#')).toBe(1);
    expect(parseNoteName('Db')).toBe(1);
    expect(parseNoteName('D#')).toBe(3);
    expect(parseNoteName('Eb')).toBe(3);
    expect(parseNoteName('F#')).toBe(6);
    expect(parseNoteName('Gb')).toBe(6);
    expect(parseNoteName('G#')).toBe(8);
    expect(parseNoteName('Ab')).toBe(8);
    expect(parseNoteName('A#')).toBe(10);
    expect(parseNoteName('Bb')).toBe(10);
  });

  it('is case-insensitive and trims whitespace', () => {
    expect(parseNoteName('c#')).toBe(1);
    expect(parseNoteName('  bb ')).toBe(10);
  });

  it('handles edge-case enharmonics like B# and Cb', () => {
    expect(parseNoteName('B#')).toBe(0); // same as C
    expect(parseNoteName('Cb')).toBe(11); // same as B
    expect(parseNoteName('E#')).toBe(5); // same as F
    expect(parseNoteName('Fb')).toBe(4); // same as E
  });

  it('returns null for invalid input', () => {
    expect(parseNoteName('H')).toBeNull();
    expect(parseNoteName('')).toBeNull();
    expect(parseNoteName('Xb')).toBeNull();
  });
});

describe('pitchClassToName / enharmonicSpellings', () => {
  it('round-trips natural notes', () => {
    expect(pitchClassToName(0)).toBe('C');
    expect(pitchClassToName(7)).toBe('G');
  });

  it('gives both spellings for enharmonic pitch classes', () => {
    expect(enharmonicSpellings(1)).toEqual({ sharp: 'C#', flat: 'Db' });
    expect(enharmonicSpellings(6)).toEqual({ sharp: 'F#', flat: 'Gb' });
  });

  it('honours an explicit sharp/flat preference', () => {
    expect(pitchClassToName(3, 'sharp')).toBe('D#');
    expect(pitchClassToName(3, 'flat')).toBe('Eb');
  });
});

describe('isEnharmonicallyEqual', () => {
  it('treats C# and Db as equal', () => {
    expect(isEnharmonicallyEqual('C#', 'Db')).toBe(true);
  });
  it('treats different pitch classes as not equal', () => {
    expect(isEnharmonicallyEqual('C', 'D')).toBe(false);
  });
});
