# Harmonia — closed decisions and next steps

> For an AI assistant that continues from a cold start. Talk to the owner in Catalan. He wants to go step by step, deciding at each one.

## Steps

- [x] **1. Research** (2026-12-27).
- [ ] **2. Engine, `?solution=1`, `?learn=1`** (built 2026-12-27; rebuilt the same day: he tried the first version and it made him do all the work; now it starts with a full proposal). Done when 10–15 songs are in `corpus/` and the accuracy on them is known.
- [ ] **3. Improve the engine with the corpus.** Started with the first song (2026-12-27.4: network for the chords, more weight for the centre evidence, calibrated doubts). Second song, «Rocket Man» (2026-12-27.5): wrong tempo, 4/3 of the real one; now harmony votes, and the user can tap the bars. Third, «Hello» (.7): recorded with the phone's own speaker; wrong tempo (103 for 79) and relative major. The JSON had no data to find out why: now it carries `detall`. He then recorded it through an external speaker with another app (`corpus/2026-12-27-4.json`): tempo right, chords 95 %. He used another app because opening the microphone in the site made the music sound strange: cause unknown, ask whether the speaker is Bluetooth (Android may switch it to call mode when a page opens the microphone). Also answers: shortest useful recording, best length, how much a phone speaker hurts.
- [ ] **4. Bank of songs and quiz** (default mode, for amateur pianists). Bank = verified learn songs turned into one JSON. Needs the exact alignment between the chart and the video: `video.inici` is within a few tenths of a second; plan a «tap on the first beat» tool.
- [ ] **5. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published.

## Closed decisions

Taken by the owner on 2026-12-27. Do not propose them again.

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

The private artifact is not updated any more (assistant's proposal, told to him on 2026-12-27 when he asked what it was for): the site is the only copy.

Tried for «Hello» and dropped: training the chord network with false bass notes and very uneven gains, to imitate a phone speaker (six variants, ±0.3 points everywhere, Fa m no better); using the share of doubts to detect a wrong tempo (it does not tell right from wrong grids); always offering the relative key when the centre is doubtful (+1 point at 30 s, nothing at 60 s).

## Never checked

- [ ] The page's own microphone on a real phone: only simulated. Files recorded with another app do work.
- [ ] YouTube: only tested against a stand-in of its API. On iPhone, playing the video with the microphone open may lower or spoil its sound.
- [ ] iPhone in general: recording, playback with the ring switch off, IndexedDB.

## Pending, small

- [ ] Texts of the pages: drafts, not read by the owner yet.
- [ ] Licence: no `LICENSE` or `LLICENCIA.md`. Ask whether it is the one of the other sites.
- [ ] Octave of the tempo: slow songs come out doubled (137 for 68). The user fixes it with one tap («la meitat»). Tried on the Billboard: beats per chord barely help to choose the level (77 % → 79 % right), and songs at 60–75 bpm would still be doubled. If his JSON files show it often (`motor.primer` against `real`), lower the prior of `ritme.js`.
- [ ] Centre in natural minor and Mixolydian: right only half of the time (table in `README.md`). The corpus (1958–1991) has few of those songs: it needs the owner's. Suggested next: «Hello» (Adele) and «Royals» (Lorde).
- [ ] Chords without a third (Do11, sus) come out as ii or II: the triads that the engine knows cannot say it. The doubt is marked; the user types «Do11». A suspended class would need training data with that label (Billboard has it).
- [ ] Silence or speech before the music (first 10 s of the video of «Hello») gets chords, all doubtful. It should be «cap acord».
- [ ] Beat errors in the middle of a song (one beat too many or too few) cannot be repaired in the page.
- [ ] Hypermetre: a loop that starts in the middle of a row does not line up in columns.
