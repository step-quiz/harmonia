# Harmonia 003 · offline bass weighting study

Base `MILLORES-MOTOR-OPENAI` at `02b3ec8bcca2ad6f587c5630cc9c354a5c612fd3`, version `2026-12-27.8`.
No model accepted. No browser code, version, deployed parameter, recording, corpus entry or workflow change.
Runs on Node 24.24.0, Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, little-endian Linux, with single-thread BLAS. The optional PCM replay used FFmpeg 7.1.6.
All experiment outputs are disposable and must stay outside the web root.

## Replay

From the repository root, follow [002](../entrenament/VALIDATION.md#replay) through the creation of `$OUT/resultats.json` in the same shell. Keep `$DATA` pointing to the matching Billboard feature and annotation tree. The 003 run here used a fresh repeat of the 002 reference named `repeticio.json`. Both names denote the unchanged grouped control. No media download is needed.

```bash
set -eu
export OPENBLAS_NUM_THREADS=1
node tests/run-all.js
python3 -B tests/test-particions.py
python3 -B tests/test-greus.py
node tools/avalua-corpus.js --detall
EXP="$(mktemp -d)/greus"
REF="$OUT/resultats.json"
python3 -B tools/greus/prepara.py "$OUT" "$DATA" "$EXP"
node tools/greus/mostres.js "$OUT" "$EXP"
python3 -B tools/greus/ajusta.py "$EXP"
python3 -B tools/greus/auxiliar.py "$OUT" "$EXP"
for MODEL in local aux
do
  for K in 0 1 2 3 4
  do
    node tools/greus/avalua.js "$OUT" "$EXP" "$REF" "$MODEL" "$K"
  done
  node tools/greus/avalua.js "$OUT" "$EXP" "$REF" "$MODEL"
  node tools/greus/resum.js "$EXP" "$MODEL" > "$EXP/$MODEL-resum.json"
done
python3 -B tools/greus/extern.py "$OUT" "$EXP"
node tools/greus/captures.js "$EXP" > "$EXP/corpus.json"
```

The five jobs inside each model loop are independent. The measured run used three concurrent Node processes. Recreate EXP for a clean run. In particular, never pool models trained on all 890 IDs into a held-out evaluation. `extern.py` is for separate external recordings only.

For a **private** learn export, set JSON to the local path and ID to the selected recording ID. The first command runs only on saved features. The last two require the matching original recording in AUDIO. Use `-` instead of `"$EXP"` for the deployed control and manual interventions only.

```bash
WORK="$(mktemp -d)"
node tools/greus/captures.js "$EXP" "$JSON" "$ID" > "$WORK/features.json"
ffmpeg -v error -i "$AUDIO" -ar 22050 -ac 1 -f f32le "$WORK/input.f32"
node tools/greus/captures.js "$EXP" "$JSON" "$ID" "$WORK/input.f32" > "$WORK/paired.json"
```

This last diagnostic is deliberately strict. It expects matched beat grids, decoded chords, centres and bass, and a chart edit on the same timeline. If replay disagrees, compare the separate feature reports before attributing a difference to a model. Quantized frame features can change a whole bar despite correct tempo. Never treat a partial review as a validated song. Never commit private inputs, derived labels or audio.

## Design

- Keep the 002 manifest, cropping, grouping and bootstrap. Compare the same 881 / 883 usable 30 / 60 s crops on annotated grids. Score segment durations inside each crop, average IDs within group and groups equally. Paired 95% CIs use 10,000 resampled groups, conditional on the fitted models. There is no new blind test. These are exploratory comparisons, especially the small bass strata.
- `prepara.py` reads each ID's original beat matrix exactly once from 002, verifies hashes and reconstructs its fold membership. Within each outer fit set of 444 representatives, hold out one of its three 148-group blocks in turn. Train a triad net on the other two. Ten distinct pairs suffice across all outer folds. Each inner score comes from a net that excludes the target group, outer calibration and outer test.
- `mostres.js` verifies the 296 inner IDs in order, produces labelled OOF rows for the 444 training groups only. Exclude no-chord and unknown triads. Each binary row is little-endian float64, label then nine features then 24 treble-only and 24 full log probabilities. Loss is per eligible beat over full training songs. `ajusta.py` fits sigmoid(Xβ) with standardized features, unpenalized intercept and 0.0001 times squared coefficient norm using L-BFGS-B. The five OOF sets have 160903, 163037, 162721, 161214 and 159695 rows.
- `local.js` uses agreement, margins, a ±4-beat window for bass persistence and upper chroma change, their co-occurrence, bass prominence, agreement with the treble root and global reliability. Its output interpolates log probabilities before `plega`. Subtract a per-beat log normalizer. Constant weights match the original relative scores and path. Centre emissions keep the original global bass estimate. `motor.js` compiles hash-pinned local project sources in process, substituting only the offline hook and exposing the original pooling and DP for tests. Never pass user text as code. After an engine change, port and revalidate the hook explicitly. Do not silently relax the hash check.
- `auxiliar.py` is an independent variant. An auxiliary 3-way softmax reads the hidden state at the annotated root. Its weighted loss (0.25 per batch item) backpropagates through the shared layer only where a 002 bass label is available and the bass channel was retained. The head is discarded at inference. A zero-weight run must match every rounded parameter of all five outer 002 triad networks. The downstream bass classifier is unchanged. The global reliability rule uses the corresponding new network in this arm only.
- `avalua.js` fits the two calibrators independently on each untouched calibration block, then asserts agreement of the recomputed original scores with 002 and invariant support. The historical section of the result is copied for compatibility. Only the five grouped folds are compared. `*-comparacio.json` contains paired changes per group. `resum.js` aggregates group statistics and separate raw event counts. Timings are descriptive wall time with confidence off and the control first, excluding fitting, the frontend, and UI.
- Bass strata are a separate analysis of **triad accuracy**. Re-read the pinned LAB interval matching the reference triad for over half the rounded beat. No slash means root. Resolve explicit degrees to pitch class relative to the reference triad. An off-triad note can be an extension, passing note or pedal. Unmatched or unknown intervals are excluded. This does not change any 002 scoring denominator or training label.
- `contrast.js` compares a path patch with identical metre, phase, centres and outside chords. For each interior edited run on one centre, include both boundary transitions. The report's `cru` and `plegat` are alternative acoustic margins before and after pooling, already scaled by alpha. `total = plegat + prior`, including the beat-position term in prior. The baseline delta is cross-checked with constrained Viterbi. Per-beat normalization cancels in a pairwise difference and pooling is linear for fixed chroma. The extrema over independent weights in [0,1] at the edited beats are exact for **that pair of paths**. A positive margin need not beat all other paths. Changing weights outside the edit, changing neighbouring chords or retraining is a different experiment.

## Results and decision

Means in percent. Deltas and paired 95% intervals in percentage points. Degree requires triad, annotated tonic and inferred mode. N is 732 / 734 groups for triad and 730 / 732 for degree.

| Measure | Control | Local | Local delta [CI] | Auxiliary | Auxiliary delta [CI] |
|---|---:|---:|---:|---:|---:|
| Triad 30 s | 82.08 | 81.84 | -0.24 [-0.45, -0.04] | 82.05 | -0.03 [-0.19, +0.14] |
| Triad 60 s | 83.19 | 82.98 | -0.20 [-0.38, -0.03] | 83.19 | +0.005 [-0.14, +0.15] |
| Degree 30 s | 64.05 | 63.73 | -0.32 [-0.99, +0.35] | 64.07 | +0.02 [-0.59, +0.64] |
| Degree 60 s | 67.25 | 67.35 | +0.10 [-0.33, +0.61] | 67.13 | -0.12 [-0.57, +0.26] |

| Bass | N 30 / 60 | 30 s triad, control → local → aux | 60 s triad, control → local → aux |
|---|---:|---|---|
| Root | 730 / 734 | 85.22 → 84.93 → 85.20 | 86.03 → 85.73 → 86.05 |
| Third | 143 / 176 | 53.82 → 54.46 → 54.44 | 55.53 → 56.34 → 55.51 |
| Fifth | 132 / 166 | 41.82 → 41.91 → 41.86 | 44.51 → 45.29 → 44.41 |
| Other | 138 / 185 | 34.99 → 35.95 → 34.30 | 36.54 → 36.82 → 35.65 |

The local gate moves at least 0.10 on 16184 / 48549 and 31657 / 96435 labelled beats, changes the raw maximum on 1038 / 1970 beats and the final chord on 848 / 1454 beats. Strict degree improves / regresses in 63 / 77 groups at 30 s and 82 / 120 at 60 s. The auxiliary variant yields 44 / 63 and 86 / 92. Fixed-grid decoder timing per crop was approximately 28.4 → 28.4 ms and 26.7 → 26.8 ms respectively.

The chart-contrast corpus contains only three songs. On the existing feature exports, the local gate gives 85.95–86.08% triad vs 86.01% and the same 59.83% degree. The full-data auxiliary comparison gives 86.15 → 86.25% and 59.83 → 60.00% vs its own refit. The full-data control differs from shipped weights. Only one corpus capture permits automatic timing. No RWC feature archive was available. No private test recording was added to the corpus.

Keep the reference. Neither arm establishes a degree improvement. A separate owner-approved follow-up could evaluate missed half-bar changes inside confident full-bar chords, using equal review budgets. Freeze the rule before examining fresh test recordings.
