# corpus — songs solved by the owner

Each file is a JSON copied from `?learn=1` (format `harmonia-learn/1`, header of `js/motor/json.js`): his answer, what the engine said and the chroma it heard. No audio. `corba`, only in the old ones, is accuracy against length as measured by the phone.

A song may carry `contrast`: his answer was checked against published charts and the bass of the recording. `real` is then the checked answer, `contrast.compassos` the bars that changed, `contrast.dubtosos` the bars that stay uncertain, and `contrast.primeraResposta` his original answer (null: the answer comes from the chart and the audio, and he has not reviewed it yet).

`2026-12-28-3.json` was not made by the page: the first five songs of the bench (`TODO.md`), recorded whole with an app, with the chords and parts of McGill Billboard (CC0) fitted to each recording; `contrast` says how, and which chords he decided by ear.

`2026-12-29-2.json`: «Natural Woman», recorded with an app through his speaker and corrected by him on the page, starting from the proposal of .14; four kinds of places were decided by ear later (`contrast`). A high score there says less than in a song with a published answer.

`2026-12-29.json` was not made by the page either: six songs that he wrote, analysed from his MP3 files, with his scores as the answer (`TODO.md`, «Recordings»). «—» marks what the score does not cover. Suspended chords go with their root, and the nuance says what they are.

**Sound.** `detall` and `croma` keep what the engine heard after `senyal.js`. The three files of 2026-12-28-3, 2026-12-29 and 2026-12-29-2 were analysed again from the audio with .15, which undoes the colour of the recording; the rest are as an older engine heard them, and there is no audio here to repeat them. His recordings are in a private kit (`TODO.md`, «Start here»): with it, whole versions are compared on the sound itself.

When he sends one:

1. Save it as `corpus/AAAA-MM-DD.json` (UTF-8), only with the songs that are not in the corpus yet: his JSON carries every song each time, the latest file wins, and it would replace the checked answers.
2. `node tools/avalua-corpus.js --detall`. It repeats the whole analysis from `detall` (JSON copied since .7), or re-decodes the stored chroma on the old beat grid if there is none: «old → new» accuracy per song, and every degree the engine got wrong (`V≠iii`). With `--durades`, accuracy against length, cutting `detall` into pieces of 10 to 90 s (half a minute of computing). With `--parts`, the parts found against `real.parts`. Sevenths are only counted in songs whose answer has some.
3. Look at `revisio` first: «acceptat» means that he saved it without checking, so that answer is weak evidence; «canviat» in `compassos` means that the bars of `motor.primer` were wrong. `motor.pregunta` lists the centres that the engine offered besides its own, or null if it was sure. Read his `notes`. Sort the errors before touching anything: wrong bars or tempo (`ritme.js`), relative major/minor or fifth (`kappa`, `pesInici`, `sensible`, degree tables), third of the chord or root (chord weights), missed short chords (`canvi4`).
4. Change one thing, re-run, keep it only if the average goes up and `node tests/run-all.js` passes. Few songs: prefer parameters with a musical reading over refitting weights, and check that the Billboard figures do not drop (`tools/entrenament/README.md`).
5. Report before and after, per song. If `senyal.js` changed (or `ritme.js`, for songs without `detall`), the stored data is no longer what the engine hears: ask him to press «Torna a analitzar-les totes» and to copy a new JSON.

## RWC Popular: 100 songs for tests, not in the repository

Audio: `RWC-P.zip`, zenodo.org/records/18656623. Annotations: `git clone --depth 1 https://github.com/rwc-music/rwc-annotations` (the owner approved the read-only clone). CC BY-NC 4.0. **Never commit** the audio, the annotations or anything computed from them song by song. If RWC data is ever going to train shipped weights, tell the owner first (credit, non-commercial).

- The owner has `rwc100.json.gz`: `{ "RWC_P001": detall, … }`, first 120 s, made with `A.detalla(A.prepara(x, 22050))`. Ask him to attach it. If it is ever lost: decode the first 120 s of each `RWC_P*.wav` with ffmpeg, mono, 22,050 Hz, and store `detalla(prepara(x))`. The whole analysis: `A.analitza(A.desdetalla(d))`, `A = require('./js/motor/analisi.js')`.
- In `01_annotations_preprocessed/`: `chords/RWC-P/RWC_P###.csv` (`t_start;t_end;chord`, labels like `F:maj/3`, `N`), `beats/RWC-P/` (`t;beat`), `MIDI_aligned/RWC-P/*.mid`. The only key is the MIDI event `FF 59 02 sf mi` (`sf` signed sharps, `mi` 1 = minor); `(0,0)` is often a default: use it only if the chords agree.
- `node tools/avalua-rwc.js rwc100.json.gz /tmp/rwc-annotations --amb /tmp/old-version` does it all: two minutes per version. Scoring: `maj`, `7`, `9`, `11`, `13`, `6` → major; `min*` → minor; the rest is ignored; drop the bass after `/`. Compare every 50 ms.
- Even songs = development. Odd songs = test (`--examen`): 009, 011, 033, 055, 061, 091 and 097 were seen before, so the test has 43. It was run for the pedal detector, .9, and .16 to .19, and four early prototypes of .16 were seen on it. Never tune on them. 034 has bars of 5 and 6 beats: ignore its tempo.
- Expected: 85.0 % and 84.2 % of the chords with .19 (.18: 84.7 and 84.0; .17: 83.3 and 83.3; .16: 81.0 and 82.2; .15: 79.5 and 81.2; .9: 79.0 and 81.1), and the beats in place in 48 of 49 and 40 of 43 songs.
