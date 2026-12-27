# corpus — songs solved by the owner

Each file is a JSON copied from `?learn=1` (format `harmonia-learn/1`, header of `js/motor/json.js`): his answer, what the engine said, the chroma it heard, and accuracy against duration. No audio.

A song may carry `contrast`: his answer was checked against published charts and the bass of the recording. `real` is then the checked answer, `contrast.compassos` the bars that changed, `contrast.dubtosos` the bars that stay uncertain, and `contrast.primeraResposta` his original answer (null: the answer comes from the chart and the audio, and he has not reviewed it yet).

When he sends one:

1. Save it as `corpus/AAAA-MM-DD.json` (UTF-8, as received). A song present in several files counts once, with the latest.
2. `node tools/avalua-corpus.js --detall`. It repeats the whole analysis from `detall` (JSON copied since .7), or re-decodes the stored chroma on the old beat grid if there is none: «old → new» accuracy per song, every degree the engine got wrong (`V≠iii`), and the duration curve.
3. Look at `revisio` first: «acceptat» means that he saved it without checking, so that answer is weak evidence; «canviat» in `compassos` means that the bars of `motor.primer` were wrong. `motor.pregunta` lists the centres that the engine offered besides its own, or null if it was sure. Read his `notes`. Sort the errors before touching anything: wrong bars or tempo (`ritme.js`), relative major/minor or fifth (`kappa`, `pesInici`, `sensible`, degree tables), third of the chord or root (chord weights), missed short chords (`canvi4`).
4. Change one thing, re-run, keep it only if the average goes up and `node tests/run-all.js` passes. Few songs: prefer parameters with a musical reading over refitting weights, and check that the Billboard figures do not drop (`tools/entrenament/README.md`).
5. Report before and after, per song. If `senyal.js` changed (or `ritme.js`, for songs without `detall`), the stored data is no longer what the engine hears: ask him to press «Torna a analitzar-les totes» and to copy a new JSON.
