# 009 · diagnostic design

This is development work. The motivating recording and the small project corpus have
already been inspected. Keep the following rule fixed for the comparisons below.
No absolute pitches, song identifiers, section labels, owners' answers, confidence
cutoffs, fitted thresholds or edited chords enter it.

1. Work on complete bars in 4/4 with constant decoded key through the next downbeat
   when present. Require one decoded triad A on beats 1–2. The screening task is a
   missed split on beat 3 in a decoded A A A A bar. Never replace a detected change.
2. Keep the estimated chord and the chroma maxima separate. A low-register cue
   requires unique nonzero peaks on 2, 3, 4 with the root of A strongest on 2 and 3
   and a different pitch class on 4. A peak in a mixture is not a bass transcription.
3. Estimate B independently by maximizing the sum of the upper-input log scores
   on beats 3 and 4 across **all** major and minor triads. Require a unique winner
   rooted at the low peak on 4. For d(t) = log P_upper(B) − log P_upper(A), require
   d(2) < 0, d(4) > 0 and d(3) > [d(2) + d(4)] / 2. This tests whether the relative
   evidence has already crossed the midpoint of the observed shift by beat 3.
4. Challenge the chord emission on beat 3 alone with the upper-input network. Keep
   every other input, key emission, pooling edge, transition, grid and parameter fixed.
   Run the unrestricted decoder again. Require B B on 3–4 and zero outside-chord and
   key changes. Never use a constrained two-chord margin alone to decide a winner.
5. The output is a listening queue. Any edit remains with the musician. Compare a
   wider screen using only the isolated mask and a narrower one with the bass cue
   but without the upper alignment test. Compare equal-count listening against
   lowest confidence among the same held bars, breaking ties chronologically.
   Treat patch scores as hypothetical independent local substitutions, never as the
   result of a simultaneous decoder run.
6. Score retained external contrasts separately from private listening notes. Report
   exact time overlap, pooling captures by song. Also test matched examples with the
   same bass but three different reference timings (hold, change on beat 3, change
   on beat 4). Include an on-time bass control. Count false new changes and missed
   repairs alongside successful repairs. Only new human-reviewed recordings can
   establish transfer. Retain the deployed decoder and calibration.

## Additional timing experiment, exploratory

The difference between rerunning from rounded display times and exact times was
observed during development. Treat this as a separate, post-hoc study. Compare
the native rectangular mean with the integral of a piecewise constant function,
one feature cell of width one hop centred at each analysis frame. Keep the
beat grid fixed for the primary comparison. Test rounding, ±1 resampled sample
and ±50 ms at fixed meter and phase. Where frames exist, run the experimental
mean throughout a second automatic analysis as well. At a shared boundary in a
screened bar, also isolate a one-sample boundary shift, each chroma band separately,
and half weight for that frame in both means. No retuning on the controls.
