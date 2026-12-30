# Harmonia: engine history

History, for whoever is about to change the engine: figures of every version, what each one changed and why, and what was tried and dropped. How the engine works now: `README.md`. What is open: `TODO.md`. `VERSIO` in `js/motor/analisi.js` names the version (.1 to .8: 2026-12-27; .9 and .10: 2026-12-28; .11 to .16: 2026-12-29; .17 to .19: 2026-12-30). Site changes only where they shipped with an engine version.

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
| .9 to .11 | same* | same* | same* | same* |
| .12 to .14 | 89.4 %* | 96.3 %* | 94.9 %* | same* |
| .15, .16 | 88.9 %* | 93.6 %* | 94.9 %* | same* |
| .17 | 89.9 %* | 97.8 %* | 94.9 %* | same* |
| .18 | 91.3 %* | 95.1 %* | 98.3 %* | same* |
| .19 | 91.8 %* | 98.6 %* | 98.3 %* | same* |

*Checked on the stored analysis (`detall` or beat chroma) of the corpus, not again on the audio.

Bold: wrong tempo (4/3 of the real one). 137 for «Rocket Man» is twice the 68 of the chart: right family, wrong octave. The centre of «Elefants» (Re♭ major) and «Rocket Man» (Si♭ major) is right in all versions. «Hello» is in Fa minor.

Three songs are few, and .4 to .8 were developed while looking at them. The Billboard figures below are the independent check.

## Held-out Billboard songs

445 real songs not used for training, one random excerpt each, annotated beats (so tempo errors do not show here). Chords / centre (tonic only) / both.

| Seconds | .1 and .3 | .4 to .11 | .12 to .14 | .15, .16 | .17 | .18 | .19 |
|---|---|---|---|---|---|---|---|
| 10 | 79.4 / 63.2 / 53.2 | 80.1 / 65.5 / 54.9 | 80.8 / 65.9 / 56.0 | 81.4 / 67.3 / 57.5 | 82.8 / 67.5 / 58.2 | 83.9 / 66.9 / 58.8 | 84.2 / 67.3 / 59.2 |
| 30 | 82.1 / 74.1 / 63.4 | 83.1 / 76.1 / 65.6 | 83.4 / 75.4 / 65.5 | 83.8 / 76.3 / 66.5 | 84.6 / 75.6 / 66.5 | 86.1 / 75.6 / 67.5 | 86.4 / 75.7 / 68.0 |
| 60 | 83.9 / 77.6 / 67.6 | 84.4 / 80.8 / 70.5 | 84.8 / 80.2 / 70.3 | 85.2 / 80.7 / 71.0 | 86.4 / 81.4 / 72.3 | 87.5 / 81.4 / 73.2 | 87.8 / 82.2 / 74.2 |
| 90 | 83.8 / 78.7 / 68.3 | 84.4 / 81.2 / 70.7 | 84.7 / 81.3 / 71.1 | 85.1 / 82.1 / 72.0 | 86.8 / 82.4 / 73.5 | 87.4 / 82.1 / 73.9 | 87.9 / 82.3 / 74.4 |

## .19: chords that share notes

Reason: two thirds of the errors that .18 left in his recordings are another chord that shares notes with the right one, like Fa over La read as La m. His choice, 2026-12-30.

- **A second batch of invented recordings** (`fabrica2.py`, `tools/entrenament/README.md`): inversions, pedals, accompaniments without the root, a voice that sings.
- **The second network is larger** (96 units, 165,000 weights) **and also hears the background of the places that sound alike**, without what the voice sings once (`README.md`, «Engine», 4). It looks once instead of twice, so the analysis takes the same time, and weighs 0.6 against the first one (before, 0.5).
- **Repeats are compared from where the part really starts** (`ini`). Another AI, working on the branch `OPENAI-EDICIO-PARTS-16`, saw it on the page: the first time of a part may bring a pickup or loose bars in front, and then every beat was compared with its neighbour, both when the engine makes the repeats equal and when the page tells the differences. It happened in 6 of the 26 open songs: «Alto el fuego» showed 9 differences that did not exist, «Sea» 8, «La edad del cielo» 7. On the chords, +0.2 ± 0.1 points in his 32 recordings.
- **On the page**, the way of correcting chords of that same branch, without its study map: `README.md`, «Flow of a song», 3 and 5.

| | .18 | .19 |
|---|---|---|
| Billboard, 883 excerpts of 60 s, songs not seen: chords; centre of the path | 86.8; 79.8 % | 87.1; 79.8 % (+0.32 ± 0.19; −0.03 ± 0.40) |
| The same, whole songs, one out of three | 86.3; 79.8 % | 86.6; 79.1 % (+0.27 ± 0.25; −0.68 ± 0.39) |
| Centre proposed, 1,767 excerpts of 60 s | 79.7 % | 80.3 % |
| RWC, development (50); test (43): chords | 84.7; 84.0 % | 85.0; 84.2 % |
| **The 20 open recordings**: chords; roots | 86.5; 88.0 % | **87.0; 88.4 %** |
| Batches 1, 2; Carole King; Drexler | 89.4, 85.8; 81.5; 85.2 % | 89.3, 88.2; 81.4; 85.2 % |
| The owner's six, files; loudspeaker | 81.5; 81.0 % | 82.9; 81.8 % |
| His 32 recordings, chords of 1, 2, 3, and 4 beats or more | 55, 78, 81, 88 % | 55, 79, 83, 89 % |
| **The exam: the 8 closed songs** (seen once) | 91.7 % | **92.6 %** |
| `corpus/` (19 songs): chords; centre | 87.2; 75.3 % | 88.4; 75.3 % |
| Doubts marked in the 20 open recordings: chunks | 12 % | 12 % |
| Parts: exact cuts, within a bar, pairs, names | 63.0, 66.5, 75.5, 65 % | 63.2, 66.7, 75.4, 65 % |
| Sevenths: right, found | 67, 61 % | 68, 60 % |
| Suspended: right, found | 60, 32 % | 60, 33 % |
| Time for a whole song, after the chroma | the same | the same (+20 % in the longest one, 991 beats) |

- **Small, but every set of real sound rises**, the closed songs included. Up: «Fotut mirall» 69.6 → 79.4 %, «All of Me» 84.7 → 89.8, «Piano Man» 72.8 → 76.8, «Violeta» 68.0 → 70.8, «Alto el fuego» 76.8 → 79.1. Down: «Darío», from the file, 98.7 → 91.9, «Horas» 86.4 → 84.4, «Don't Leave Me This Way» 92.5 → 90.7, «I Want You Back» 68.2 → 67.0. A song moves three or four points with every training (.18).
- **What each piece gives** (halves; Billboard 60 s; his 32 recordings; RWC development). The new recordings, with the network of before: −0.0 ± 0.2; +0.5 ± 0.3; +0.6 ± 0.4, with 0.7 of weight. The larger network with the background and the extra voice in the training, on top: +0.3; +0.1; −0.1. They were tried together.
- **Inverted chords, still the weak spot.** Beat by beat, songs not seen, before the grammar: with another note than the root in the bass, 47.6 % right with the network of before and 50.8 with this one; with the root, 88.6 and 88.2. On RWC (development), after the grammar: 3rd in the bass 76 → 77 %, 5th 56 → 60, root 88 → 88. The network does learn them in the invented songs (3rd 62 → 78 %, 5th 71 → 81), but little of it crosses over to real ones.
- **What it says instead** (Billboard, beats, networks of halves). C over G: right 53 %, read as G 33 %. C over E: 71 %; as Em 11, as Am 4. Am over C: 25 %; as C 61. In root position, a minor chord is read as major with the same root 7 % of the time, and as its relative 3 %. Of 14.4 points of error, 6.8 are root-position major chords, 3.7 minor ones, and 3.9 chords over another note; one of these is not an error, but Fa over Sol, which the network learns as a suspended chord of Sol.
- **No gain: a second reading.** The second network was also told what the first pass had heard: the probability of every chord on each beat, how much the song uses each one, and the centre. It gains 0.2 points beat by beat and loses them after the grammar: Billboard −0.2 ± 0.2, his recordings +0.1 ± 0.3, RWC +0.3 ± 0.6.
- **No gain: more things to learn at once** (the note in the bass and the notes of the chord, two more outputs): the same chords, 47 % of the inverted ones. As a proposer of inversions it is no better than the logistic regression in use (68 % right when it finds 60 %; that one, 74 and 56).
- **An idea measured and not built: learning from the corrections.** Each correction would count as evidence, and the song would be decided again: `plega` takes it to the places that sound alike. Simulated on the 26 open songs, a user who corrects every wrong chord from beginning to end needs 21.5 corrections per song if each one changes only its place, 13.6 if he also applies it to the other times of the part (what «Aplica també al 43» does), 15.2 if the engine learns, and 12.2 with both things. Little on top of what the page already offers.

## .18: where the chord changes

Reason: with .17, half of the errors left in his recordings were the chord before or the chord after: a short chord swallowed, or a change out of place. His choice among the next steps, 2026-12-30.

Three things in the second network (`README.md`, «Engine», 4 and 6; `tools/entrenament/README.md`):

- **It is told on which beat of the bar it is.** The first pass, with the first network alone, finds the bar as well as both together (92 % of the excerpts), so the second network runs only once and the analysis takes the same time.
- **It says how likely it is that the chord changes on each beat**, and that takes the place of the fixed chance by position in the bar.
- **It also learns from 909 invented recordings**, with our own chroma.

| | .17 | .18 |
|---|---|---|
| Billboard, 883 excerpts of 60 s, songs not seen: chords; centre | 85.8; 80.0 % | 86.8; 79.8 % (+1.00 ± 0.19; −0.14 ± 0.41) |
| The same, whole songs, one out of three | 85.5; 79.2 % | 86.3; 79.8 % (+0.75 ± 0.22; +0.54 ± 0.46) |
| Chords of 1, 2 and 3 beats, the same excerpts | 46, 80, 86 % | 53, 82, 86 % |
| RWC, development (50); test (43): chords | 83.3; 83.3 % | 84.7; 84.0 % |
| **The 20 open recordings**: chords; roots | 86.2; 87.8 % | 86.5; 88.0 % |
| Batches 1, 2; Carole King; Drexler | 87.7, 87.1; 80.9; 84.7 % | 89.4, 85.8; 81.5; 85.2 % |
| The owner's six, files; loudspeaker | 83.9; 79.5 % | 81.5; 81.0 % |
| His 32 recordings, chords of 1, 2, 3, and 4 beats or more | 41, 77, 86, 89 % | 55, 78, 81, 88 % |
| Chords swallowed by a neighbour; changes in their place (20 recordings) | 3.0 points; 84 % | 1.7 points; 89 % |
| **The exam: the 8 closed songs** (seen once) | 91.4 % | **91.7 %** |
| `corpus/` (19 songs): chords; centre | 87.2; 75.3 % | 87.2; 75.3 % |
| Doubts marked in the 20 open recordings: chunks | 9 % | 12 % |
| Parts: exact cuts, within a bar, pairs, names | 62.3, 65.8, 75.0, 65 % | 63.0, 66.5, 75.5, 65 % |
| Sevenths: right, found | 67, 66 % | 67, 61 % |
| Suspended: right, found | 60, 32 % | 60, 32 % |

- **In his recordings the total is a draw**, and the shares change: the short chords gain 14 points and the long ones lose one. Up: «I Want You Back» 60.4 → 68.2 %, «Carnaval» through the loudspeaker 70.9 → 84.9, «Germana meva» through it 81.9 → 87.7, «La edad del cielo» 81.2 → 84.6. Down: «Darío» through the loudspeaker 98.5 → 90.7, «Piano Man» 78.4 → 72.8 (Fa over La read as La m; its centre goes from Do to asking, with Sol first), «Fotut mirall» 75.1 → 69.6, «Violeta» 73.2 → 68.0, «Abril» 89.6 → 85.1, «Sea» 93.2 → 89.8.
- **How much of that is luck.** Networks trained with half of Billboard, or with other songs, give 83.9 to 84.7 % on the 32 recordings, and each one drops different songs. With halves, which is how a version can be compared before it is finished, .18 was 0.9 ± 0.5 points better than .17; with everything, 0.0 ± 0.7. RWC and Billboard decide, as agreed (`TODO.md`, «Rules of the bench»).
- **What each piece gives** (halves; Billboard 60 s; his 32 recordings). Bar and change: +0.6 ± 0.2; −0.2 ± 0.3, with the chords of one beat from 39 to 46 %. The invented recordings on top: +0.4; +1.1, and through the loudspeaker +2.3. Ceiling on Billboard, if every change were known: +3.5.
- **No gain:** averaging two or three networks, also with that of .17 (Billboard −0.1 to −0.2; recordings 0.0 to +0.5 ± 0.5, for twice the time); training the first network too with the invented recordings (−0.1; +0.1); one of the two looks without the bar; `alfa`, `guany`, `PES_ENTORN` 0.65, and a bias or a scale on the change (all within 0.3).
- **The invented recordings.** 909 songs of POP909, 41 left out. The first network that hears around (.17), which had never seen them, was right in 84 % of their beats.
- **A mistake to avoid when trying parameters** by writing in `PER_DEFECTE`: delete afterwards the keys that were not there. A leftover one spoiled a whole round of comparisons.

## .17: what sounds around

Reason: he asked for a strategy to improve the engine, looking at the work of others too. The first network hears each beat almost alone; the recent engines that were read all hear some seconds before and after. `entorn.js` does it too, and adds what none of them has: the other places of the same song that sound alike. How it works: `README.md`, «Engine», 4; how it is trained: `tools/entrenament/README.md`.

| | .16 | .17 |
|---|---|---|
| Billboard, 883 excerpts of 60 s, songs not seen: chords | 83.7 % | 85.8 % (+2.08 ± 0.23) |
| The same, 887 whole songs: chords; centre | 83.1; 81.0 % | 85.8; 81.2 % (+2.68 ± 0.21; +0.26 ± 0.42) |
| RWC, development (50); test (43): chords | 81.0; 82.2 % | 83.3; 83.3 % |
| **The 20 open recordings**: chords; roots | 82.7; 85.5 % | **86.2; 87.8 %** |
| The same, 75 excerpts of 30 s | 81.0 % | 83.5 % (+2.5 ± 1.4) |
| Batches 1, 2; Carole King; Drexler | 87.0, 79.1; 79.0; 81.1 % | 87.7, 87.1; 80.9; 84.7 % |
| The owner's six, files; loudspeaker | 80.0; 76.3 % | 83.9; 79.5 % |
| **The exam: the 8 closed songs** (seen once) | 88.8 % | **91.4 %** |
| `corpus/` (19 songs): chords; centre | 85.2; 75.3 % | 87.2; 75.3 % |
| Chords of one beat, Billboard whole; his 32 recordings | 56; 49 % | 51; 41 % |
| Doubts marked in the 20 open recordings: chunks | 17 % | 9 % |
| Parts: exact cuts, within a bar, pairs, names | 62.5, 66.3, 75.0, 65 % | 62.3, 65.8, 75.0, 65 % |
| Sevenths: right, found | 68, 58 % | 67, 66 % |
| Suspended: right, found | 57, 29 % | 60, 32 % |
| Time for a whole song, after the chroma | 1.0 s | 2.1 s |

- **What each piece gives**, half against half, 443 excerpts of 60 s (first network alone: 84.79 %): with the neighbouring beats, 86.32; with the similar places too, 86.5. In whole songs, which is what he records, the similar places count more: 84.6 → 86.0 % in his recordings.
- **The price: the short chords.** With the neighbours a chord of one beat fell from 51.1 to 43.7 % (Billboard, 60 s); weighting each beat by (length)^−0.25 in the training leaves it at 46.0. Tempo and metre do not change in any recording; the centre, only in «Back to Black», from Re major to Re minor, which is the right one.
- **What goes down:** «I Want You Back» 62.6 → 60.4 %, «…Baby One More Time» 81.7 → 81.0 and, only through the simulated loudspeaker, «Carnaval» 76.7 → 70.9: its V before the Mi m is read as Mi m. The other 29 open recordings stay or go up; «Back to Black», 79 → 100 %.
- **No gain:** averaging two or three context networks (+0.03 to +0.07 ± 0.15); other values of `kappa`, `pesTrans` and `llindar`. **`alfa`** ties in all the chords and moves the short ones; seen when the version was closed, so it stays at 1.3. 883 excerpts of 60 s, and his 32 open recordings (chords of one beat in brackets):

  | `alfa` | 1.3 | 1.5 | 1.7 | 2 |
  |---|---|---|---|---|
  | Billboard | 85.80 (46.0) | +0.07 ± 0.04 (48.2) | +0.09 ± 0.09 (50.4) | +0.04 ± 0.09 (52.5) |
  | Recordings | 84.5 (40.6) | 84.5 (43.3) | 84.2 (45.1) | 84.0 (47.2) |

- **Learning from similar songs.** Transitions between degrees taken from the songs of Billboard that share more pairs of chords with this one, second pass: +0.21 ± 0.13. With the true grammar of the song itself, the ceiling: +0.70 ± 0.29. If the table of first chords is touched too, the centre collapses.
- **The engines of others**, table in `README.md`. ChordMini's BTC, the best one, makes other mistakes: mixed into the decoder of .16 it gave +2.4 ± 0.9 points on his recordings. On top of .17 it gives nothing (+0.0 ± 0.2, +0.3 ± 0.4 and +0.4 ± 0.6 with weights of 0.2, 0.35 and 0.5), so it is not worth learning from it. Only the weights that PyTorch opens in its safe mode were used; those of BTC-ISMIR19 and of ISMIR2019-Large-Vocabulary-Chord-Recognition do not.
- **Read, not tried:** separating the instruments before listening, +0.25 points (APSIPA 2025); artificial songs added to Billboard, +2.7 in major and minor (arXiv 2508.05878); tabs or MIDI of a known song aligned with the recording, over 3 % (DECIBEL, arXiv 2002.09748) and up to 4.7 (McVicar, 2011).
- **From here on, compare versions with `tools/entrenament/compara.js`**: song by song, whole songs too, with the margin of the difference.

## .16: tempo, beats and metre

Reason: the first of the open problems. Metre or tempo were wrong in four of the 26 open songs, and RWC, measured for the first time since .9, showed something that nobody had looked at: in 12 of 92 songs the tempo was right and the beats were not (off-beat, or on 2 and 4 at half tempo). The five of the development half had 58–68 % of the chords.

**What was wrong.** `encaix` compared grids with the chroma averaged over each beat. A slow grid holds two chords in a beat, the average looks clean, and the network is sure of it: in «Piano Man», 60 bpm on the off-beat scored as well as the right grid. In «I Want You Back», the slower the better.

**What it does now** (`README.md`, «Engine», 3): the evidence of every frame, a chord may change only on a beat, and tempo, grid and metre compete in a single list. All tempos get off-beat alternatives, not only the slow ones. The decoder itself does not change, so the Billboard figures are the same to the decimal.

| | .15 | .16 |
|---|---|---|
| Open songs with the right tempo and metre | 22 of 26 | 26 of 26 |
| The same, 30-second excerpts of his recordings | 100 of 123 | 106 of 123 |
| RWC, development (50 songs): chords | 79.5 % | 81.0 % |
| RWC, test (43): chords | 81.2 % | 82.2 % |
| RWC (92): beats in place; exact tempo, without half or double | 80; 80 | 88; 84 |
| RWC development, excerpts of 30 s: chords | 77.5 % | 78.9 % |
| The 20 open recordings, whole: chords | 82.1 % | 82.0 % |
| The same, excerpts of 30 s; of 60 s | 79.9; 79.2 % | 80.7; 79.6 % |
| The 8 closed songs (seen once) | 88.9 % | 88.8 % |
| The owner's six, files; loudspeaker | 80.2; 76.3 % | 80.0; 76.3 % |
| Parts in `corpus/`: cuts within a bar | 65 % | 70 % |
| Songs in 6/8 made from MIDI (23) | 15 | 22 |
| Songs in 3/4 made from MIDI (29) | 23 | 18 |
| Time for a whole song, after the chroma | 1.7 s | 0.9 s |

- **Why his recordings do not go up:** «Piano Man» 63 → 69 % and «Sea» 84 → 89, but «I Want You Back» 67 → 60 and «All of Me» 82 → 78, both with the right grid now. In the first, the wrong grid (4/3) happened to give room to the short Mi♭ that the decoder swallows; in the second, some La♭-key bars turn from Fa m to Fa, the kind of coin toss that any change of grid brings.
- **3/4 less often, on purpose.** The fit gives −0.5 to «3 is rare», with one song in 3/4 or 6/8 out of three in the data. Real pop has one out of fifteen. With −1.4, a 4/4 comes out as 3 in 1 of 277 excerpts of 30 s of real music (6 with −0.6).
- **The weights hardly matter:** any of them 30 % up or down changes at most 4 of 211 whole songs. Leaving RWC in the fit gives the same weights.
- **Tried and dropped:** the autocorrelation of the onsets as a cue, as before (nothing once their strength on the beats is there); how much the onset curve repeats from bar to bar; Fourier components of the bar at beats, halves, thirds and quarters (3/4 goes up and 6/8 goes down); a beta-binomial for the changes of each song in `encaix` (worse); evidence without smoothing, or shifted by 50–100 ms (same or worse); eight candidate tempos instead of five (same); choosing the level inside a family by the onsets alone, as before (80.3 % on RWC development).
- **In the decoder, not shipped:** chance of a chord change by length of the bar (`CANVIS`) instead of the fixed `canvi4`: +0.1 on Billboard with 60 s, nothing on recordings. The same, corrected with the changes of the song itself in a second pass: +0.26 on Billboard with 60 s (four quarters: 0.47, 0.21, 0.33, 0.04).
- **From `MILLORES-MOTOR-OPENAI`** (its pack 009, `tools/moviment`), tried on .16 with the 50 development songs of RWC, the 20 open recordings and his six songs, files and loudspeaker. *Frames at the edge of a beat counted only for the part that falls in it:* −0.06 ± 0.12, −0.10 ± 0.14 and +0.03 ± 0.30 points. *Change hidden in the middle of a bar with one chord* (silence the bass of the third beat and decode again): there are 65 in 3396 bars; it proposes 28, 5 right, and 15 spoil a good chord; with its extra condition, that the bass arrives late, none. What is worth keeping from that branch is how it compares two versions: song by song, with the margin of the difference. On the 890 songs of Billboard that margin is ±0.15 points, not the 0.5 of two separate means.
- The figures of the table are those of the first edition of the kit, where two songs still carried McGill's chords and not the ones that he had decided by ear. With the second edition: batch 1, 88.3 → 87.0 %; his 20 open recordings, 82.8 → 82.7 %.
- New tools: `tools/avalua-rwc.js`, `tools/entrenament/compas.js`.

## .15: the loudspeaker

Reason: with .14 the first three songs of batch 2 gave 64 % of the chords and 84 % of the roots, against 86 and 88 % in batch 1. The owner's speaker, measured with a sweep (+12 dB at B2, −22 at E2, −40 at D2), turns every kick drum into a Si: Re m + Si is read as Re, Sol m + Si as Sol, a break as Si7. 44 s of «Darío» filtered with that response match his recording (chroma correlation 0.97 and 0.98): the speaker explains it.

Two ideas and everything refitted with them; and a third one, apart, for the centre.

- **The colour of the recording is undone before whitening** (`color`, in `senyal.js`), blindly.
- **The network also sees the mean of the song** (`context`), and is trained with a gain per note that lasts the whole song (sd 0.3), a parasitic note that is always there (in half of the songs), beats without bass (0.2) and songs without context (half of the times). It looks twice, with and without context, 0.25 and 0.75.
- **The most probable centre is proposed** (`dubtaCentre`), not the one of the path, if the path does not visit it elsewhere.

% of the time with the right triad, his recordings and answers (private):

| | .14 | .14 + colour undone | .15 |
|---|---|---|---|
| Bench, batch 1 (5 songs) | 85.4 | 85.6 | 85.5 |
| Bench, batch 2 (5) | 68.2 | 74.7 | 78.8 |
| Carole King (3) | 80.9 | 78.4 | 79.6 |
| Jorge Drexler (5) | 79.6 | 80.1 | 80.2 |
| Bench, the open ones of batches 3 and 4 (2) | 88.0 | 90.4 | 90.1 |
| **The 20 open recordings** | **79.2** | **80.9** | **82.1** |
| Their roots | 84.3 | 85.0 | 85.4 |
| **The exam: the 8 closed songs** | **79.8** | **85.9** | **88.9** |
| Their roots | 83.1 | 89.1 | 89.0 |
| The owner's six, from the files | 79.5 | 78.6 | 80.2 |
| The same six through the measured speaker | 69.4 | 76.2 | 76.3 |

| Billboard, songs not seen | .14 | .15 |
|---|---|---|
| Chords, centre and both, 30 s | 83.4, 75.4, 65.5 % | 83.8, 76.3, 66.5 % |
| The same, 90 s | 84.7, 81.3, 71.1 % | 85.1, 82.1, 72.0 % |
| Chords, 890 whole songs | 82.2 % | 82.7 % |
| Chords, `corpus/` (18 recordings, not Billboard) | 84.2 % | 84.9 % |
| Parts: exact cuts, within a bar, pairs, names | 62.3, 65.9, 74.9, 66 % | 62.5, 66.3, 75.0, 65 % |
| Sevenths: right, found | 68, 57 % | 68, 58 % |
| Suspended: right, found | 55, 28 % | 57, 29 % |
| Sevenths on the 18 recordings: right, found | 73, 48 % | 82, 54 % |

- **What the correction gives by itself**, with .14's network: more than half of the gain, in the open songs and in the exam. Undoing the *measured* response of the speaker gives the same as finding it blindly.
- **What the context gives by itself.** Used alone it raises Billboard, beat by beat, from 72.7 to 76.1 %, but after decoding it loses 5 points in Drexler, 6 in Carole King and 4 in the owner's songs: the chords outside the key are pulled into it. Mixed, every weight from 0.15 to 0.5 gives the same on Billboard within 0.15 points; 0.25 is the best for the recordings.
- **Floor and limits of the colour.** From 0.1 to 2 times the noise floor, and from ±6 to −14/+6 dB, the same on real recordings; the strong limits are better for the simulated speaker (76.8 against 74.2 %).
- **The centre.** Two halves of Billboard, excerpts of 30 and 60 s (3533): main centre right 76.2 → 77.6 % (MIREX 82.5 → 83.6); natural minor 49 → 63 %, minor with V 60 → 64, major 84.2 → 83.4, Mixolydian 41 → 43. Minor songs gain and major ones lose a little. The same idea was dropped in .6 (it lost up to 2 points): what makes it work is leaving modulations alone.
- **`PES_SUSPES` −1 → −0.5.** The new network says «suspended» with a lower voice. On Billboard they tie (82.47 and 82.49 % of the triads, whole songs) and more are found; 0 loses 0.1. On invented songs with sus4 the engine finds fewer than .14 (68 against 80 % over 24 songs), so `test-setimes.js` now counts twelve songs instead of one of each kind.
- **Sevenths.** The refitted trees are better on real recordings and worse on one invented loop: in «I vi IV V7» they say the 7 in one song out of four, always right (.14, in all). That test counts eight songs now. With .14's trees and the new network, 59 % right and 40 % found on the recordings.
- **Dropped:** smoothing the colour by one semitone (much worse); a line fitted to the treble as reference; the octave trick alone; subtracting the constant background; note profiles filtered by the measured response; other slopes for the overtones (0.6–0.9); averaging the chroma with and without correction; using only the frames that sound; 128 units (same); a gain of 0.5 per note or a parasitic note in 80 % of the songs (worse).
- **The exam.** Batches 3 and 4 of the bench arrived when the version was finished: nine points more in the eight closed songs. Seen afterwards too, and never used to tune: «Someone Like You», 80 → 88 % (the verse had F♯ major for F♯ minor), «Torn», 87 → 91, «Don't Leave Me This Way», 89 → 89, and «Piano Man», 65 → 63 %: its problem is the metre (`TODO.md`).
- Tempo, metre and bar line did not change in any recording. The centre of «Violeta» is now Do major (it was Fa major, by a hair): its Fmaj7 over a C pedal is read as Do.
- **Compression of the private audio.** Opus at 32 kb/s changes up to 12 % of the chords of a song; MP3 at 11,025 Hz, under 1 % at 32 kb/s, and at 24 the means move half a point.
- `corpus/2026-12-28-3.json` and `corpus/2026-12-29.json` were analysed again from the audio, because `detall` keeps the chroma after the correction. In the older files the sound is as an earlier engine heard it. «Natural Woman» is new (`2026-12-29-2.json`): 89.7 → 93.6 %.
- New tool: `tools/entrenament/refes.sh` retrains and refits everything in order.

## .14: the parts, by ear and by hand

Chosen by the owner on 2026-12-29 among the ideas of another AI that had worked on the same task in a branch of its own (`MILLORES-MOTOR-OPENAI`). Written again here; no line is copied. Chords, sevenths, centre and tempo do not change.

- **Page:** compare two repeats by ear, move the start of a part, undo (`README.md`, «Flow of a song»).
- **A new cue for the cuts** (`tretsRepeticions`): where the bars that start here are repeated best, and whether the bar before matches too.

| | .13 | .14 |
|---|---|---|
| Cuts at the exact bar, 890 whole Billboard songs, weights fitted without the song | 59.9 % | 62.3 % |
| Cuts within a bar | 65.3 % | 65.9 % |
| Pairs of bars | 74.5 % | 74.9 % |
| 17 recordings of the owner with written parts: cuts within a bar, pairs | 60, 70 % | 62, 70 % |

- **Loops.** With equal weights the two forests gain another half point (62.9, 66.6, 75.3), but they cut the 8 bars of a repeated 4-bar loop in two halves, in invented songs and in «El pianista del gueto de Varsovia». Without the nine features that compare bars, much worse.
- **Tried and dropped:** one forest with every feature (better at each bar, average precision 0.583 against 0.542, worse after the search); taking, among the places that match almost as well, the one whose outer bar matches best (−1 point); a consensus of the best partitions (`TODO.md`).
- **From the other branch, measured with its own exam** (five folds by song, paired intervals): its weighting of the bass and its extra output for inversions gain nothing in chords; its engine is .8 plus a detector of parts that finds more cuts than this one and fewer repeats. Its exam says that the triads of .8 to .13 are a tie on Billboard (+0.1 to +0.2 points, interval across zero), while the owner's recordings rise 2.5 points: Billboard no longer tells versions apart.

## .13: only drums

Chosen by the owner after .12. The 75 s of drums that end «Abril» were read as Do♯, and the engine was sure of it. Now they carry no chord. Every other figure of .12 stays the same: no other recording of his has a stretch without chord.

- **What tells them apart** (bars annotated N inside the songs of Billboard, 956, against 88,969 with a chord; area under the curve): entropy of the mean chord posterior 0.91, bass level 0.81, treble level 0.77, how peaked the treble is 0.83. In «Abril» the drums have a pitch, so the entropy hardly rises (1.9–2.3 against 1.3); the levels, 7–8 dB down in both halves for 28 bars, are what decide.
- **Tried:** windows of 4 and 8 bars with a threshold on each cue (55–63 % right for the same breaks found); entropy against the median of the song (worse); seven cues instead of four, or trees (nothing).
- **The limit on the treble** (−5 dB) is there for rap: «The Humpty Dance» or «Just a Friend» leave the network as undecided as drums do, at full level, and would lose all their chords.
- **Muted beats.** The song is decoded again with the chroma of those beats at 0. Without that, the centre moved to Re♭ major during the drums.
- **Found on the way:** `musica` kept only the longest stretch of music. A drum break of more than 5 s in the middle, 8 dB down, would have cut the song in two and dropped one side. Now both sides stay if the gap is under 30 s.

## .12: suspended chords

Reason: the owner's songs («Darío», the F shape with G in the bass of «Germana meva») and Carole King's, which he proposed. The network gets a third output, suspended (sus4, sus2, 11, Fa/Sol, Re m7/Sol), 96 units instead of 32 and 60 passes instead of 30. For the decoder it is another way of playing the major chord of its root. Doubts, centre and sevenths are refitted with it.

| | .11 | .12 |
|---|---|---|
| Chords, 890 whole Billboard songs, networks that had not seen them | 82.3 % | 82.5 % (+0.20 ± 0.08) |
| Centre, same songs | 80.8 % | 81.1 % |
| Root of the suspended chords, same songs | 59 % | 71 % |
| Chords, `corpus/` (18 recordings) | 82.6 % | 84.2 % |
| Chords, his six songs | 76.0 % | 80.4 % |
| Chords, So Far Away / It's Too Late / Way Over Yonder, through his speaker | 72 / 84 / 69 % | 81 / 82 / 80 % |
| Suspended chords on those three: seconds said, right, existing | 0, 0, 62 | 46, 43, 62 |
| Parts: cuts, cuts within a bar, pairs, names | 60, 65, 74, 65 % | 60, 65, 74, 65 % |

- **Size matters now.** 48 units and 30 passes lose 0.1–0.2 points of triads; 64 and 45, nothing; 64 and 90, or 96 and 60, gain 0.1–0.2. With two outputs, 64 units gave the same as 32.
- **`PES_SUSPES`.** Against −1, −0.5 loses 0.1 points of triads and finds 2 more roots of 100; −2 gains 0.1 and loses 2.
- **Said or not:** the network alone, on the averaged repeats, is as good as with the degree, the neighbours and the rest of the song added (the same curve within a point). Splitting every bar in halves is worse (4 points less right); splitting only when the halves differ a lot finds 2 more of 100 at no cost.
- **sus4 or 11:** the minor seventh alone is as good as with the ninth (82 % right). Deciding once per song and root gains 1–2 points, and no chord changes its name on the way.
- **Dropped:** decision trees like those of the sevenths, without touching the network: as good on Billboard, but on his songs they missed nearly all; deciding on the final chords which ones become suspended on another root (0.8 points more in «Darío», false alarms in «Carnaval»); two or three small networks that vote (nothing over one).
- **To watch:** the tempo of «Carnaval» hangs by a thread (`TODO.md`).
- RWC was not run: it needs the owner's file.

**Correction of .11.** Its figures for the sevenths were too good. Billboard has 890 entries but 742 songs, and the two copies of a song could fall one in each half. With both on the same side (`g` in `cancons.js`), what .11 published was 73 % right and 44 % found (invented speaker 70 and 40 %), not 80 and 49 (78 and 45). Since perfect agreement does not exist (two musicians who agree on the triad write the same seventh 55 % of the time in CASD), the thresholds now ask for two thirds, and four fifths for maj7: 68 % right and 57 % found; on his songs 98 % right, and from 47 to 70 % found. The figures of the parts hardly move. The networks are not affected: 83.0 % on songs with a copy, 82.1 % without.

## .11: sevenths

Reason: the owner's six songs, where 76 % of the time the chord carries more than a triad, and his decision of 2026-12-28: say them only when sure. `setimes.js` is new. Triads, parts, bass and doubts do not change by a single beat.

Songs not seen (but see «Correction of .11»: the copies make every figure here too good), triad right. «Found» is at the point where 80 % of what it says is right; the invented speaker makes each note louder or softer at random (sd 0.3 in the logarithm for treble, 0.7 for bass, as measured on the five recordings of the bench against the disc), with some tail of the previous beat and noise.

| Cues | Found, as they are: 7, maj7, m7 | Found, invented speaker |
|---|---|---|
| Chroma of the chunk, of the run and of that chord in the song, degree, neighbours | 39, 73, 52 % | 13, 8, 25 % |
| The same, trained also with the invented speaker | 38, 68, 52 % | 10, 24, 33 % |
| + the note against the chords that own it and those that do not, + its quantiles | 45, 71, 61 % | 34, 45, 49 % |
| + sound averaged over the repeats of the part; what is published | 42, 73, 64 % | 34, 57, 51 % |

- **The whole song decides.** With the sound of the chunk alone, area under the curve 0.88, 0.96 and 0.80; with every time that the chord sounds, 0.93, 0.98 and 0.85.
- **It says little through the real speaker:** 11 % of the sevenths of the bench (13 of the 15 s that it says are right). From the disc, the first version found 9 % on «Ain't No Sunshine» and 35 % on «I Want You Back»: they are hard songs, not only a bad speaker.
- **His six songs, from the files:** 192 s said, all of them right, and 47 % found. In «Abril» the score says Am and D/F♯; the engine said La m7 and Re7, because G4 and C4 sound through the whole chord, and he has confirmed it.
- **Steadiness:** a chord held for several bars used to change its seventh halfway in 8 % of the cases; now in 2 %, with the same precision.

Dropped: a second pass that also reads the sevenths found in the rest of the song (nothing), adjusting to the proportion of sevenths of each song (nothing for 7 and m7; dominants worse), a network of 48 to 128 units instead of trees (0.01–0.03 less area), giving the invented speakers four fifths of the weight (it invents maj7 on real recordings), the raw chroma of the bass and of the run (nothing), trees of 8 leaves or fewer than 100 trees (dominants worse). Leaving doubtful chords («?») without seventh only lost right ones.

First trial, the same day, for Drexler: one chunk at a time, no context. Half of the dominants found with 70 % right; synthetic Drexler guitar, 93 % right.

## .10: whole songs and their parts

Reason: the owner's goal of 2026-12-28 (`TODO.md`, 2b). `parts.js` and `estructura.js` are new; `musica` drops the silence at both ends; up to 8 minutes instead of 2.

| | .9 | .10 |
|---|---|---|
| Seven older recordings | 84.6 % | 84.7 % |
| Five whole songs of the bench | 87.2 % | 87.7 % |
| 890 Billboard songs, whole, annotated bars | 82.0 % | 82.1 % |

RWC not run: the owner has the file.

**The five songs** (speaker 15 cm from the phone, volume 40 %, recorder app, MP3 of 128 kbps). Same annotated beats, a chord network that had not seen the song: chroma of the disc 93.4 %, his recording 91.2 %, and the same songs are the hard ones. With the engine's own beats, 87.7 %: Will You Love Me Tomorrow 98, Unchained Melody 96, Dock of the Bay 93, Ain't No Sunshine 86, I Want You Back 65. So Billboard predicts which chords the engine knows, and only recordings show tempo errors.

Two chords of McGill were wrong, and he decided them by ear: «Dock of the Bay», chorus, E:min(9) is E major; «I Want You Back», second chord of Fm – ? – Db – Ab, Ab:maj/3 is C minor (in the 14 times of the recording G is five times louder than Ab).

Parts found: «Dock» and «Will You», every cut and name right; «Unchained», right with the tempo halved; «Ain't No Sunshine», right parts, two bars early; «I Want You Back», no.

What decided the design, on Billboard:

- Two sections with the same letter have identical chords in 56 % of the pairs, and different lengths in 36 %. Verse and chorus share their chords in 13 % of the songs.
- Cut cue: with a linear model, 55 % of the cuts; with trees, 61 %.
- Transposed repeats: in the 12 % of songs that change key, pairs 67 → 78 %.
- **Averaging the repeats does not improve the chords.** Even with the annotated repeats, only +0.6 points; averaging all the sections with the same letter, −2.4. Adding up the evidence of the repeats found and decoding again: 81.9 → 81.3 % at best. `plega` already shares evidence between beats that look alike anywhere in the song.
- Forcing every repeat to be identical costs a point on his recordings; the vote with the right to disagree, nothing.

## Recorder of the page, 2026-12-28 (engine .9, unchanged)

Reason: with the same song and the same Bluetooth speaker, the page gave 75.5 % of the chords and a recorder app 88.3 %. Compared through `detall`, one pair of recordings:

- The page lost about 20 ms every 3–4 s from second 30 on, 0.3 s in all; the app lost nothing. It fits Chrome's code: the recorder was a Web Audio graph with a silent output, and after 30 s of silence the output becomes a software clock. Simulated on Billboard, a loss like that costs no chords, but it shifts the grid against the video. Not reproduced on a computer.
- The page's sound had another colour, fixed during the whole song: pitch classes from −5 to +4.5 dB against the app's. That explains about two thirds of the errors on F#. It was not call mode: his Bluetooth speaker has no microphone (`so.microfons` in the next recording).

What changed: `README.md`, «Microphone». On a computer, with the audio output stalled 150 ms every 60 blocks, similarity with the original sound (correlation): old recorder 0.61–0.73, new one 0.98–0.99.

First recording on his phone (`corpus/2026-12-28-2.json`): same video and speaker, 2 minutes, 3 ms missing. Same 30 bars of the three recordings, .9:

| | Chords | F# or D# heard in the second half of the bar |
|---|---|---|
| Page, old recorder | 75.1 % | 2 of 14 |
| Recorder app | 90.0 % | 10 of 14 |
| Page, new recorder | 90.9 % | 9 of 14 |

One recording of each kind: how much is owed to the recorder and how much to where the phone was is not known. Its colour differs from the app's as much as the old one did (1–2 dB per pitch class), but in other notes.

The three recordings together showed that the answer of that song had D# in the wrong bar: it is in bar 25, not 27 (G natural, its third, is 14–20 % of the treble chroma there and 2–8 % in 27). Corrected in `corpus/2026-12-28.json`: 88.3 % of the app becomes 90.0 %.

## Several songs in one file, 2026-12-29 (engine .16, unchanged)

He loaded a file of 22 minutes with five songs in a row, thinking of the first one, in F. The page took the first 8 minutes as one song, without a word: it asked whether the centre was A or D, which are those of the second and the third, and played a stretch of each. He took it for a mix-up of recordings, and rightly so. Now the page asks which song (`README.md`, «Several songs in one recording»).

- His three files with several songs (10 in all): the 7 changes found, at less than 1 s. The 41 recordings of one song each: none cut in two, except one that does hold another piece after 4 s of silence. The gaps between his songs last 2 to 12 s and fall 45 dB; the longest stop inside a song, 1.9 s.
- With room noise added to the file of five: all found with the noise 24 dB below the music, none with 21.
- The notes and the colour of the two sides: logistic regression on the 34 songs of the kit, two halves of the same song against the end of one and the start of another. Alone, without asking for a silence, it would be right in 91 % of the changes and wrong in 8 % of the places inside a song, so it is not enough to cut where there is no silence.

## The new screen, 2026-12-29 (engine .16, unchanged)

The page set like a score, built that same morning, showed everything at once: facts, map, parts, doubts, colours, player, undo. He called it «frustrating, overwhelming», and the cursor left the screen when the song went on to a part far from the last one. He asked for the song and its doubts to come out little by little. A working prototype with one of his songs came first, and he approved it.

- **The mix is gone.** Before, song, chords and click were mixed into a WAV for each combination of switches, and again after each change. Now they are played live, and what sounds is always what is on screen. Checked with a loop and a changed chord: the chords start 0.0 ms away from their beat.
- **An answer reaches every repeat that said the same** (`llocs`), not the whole part as before (`propaga`): a repeat that differed used to be overwritten.
- Also gone: the map, the switch «Per parts | Sencera», the names of the parts and the sheet to rename them, the striped frame of the doubts, the box of the centre, the fact line and the button «Repassa la proposta».
- Weight, in Chrome with the processor slowed down 6 times: a song of 8 minutes (192 bars) takes 22 % of the main thread while it plays; opening a card, 0.3 s; changing a chord, 0.6 s (0.8 s before repainting only the lines that change).

## Short chords, 2026-12-29 (tried on .16, nothing shipped)

883 excerpts of Billboard of 60 s, annotated beats, half of the songs decoded with the network trained on the other half; ± is the standard error of the difference, song by song. Published: 83.72 %.

| Length of the chord | Right | Share of the time | In his open recordings |
|---|---|---|---|
| 1 beat | 51.1 % | 2 % | 5 % |
| 2 beats | 79.2 % | 16 % | 15 % |
| 3 beats | 84.1 % | | |
| 4 beats | 87.2 % | | |
| 5 or more | 85.1 % | | |

- **Ceilings**, giving the decoder part of the answer: how often the song changes at each place of the bar, +1.39 points; the exact beats of the changes, +3.52; which chords the song uses, +3.74; chords and rhythm, +4.92.
- **A second pass that learns from the first one.** The rhythm of the song: +0.21 ± 0.07 on chords. Its chords or its pairs of chords: ±0, and the centre loses 1.5 to 2.9 points, because what the first pass got wrong becomes the rule.
- **Beats that look alike** (`plega`): without it, −0.42; every other way of sharing evidence between places that look alike, −0.65 or worse.

## .9 (2428c29)

Reason: «The Lazy Song» (`corpus/2026-12-28.json`), one song and one external speaker, recorded twice. In the page's recording the beats were half a beat early, because the off-beat strumming is louder than the beat, and every F# was split.

| | page's recording | recorder app |
|---|---|---|
| .8 in the page, as he got it | 60.3 % | not run |
| .8 repeated here | 65.8 % | 91.7 % |
| .9 | 75.5 % | 91.7 % |

- `analisi.js`, `triaGraella`: onset weight 8 → 12. It only matters below 95 bpm. RWC: development and test figures identical; the right half is chosen in 15 of 15 slow development songs with any weight from 8 to 16, and in fewer below 8.
- Site: title and artist are filled from the YouTube link.

## .8 (commit fcf1506)

Reason: «Hello» through an external speaker. Tempo and chords right, but bars half a bar late, so the engine did not see that every phrase starts on Fa m.

- `descodifica.js`: when starting the bar half a bar later scores less than 10 below the winner, `comencaPer` is also evaluated on that phase. It only affects the question about the centre, never the proposal.
- Site: button «mig compàs després».
- Cost on Billboard: about 0.5 points more questions, no centres gained there.

## .7 (273e5d5)

Reason: «Hello» through the phone's own speaker at full volume: tempo 103 for 79, and the JSON had no data to find out why.

- `analisi.js`, `triaTempo`: onset weight 12 → 8; minimum onset support of a candidate 60 % → 40 % of the best. **No measured effect**: same result on 620 synthetic recordings and on the three recordings above. Kept because it gives harmony more say: in this song it preferred the right tempo by 2.5–6 points and was not heard.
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

## Tried and dropped

What concerns training is in `tools/entrenament/README.md`.

**With 100 RWC songs, on .8** (development 79.0 %, test 81.1 %), against wrong chords over a foreign bass:

- Pedal detector (same strongest bass note in 70 % of +-10 beats while the treble changes: treble only). Development 79.0 -> 80.0 %, test 81.1 -> 81.1 %, identical in every figure (not explained: check that it fires there), Rocket Man 91 -> 87.8 %.
- Network trained with inverted basses in 15 % of the samples: development 79.7 %, Billboard centre -0.9. With the detector, 80.1 %. Not run on the test songs.
- Fixed weight of the bass (0.3 to 0.8): no gain.

By song, the ten first RWC songs gained little from .1 to .8 (80.1 → 81.0 % of the chords): the progress on the owner's songs is mostly tempo.

**For «Hello» through the phone's own speaker** (.6: tempo 103 for 79, chords 66 %; with the right grid 75 %, but only 12 of 30 beats of Fa m, because the bass is missing and a foreign La fills it from the moment the voice enters):

- Training the chord network with false bass notes and very uneven gains, to imitate the speaker: six variants, ±0.3 points everywhere, Fa m no better.
- The share of doubts as a detector of a wrong tempo: it does not tell right from wrong grids.
- Always offering the relative key when the centre is doubtful: +1 point at 30 s, nothing at 60 s.

**Against the colour of the recording:** 12 gains per song, estimated from a first pass, and a second pass with them. On Billboard songs with a random fixed gain of 3 dB per pitch class (cost: 2.2 points of chords, 4.8 of centre) it recovers about half; on the page's recording of «The Lazy Song», nothing.

**Others:** leaning towards minor (+10 points in minor, −3 in major; the owner chose to be asked); neighbouring chords and degree as features for the bass (+2 points, not worth it).

## Simulations

Realistic synthetic pop through a decent speaker and a phone microphone: chords 91 %; through a phone's own speaker, 80 %. «Elefants» through a simulated small speaker: 89 → 83 %. Clipping costs nothing until the peaks are cut 3 dB above the average level (78 %); 73 % at worst.
