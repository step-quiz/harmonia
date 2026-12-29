# Harmonia 009 · phase 8 · bass motion and harmonic timing

Target branch `MILLORES-MOTOR-OPENAI` at `02403b4bbb140009fb18c63a6233b159abb958ef`,
engine `2026-12-29.2`. This offline extension is independent of 008. Both packs
can coexist. Keep the web path, editor, weights, learner, version and corpus unchanged.
Nothing in the app imports these modules. Never commit audio, private replay files,
reviews or any generated report to this static site.

## Reproduction

Use Bash and Node 24.24.0 on a little-endian host. No package install. The private
path additionally uses FFmpeg. Use a fresh checkout of the indicated branch, extract
the archive at the root and run the following there. The repository test runner
automatically discovers the new regression test.

```bash
set -eu
test "$(git branch --show-current)" = "MILLORES-MOTOR-OPENAI"
OUT="$(mktemp -d)"
node tests/run-all.js
node tools/avalua-corpus.js --json > "$OUT/baseline.json"
node tools/moviment/corpus.js > "$OUT/contrast.json"
node tools/moviment/controls.js > "$OUT/synthetic.json"
node tools/moviment/graella.js > "$OUT/automatic.json"
```

For a local recording of 8 to 360 seconds, set AUDIO to its absolute path and use
the same shell. The input is mono IEEE float32 LE at 22050 Hz. The tool checks size
and finiteness. The digest identifies the decoded stream. The owner's listening
decisions are deliberately separate. Never import any of these outputs into Learn.

```bash
ffmpeg -v error -i "$AUDIO" -ar 22050 -ac 1 -f f32le "$OUT/input.f32"
node tools/moviment/privat.js "$OUT/input.f32" > "$OUT/replay.json"
node -e 'console.table(require(process.argv[1]).queue)' "$OUT/replay.json"
```

## Interfaces and invariants

See [the protocol](PROTOCOL.md) for the selection rule and the separate exploratory
timing analysis. The motivating case and the three comparison songs have been
inspected. These are development results. No blind evaluation or new training.

- `motor.js` instruments only pinned local sources in memory. All inputs are data.
  Fail closed on different engine sources. Capture the full-precision beat boundaries
  and the exact 24-dimensional beat vectors before export rounding. Recheck packed
  chroma, the native path and the Viterbi optimum including the 3/4 penalty.
- `detecta.js` scans every eligible full bar. `t` is the zero-based beat index of
  beat 3 in the exported timeline. The displayed `bar` and `beats` are one-based.
  `times` and `bounds` contain the displayed onsets of beats 3 and 4 and the exclusive
  end in seconds. A leading pickup follows the editor numbering. A 3/4 song returns
  no rows. A boundary with a key change is skipped.
- `a` is the initial decoded triad. `b` is the independent upper-input winner over
  3 and 4. Triads use the engine's 0–23 coding and low peaks use 0–11. A tie or an
  absent low peak yields null. Zero is a valid code. `delta` measures B minus A in
  upper-input log scores at beats 2, 3 and 4. `lag` and `aligned` are feature tests,
  not verified bass pitches. They can be logged even in a bar already split.
- `maskOnly` nominates the free decoder's alternative after challenging the third
  beat alone. Require a held bar, exactly two identical replacement triads, no
  outside edits and no key changes. `withBassCue` additionally requires lag and a
  replacement rooted at the low peak on beat 4. `review` adds upper alignment
  and exact agreement with B, including quality. Only the last one enters
  `queue`. Every item starts pending. Nothing copies a chord to another occurrence.
- `observed` and `masked` compare fixed paths B B and A B against A A on beats 3–4
  with external states fixed. Scores include the entry, internal and available exit
  transition. Positive favours the named competitor. Values are in objective units.
  The two margins can differ from a free pass if a third path wins. The tests
  compare them with independently constrained native Viterbi calls.
- `finestres.js` uses frames from the signal frontend. The default mean includes
  both endpoints when a beat boundary is exactly on a frame centre. The diagnostic
  compares the original convention, shifts, and fractional frame-cell integration.
  At an exact shared interior boundary it can alter just that observation, in
  either or both channels. Means are normalized by the included weights. The local
  half weight is distinct from applying fractional weights across the recording.
  Fractional integration approximates each feature by a constant over one hop
  centred at its timestamp, extending the two endpoint values. STFT windows still
  overlap. All timing trials recompute reliability, key evidence and pooling.
  The full-search variant also repeats the selection of tempo, metre and phase.
- `timing.variants` compares with both the original reference and the same method
  at exact endpoints. The ±1-sample perturbation is at 11025 Hz. The display replay
  uses the result's millisecond times, unlike the actual native control.
- Independent challenges are intentionally expensive. The offline implementation
  reruns pooling and dynamic programming per eligible held bar. Do not put this
  loop on the browser's main thread.

## Matched timing controls

`controls.js` constructs 96 groups from 12 transpositions, two initial qualities,
two target intervals (up 5 semitones to minor or 7 to major) and two beat grids.
The aligned grid uses 6.25 hops per beat with a 0.25-hop offset. The other uses
88 bpm and a 45 ms offset. Effects of tempo and alignment are confounded. All trials
use the real signal frontend, a known beat grid and no reference labels in decoding.
The middle bar of a five-bar test is scored. No signal is written to disk.

Each group has three identical bass waveforms with the low note moving on 4.
The harmony holds, changes on 3, or changes on 4. The fourth control moves bass
and harmony together on 3. Assert waveform identity within a group for the shared
part before analysis. The outcome requires **both** target triads correct. An
upper-alignment hit is an intermediate feature. It need not become a suggestion.

| Target | N | Aligned | Control | Mask only | Mask and low cue | Review projection | Fractional alone |
|---|---:|---:|---:|---:|---:|---:|---:|
| Hold | 96 | 0 | 76 | 75 | 76 | 76 | 75 |
| Change on 3, bass on 4 | 96 | 80 | 76 | 79 | 79 | 79 | 79 |
| Change on 4 | 96 | 4 | 49 | 49 | 49 | 49 | 52 |
| Change together on 3 | 96 | 0 | 90 | 90 | 90 | 90 | 91 |
| Total | 384 | 84 | 291 | 293 | 294 | 294 | 297 |

The review projection catches three of the twenty pair errors in the delayed-bass
condition. It leaves 17. All three proposals are correct in these fixtures, a very
small support. The separate fractional experiment changes 16 outputs, gaining nine
and losing three exact pairs. Four changes remain wrong. Shifting every endpoint by
one sample in either direction changes a target in 17/384 native cases and 0/384
fractional cases. All 17 occur in the aligned subset. Stability is not accuracy.
Never add gains across these two experiments.

`graella.js` reuses the fourteen pinned automatic-grid regression fixtures, including
a 3/4 case. Both arms satisfy all fourteen legacy thresholds. All fourteen displayed
grids match. Equal-fixture means by exact overlap are 98.746% triad and 91.736%
strict degree for both methods. This check is distinct from the known-grid controls.

## External contrasts

`corpus.js` verifies the native report against the repository evaluator. Four
captures, three songs, zero fully reviewed references. The projection independently
applies every local substitution to a copy, then recomputes bass and exact overlap.
Average captures within each song, then songs equally. Only the project chart
contrasts are used, including their original limitations. Percentages follow.

| Song or metric | Native | Mask only | Mask and low cue | Review projection |
|---|---:|---:|---:|---:|
| Elefants | 88.594 | 88.594 | 88.594 | 88.594 |
| Hello | 78.522 | 78.844 | 78.522 | 78.522 |
| Rocket Man | 90.901 | 89.332 | 90.106 | 90.901 |
| Triad mean | 86.005 | 85.590 | 85.741 | 86.005 |
| Strict degree mean | 59.831 | 59.309 | 59.567 | 59.831 |
| Proposed intervals | 0 | 4 | 1 | 0 |

Among 190 complete bars, 118 held bars are eligible. Of these, 21 show the low cue.
Only one low-cue replacement survives the local mask and it damages a correct
interval. Upper alignment rejects it. For each variant `listen` also compares
seconds in error with the same count of least-confident held bars per capture.
The strict queue is empty here, so no comparative ranking advantage follows.

As a secondary diagnostic `support` requires a strict majority of each predicted
beat's full duration for one reference triad. Of 114 such held bars, two have
the same A on the first half and one different B on the second half. The strict
screen misses both. They occur in separate captures of Hello. Neither meets the
bass cue. One capture has a known tempo discrepancy. These are screening counts,
not verified harmonic onsets. The principal metric always uses exact overlap.

Only one retained capture has frame detail. Its fractional fixed-grid and full-search
triad scores both equal the 94.171% native result. Do not infer a three-song timing
score from it. The other inputs have quantized beat averages only.

## Decision

Keep the deployed control. Retain the strict rule for testing a human review queue,
and the timing alternative for separate independent validation. Evaluate previously
unseen recordings with reviewed boundaries, pedal or inversion controls and true
late changes before any production change. Preserve uncertain labels and section
roles. Do not feed an alternative or a partial owner decision into training.
