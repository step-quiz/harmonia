# Harmonia — closed decisions and next steps

> For an AI assistant that continues from a cold start. Talk to the owner in Catalan. He wants to go step by step, deciding at each one.

## Steps

- [x] **1. Research** (2026-12-27).
- [ ] **2. Engine, `?solution=1`, `?learn=1`** (built 2026-12-27; the owner has to try it with real recordings). Done when 10–15 songs are in `corpus/` and the accuracy on them is known.
- [ ] **3. Improve the engine with the corpus.** Also answers: shortest useful recording, best length, how much a phone speaker hurts.
- [ ] **4. Bank of songs and quiz** (default mode, for amateur pianists). Bank = verified learn songs turned into one JSON. Needs the exact alignment between the chart and the video: `video.inici` is within a few tenths of a second; plan a «tap on the first beat» tool.
- [ ] **5. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published.

## Closed decisions

Taken by the owner on 2026-12-27. Do not propose them again.

| Topic | Decision |
|---|---|
| Degrees | They follow the detected centre: minor centre, i–VI–III–VII; major centre, vi–IV–I–V. One reading, not two. The leading tone often tells which one it is, not always |
| Chord names | Do, La m |
| Learn mode | He types the loop, the site spreads it over the bars, he retouches the exceptions. One JSON with every song |
| Duration | The learn mode must also find the shortest and the best length: long recordings, trimmed by the site |
| Solution mode | Corrections stay in that browser |
| Quiz | Embedded YouTube video. In steps: centre, then major or minor, then the degree of each bar. After a mistake the student compares by ear, without limit, and a button shows the solution. Short optional explanations: some users know what a degree is and some do not |
| Colours | I, iii, vi alike; IV, V alike; ii between IV and V. By degree number, also in minor. The user can change them and turn them off |
| Audience | Amateur pianists by default; amateur singers with `?secondvoice=1` |
| Name | `harmonia` |

## Never checked

- [ ] A real phone, a real song. Everything so far is studio features, synthetic songs and a simulated microphone.
- [ ] YouTube: only tested against a stand-in of its API. On iPhone, playing the video with the microphone open may lower or spoil its sound.
- [ ] iPhone in general: recording, playback with the ring switch off, IndexedDB.

## Pending, small

- [ ] Texts of the pages: drafts, not read by the owner yet.
- [ ] Licence: no `LICENSE` or `LLICENCIA.md`. Ask whether it is the one of the other sites.
- [ ] Beat errors in the middle of a song (one beat too many or too few) cannot be repaired in the page.
- [ ] Hypermetre: a loop that starts in the middle of a row does not line up in columns.
