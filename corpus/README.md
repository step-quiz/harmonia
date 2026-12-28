# corpus — songs solved by the owner

Each file is a JSON copied from `?learn=1` (format `harmonia-learn/1`, header of `js/motor/json.js`): his answer, what the engine said, the chroma it heard, and accuracy against duration. No audio.

A song may carry `contrast`: his answer was checked against published charts and the bass of the recording. `real` is then the checked answer, `contrast.compassos` the bars that changed, `contrast.dubtosos` the bars that stay uncertain, and `contrast.primeraResposta` his original answer (null: the answer comes from the chart and the audio, and he has not reviewed it yet).

When he sends one:

1. Save it as `corpus/AAAA-MM-DD.json` (UTF-8, as received). For each recording ID the newest export wins. Distinct IDs with the same nonempty title and artist are averaged within a song for each reference stratum.
2. `node tools/avalua-corpus.js --detall` prints timestamped disagreements with the recomputed prediction, including changes of centre and bass. Add `--json` for denominators and the full comparison. With `detall` the pipeline restarts at frame chroma and onsets, including tempo search. Without it only the saved beat grid, meter and quantized beat chroma are available. See [evaluation](../tools/entrenament/VALIDATION.md) for the strict review flag, separate chart contrasts, historical 50 ms control and cached duration curves.
3. Look at `revisio` first: «acceptat» means that he saved it without checking, so that answer is weak evidence; «canviat» in `compassos` means that the bars of `motor.primer` were wrong. `motor.pregunta` lists the centres that the engine offered besides its own, or null if it was sure. Read his `notes`. Sort the errors before touching anything: wrong bars or tempo (`ritme.js`), relative major/minor or fifth (`kappa`, `pesInici`, `sensible`, degree tables), third of the chord or root (chord weights), missed short chords (`canvi4`).
4. Change one thing, re-run, keep it only if the average goes up and `node tests/run-all.js` passes. Few songs: prefer parameters with a musical reading over refitting weights, and check that the Billboard figures do not drop (`tools/entrenament/README.md`).
5. Report before and after, per song. If `senyal.js` changed (or `ritme.js`, for songs without `detall`), the stored data is no longer what the engine hears: ask him to press «Torna a analitzar-les totes» and to copy a new JSON.
