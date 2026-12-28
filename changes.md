# Harmonia: engine changes

Every version of the engine (`js/motor/`), newest first. `VERSIO` in `js/motor/analisi.js` is the source of truth; the prefix `2026-12-27` is the day all of them were built. Site changes are listed only where they shipped with an engine version. How the engine works: `README.md`. What is still open: `TODO.md`.

## Same recordings, every version

Whole files, no user input, each published version run on the same audio. Chords: % of time with the right major/minor triad. All answers come from published charts checked against the audio, on a beat grid produced by the engine.

| Version | Elefants: tempo, chords | Rocket Man: tempo, chords | Hello, external speaker: tempo, chords | Hello: centre |
|---|---|---|---|---|
| .1 | 140, 85.2 % | **91**, 87.4 % | **106**, 85.5 % | La♭ major (wrong) |
| .3 | 140, 85.2 % | **91**, 87.4 % | **106**, 85.5 % | La♭ major (wrong) |
| .4 | 138, 88.9 % | **92**, 88.0 % | **106**, 86.3 % | La♭ major (wrong) |
| .5 | 138, 88.9 % | 137, 91.0 % | 79, 95.0 % | La♭ major (wrong) |
| .6 | same | same | same | La♭ major (wrong) |
| .7 | same | same | same | La♭ major (wrong) |
| .8 | same | same | same | asks «La♭ major o Fa menor?» |
| .9 | same* | same* | same* | same* |

*.9 checked on the stored analysis (`detall` or beat chroma) of the corpus, not again on the audio.

Bold: wrong tempo (4/3 of the real one). 137 for «Rocket Man» is twice the 68 of the chart: right family, wrong octave. The centre of «Elefants» (Re♭ major) and «Rocket Man» (Si♭ major) is right in all versions. «Hello» is in Fa minor.

Three songs are few, and .4 to .8 were developed while looking at them. The Billboard figures below are the independent check.

## .9 (2026-12-28)

- `analisi.js`, `triaGraella`: onset weight 8 → 12, as before .7. It only matters below 95 bpm, to choose between the beat and the off-beat. «The Lazy Song» through the page: beats no longer half a beat early, chords 65.8 % → 75.5 %; same song from a recorder app: 91.7 % in both. RWC development 79.0 % and test 81.1 %: identical.
- Site: title and artist are filled from the YouTube link.

## Held-out Billboard songs

445 real songs not used for training, one random excerpt each, annotated beats (so tempo errors do not show here). Chords / centre (tonic only) / both.

| Seconds | .1 and .3 | .4 to .8 |
|---|---|---|
| 10 | 79.4 / 63.2 / 53.2 | 80.1 / 65.5 / 54.9 |
| 30 | 82.1 / 74.1 / 63.4 | 83.1 / 76.1 / 65.6 |
| 60 | 83.9 / 77.6 / 67.6 | 84.4 / 80.8 / 70.5 |
| 90 | 83.8 / 78.7 / 68.3 | 84.4 / 81.2 / 70.7 |

## .8 (commit fcf1506)

Reason: «Hello» through an external speaker. Tempo and chords right, but bars half a bar late, so the engine did not see that every phrase starts on Fa m.

- `descodifica.js`: when starting the bar half a bar later scores less than 10 below the winner, `comencaPer` is also evaluated on that phase. It only affects the question about the centre, never the proposal.
- Site: button «mig compàs després».
- Cost on Billboard: about 0.5 points more questions, no centres gained there.

## .7 (273e5d5)

Reason: «Hello» through the phone's own speaker at full volume: tempo 103 for 79, and the JSON had no data to find out why.

- `analisi.js`, `triaTempo`: onset weight 12 → 8; minimum onset support of a candidate 60 % → 40 % of the best. **No measured effect**: same result on 620 synthetic recordings and on the three recordings above. Kept because it gives harmony more say.
- `analisi.js`: `detalla` / `desdetalla`. The learn JSON carries the chroma of every frame and the onset curve (`detall`, about 240 characters per second), enough to repeat the whole analysis, tempo included, without the audio.
- `senyal.js`: `saturat`, share of clipped samples, stored in `so.saturat`.
- Site: asks for half volume instead of full; warns about clipped or unclear sound; bars are reviewed before the centre; a song saved without review is marked as such and is not used to measure anything.

## .6 (4b255fa)

Reason: tests with ambiguous loops and modes. Natural minor was taken for its relative major, Mixolydian for the major key a fourth up.

- `descodifica.js`: `dubtaCentre`, a calibrated probability for each of the 24 centres (conditional logit, `PES_CENTRE`, fitted by `tools/entrenament/centre.js`). The engine asks when P < 0.65, or when the 4-bar groups of a major centre start on vi or on an unresolved V (`comencaPer`).
- The proposal does not change. If the user always picks well between the options, Billboard, 60 s, tonic and mode: all songs 79.6 → 86.1 %; natural minor 51.8 → 72.9 %; Mixolydian 52.1 → 64.6 %; major 85.9 → 89.3 %. It asks in 21.5 % of the excerpts and still misses about half of the errors.
- JSON: `motor.pregunta`.

## .5 (32711c4)

Reason: «Rocket Man» came out at 92, 4/3 of 69, because of a syncopated piano, and no button could fix it.

- `ritme.js` returns up to five tempo candidates; `analisi.js` (`triaTempo`) lets harmony vote between those that are not octaves of each other (`encaix`).
- Below 95 bpm the subdivision is tracked and every other beat kept, so that the tracker does not slip to the off-beat.
- 480 synthetic recordings: unrelated tempos 19 → 3.
- New options of `analitza`: `ppm`, `meitat`, `uns` (bars tapped with a finger). `graus.js` reads Do11 and its slash spellings.

## .4 (31c68e2)

Reason: «Elefants», the first real song. The engine wrote I wherever the voice sang a note of I, against a clear bass, and was sure of it.

- `taules.js`, `descodifica.js`: a small network (24 inputs, 32 ReLU units, 2 outputs, applied from the 12 roots) replaces the linear chord model.
- Calibrated doubts: `dubta`, logistic regression on ten features (`PES_DUBTE`, `tools/entrenament/dubtes.js`). It marks 13 % of the chunks and finds 39 % of the errors.
- Parameters: `alfa` 1.1 → 1.3, `kappa` 0.06 → 0.14, `pesTrans` 1 → 0.85, `modula` 14 → 18, `sensible` 2.5 → 4.
- `bpm` is computed from the tracked beats.

The tables have not changed since.

## .3 (f69f069)

Same decoding as .1: chords, centre and tempo are identical.

- `proposaBaix`: root, 3rd or 5th in the bass of each chord (finds 56 % of the inversions; 74 % of its proposals are right).
- The result carries the alternatives of each beat (`altres`), needed to ask the doubts.
- Site: it starts with a full proposal that the user reviews.

## .2 (never published)

Working version between .1 and .3: nuances and bass in the pieces.

## .1 (bf1b888)

First engine: NNLS chroma (treble and bass), autocorrelation tempo and dynamic-programming beats, linear chord model, joint Viterbi over 24 centres × 24 triads with metre and phase, shared evidence between repetitions, tables trained on the McGill Billboard.

## Known limits in .8

- The centre is still proposed wrong in natural minor and Mixolydian about half of the time. .6 and .8 ask; they do not hear better.
- Tempo octave (137 for 68) is left to the user.
- Triads only: Do11 and sus chords come out as ii or II.
- Speech or noise before the music gets chords instead of «cap acord».
