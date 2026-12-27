# Training

`entrena.py` (Python 3, numpy, scipy) writes `js/motor/taules.js` from the McGill Billboard, a CC0 corpus with precomputed Chordino chroma, chords, bars and tonic for 890 songs. Commands in its header; it takes a bit over a minute.

- **From data:** the chord network (`xarxa`: Adam, 30 passes, random gain on every note so that it does not depend on Chordino's colour, and 20 % of the samples without bass), the centre weights (linear, with and without bass), and 60 % of the degree tables.
- **Doubts:** `node tools/entrenament/dubtes.js /tmp/harmonia-meitat` refits `PES_DUBTE` (`descodifica.js`) on songs that the network has not seen. Run it, after `--meitat`, whenever the network or the parameters of the decoder change.
- **Centre:** `node tools/entrenament/centre.js /tmp/harmonia-meitat` refits `PES_CENTRE` (`descodifica.js`) and prints where the centre fails by kind of song. Run it in the same cases as `dubtes.js`.
- **Bass:** `pesosBaix` learns root, 3rd or 5th from the annotated inversions (5 % of the chords). At the threshold in use (0.3, `LLINDAR_BAIX` in `descodifica.js`): 56 % found, 74 % of the proposals right; at 0.55, 36 % and 82 %. Annotators skip many inversions, so the real precision is higher.
- **By hand:** 40 % of the degree tables (`MA`, `MI`, `RA`, `RI`), so that a 1958–1991 corpus does not drag present-day pop, and the first-chord table (`PR`).
- The chroma frames are shifted by 0.17 s (`DEC`): the timestamps of the corpus mark the start of the window.
- `--meitat` trains on half of the songs and exports the other half to `/tmp/harmonia-meitat`; `avalua.js` measures them. Use it before shipping any change of parameters; the shipped tables use all the songs.
- Our own chroma imitates Chordino's. If `senyal.js` changes much, the weights stop fitting: check with `node tests/run-all.js` and with the owner's corpus.

Tried and rejected: letting the centre logit choose the centre instead of only doubting (minor +4 to +12 points, major −2 to −3, all songs −2 to 0); Krumhansl–Kessler correlation as a feature of it (no gain); the prior of the first chord repeated every 4 bars (+1 point when the excerpt starts with a section, −1 when it does not); a network for the centre evidence, and wider windows for it (no gain); neighbouring beats as extra input of the chord network (better beat by beat, not after decoding); 64 units (same result); letting only the corpus set the degree tables (worse on modern pop); no centre evidence, `kappa = 0` (centre −10 points); ignoring the bass always (chords −5 points). `sensible` is 4 because «i VI III V» must be heard as minor (`tests/test-motor.js`); 2.5 would give the centre half a point more on the Billboard.
