# Harmonia 002 · grouped decoder evaluation

Baseline: `MILLORES-MOTOR-OPENAI` at `d04471397802e345ccc288355f283abf53aa041f`, engine `2026-12-27.8`. Evaluation code only. No UI, workflow, recording, threshold, frontend, decoder, version or shipped table changes. Keep everything generated outside the published tree. The owner approves subsequent experiments separately.

## Replay

From the repository root, use a fresh path for each training run. Bash, Node 24.24.0, Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, little-endian Linux were used for this reference. The JS regression suite needs only Node. The partition tests use the Python standard library.

```bash
node tests/run-all.js
python3 -B tests/test-particions.py
node tools/avalua-corpus.js --detall
```

Source: Burgoyne, Wild and Fujinaga, ISMIR 2011, [McGill Billboard](https://ddmal.ca/research/The_McGill_Billboard_Project_%28Chord_Analysis_Dataset%29/). The pinned mirror provides computed Chordino features, the index and SALAMI and LAB annotations. No recordings are required. If already available, set DATA to its root and omit the clone and checkout.

```bash
set -eu
WORK="$(mktemp -d)"
DATA="$WORK/billboard"
git clone https://github.com/boomerr1/The-McGill-Billboard-Project.git "$DATA"
git -C "$DATA" checkout --detach 2234489f96e3cc69d4c000572011c7a717ed1ac5
OUT="$WORK/folds"
export OPENBLAS_NUM_THREADS=1
python3 -B tools/entrenament/particions.py "$DATA" "$OUT"
node tools/entrenament/avalua.js "$OUT/historica" 30 60
node tools/entrenament/validacio.js "$OUT"
node tools/entrenament/informe.js "$OUT/resultats.json"
node tools/entrenament/informe.js "$OUT/resultats.json" --json > "$WORK/baseline.json"
```

`particions.py` imports the functions from `entrena.py` without executing its production entry point. It refuses to overwrite a directory or export inside this repo. The split fingerprint includes the file order and annotation and feature digests. The SHA-256 of `manifest.json` in the reference run is `e98bbcbe9b395cc1da12b82e29d96ed5ed1c20772da2c3b188f1f878a288c47f`. Each export binds fit IDs to the corresponding table and label files in `origen.json`. JS checks IDs, roles, feature slices, offsets, fingerprints and zero crossing of groups before fitting calibrators or scoring. Shipped tables are used only for the local learn corpus.

## Split and samples

- Keep `entrena.carrega` order and its strict >40 beat filter. All 890 IDs passed. The old control fits positions 0,2,… and tests 1,3,…, irrespective of numeric ID parity. Its 445 test IDs match the original export in order. There are 410 exact title/artist keys on the fit side, 406 on the test side, 74 in both. The intersection accounts for 82 test IDs. All 82 have identical Chordino files on the fit side.
- The 742 exact title/artist pairs reduce to 740 connected components. Join by identical pair, identical raw `bothchroma.csv` or identical little-endian float32 beat chroma. The two spelling splits are 0258/0349 and 0334/0882. Equal features alone do not prove identical underlying waveforms. Additional covers with different metadata and different features may go undetected. Keep every derived crop, augmentation or transposition within its parent group.
- Group ID is the lexicographically smallest padded ID. Order by SHA-256 of UTF-8 `harmonia-002/<group>`, assign rank modulo 5. At round k, block k is test, (k+1) modulo 5 calibrates and the other three fit the tables. Fit on one representative per group (444), calibrate on 148 different representatives, test all IDs in the remaining 148 groups. Test ID counts are 183, 171, 176, 185, 175. Every ID is tested once per duration. All models use the unmodified optimizer and seed 0.
- Retain the legacy first PRNG draw per ID and duration, 8 s margin, whole annotated beats, minimum 6 beats, at least one evaluable major/minor triad. This is a decoder study. It bypasses automatic beat tracking and browser chroma extraction. The full-data model deployed on the site cannot serve as its own held-out model.
- Compute duration proportions per excerpt. The grouped point estimate averages IDs within group and then groups equally. Historical rows below average IDs. Intervals are percentile intervals from 10,000 whole-group bootstrap samples with seed 20261228 conditional on these folds and fitted models. They do not model retraining uncertainty or compensate for prior tuning on the dataset.

## Measured control and grouped baseline

Percentages in the first table use the legacy definition. Joint requires a correct major/minor triad and correct annotated tonic. The four omissions at 30 s are 0567, 0634, 0736 and 1106. Only 0567 becomes evaluable at 60 s.

| Split | 30 s IDs | Triad / tonic / joint | 60 s IDs | Triad / tonic / joint |
|---|---:|---:|---:|---:|
| Alternating | 441 / 445 | 83.1 / 75.8 / 65.4 | 442 / 445 | 84.4 / 80.8 / 70.5 |
| Matching fit metadata | 82 / 82 | 81.6 / 75.6 / 63.4 | 82 / 82 | 83.4 / 86.5 / 72.4 |
| No matching metadata | 359 / 363 | 83.5 / 75.9 / 65.9 | 360 / 363 | 84.7 / 79.4 / 70.0 |

The original README reported 76.1% tonic and 65.6% joint at 30 s. The unmodified trainer and original evaluator produced 75.8% and 65.4% here. The exact cause is unknown. The 60 s row reproduced. Subgroup difficulty is uncontrolled.

| Grouped measure | 30 s mean [95% CI] | 60 s mean [95% CI] |
|---|---:|---:|
| Triad | 82.1 [80.5, 83.6] | 83.2 [81.8, 84.6] |
| Tonic | 77.0 [74.1, 79.9] | 79.4 [76.6, 82.2] |
| Joint | 65.7 [63.0, 68.4] | 68.5 [65.9, 71.2] |
| Centre including inferred mode | 73.9 [70.8, 77.0] | 77.1 [74.1, 80.0] |
| Triad and centre including inferred mode | 64.1 [61.2, 66.9] | 67.3 [64.5, 69.9] |
| Triad and bass on supported labels | 81.8 [80.2, 83.4] | 83.0 [81.5, 84.4] |

881 and 883 usable IDs give 732 and 734 groups. Billboard supplies tonic. For each tonic infer major/minor from accumulated duration of its two tonic triads across the recording, ties favouring major. When both are absent mode is unknown. Mode-dependent estimates have 730 and 732 groups. Root, third and fifth use `entrena.inversio` on a LAB interval matching the reference triad for over half the rounded beat. Unsupported bass labels are missing. Compare `ambBaix` only with `baseBaix` on the same support.

Paired grouped minus historical joint scores on the original test IDs only are +0.4 pp [−1.1, +1.9] at 30 s (401 groups) and −1.4 pp [−3.0, +0.2] at 60 s (402 groups). Both intervals include zero. Several training choices change together. These are protocol differences, with no causal estimate for duplicates and no proposed engine gain.

## Calibration and user choices

`validacio.js` collects only calibration excerpts for the two Newton fits. It uses both durations for centre and 60 s for segment doubts, minimum 16 beats. The decoder's learned confidence scores do not enter the Viterbi path. We discard them after asserting that replaying the question rule with the shipped probabilities gives exactly `z.dubteCentre`. Apply the fold-specific coefficients to the test features. This includes the winner's opposite 4/4 phase if the score gap is strictly below 10 and the primary phase offered no alternative, followed by the probability test at 0.65. The standalone `centre.js` and `dubtes.js` utilities retain their original diagnostic scheduling. They are not substitutes for the outer test.

| Excerpt centre (one decision per clip) | 30 s | 60 s |
|---|---:|---:|
| Initial tonic + inferred mode | 74.3% | 77.7% |
| Offers alternatives | 30.8% | 24.2% |
| Correct choice available, including initial | 82.8% | 83.6% |
| Observed after human input | unavailable | unavailable |

The target is the tonic with greatest annotated duration in the clip plus its inferred mode. The proposed centre is the decoder's most frequent beat label. This table measures decisions, unlike the duration percentages above. No simulated choice is a human result. Doubt counts use raw chord segments before UI merging. A segment is wrong if at least half the labelled beats disagree. Marked when predicted error probability exceeds 0.4.

## Learn corpus

`tools/avalua-corpus.js` selects the latest export per recording ID. With frame detail, it reruns automatic analysis on the saved features. With beat chroma only, it uses the saved grid and meter and derives bass from the new chord and bar segments. A single prediction drives all output, including intervals in `--detall`. Replaying quantized features is not lossless. Rerunning the frontend requires the source audio on the original device.

`tools/mesura.js` sweeps exact half-open intersections. No extrapolation across an unmatched prefix or suffix. Count centre wherever annotated. Exclude no-chord and non-triad reference labels from triad, joint, degree and inversion denominators. Inversion totals are seconds. A correct inversion requires both triad and bass. Missing denominators produce null. `historic50ms` retains the old 50 ms scorer and capture-level means. Historical duration curves are cached, potentially from different models.

Primary requires explicit confirmation or correction of both centre and bars, a known doubt count, all doubts reviewed and no separate chart replacement. All records carrying `contrast` form a separate stratum. The field is provenance, not proof of infallibility. At d044713 there are no eligible primary captures. The four chart contrasts represent three songs. Their song-macro scores are 86.0% triad, 66.7% centre, 77.4% triad with bass and 59.8% strict degrees. Only one recording has frame detail. The historical capture-level control is 84.2%, 50.0% and 44.9% for triad, centre and degrees. The difference is not a change to the engine.

## Paired comparisons

For a later approved decoder variant, keep the same exports and write a separate result. For a retrained model use a fresh directory, the same source data and identical splits. Keep development choices away from a new final test set.

```bash
node tools/entrenament/validacio.js "$OUT" variant.json
node tools/entrenament/informe.js "$OUT/resultats.json" "$OUT/variant.json" --json > "$WORK/paired.json"
```

The report refuses mismatched manifests, window indices, exclusions and support. `durades[].variant.grups` gives paired percentage-point deltas by group, `variant.xifres` gives their estimates and intervals. `canviProtocol` is the separate comparison with the historical model. Keep manifests, tables, raw results, per-group outputs, corpus dumps and local audio outside the ZIP.
