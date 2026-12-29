# Harmonia: engine history

History, for whoever is about to change the engine: figures of every version, what each one changed and why, and what was tried and dropped. How the engine works now: `README.md`. What is open: `TODO.md`. `VERSIO` in `js/motor/analisi.js` names the version (.1 to .8: 2026-12-27; .9 and .10: 2026-12-28; .11 to .14: 2026-12-29). Site changes only where they shipped with an engine version.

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
| .12 to .14 | 1 point more* | same* | 1 point more* | same* |

*Checked on the stored analysis (`detall` or beat chroma) of the corpus, not again on the audio.

Bold: wrong tempo (4/3 of the real one). 137 for «Rocket Man» is twice the 68 of the chart: right family, wrong octave. The centre of «Elefants» (Re♭ major) and «Rocket Man» (Si♭ major) is right in all versions. «Hello» is in Fa minor.

Three songs are few, and .4 to .8 were developed while looking at them. The Billboard figures below are the independent check.

## Held-out Billboard songs

445 real songs not used for training, one random excerpt each, annotated beats (so tempo errors do not show here). Chords / centre (tonic only) / both.

| Seconds | .1 and .3 | .4 to .11 | .12 to .14 |
|---|---|---|---|
| 10 | 79.4 / 63.2 / 53.2 | 80.1 / 65.5 / 54.9 | 80.8 / 65.9 / 56.0 |
| 30 | 82.1 / 74.1 / 63.4 | 83.1 / 76.1 / 65.6 | 83.4 / 75.4 / 65.5 |
| 60 | 83.9 / 77.6 / 67.6 | 84.4 / 80.8 / 70.5 | 84.8 / 80.2 / 70.3 |
| 90 | 83.8 / 78.7 / 68.3 | 84.4 / 81.2 / 70.7 | 84.7 / 81.3 / 71.1 |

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
