# Training

For evaluation, start with [VALIDATION.md](VALIDATION.md). The grouped workflow fits six temporary sets of tables outside the project. Running `entrena.py` directly without `--meitat` replaces shipped weights.

`entrena.py` (Python 3, numpy, scipy) writes `js/motor/taules.js` from the McGill Billboard, a CC0 corpus with precomputed Chordino chroma, chords, bars and tonic for 890 entries. Commands in its header; it takes a bit over a minute.

- **From data:** the chord network (`xarxa`: Adam, 30 passes, random gain on every note so that it does not depend on Chordino's colour, and 20 % of the samples without bass), the centre weights (linear, with and without bass), and 60 % of the degree tables.
- **Doubts and centre:** `validacio.js` fits both calibrators on the inner calibration block of each split. For diagnostics only, pass an exported `ronda-N` directory to `centre.js` or `dubtes.js`. They restrict standalone fitting to calibration IDs. Their internal cross-validation is diagnostic. Never paste fold weights into the engine.
- **Bass:** `pesosBaix` learns root, 3rd or 5th from the annotated inversions (5 % of the chords). At the threshold in use (0.3, `LLINDAR_BAIX` in `descodifica.js`): 56 % found, 74 % of the proposals right; at 0.55, 36 % and 82 %. Annotators skip many inversions, so the real precision is higher.
- **By hand:** 40 % of the degree tables (`MA`, `MI`, `RA`, `RI`), so that a 1958–1991 corpus does not drag present-day pop, and the first-chord table (`PR`).
- The chroma frames are shifted by 0.17 s (`DEC`): the timestamps of the corpus mark the start of the window.
- `--meitat` trains on half of the songs and exports the other half to `/tmp/harmonia-meitat`; `avalua.js` measures them. It is a historical control with duplicate features across halves. The shipped tables use all entries.
- Our own chroma imitates Chordino's. If `senyal.js` changes much, the weights stop fitting: check with `node tests/run-all.js` and with the owner's corpus.

Tried and rejected: letting the centre logit choose the centre instead of only doubting (minor +4 to +12 points, major −2 to −3, all songs −2 to 0); Krumhansl–Kessler correlation as a feature of it (no gain); the prior of the first chord repeated every 4 bars (+1 point when the excerpt starts with a section, −1 when it does not); a network for the centre evidence, and wider windows for it (no gain); neighbouring beats as extra input of the chord network (better beat by beat, not after decoding); 64 units (same result); letting only the corpus set the degree tables (worse on modern pop); no centre evidence, `kappa = 0` (centre −10 points); ignoring the bass always (chords −5 points). `sensible` is 4 because «i VI III V» must be heard as minor (`tests/test-motor.js`); 2.5 would give the centre half a point more on the Billboard.
