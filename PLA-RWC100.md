# PLA-RWC100: fix the pedal-bass weakness with 100 real songs

Handoff for a cold-start Claude. Written 2026-12-28. **Talk to the owner (David) in Catalan.** He knows maths, algorithms, C and harmony; give numbered steps for anything he must do in Git or Colab. Repo: `github.com/step-quiz/harmonia` (public; clone it). Read `CLAUDE.md`, `README.md`, `TODO.md`, `changes.md` (if uploaded) first. Engine version now: `2026-12-27.8`.

## 1. Inputs

- `rwc100.json.gz`, attached by David: `{ "RWC_P001": detall, … }`, first 120 s of each song. `detall` is the output of `A.detalla(A.prepara(x, 22050))`: frame chroma + onset curve, no audio. Whole analysis, tempo included: `A.analitza(A.desdetalla(d))` with `A = require('./js/motor/analisi.js')`.
- Annotations: `git clone --depth 1 https://github.com/rwc-music/rwc-annotations` (CC BY-NC 4.0; David approved the read-only clone).
  - `01_annotations_preprocessed/chords/RWC-P/RWC_P###.csv`: `t_start;t_end;chord` (Harte labels: `F:maj/3`, `G:maj/2`, `N`). Times match the audio.
  - `01_annotations_preprocessed/beats/RWC-P/`: `t;beat`.
  - `01_annotations_preprocessed/MIDI_aligned/RWC-P/*.mid`: key signature meta event `FF 59 02 sf mi` (sf signed sharps, mi 1 = minor). It is the only key annotation. `(0,0)` is often a default: trust it only if the chords agree.
- If he has no file yet: the Colab cell is in the chat of 2026-12-28. Script: for each `RWC_P*.wav` of `RWC-P.zip` (zenodo.org/records/18656623), decode 120 s mono 22,050 Hz with ffmpeg and store `detalla(prepara(x))`.

Never commit audio, RWC annotations or `rwc100.json` to the repo. If RWC data ends up training shipped weights, tell David first: CC BY-NC needs credit and non-commercial use.

## 2. Baseline (.8 untouched, 0–120 s, chords = % of time with right maj/min triad)

| Song | True centre | Proposed | Chords .8 | Chords .1 |
|---|---|---|---|---|
| 061 | Mi menor | ok | 72.4 | 70.6 |
| 009 | Mi menor | ok | 83.4 | 84.1 |
| 033 | La menor | ok | 54.2 | 49.7 |
| 034 | Sol menor | Si♭ major, asks, right one offered | 82.4 | 85.4 |
| 097 | La menor | ok | 65.8 | 74.0 |
| 091 | Fa menor | ok | 91.1 | 91.1 |
| 011 | Re menor | Fa major, asks, right one offered | 88.3 | 73.6 |
| 014 | Re major | ok | 93.6 | 93.5 |
| 032 | Mi major | ok | 86.7 | 86.7 |
| 055 | Do major | ok | 92.0 | 92.1 |

Mean chords: .1 80.1, .8 81.0. Centre right without asking: .1 9/10, .8 8/10. So .4–.8 barely helped on independent songs. Reproduce this table first; if it differs, your scoring differs. 034 has bars of 5 and 6 pulses: ignore its tempo.

Scoring: `A.puntua(result, { temps, acord, centre })`; codes: root + 12 if minor, `-1` = N, 24+ = other (ignored). Map `maj, 7, 9, 11, 13, 6, sus*?`: only labels starting with maj/7/9/11/13/6 → major, `min*` → minor, the rest ignored; drop the bass after `/`.

## 3. The problem

**Pedal bass.** 033: `F:maj/3` and `G:maj/2` over a held La are heard as La m (46 of ~50 s of errors). 097: `D:min/5` (La in the bass) heard as Sol or Fa. The chord network introduced in .4 (`xarxa` in `taules.js`, 24 inputs, 32 ReLU, trained by `tools/entrenament/entrena.py` on the McGill Billboard) seems to trust the bass too much; it was adopted while looking at one song, «Elefants». This is a hypothesis: check it.

## 4. Plan

1. **Split** the 100 songs: even numbers = development, odd = test. The 10 above were already seen: report test figures without 009, 011, 033, 055, 061, 091, 097. Do not look at per-song test results until step 5.
2. **Measure** .8 on development: chords, centre (where a reliable key exists), tempo family; separately for root-position chords and for each inversion/foreign bass. That tells how much pedal really costs.
3. **Try**, one at a time:
   - `greus` option of `descodifica` (0–1, weight of the bass-aware network): fixed 0.3–0.8 instead of `fiabilitatGreus`. Cheapest.
   - Detect a pedal: same strongest bass note for ≥ 2 bars while the treble changes; there, use the network without bass (`barreja` with g = 0).
   - Retrain with bass augmentation: replace the bass by that of the previous chord or by the tonic in 10–20 % of samples (`xarxa()` in `entrena.py`; needs the Billboard clone given in its header, numpy and scipy). Random false bass notes were already tried: no gain.
4. **Keep** a change only if development improves and none of these drops: Billboard held-out half (`tools/entrenament/avalua.js`: 60 s 84.4 / 80.8 / 70.5), `node tools/avalua-corpus.js`, `node tests/run-all.js`.
5. **Test once** on the odd songs. Report before/after honestly, even if there is no gain.
6. If it ships: bump `VERSIO`; if the network changed, refit `dubtes.js` and `centre.js`; update `README.md`, `TODO.md`, `changes.md`; deliver a ZIP with paths from the repo root (skill `web-step-quiz`) for `_uploads`, with numbered steps. Never `[skip ci]` in the commit message. If it does not ship, write what was tried in `TODO.md`.

## 5. Also pending

- David's reviewed JSON of «Hello» (centre Fa menor) is not in `corpus/` yet: attached in the chat of 2026-12-27; bars probably half a bar late and Do m at second 60. Ask him.
- Bluetooth speaker + microphone opened by the page sounds strange: cause unknown.
- The private artifact is not maintained any more: the site is the only copy.
