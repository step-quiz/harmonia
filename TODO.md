# Harmonia: decisions and open points

> Talk to the owner in Catalan. He wants to go step by step, deciding at each one. What was tried before: `changes.md`.

## Steps

- [ ] **1. Engine, `?solution=1`, `?learn=1`.** Built. Done when 10–15 songs are in `corpus/` and the accuracy on them is known. Now: 4 songs, 6 recordings.
- [ ] **2. Improve the engine with the corpus.** In progress: the bench of 20 songs (below). Other songs, one at a time (`corpus/README.md`). The learn mode must also tell the shortest useful recording and the best length.
- [ ] **2b. Structure of the song.** New goal of the owner (2026-12-28), in parallel: find the intro, verses, choruses, bridge and outro (I V1 C V2 B C V3 C O, or simpler), because the user does not want to see the same chords three times. He wants to see the structure, and then to learn the chords of each part. Being studied; nothing decided.
- [ ] **3. Bank of songs and quiz** (default mode, for amateur pianists). Bank = verified learn songs turned into one JSON. Needs the exact alignment between the chart and the video: `video.inici` is within a few tenths of a second; plan a «tap on the first beat» tool.
- [ ] **4. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published.

## Bench of 20 songs

Approved by the owner on 2026-12-28. Twenty pop, rock and soul songs recorded once by him through his Bluetooth speaker, so that every version of the engine is tested on the same real sound. The list, with links and lengths, is in his review page (private artifact «Harmonia: banc de proves amb 20 cançons»).

Now: he records them with the recorder app and attaches them to the chat, five at a time. Next, for whoever receives them:

1. `detalla` of each file; fit the chart to it; bars where two sources disagree, or that do not fit, go to a short list with their second, and he decides them by ear. They do not count until then.
2. `tools/banc.js`: table of the engine per song and mean. Then the GitHub workflow: the 12 songs on every push to `main`, and on any branch from a button (`workflow_dispatch`). He pastes the file by hand.
3. Five of the songs again, from the YouTube link with the new recorder.

Rules:

- **12 to work with, 8 closed.** Of the closed ones only the mean is looked at, once per version, just before publishing. Their answers and `detall` never enter the repository, which is public: he keeps the file and attaches it. Do not write here which ones they are.
- **When a change ships:** the mean of the 12 rises, and neither Billboard nor RWC drops. If the rise is under 2 points, Billboard decides: with 20 songs, 1–2 points are noise (93 of RWC: 0.5–1; 442 of Billboard: under 0.5). If the mean of the 8 drops by more than 2 points, it does not ship.
- **Twenty songs do not train a network.** They measure, tune the few parameters that have a musical reading, and show how his equipment colours the sound. Later: retrain on the usual songs coloured in the same way, after correcting the 10 of them whose annotation is a semitone off.
- **Answers:** McGill Billboard (10 songs), the annotations of New York University (7; no licence stated: never commit their files, only the checked answer in degrees) and, for the 3 newest, voted tabs that agree.
- **Recording:** speaker and phone always in the same place, half volume, the app he used for «The Lazy Song», no noise reduction or automatic gain, WAV or MP3 of 128 kbps or more, one file per song, the version of the list. He keeps the files. To learn how much the place of the phone changes the sound: «Will You Love Me Tomorrow» three times (as the others, again without touching anything, and with the phone half a metre away).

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

- [ ] **Weak chords in a loop.** «The Lazy Song» repeats B F# E and B D# E: many F# are read as B, and D# major as G#m. Idea proposed to the owner on 2026-12-28, waiting for his answer: average the chroma over the repeats of the loop before deciding, beyond the ±4 beats of `plega`. Tried apart: in the page's recording of that song F# still comes out as B; it can only help when the sound is good.
- [ ] **Chords with the 3rd or the 5th in the bass** (69 % and 46 % right in RWC, against 83 % with the root). Without the bass they rise to 85 % and 72 %, but root-position chords fall to 71 %.
- [ ] **Page or recorder app?** With the recorder of 2026-12-28 the page gives the same as the app on «The Lazy Song» (90.9 and 90.0 %, `changes.md`). One song: to be checked with five of the bench.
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
- [ ] Never checked on a real phone: tapping the bars with a finger. Recording from the page worked on his Android (two songs) with the recorder used until 2026-12-28.
- [ ] Title and artist from YouTube: the permission of the server is checked for the site's origin; in the page, only tested with a stand-in.
- [ ] Never checked on iPhone: recording (which of the types of `MENES`, in `js/so.js`, passes the test there), playback with the ring switch off, IndexedDB, and the sound of the video while the microphone is open.
