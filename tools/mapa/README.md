# Harmonia 007 · full phrase sheets and independent A/B review

Apply 007 over 006 on `MILLORES-MOTOR-OPENAI`. The 006 baseline archive was `02b3ec8bcca2ad6f587c5630cc9c354a5c612fd3` (002). Packs 003–005 are optional for the deployed editor. Deploy static files as usual. The browser has no Python or data dependency. The optional experiments below require 004 and 005. The evaluator in `tools/mig-compas/editor.js` pins the updated player source. Its 005 review replay must remain identical. Keep data, audio, private charts and fitted fold models outside the checkout.

## Runtime contract

1. `js/app.js` requests `js/forma/model.js` only for the two editors. The shell can open before it loads. `estat.forma` (published as `H.estatForma.forma`) handles missing chroma, mismatched grids, fewer than three full bars or absent model with one editable section. With zero complete bars, keep the full chart. An arriving model may replace only a compatible, untouched fallback.
2. `detector.js` decodes the existing 3-bit chroma. Sample four within-bar midpoints. The recurrence matrix uses a 70/30 mixture of centered upper/lower cosine similarities. Time and space scale quadratically in bar count. The two histogram-boosting models consume 71 boundary and 50 section features. The static export uses flat preorder nodes, relative right-child offsets and ten significant digits for leaf contributions.
3. Filter interior boundary candidates by score and retain at most one from any pair of adjacent indices. The optional repeat pass uses the shorter span of pairs (4–16 bars), active similarity threshold 0.68, excluding lengths differing by exactly one. It can split the longer span. A role is estimated independently on each resulting span. No lyrics or artist identity enter the detector.
4. `patrons.partitura` groups occurrences of equal length with the same meter and tonal centres. A non-identical match also needs four or more bars, at least 80% matching beat triads and fewer changed bars than the length of the full phrase. Keep every changed bar in full. An isolated occurrence cannot become a shared prototype. The historical `resumeix` function remains available to reproduce 006.
5. The reversible payload is the tuple (chord, centre, nuance, bass) for each beat of complete bars. The original chart retains absolute timing, uncertainty, pickup and trailing partial bar. Keep all bars inside a section. Each sheet has one four-column grid. The interface uses the actual visit for chord names, uncertainty and playback. The stable slot for position j is prototype start plus j. `cost` counts visible grid cells across sheets. Comparison controls and selectable visits add no grid cells.
6. `contrast.spans` scans changed bars against the prototype. End a span on a change of either tuple or a bar boundary. A/B selects original audio when present, otherwise the synthesized chart. Each button addresses [temps[start], temps[start+length]). The existing chord editor receives the selected span in `op.tram` and edits only the chosen occurrence. The palette remains fully editable.
7. For unresolved triad differences, an optional listening cue requires a manually changed source triad with per-beat confidence set to one and matching evidence on both visits. Decode packed chroma with the original acoustic network and bass mixture before pooling and Viterbi. Sum log scores separately within each window. Require the same unique winner and a margin of at least ln(2) over each runner-up. Suppress conflicting edits, accepted targets, explicit nuances, inversions, missing evidence and incompatible timing. The cue auditions an isolated chord and never writes an answer.

## Persistence and review

`c.forma` is optional in local storage and `harmonia-learn/1`. Its v1 keys are `versio, graella, model, mode, editada, inicial, repeticions, ordre`. The grid identity covers meter, phase, beat count, full-bar start times and final time in ms. Each partition covers [0,N) without holes. Indices [a,b) address the array of complete bars returned by filtering `H.graella.compassos`. Use the original `num` field for display.

- `variants` is an optional array of JSON strings encoding [firstBeat, secondBeat, length, firstTuple, secondTuple]. Only explicit confirmation adds a key. On recomputation intersect keys with current differences. Undo, reopening a difference and resetting the form leave the harmonic chart intact. The saved song and learn export carry these decisions. No inferred role or chord review flag follows from them.
- `inicial` and `repeticions` are immutable proposals. `ordre` is the current partition. The default `mode` is `repeticions`. Choosing «Recupera els talls inicials» restores `inicial`. A reset of reviewed rows requires explicit confirmation. Undo retains up to 60 snapshots in memory.
- `rol, p, segon` are machine fields. Only `nom` is human. An absent name stays pending even if the song is confirmed. At p ≥ 0.4 a non-X candidate is shown with a question mark. The UI cutoff is a display heuristic. Scores are uncalibrated. I, V, C, B, P, O and X denote intro, verse, chorus, bridge, pre-chorus, outro and other. Verse ordinals follow the current display order.
- Split, move and merge discard labels on affected spans. `separat` forces a separate card. Structural edits never set harmonic review flags. Bulk reanalysis preserves a reviewed form and its underlying chart. A different bar grid invalidates the old review. `retallat` records truncation at song level.
- `js/motor/analisi.js` uses version 2026-12-29.2 and retains the 360 s cap from 006. Existing harmonic weights, duration-curve windows and question selection are unchanged. The short file choices remain 90/120 s. A file longer than six minutes triggers a truncation notice.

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
node tools/mapa/contrast.js "$OUT" "$MODELS" "$LAB"
```

The deployment model uses one representative per group (740 training IDs). Its boundary threshold 0.18 is the mean of the five calibration thresholds. Only the five separate round models enter the benchmark. Each round uses 444 fit groups, 148 calibration groups and 148 evaluation groups. All 890 IDs appear in evaluation once. This is exploratory validation on previously inspected data, conditional on supplied beat grids and chroma. Live downbeat, meter and microphone errors are additional sources of uncertainty.

## Replay 006 · historical within-section compression

| Input and view | Exact F1 | F1 ±1 bar | Role accuracy per bar | Display cells |
|---|---:|---:|---:|---:|
| Float, initial | 0.5094 | 0.5681 | 0.4800 | 48,246 |
| Float, aligned | 0.5032 | 0.5643 | 0.4741 | 44,755 |
| Packed, initial | 0.5085 | 0.5657 | 0.4856 | 47,940 |
| Packed, aligned (default) | 0.5026 | 0.5625 | 0.4796 | 44,606 |

Match interior boundaries monotonically one to one. Two empty sets score 1. Average within ID, within group and then across groups. Role scores use every top prediction before UI filtering. The float port matches the Python boundaries and roles on 890/890 IDs for each view. `grid` counts those joint matches against float Python. Packed input changes some predictions. Each of the four variants round-trips all 91,345 bars exactly. Aligned packed cuts save 3,334 additional cells relative to initial packed cuts at a small cost in F1. The live 007 view retains repeat-aligned segmentation and expands every within-section repeat.

The saved-grid corpus replay has four externally contrasted captures of three songs and no completely reviewed captures. Equal-weight song means are unchanged between 2026-12-27.8 and 2026-12-29.1 (triad 86.0%, tonic 66.7%, centre 66.7%, triad with bass 77.4%, degree 59.8%). These measures concern harmony only.


## Replay 007 · current sheet and listening gate

Use the same held-out inputs, fold-specific harmonic scores and packed classifier in each round. The 890 items have 91,345 bars and 10,674 occurrences. They produce 7,503 sheets and 70,386 visible bars. Restoration matches all beat tuples. The 2,292 differing bars contain 2,600 contiguous comparisons, including 2,239 with different triads. Counts are pooled, conditional on supplied beat grids and exploratory. The 006 cost included separate variant cells and within-section loops.

The unconstrained acoustic comparison (`shared`, Node audit only) found 278 candidate pairs. Of these, 32 had incomplete labels and 92 matched every labelled beat on both sides out of 246 completely labelled pairs. Replacing both spans would damage at least one correct beat in 129 pairs. Only one of 13 fully labelled alternatives that disagreed with both decoded triads was exact. Do not propagate.

The post-edit audit reveals a single constant annotated source triad in place of a wrong prediction, resets its bass to root, marks just those beats, rebuilds grouping and requires the same pair and interval to remain. The target label enters scoring only after selection. The cue appeared three times across two groups. Two were exact. This conditional sample is too small for a reliability claim. The UI offers listening only. No decoder or song-specific correction is installed.

The 007 saved-grid replay matches 006 for all scores after normalizing the engine version. The browser controller tests use a small simulated DOM. Verify typography, touch targets and audio on actual phones separately.
