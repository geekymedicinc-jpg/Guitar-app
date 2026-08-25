# Fretboard Explorer

A universal, interactive fretboard, chord finder, and chord identifier for
**any** fretted string instrument and **any** tuning - 3-string cigar box
guitars, ukuleles, basses, 6/7-string guitars, mandolins, banjos, or a
completely made-up custom tuning.

The app never hard-codes "6-string guitar" anywhere. Every note on the
fretboard, every chord shape, and every chord identification is calculated
live from three inputs: **number of strings, tuning of each string, and
number of frets.**

## Running it

```bash
npm install
npm run dev
```

Then open the URL it prints (usually `http://localhost:5173`) in a browser.
Works on desktop and mobile (try resizing your browser window, or open it
on your phone if it's on the same network).

## Running the automated tests

```bash
npm test
```

This runs the music-theory engine's test suite (90 tests as of this
writing) covering note parsing/enharmonics, fretboard math for several
different tunings (including non-guitar ones like a 3-string G-D-G cigar
box), chord formulas, chord-tone generation, the voicing search engine,
chord identification, Roman-numeral <-> chord conversion, the progression
library, and the progression-aware voice-leading optimiser.

## How the app is organised

```
src/
  theory/         Pure music-theory engine - plain TypeScript, no React,
                   no UI. This is the "brain": pitch classes, note parsing,
                   chord formulas, fretboard math, the chord-voicing search
                   algorithm, chord identification, scales/keys, Roman
                   numerals, the progression library, and the progression
                   voice-leading optimiser. Fully unit tested.
  theory/__tests__/  Automated tests for the engine above.
  instruments/    Instrument presets (just starting tuning + fret count -
                   convenient defaults, not special-cased logic).
  storage/        Tiny localStorage wrapper for saving custom tunings.
  components/     React UI components (fretboard grid, instrument setup,
                   chord pickers, voicing browser, chord-match list).
  components/progressions/  UI for the Chord Progressions tab (key/
                   progression pickers, the custom builder, the side-by-side
                   and single-chord "Play" views, voicing-style options).
  App.tsx         Wires the UI together and holds the app's state
                   (including the one shared instrument/tuning config that
                   all three tabs read from).
```

The important architectural rule: **components/ and App.tsx never contain
music theory.** They only call functions from `theory/` and render the
results. If you ever want to add a new chord type, you add one line to
`theory/chordFormulas.ts` - nothing in the UI needs to change.

## What's implemented (MVP)

- Instrument presets (6-string guitar, 7-string, 4/5-string bass, ukulele,
  two cigar-box tunings, mandolin, tenor banjo, baritone ukulele) plus full
  custom tuning (any number of strings, any note per string) and adjustable
  fret count, saved to your browser's local storage.
- **Chord → Fretboard**: pick a root note and chord type, see every
  occurrence of the chord's notes on the fretboard, colour-coded by
  degree (root/3rd/5th/7th/...). Toggle to "playable shapes" to browse
  actual fingerable voicings, calculated (not looked up) for your exact
  tuning, sortable by lowest position / lowest-sounding / smallest fret
  stretch / root-in-bass / etc, and filterable (open vs closed position).
- **Fretboard → Chord**: tap frets (or open/mute a string) and see the
  best-matching chord name(s) ranked by likelihood, including inversions
  (slash chords) and reasonable alternate readings (e.g. Am7 vs C6/A for
  the same four notes).
- 20 chord types from major/minor triads through 13th chords, all defined
  as interval formulas (see `theory/chordFormulas.ts`) rather than a
  chord-by-chord database.
- **Chord Progressions**: pick a key, pick a progression (a browsable,
  tagged library of ~20, stored as Roman numerals - or build your own by
  Roman numeral or by picking absolute chords), and see it translated into
  playable voicings for your exact instrument/tuning. The voicings aren't
  chosen chord-by-chord - a shortest-path search optimises the whole
  sequence together (fret movement, common tones, bass movement, register)
  so the app can e.g. pick an inversion of one chord because it makes the
  next change smoother. Eight playing-style presets (Recommended, Easiest,
  Open/Closed Chords, Smoothest Voice Leading, Root Position, Inversions,
  Lowest Register), a side-by-side "Progression View" and a single-chord
  "Play View" with Prev/Next, per-chord alternative voicings, and the
  ability to lock a chord's voicing while the rest re-optimises around it.

## Known simplifications (documented rather than hidden)

- **Re-entrant tunings** (e.g. standard ukulele's high G, or a 5-string
  banjo's short drone string) aren't specially modelled. Note names and
  chords are completely unaffected (that math doesn't care about octaves),
  but the "lowest sounding" voicing ranking assumes each string is tuned to
  a higher pitch than the string before it, so it can be slightly off for
  those instruments. A proper 5-string banjo (with its 5th string starting
  at fret 5) needs a bit more architecture and isn't in the preset list yet
  for that reason - a 4-string tenor banjo is included instead, which has
  no such quirk.
- The voicing "playability" score is a heuristic (fret span, muted strings,
  chord-tone coverage, etc.) rather than a full biomechanical fingering
  model. It's deliberately built as a scoring function in one place
  (`theory/voicing.ts`) so it can be refined later without touching
  anything else. The progression-level voice-leading score in
  `theory/voiceLeading.ts` is the same kind of modular heuristic (fret
  movement, common tones, bass movement, register), not a music-cognition
  model - it's easy to add more factors later.
- **Roman numeral case convention in minor keys**: "V" (uppercase) in a
  minor key is treated as the major dominant chord borrowed from harmonic
  minor (e.g. i-iv-**V**, extremely common in real progressions), while "v"
  (lowercase) is the plain minor triad. This is the standard convention in
  most chord references, but it *is* a convention rather than the only
  possible reading - documented in `theory/romanNumerals.ts`.
