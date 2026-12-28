# Harmonia: decisions and open points

> Talk to the owner in Catalan. He wants to go step by step, deciding at each one. What was tried before: `changes.md`.

## Steps

- [ ] **1. Engine, `?solution=1`, `?learn=1`.** Built. Done when 10–15 songs are in `corpus/` and the accuracy on them is known. Now: 9 songs, 12 recordings.
- [ ] **2. Improve the engine with the corpus.** In progress: the bench of 20 songs (below). Other songs, one at a time (`corpus/README.md`). The learn mode must also tell the shortest useful recording and the best length.
- [ ] **2b. Parts of the song.** Goal of the owner (2026-12-28): the user does not want to see the same chords three times; he wants to see the structure and then learn the chords of each part. Built in .10 as he approved it: the map on top, each part once, with guessed names that he can change. Next: he tries it with songs he knows. Open, below: «Parts».
- [ ] **3. Bank of songs and quiz** (default mode, for amateur pianists). Bank = verified learn songs turned into one JSON. Needs the exact alignment between the chart and the video: `video.inici` is within a few tenths of a second; plan a «tap on the first beat» tool.
- [ ] **4. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published.

## Bench of 20 songs

Approved by the owner on 2026-12-28. Twenty pop, rock and soul songs recorded once by him through his Bluetooth speaker, so that every version of the engine is tested on the same real sound. The list, with links and lengths, is in his review page (private artifact «Harmonia: banc de proves amb 20 cançons»).

Done: the first five («Ain't No Sunshine», «Will You Love Me Tomorrow», «Dock of the Bay», «I Want You Back», «Unchained Melody»), in `corpus/2026-12-28-3.json`. Next, for whoever receives the others:

1. He records them with the recorder app and attaches them to the chat, five at a time.
2. `detalla` of each file; fit the chart to it (for McGill Billboard, one offset and one scale leave every line within 0.1–0.2 s); bars where two sources disagree, or that do not fit, go to a short list with their second, and he decides them by ear. They do not count until then.
3. The GitHub workflow: `node tools/avalua-corpus.js` with the 12 songs on every push to `main`, and on any branch from a button (`workflow_dispatch`). He pastes the file by hand.
4. The first five again, from the YouTube link with the page's recorder.

Rules:

- **12 to work with, 8 closed.** Of the closed ones only the mean is looked at, once per version, just before publishing. Their answers and `detall` never enter the repository, which is public: he keeps the file and attaches it. Do not write here which ones they are.
- **When a change ships:** the mean of the 12 rises, and neither Billboard nor RWC drops. If the rise is under 2 points, Billboard decides: with 20 songs, 1–2 points are noise (93 of RWC: 0.5–1; 442 of Billboard: under 0.5). If the mean of the 8 drops by more than 2 points, it does not ship.
- **Twenty songs do not train a network.** They measure, tune the few parameters that have a musical reading, and show how his equipment colours the sound. Later: retrain on the usual songs coloured in the same way, after correcting the 10 of them whose annotation is a semitone off.
- **Answers:** McGill Billboard (10 songs), the annotations of New York University (7; no licence stated: never commit their files, only the checked answer in degrees) and, for the 3 newest, voted tabs that agree.
- **Recording:** speaker and phone always in the same place, half volume, the app he used for «The Lazy Song», no noise reduction or automatic gain, WAV or MP3 of 128 kbps or more, one file per song, the version of the list. He keeps the files. With the speaker 15 cm from the phone and the volume at 40 % the five first ones lost 2 points against the disc, so the test with the phone in other places is no longer needed.

## Second group: Jorge Drexler

Suggested by the owner on 2026-12-28: well recorded and mixed, rich harmony with wind arrangements, a very clear voice, and he knows all the songs, so he is the reference. Proposed to him, not answered yet: a group apart from the 20, with its own figure, so that tuning for it cannot spoil ordinary pop; he picks five different ones (simple, modulating, full of sevenths, with winds, the hardest). They will show how much the engine loses by hearing only major and minor triads, and whether sevenths are worth training. The clear voice also makes them good for `?secondvoice=1` (melody).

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
| Parts | Map of the song on top, each part once under it, with guessed names that he can change by tapping them (2026-12-28) |
| Copies | The site is the only copy; the private artifact is abandoned |

## Open problems of the engine

Most useful first. Figures and failed attempts: `changes.md`.

- [ ] **Short chords.** One beat, 74 % right; a bar or more, 94 %. «I Want You Back» (a chord per beat in half of its bars) stays at 65 %, and 76 % with the disc's chroma and the right beats: it is the decoder, not the sound.
- [ ] **Tempo of «I Want You Back»**: 131 for 98 (4/3). Slow grids fit fast harmony better than they should (`encaix`). Scoring each family of tempos by the member that is finally chosen gives 79, wrong too. Any change needs the RWC figures: ask him for `rwc100.json.gz`. Its 2/4 bars also break the bar line, which the engine takes as constant.
- [ ] **Weak chords in a loop.** «The Lazy Song» repeats B F# E and B D# E: many F# are read as B, and D# major as G#m. Averaging the repeats does not solve it (`changes.md`, .10).
- [ ] **Parts.** (a) In a slow song counted at double tempo the parts come out in halves; «la meitat» fixes it («Unchained Melody»). (b) «Ain't No Sunshine»: every verse starts two bars early, because it ends as it begins; the voice would tell, and the engine does not listen to it. (c) Names: right two times out of three. (d) Loudness, drums and voice are not used: Billboard has no audio, so any such cue has to be checked with his recordings.
- [ ] **Chords with the 3rd or the 5th in the bass** (69 % and 46 % right in RWC, against 83 % with the root). Without the bass they rise to 85 % and 72 %, but root-position chords fall to 71 %.
- [ ] **Page or recorder app?** With the recorder of 2026-12-28 the page gives the same as the app on «The Lazy Song» (`changes.md`). One song: to be checked with the first five of the bench.
- [ ] **Beat or off-beat**: right in .9 for that song by a small margin (onset weight 12; it needs 10.2).
- [ ] **Centre in natural minor and Mixolydian**: right only half of the time (table in `README.md`). Few such songs in the corpora: it needs the owner's. Suggested next: «Royals» (Lorde).
- [ ] Octave of the tempo: slow songs come out doubled (137 for 68). The user fixes it with one tap («la meitat»). Tried on the Billboard: beats per chord barely help to choose the level (77 % → 79 % right), and songs at 60–75 bpm would still be doubled. If his JSON files show it often (`motor.primer` against `real`), lower the prior of `ritme.js`.
- [ ] Chords without a third (Do11, sus) come out as ii or II: the triads that the engine knows cannot say it. The doubt is marked; the user types «Do11». A suspended class would need training data with that label (Billboard has it).
- [ ] Speech before the music (first 10 s of the video of «Hello») gets chords, all doubtful. Silence is dropped since .10.
- [ ] Beat errors in the middle of a song (one beat too many or too few) cannot be repaired in the page.
- [ ] Hypermetre: a loop that starts in the middle of a row does not line up in columns.

## Site: open and never checked

- [ ] Texts of the pages: drafts, not read by the owner yet.
- [ ] Licence: no `LICENSE` or `LLICENCIA.md`. Ask whether it is the one of the other sites.
- [ ] Ask the owner: in his reviewed JSON of «Hello» (external speaker; not in `corpus/`) he confirmed bars that seem half a bar late against the chart. The corpus keeps the chart's.
- [ ] Never checked on a real phone: tapping the bars with a finger. Recording from the page worked on his Android (two songs) with the recorder used until 2026-12-28.
- [ ] Title and artist from YouTube: the permission of the server is checked for the site's origin; in the page, only tested with a stand-in.
- [ ] Never checked on iPhone: recording (which of the types of `MENES`, in `js/so.js`, passes the test there), playback with the ring switch off, IndexedDB, and the sound of the video while the microphone is open.
