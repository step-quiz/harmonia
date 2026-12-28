# Harmonia: decisions and open points

> Talk to the owner in Catalan. He wants to go step by step, deciding at each one. What was tried before: `changes.md`.

## Steps

- [ ] **1. Engine, `?solution=1`, `?learn=1`.** Built. Done when 10–15 songs are in `corpus/` and the accuracy on them is known. Now: 4 songs, 6 recordings.
- [ ] **2. Improve the engine with the corpus.** In progress, one song at a time (`corpus/README.md`). The learn mode must also tell the shortest useful recording and the best length.
- [ ] **3. Bank of songs and quiz** (default mode, for amateur pianists). Bank = verified learn songs turned into one JSON. Needs the exact alignment between the chart and the video: `video.inici` is within a few tenths of a second; plan a «tap on the first beat» tool.
- [ ] **4. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published.

## Closed decisions

Taken by the owner. Do not propose them again.

| Topic | Decision |
|---|---|
| Degrees | They follow the detected centre: minor centre, i–VI–III–VII; major centre, vi–IV–I–V. One reading, not two. The leading tone often tells which one it is, not always |
| Chord names | Do, La m |
| Learn mode | It starts with a full proposal (centre, bars, chords); he corrects, confirms or refines it. This replaces his first choice, typing the loop, which survives as a folded tool. One JSON with every song |
| Duration | The learn mode must also find the shortest and the best length: long recordings, trimmed by the site |
| Solution mode | Corrections stay in that browser |
| Quiz | Embedded YouTube video. In steps: centre, then major or minor, then the degree of each bar. After a mistake the student compares by ear, without limit, and a button shows the solution. Short optional explanations: some users know what a degree is and some do not |
| Colours | I, iii, vi alike; IV, V alike; ii between IV and V. By degree number, also in minor. The user can change them and turn them off |
| Audience | Amateur pianists by default; amateur singers with `?secondvoice=1` |
| Name | `harmonia` |
| Doubtful centre | The engine asks between two centres instead of leaning towards minor (2026-12-27.6). The proposal does not change |
| Copies | The site is the only copy; the private artifact is abandoned |

## Open problems of the engine

Most useful first. Figures and failed attempts: `changes.md`.

- [ ] **Weak chords in a loop.** «The Lazy Song» repeats B F# E and B D# E: many F# are read as B, and D# major as G#m. Idea proposed to the owner on 2026-12-28, waiting for his answer: average the chroma over the repeats of the loop before deciding, beyond the ±4 beats of `plega`.
- [ ] **Chords with the 3rd or the 5th in the bass** (69 % and 46 % right in RWC, against 83 % with the root). Without the bass they rise to 85 % and 72 %, but root-position chords fall to 71 %.
- [ ] **The page's own recording is worse than a recorder app's**: same song and speaker, 75.5 % against 88.3 % of the chords (.9, both from `detall`). Echo cancellation, noise suppression and gain were off. The owner also heard the music sound strange when the page opened the microphone. Cause unknown: ask whether the speaker is Bluetooth (Android may switch it to call mode).
- [ ] **Beat or off-beat**: right in .9 for that song by a small margin (onset weight 12; it needs 10.2).
- [ ] **Centre in natural minor and Mixolydian**: right only half of the time (table in `README.md`). Few such songs in the corpora: it needs the owner's. Suggested next: «Royals» (Lorde).
- [ ] Octave of the tempo: slow songs come out doubled (137 for 68). The user fixes it with one tap («la meitat»). Tried on the Billboard: beats per chord barely help to choose the level (77 % → 79 % right), and songs at 60–75 bpm would still be doubled. If his JSON files show it often (`motor.primer` against `real`), lower the prior of `ritme.js`.
- [ ] Chords without a third (Do11, sus) come out as ii or II: the triads that the engine knows cannot say it. The doubt is marked; the user types «Do11». A suspended class would need training data with that label (Billboard has it).
- [ ] Silence or speech before the music (first 10 s of the video of «Hello») gets chords, all doubtful. It should be «cap acord».
- [ ] Beat errors in the middle of a song (one beat too many or too few) cannot be repaired in the page.
- [ ] Hypermetre: a loop that starts in the middle of a row does not line up in columns.

## Site: open and never checked

- [ ] Texts of the pages: drafts, not read by the owner yet.
- [ ] Licence: no `LICENSE` or `LLICENCIA.md`. Ask whether it is the one of the other sites.
- [ ] Ask the owner: in his reviewed JSON of «Hello» (external speaker; not in `corpus/`) he confirmed bars that seem half a bar late against the chart. The corpus keeps the chart's.
- [ ] Never checked on a real phone: tapping the bars with a finger. Recording from the page works on his Android (two songs).
- [ ] Title and artist from YouTube: the permission of the server is checked for the site's origin; in the page, only tested with a stand-in.
- [ ] Never checked on iPhone: recording, playback with the ring switch off, IndexedDB, and the sound of the video while the microphone is open.
