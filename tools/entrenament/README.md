# Training

`entrena.py` (Python 3, numpy, scipy) writes `js/motor/taules.js` from the McGill Billboard, a CC0 corpus with precomputed Chordino chroma, chords, bars and tonic for 890 songs. Commands in its header; it takes about 30 s.

- **From data:** chord weights and centre weights (with and without bass), and 60 % of the degree tables.
- **Bass:** `pesosBaix` learns root, 3rd or 5th from the annotated inversions (5 % of the chords). At the threshold in use (0.3, `LLINDAR_BAIX` in `descodifica.js`): 56 % found, 74 % of the proposals right; at 0.55, 36 % and 82 %. Annotators skip many inversions, so the real precision is higher.
- **By hand:** 40 % of the degree tables (`MA`, `MI`, `RA`, `RI`), so that a 1958–1991 corpus does not drag present-day pop, and the first-chord table (`PR`).
- The chroma frames are shifted by 0.17 s (`DEC`): the timestamps of the corpus mark the start of the window.
- `--meitat` trains on half of the songs and exports the other half to `/tmp/harmonia-meitat`; `avalua.js` measures them. Use it before shipping any change of parameters; the shipped tables use all the songs.
- Our own chroma imitates Chordino's. If `senyal.js` changes much, the weights stop fitting: check with `node tests/run-all.js` and with the owner's corpus.

Tried and rejected: letting only the corpus set the degree tables (worse on modern pop); no centre evidence, `kappa = 0` (centre −10 points); ignoring the bass always (chords −5 points).
