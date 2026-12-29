# Harmonia

Estimates tonal centre, beat-level scale degrees, harmonic rhythm and recurring sections from a recording. Short excerpts work for harmony. A local file can cover up to 360 s for song form. Static HTML + CSS + JavaScript, no build, no server, no libraries. Audio never leaves the device. Published at <https://harmonia.step-quiz.net>.

> Written for an AI assistant that starts cold. Order: `CLAUDE.md` (rules) → this file (map, engine, formats) → `TODO.md` (closed decisions, next steps). Everything the user sees is in Catalan.

## Modes

| Address | Mode | State |
|---|---|---|
| (none) | Quiz with the songs of the bank | Not built. The page says so and links to `?solution=1` |
| `?solution=1` | The site proposes the harmony of a recording and the user corrects it. Saved in that browser only | Built |
| `?learn=1` | Same proposal; the owner confirms, corrects or refines it, and copies a JSON with every song. `js/learn.js` is not even requested in the other modes | Built |
| `?secondvoice=1` | Orientation, combinable with the others: second voices for amateur singers. The default orientation is amateur pianists | Not built |

`<html data-mode="learn|solution">` fixes the mode without a query string; `data-sense="youtube baixa"` hides what the host cannot run. Both existed for a private test copy published as an artifact; it stopped at version .5 (2026-12-27) and is not updated any more: the site is the only copy.

## Map

```
index.html            Shell; js/app.js draws everything inside <main>
style.css             Base styles. Neutral on purpose: colour only means harmony
js/app.js             Mode routing, landing page, ?solution=1
js/learn.js           ?learn=1
js/editor.js          Shared by both: the whole proposal at once (centre, bars, chords) and its review
js/taller.js          Its parts: audio sources, worker calls, player, sheet to correct a bar, one-by-one doubts, bar adjustments
js/forma/             Form analysis and compact view shared by the two editors
  detector.js           Chroma features, boosted trees, boundary selection and repeat alignment
  model.js              GENERATED form classifier, loaded asynchronously in the editors only
  patrons.js            Full phrases, reusable sheets and lossless changed bars
  contrast.js           Matched beat spans, per-comparison decisions and gated listening cues
  estat.js              Grid identity, machine partitions, local edits, labels and cursor mapping
  vista.js, mapa.css    Part selection, playback, review, grouping and original grid switch
js/graella.js         The chord chart: 4 bars per row, cursor, differences
js/colors.js          Degree colours: default palette, editable legend, on/off
js/so.js              Microphone, file decoding, WAV, chord and click synthesis, mix
js/youtube.js         IFrame player and URL parsing
js/magatzem.js        localStorage lists and IndexedDB recordings
js/worker.js          Runs the engine off the main thread; if the browser refuses it, taller.js runs it in the page
js/motor/             The engine. No browser APIs: the same files run in Node
  senyal.js             resampling, FFT, log spectrum, tuning, whitening, NNLS, chroma
  ritme.js              onset curve, tempo, beat tracking
  descodifica.js        joint Viterbi over (centre, chord); PER_DEFECTE holds every parameter
  taules.js             GENERATED weights and degree tables (tools/entrenament/entrena.py)
  analisi.js            whole pipeline, scoring, duration curve, chroma packing, VERSIO
  graus.js              note, chord and degree names, nuances and bass; parser of what the user types
  json.js               learn JSON: write and read
corpus/               learn JSON files sent by the owner (chroma and answers, never audio)
tools/avalua-corpus.js  Replay with exact grid overlap, reference provenance and historical curves
tools/copia-prova.js  Built the private test copy (artifact). Not in use since 2026-12-27.6
tools/entrenament/    Training and evaluation with the McGill Billboard
tools/mapa/           Form export and grouped validation (offline dependencies in its README)
tests/                node tests/run-all.js
```

## Flow of a song

The owner's rule: **the site proposes everything first; he confirms, corrects or refines. He never starts from an empty chart.**

1. Audio arrives (file, microphone or video) → analysis → `editor.js` draws the chart, with three facts on top that can be tapped: bars, centre, number of doubts. Under them, advice to record again when the microphone clipped (`senyal.saturat` ≥ 8 % of the samples) or when more than 35 % of the beats are doubtful.
2. «Repassa la proposta» asks only what is still open, one sheet each, bars first, because the centre and the chords depend on them: centre (plays 8 s that end on a tonic chord, then the chord alone; another centre asks the same question again; when the engine doubts, `fullTriaCentre` asks «Do major o La menor?» instead of proposing one, and the fact on top shows the question too), bars (plays the click; if they are wrong, the user taps the first beat of a few bars with a finger, or picks another tempo), doubts one by one with the engine's alternatives. Doubts that sound alike (correlation of their chroma > 0.8, same chord, same length and same strongest bass note) are asked once.
3. Any bar can be tapped: beats, chord, nuance (7, maj7, sus4, 11, add9; «Si♭/Do» is read as Do11), bass (3rd or 5th), free text («V7/ii», «Fa♯ m7»), change of centre from there on. A new chord gets its bass proposed again (`T.baix`), so re-picking a chord for the whole bar does not lose an inversion.
4. Other bars or tempo: the engine runs again with `op` (options of `analitza`: `ppm`, `meitat`, `compassos`, `fase`, or `uns`, the tapped instants). Moving the bar line after corrections only moves it; changing metre or tempo after corrections warns first.
5. Learn mode only: the song is saved as a draft at once, with its audio. «Confirma-ho i desa» scores the engine against the answer and queues the duration curve, which runs on a worker of its own and resumes by itself if the page was closed (`mesura` in `learn.js`). Only confirmed songs go into the JSON. A song saved as it came out is «sense repassar» (`E.repassada`): no duration curve, no accuracy on show, and a later «Torna a analitzar-les totes» replaces the untouched proposal unless the user edited the form. Preserve the original chart when reviewed form boundaries depend on it.

`primer` keeps metre, tempo and centre of the first proposal, and `revisio` what he did with it: without them, a song whose bars he had to fix would look like a success.

## Form and playback (007, engine 2026-12-29.2)

Both editors default to the song map from three complete bars. «Tots els compassos» opens the original editor. Select an occurrence in «Mapa de parts» to review its role or change its boundaries. A pattern may serve several roles. An ≠ marks a pending difference. A prime marks a confirmed variant. A question mark on a section means its name is pending. A question mark on a chord retains the original harmonic uncertainty semantics.

- Display four bars per line, including on phones. A repeated phrase shares a single sheet. Internal repetitions remain fully spelled out. Choosing an occurrence redraws its exact chords, bar numbers and uncertainties in the sheet.
- Use A/B to hear only the affected beats from each recording. «Revisa els acords» opens either original bar with those beats selected. «Confirma la variant» records a comparison decision only. Matching chords alone cannot confirm a role. No changes are copied to another occurrence by the map.
- File decoding offers a choice above the original limits (90 s solution, 120 s learn). The long path analyses up to 360 s. `retallat` flags a truncated file. Microphone and video capture limits are unchanged. Long imports still require browser memory to decode the input.
- «Ajusta les parts» supports split, join, shared boundary shift, separate sheet and switching between initial and repeat-aligned cuts. Undo is session-local. A changed span loses its old role. A changed bar grid invalidates the partition. No form action confirms the harmony.
- The player uses the selected recording interval and mix. It supports a section, a bar, beat pairs in 4/4 and individual beats in 3/4. The player reports the actual bar and beat while highlighting the corresponding displayed cell. On reopening a saved solution only synthesized chords are available.
- [Implementation, evaluation and replay](tools/mapa/README.md) document the grouped benchmark, its limitations and the independent review fields. The chord decoder and its weights are unchanged from 2026-12-27.8.

## Engine

1. Mono, 11,025 Hz. STFT 4096/1024 (372 ms, hop 93 ms). 3 bands per semitone, MIDI 21–104. Global tuning from the phase of the 3-band pattern.
2. Each band minus the local mean (±6 semitones), over the local deviation plus a noise floor. NNLS per frame against 84 notes with 20 partials (0.7^h). Two 12-bin chromas: treble and bass. Same scheme as Mauch & Dixon's NNLS chroma (ISMIR 2010), written from scratch.
3. Beats: 36-band flux and autocorrelation give up to five tempos (`ritme.prepara`); Ellis-style dynamic programming tracks each of them (`pulsacions`). Below 95 bpm it tracks the subdivision and keeps every other beat, because at slow tempos the tracker slips to the off-beat (`graelles`; onsets choose the half). Chroma averaged per beat.
   **Choice of tempo** (`triaTempo`): a syncopated piano makes 4/3 of the tempo look as good as the tempo. Harmony votes between families that are not octaves of each other (`encaix`: with the right grid chords change on the downbeat and no beat holds two chords); inside a family (68 or 137) only onsets decide, and the user has «la meitat» and «el doble». On 480 synthetic recordings, unrelated tempos went from 19 to 3. Since .7 onsets weigh 8 and not 12, and a candidate needs 40 % of the best onset support and not 60 %: no change on 620 synthetic recordings, and more room for harmony, which in «Hello» preferred the right tempo by 2.5–6 points and was not heard.
4. Emission: a small network over the square-rooted, L2-normalised chroma (24 inputs, 32 ReLU units, 2 outputs: major and minor), applied from each of the 12 roots; softmax over the 24 triads. The linear model it replaced could not say «if the bass is clear, do not trust the sung note» and wrote I wherever the voice sang the 3rd of the key. Run again without bass and blended when the bass cannot be trusted (`fiabilitatGreus`, small speakers).
5. Beats that look alike during ±4 beats share evidence (`plega`): pop repeats its loop, the voice does not.
6. Viterbi over 24 centres × 24 triads. Score = chord evidence + `kappa`·centre evidence + degree prior and transitions inside the centre + chance of a change at that position of the bar + fixed cost of modulating. Run once per hypothesis of metre (3 or 4) and phase: the best path decides where the bar starts.
7. Extra cues for major against relative minor: the first chord (`pesInici`; hence "start recording at the start of a verse or a chorus") and the leading tone (`sensible`, a reward for V→i in minor).
8. Forward–backward on the winning hypothesis gives the alternatives of each beat. The confidence of a chunk (same chord inside a bar) is 1 − P(error), a logistic regression on ten features (`dubta`): that posterior, the margin of the raw sound evidence, how the strongest bass note fits the chord, position, length. Originally calibrated on the alternating half (overlap caveat below), below 0.6 it is a doubt («?»). It marks 13 % of the chunks and catches 39 % of the errors; the posterior alone, marking as many, catches 33 %, because it is sure of itself exactly where grammar overrules sound.
9. **Probability of the centre** (`dubtaCentre`): conditional logit over the 24 centres (`PES_CENTRE`: four figures of the Viterbi, two of mode, share of time of each degree), originally fitted on the alternating half (`tools/entrenament/centre.js`). It never changes the proposal: it says when to ask, and between which ones (`dubteCentre` in the result; `motor.pregunta` in the JSON). It asks when P < 0.65, or when the centre is major and the 4-bar groups start on vi (and none on I) or on V (and V hardly ever goes to I): those are La m–Fa–Do–Sol and Sol–Fa–Do. If starting the bar half a bar later scores almost the same (less than 10 apart), the groups are also read from there (.8): on Billboard it asks 0.5 points more often and never helps, but two chords per bar, as in «Hello», need it. The Viterbi posterior was no use for this: 0.95 meant 7 right out of 10.
10. Bass of each chord inside a bar: root, 3rd or 5th, a 3-class logistic regression on the same chroma (`proposaBaix`). On unseen Billboard songs it finds 56 % of the inversions and 74 % of its proposals are right. Neighbouring chords and the degree were tried as features: +2 points, not worth it.

Codes: chord 0–11 major, 12–23 minor, 24–35 diminished (typed by the user only), −1 none; centre 0–11 major, 12–23 minor; root = code % 12, Do = 0; bass 0 (root), 3, 5 or 7. The engine only hears triads: sevenths and other nuances are the user's. Minor degrees carry no flats: i, III, iv, v/V, VI, VII. `V/x` is printed only when the chord does resolve a fifth down.

## Measured accuracy

**Grouped decoder baseline, evaluation pack 002, engine 2026-12-27.8.** See [reproduction instructions and estimands](tools/entrenament/VALIDATION.md). Five folds with disjoint fit, calibration and test groups. Chordino chroma and annotated beats bypass microphone, frontend and automatic beat tracking. We refit temporary weights for each split. No deployed weights or engine code changed.

| Duration | Triad | Tonic | Triad + tonic | Triad + tonic + inferred mode |
|---|---:|---:|---:|---:|
| 30 s | 82.1% | 77.0% | 65.7% (732 groups) | 64.1% (730 groups) |
| 60 s | 83.2% | 79.4% | 68.5% (734 groups) | 67.3% (732 groups) |

**Historical results below.** The original alternating split used 445 test IDs. Of these, 82 match a training title and artist and have identical Chordino data. The old table remains for provenance. A fresh run at 30 s gives 83.1 / 75.8 / 65.4 on 441 usable excerpts. At 60 s it reproduces the table on 442. “Centre” here means tonic only.

| Seconds | Chords | Centre | Both |
|---|---|---|---|
| 10 | 80.1 % | 65.5 % | 54.9 % |
| 15 | 81.3 % | 70.0 % | 60.0 % |
| 20 | 82.3 % | 74.9 % | 63.7 % |
| 30 | 83.1 % | 76.1 % | 65.6 % |
| 45 | 83.7 % | 78.7 % | 68.2 % |
| 60 | 84.4 % | 80.8 % | 70.5 % |
| 90 | 84.4 % | 81.2 % | 70.7 % |

With automatic beats (another tracker's) chords drop by about 3 points. On realistic synthetic pop played through a decent speaker and a phone microphone: chords 91 %; through a phone's own speaker: 80 %. On «Elefants» played through a simulated small speaker: 89 → 83 %; clipping costs nothing until the peaks are cut 3 dB above the average level (78 %), 73 % at worst. Real recordings: three. The first two, checked bar by bar against published charts and the notes of the recording. «Elefants» (Oques Grasses, 92 s): chords 85 % with version .3, 88 % with .4. «Rocket Man» (Elton John, 115 s through a phone): 88 % and a wrong tempo (92) with .4; 91 % at 137 and 94 % at 68 with .5. Centre right in both. «Hello» (Adele, 101 s, YouTube through the phone's own speaker at full volume, .6): tempo 102.9 for 79, La♭ major with P = 0.9 for Fa minor, chords 66 %; with the right grid, 75 %, but only 12 of 30 beats of Fa m (the same song through an external speaker, recorded with another app: tempo 79, chords 95 %, bars half a bar late, centre La♭ major with P = 0.7; .8 asks «La♭ major o Fa menor?»): the bass is missing and a foreign La fills it from the moment the voice enters. Version .3 did not mark its worst mistakes as doubtful, so nobody questioned them: that is why the doubts were rebuilt.

The centre has a ceiling: loops such as La m–Fa–Do–Sol are heard as major or as minor by different people, and the chords alone do not settle it.

**Where the centre fails.** Same songs, two excerpts of 60 s each; centre = tonic and mode of the excerpt. Last column: if the user always picks well between the centres offered.

| Kind of song | Excerpts | Right | Asks in | Right after asking |
|---|---|---|---|---|
| Major | 704 | 85.9 % | 17.8 % | 89.3 % |
| Natural minor (V major < 5 % of the time) | 85 | 51.8 % | 34.1 % | 72.9 % |
| Minor with V major | 47 | 63.8 % | 31.9 % | 83.0 % |
| Mixolydian (♭VII ≥ 10 %, V < 12 %) | 48 | 52.1 % | 43.8 % | 64.6 % |
| All | 884 | 79.6 % | 21.5 % | 86.1 % |

Natural minor is taken for its relative major, and Mixolydian for the major key a 4th up. The owner chose (2026-12-27) to be asked rather than to lean towards minor, which gave +10 points in minor and −3 in major.

**Against other methods**, whole songs, MIREX weighted score (exact 1, fifth 0.5, relative 0.3, parallel 0.2): this engine 87.0; Krumhansl–Kessler profiles with Pearson correlation on the same chroma 81.8 at best (4–6 points below at every length, and worth nothing as an extra feature); Korzeniowski and Widmer's CNN (ISMIR 2018) reports 85.1 on its own Billboard split, from audio, so the last figure is only a reference.

## Data formats

Piece (in memory and in `localStorage`): `{ temps: [L+1 s], acord: [L], centre: [L], matis: [L strings], baix: [L], seguretat: [L], compas: 3|4, fase }`; `matis` and `baix` are missing in pieces saved before 2026-12-27.2 (`H.editor.completa` adds them); `fase` is the position in the bar of beat 0. Learn JSON: header of `js/motor/json.js`. The result of the engine also carries `ppm` and `meitat` (to rebuild the same grid) and `tempos` (the other candidates). Chroma: 12 characters per beat, 3 bits per value (`empaqueta`); decoding from it gives the same accuracy. `detall` (learn JSON, since .7; `detalla`, `desdetalla` in `analisi.js`) is the chroma of every frame plus the onset curve, 240 characters per second: `analitza(desdetalla(d))` repeats the whole analysis, tempo included, without the audio, which cannot be rebuilt from it.

The two local lists and `harmonia-learn/1` accept optional song-level `forma` and `retallat`. The current partition is `forma.ordre`. Optional `forma.variants` stores signatures of user-accepted differences on this grid. Only a row's `nom` records a human role. Preserve `rol` as a prediction and keep form review out of harmonic scoring. Legacy entries without chroma can still be split and labelled manually.

| Browser key | Contents |
|---|---|
| `harmonia_solucions` | pieces of `?solution=1`, no audio, 60 at most |
| `harmonia_learn` | songs of `?learn=1`, no audio; `estat` is `esborrany` or `confirmada` |
| `harmonia_colors` | `{ actius, c: { degree: hex } }` |
| IndexedDB `harmonia` / `gravacions` | audio of the learn songs (16-bit, 22,050 Hz), so that a new engine can be tried on the same recordings |

Safari deletes all of it after seven days without a visit: the JSON must be copied often.

## YouTube

A page cannot read the sound of an embedded video. The site plays it and listens through the microphone, and stores the second where the excerpt starts. YouTube's rules: the player must be visible, at least 200 × 200 px, with nothing on top; no downloading or separating audio; the `Referer` header must be sent (hence the `referrer` meta).

## Sources

McGill Billboard: J. A. Burgoyne, J. Wild, I. Fujinaga, «An Expert Ground Truth Set for Audio Chord Recognition and Music Analysis», ISMIR 2011 (CC0). Its authors ask to be cited: keep the credit in the footer. Joint key and chord model: Pauwels and Martens; Mauch and Dixon (2010). Beat tracking: Ellis (2007).
