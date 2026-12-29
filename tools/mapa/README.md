# Harmonia 006 · editable song form

Package for `MILLORES-MOTOR-OPENAI`. Baseline archive `02b3ec8bcca2ad6f587c5630cc9c354a5c612fd3` (002). The same site files also apply with the 003–005 offline packs present. Deploy static files as usual. The browser has no Python or data dependency. The optional experiments below require 004 and 005. The evaluator in `tools/mig-compas/editor.js` pins the updated player source. Its 005 review replay must remain identical. Keep data, audio, private charts and fitted fold models outside the checkout.

## Runtime contract

1. `js/app.js` requests `js/forma/model.js` only for the two editors. The shell can open before it loads. `estat.forma` (published as `H.estatForma.forma`) handles missing chroma, mismatched grids, fewer than three full bars or absent model with one editable section. With zero complete bars, keep the full chart. An arriving model may replace only a compatible, untouched fallback.
2. `detector.js` decodes the existing 3-bit chroma. Sample four within-bar midpoints. The recurrence matrix uses a 70/30 mixture of centered upper/lower cosine similarities. Time and space scale quadratically in bar count. The two histogram-boosting models consume 71 boundary and 50 section features. The static export uses flat preorder nodes, relative right-child offsets and ten significant digits for leaf contributions.
3. Filter interior boundary candidates by score and retain at most one from any pair of adjacent indices. The optional repeat pass uses the shorter span of pairs (4–16 bars), active similarity threshold 0.68, excluding lengths differing by exactly one. It can split the longer span. A role is estimated independently on each resulting span. No lyrics or artist identity enter the detector.
4. `patrons.js` minimizes displayed cells inside a section by dynamic programming over adjacent exact units of 1–16 bars. Across occurrences require equal length, matching per-bar meter and equal centre on every beat. A non-identical match also needs at least four bars, at least 80% identical triads and a strict cell saving. Keep each changed bar in full. An isolated occurrence cannot become a shared prototype. Recompute the map from the current chart on every relevant edit.
5. The reversible payload is the tuple (chord, centre, nuance, bass) for each beat of complete bars. The original chart retains absolute timing, uncertainty, pickup and trailing partial bar. The compact view is derived. Keep playback and corrections indexed to the source occurrence. Repeated cells display the prototype's chord uncertainty. Inspect occurrence-specific uncertainties in the full chart.

## Persistence and review

`c.forma` is optional in local storage and `harmonia-learn/1`. Its v1 keys are `versio, graella, model, mode, editada, inicial, repeticions, ordre`. The grid identity covers meter, phase, beat count, full-bar start times and final time in ms. Each partition covers [0,N) without holes. Indices [a,b) address the array of complete bars returned by filtering `H.graella.compassos`. Use the original `num` field for display.

- `inicial` and `repeticions` are immutable proposals. `ordre` is the current partition. The default `mode` is `repeticions`. Choosing «Recupera els talls inicials» restores `inicial`. A reset of reviewed rows requires explicit confirmation. Undo retains up to 60 snapshots in memory.
- `rol, p, segon` are machine fields. Only `nom` is human. An absent name stays pending even if the song is confirmed. At p ≥ 0.4 a non-X candidate is shown with a question mark. The UI cutoff is a display heuristic. Scores are uncalibrated. I, V, C, B, P, O and X denote intro, verse, chorus, bridge, pre-chorus, outro and other. Verse ordinals follow the current display order.
- Split, move and merge discard labels on affected spans. `separat` forces a separate card. Structural edits never set harmonic review flags. Bulk reanalysis preserves a reviewed form and its underlying chart. A different bar grid invalidates the old review. `retallat` records truncation at song level.
- `js/motor/analisi.js` changes the version and the cap to 360 s. Existing harmonic weights, duration-curve windows and question selection are unchanged. The short file choices remain 90/120 s. A file longer than six minutes triggers a truncation notice.

## Reproduction

Run from the root with Node 24, Python 3.12, NumPy 2.3.5, SciPy 1.17.0, scikit-learn 1.8.0 and little-endian Linux. Keep assertions enabled. Use [002](../entrenament/VALIDATION.md) grouped exports `OUT` and source `DATA`. With 004 and 005 installed, follow `tools/forma/README.md` through generation of `LAB/peces-{0..4}.json` and `LAB/estructura.json`. Use the same input manifest throughout.

```bash
set -eu
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node tests/run-all.js
node tools/avalua-corpus.js --detall
MODELS="$(mktemp -d)"
python3 -B tools/mapa/model.py "$OUT" "$DATA" "$MODELS" - --folds
cmp "$MODELS/model.js" js/forma/model.js
node tools/mapa/valida.js "$OUT" "$MODELS" "$LAB" "$LAB/estructura.json"
```

The deployment model uses one representative per group (740 training IDs). Its boundary threshold 0.18 is the mean of the five calibration thresholds. Only the five separate round models enter the benchmark. Each round uses 444 fit groups, 148 calibration groups and 148 evaluation groups. All 890 IDs appear in evaluation once. This is exploratory validation on previously inspected data, conditional on supplied beat grids and chroma. Live downbeat, meter and microphone errors are additional sources of uncertainty.

| Input and view | Exact F1 | F1 ±1 bar | Role accuracy per bar | Display cells |
|---|---:|---:|---:|---:|
| Float, initial | 0.5094 | 0.5681 | 0.4800 | 48,246 |
| Float, aligned | 0.5032 | 0.5643 | 0.4741 | 44,755 |
| Packed, initial | 0.5085 | 0.5657 | 0.4856 | 47,940 |
| Packed, aligned (default) | 0.5026 | 0.5625 | 0.4796 | 44,606 |

Match interior boundaries monotonically one to one. Two empty sets score 1. Average within ID, within group and then across groups. Role scores use every top prediction before UI filtering. The float port matches the Python boundaries and roles on 890/890 IDs for each view. `grid` counts those joint matches against float Python. Packed input changes some predictions. Each of the four variants round-trips all 91,345 bars exactly. Aligned packed cuts save 3,334 additional cells relative to initial packed cuts at a small cost in F1. The default favors compact practice sheets. Users can recover the initial cuts.

The saved-grid corpus replay has four externally contrasted captures of three songs and no completely reviewed captures. Equal-weight song means are unchanged between 2026-12-27.8 and 2026-12-29.1 (triad 86.0%, tonic 66.7%, centre 66.7%, triad with bass 77.4%, degree 59.8%). These measures concern harmony only.
