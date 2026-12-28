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

## RWC Popular, 100 songs (2026-12-28): engine unchanged

Plan in `PLA-RWC100.md`. .8 on 0-120 s of studio audio, chords: 50 even songs (development) 79.0 %, 43 odd ones (test) 81.1 %. Centre right 14/22 and 17/24 (18 in both if the user answers the question well); tempo 48/50 and 43/43. By bass (development): root 82.6 %, 3rd 69.3 %, 5th 46.3 %, other 22.8 %; ignoring the bass gives 84.9 % and 71.7 % for 3rd and 5th, but 70.7 % for roots.

Tried, none shipped:
- Pedal detector (same strongest bass note in 70 % of +-10 beats while the treble changes: treble only). Development 79.0 -> 80.0 %, test 81.1 -> 81.1 %, identical in every figure (not explained: check that it fires there), Rocket Man 91 -> 87.8 %.
- Network trained with inverted basses in 15 % of the samples: development 79.7 %, Billboard centre -0.9. With the detector, 80.1 %. Not run on the test songs.
- Fixed weight of the bass (0.3 to 0.8): no gain.

The odd songs have now been used once as a test: do not tune on them.

## «The Lazy Song» (2026-12-28): two recordings, engine .9

`corpus/2026-12-28.json`, same song and external speaker: through the page (YouTube + phone microphone) and with a separate recorder app. Charts: B F# E over and over (2+2+4 beats), twice B D# E, once C#m D#m E F#.

| | page's recording | recorder app |
|---|---|---|
| .8 in the page, as he got it | 60.3 % | not run |
| .8 repeated here | 65.8 % | 91.7 % |
| .9 | 75.5 % | 91.7 % |

- .8 put the beats half a beat early in the page's recording (off-beat strumming louder than the beat), so every F# was split. .9 gives the onsets their old weight back in `triaGraella` (8 -> 12). RWC: identical figures in development and test; right half in 15/15 slow development songs with 8 to 16, fewer below 8. The threshold for this song is 10.2, so the margin is small.
- Still wrong in both: D# major read as G#m or F#, and some F# read as B (6 of 26 beats in the app's recording, nearly all in the page's). Idea, not tried: average the chroma over the repeats of the loop before deciding.
- The page's own recording gives worse chords than the app's even on the right grid (fair comparison, both from `detall`: 75.5 % against 88.3 %; the rounding of `detall` costs the app's recording 3.4 points). Echo cancellation, noise suppression and gain were off. Cause unknown; one song only.
- He had saved the proposal unreviewed, so the page showed 100 %.

## Never checked

- [ ] The page's own microphone on a real phone: only simulated. Files recorded with another app do work.
- [ ] Title and artist from oEmbed: CORS checked for the origin of the site with an external tester (2026-12-28); in the page, tested with a stand-in of the answer.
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
