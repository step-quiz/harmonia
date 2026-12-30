# Harmonia: decisions and open points

> Talk to the owner in Catalan. He wants to go step by step, deciding at each one. What was tried before: `changes.md`.

## Start here (2026-12-30, engine .18)

The conversation that built everything up to .15 is closed for good, at the owner's wish. Nothing was left half done in the repository. Keep this section short and true at the end of every conversation.

- **Two lines of work:** the interface («The interface», below), which needs only this repository, and the engine («Open problems of the engine»). On 2026-12-30 he said that he likes everything of the interface so far, and put the engine first: what he wants there, in «Next in the engine».
- **His motto for the interface**, 2026-12-29: «keep it simple, user-friendly, apple style, nice and easygoing». The page before it, with everything on show, was «frustrating, overwhelming» to him.
- **For the engine, ask him first for `harmonia-PRIVAT-no-pujar-a-GitHub.zip`** (24 MB; only he has it). It holds his recordings, the timed answers, the list of closed songs and the scripts that measure a version against another; its README says how to set it up in five minutes and which figures must come out. Unpack it outside the clone. Without it, only `corpus/` and Billboard can be measured. Second edition, 2026-12-29: «Dock of the Bay» and «I Want You Back» carry the chords that he decided by ear, so its figures are higher than those of the first one, which are the ones in `changes.md` up to .16. Its README gives what must come out with .15 and .16; with .18 the last lines are: closed (8) 91.7 / 91.9, his recordings (20) 86.5 / 88.0. Nothing of the kit goes into the repository; the only exception, allowed by him on 2026-12-30, is `renderitza.c`.
- **Ask him too for `rwc100.json.gz`** if the change can move beats, chords or centre: `node tools/avalua-rwc.js` (`corpus/README.md`).
- **How he works.** On an Android phone nearly always: short messages, the result first. Send him a line every time something is finished; he complained once of an hour of silence. One to four decisions go in one multiple-choice dialog; five or more, in a review page (skill `artifact-revisio`). Deliveries: skill `web-step-quiz` (a ZIP for `_uploads/`, with the numbered steps every time). He plays the music through a Bluetooth speaker and records it with an app, and answers musical doubts by ear: give him the second, or a short MP3 of the place.
- **Branches.** `openai` (until 2026-12-29, `MILLORES-MOTOR-OPENAI`) is another AI's work, and he opened it to us: read up to `179ea7d` (2026-12-29); what served came in with .14, and its last pack gave nothing (`changes.md`, .16). `MILLORES-MOTOR-CHATGPT` was closed to us until he opened it on 2026-12-29, but that day it was not on GitHub.
- **Waiting for him:** nothing urgent. Two or three songs of batch 1 again, from the YouTube link, to settle a doubt of his («Page or recorder app?», below).

## The interface

Rebuilt on 2026-12-29 after his motto (above), from a working prototype that he approved. What is left:

- [ ] **On a real phone and on the iPad.** He likes all of it so far (2026-12-30). We have only run the new screen in Chrome on a computer, at the sizes of a phone (upright and on its side) and of an iPad. To look at on a real one: the sound of the chords against the song, the system's back button, dragging the line of the song, and whether a slow phone keeps up. «Al piano» has never been on an iPad: full screen (the system's own close button may cover the top left corner), wake lock, a page-turner pedal.
- [ ] **Texts of the pages**: drafts, none read by him, and nearly all are new. Ask him whether he wants them in an artifact or on the site (`?frases=1`).
- [ ] **Songs from YouTube, reopened** (2026-12-29; he had tried «Cocaine» on the iPad and could only hear the chords): only tested with a simulated player, never with YouTube nor on an iPad. To look at: whether Safari lets the page's chords sound over the video, whether ▶ starts it without touching it, what an advertisement does to the clock, and how far the chords are from the song (`video.inici`; the «tap on the first beat» of step 3 would settle it).
- [ ] The quiz will inherit the settings, and the screen of a song too.
- [ ] Next version of the engine: stop guessing the names of the parts (`parts.js`, `taules-parts.js`, `tools/entrenament/parts.py`). The page only uses letters.

## Steps

- [ ] **1. Engine, `?solution=1`, `?learn=1`.** Built. 16 songs in `corpus/`, 19 entries.
- [ ] **2. Improve the engine with recordings.** In progress; the bench of 20 is complete, and there are 35 songs with answers (29 recorded through his speaker), most of them only in the private kit. The learn mode must also tell the shortest useful recording and the best length.
- [ ] **2b. Parts of the song.** Goal of the owner (2026-12-28): the user does not want to see the same chords three times; he wants to see the structure and then learn the chords of each part. Built in .10, compared by ear and moved by hand since .14, in «Tota la cançó» since the new screen. Next: he tries it with songs he knows. Open, below: «Parts».
- [ ] **3. Bank of songs and quiz** (default mode, for amateur pianists). Bank = verified learn songs turned into one JSON. Needs the exact alignment between the chart and the video: `video.inici` is within a few tenths of a second; plan a «tap on the first beat» tool.
- [ ] **4. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published. Drexler's clear voice makes his songs good for it.

## Recordings

34 songs with timed answers in the private kit; the owner's six and batch 1 of the bench are also in `corpus/` (chroma, no audio). Chords with .18:

| Group | Songs | Chords | What to know |
|---|---|---|---|
| **Bench, closed** | 8 songs | **92 %** | The exam of every version: 80 % with .14, 89 % with .15 and .16, 91 % with .17, 92 % with .18 |
| Bench, batch 1 | Ain't No Sunshine, Will You Love Me Tomorrow, Dock of the Bay, I Want You Back, Unchained Melody | 89 % | |
| Bench, batch 2 | Back to Black (first 2:35), …Baby One More Time, All of Me, Piano Man, Someone Like You | 86 % | |
| Bench, batches 3 and 4, open | Don't Leave Me This Way, Torn | 92 % | |
| Jorge Drexler | El pianista del gueto de Varsovia, La edad del cielo, Sea, Alto el fuego, Horas | 85 % | |
| Carole King | So Far Away, It's Too Late, Way Over Yonder | 82 % | «Natural Woman» is apart, in `corpus/2026-12-29-2.json`: its answer began as the engine's proposal |
| The owner's six | from his files; through his speaker, simulated | 82; 81 % | |

**Rules of the bench** (20 pop, rock and soul songs; approved by him on 2026-12-28; list, links and lengths in his private review page and in the kit):

- **12 to work with, 8 closed.** Of the closed ones only the mean is looked at, once per version, just before publishing (the tools of the kit see to it). Do not write here which ones they are.
- **When a change ships:** the mean of the open recordings rises, and neither Billboard nor RWC drops. If the rise is under 2 points, Billboard decides: with 20 songs, 1–2 points are noise (93 of RWC: 0.5–1; 442 of Billboard: under 0.5). If the mean of the 8 drops by more than 2 points, it does not ship.
- **Twenty songs do not train a network.** They measure, and tune the few parameters that have a musical reading.
- **Answers:** McGill Billboard (10 songs), the annotations of New York University (7; no licence stated: never commit their files, only the checked answer in degrees) and, for the 3 newest, voted tabs that agree. Bars where two sources disagree go to a short list with their second, and he decides by ear.
- **How he records:** speaker 15 cm from the phone, volume at 40 %, recorder app, no noise reduction or automatic gain, MP3 of 128 kbps or more. Several songs in one file are fine.
- **Spotify.** Its user guidelines forbid recording its music and feeding it to machine learning models (read on 2026-12-28). He has been told: whether to go on is his decision.
- Still to do: a GitHub workflow that runs `node tools/avalua-corpus.js` on every push (he pastes the file by hand).

**Jorge Drexler**, suggested by him: rich harmony, and he knows all the songs. A group apart, so that tuning for it cannot spoil ordinary pop. Answers: «Cancionero para guitarra: Jorge Drexler» (TUMP, Montevideo, 2002), 24 songs checked with the author; he has the scan. **All rights reserved: neither the scan nor its chords ever enter this repository, only figures.** A dash joins chords of the same bar; a chord that lasts longer than a bar is written once; «Requinto en el N» = capo, N semitones up (La edad del cielo and Madre Tierra 3; Edén, Un país con el nombre de un río and Uno 2; Crece 1). No chord names in Aquellos tiempos, Luna del Cabo, Un país con el nombre de un río and Vaivén. What repeats in the errors: a major chord over its 3rd read as the minor chord of the bass note; chords without third, with 6th and 9th; diminished, half-diminished and minor sixth chords.

**The owner's six songs** («Darío», «Abril», «Violeta», «Fotut mirall», «Germana meva», «Carnaval»): `corpus/2026-12-29.json`, from his MP3 and his scores. **Chords and audio may be public** (his decision), but the audio only enters the repository when step 3 is built: they can be the first songs of the bank, without YouTube and with exact timing. Decided by him: the end of «Abril» is only percussion, and its Am and D/F♯ are La m7 and Re7/Fa♯, although the score does not say so; the solo of «Violeta» goes over the chords of the verse; the centre of «Fotut mirall» is Sol menor, and that of «Darío», Si menor (the engine proposes Re major and asks between the two); the second bar of the verse of «Germana meva» is Do maj7 and, halfway, Sol sus4 9; there are no separate tracks. What fails: solos read as chords; Fmaj7 over a C pedal read as Do; A♭/B♭ as La♭.

**Carole King**, asked for by him because of the suspended chords. Answers: Isophonics (Queen Mary University of London, <https://isophonics.net>), without a licence: never commit them.

**His loudspeaker, measured** from a sweep: +12 dB at B2 (123 Hz) and +8 at B♭2, −9 at G2, −22 at E2, −40 at D2; flat within 5 dB from 300 Hz to 12 kHz; reverberation 0.2 s. A file filtered with that response matches what he records, so any disc can be turned into one of his recordings (the kit does it). Since .15 the engine corrects it blindly.

## Closed decisions

Taken by the owner. Do not propose them again.

| Topic | Decision |
|---|---|
| Degrees | They follow the detected centre: minor centre, i–VI–III–VII; major centre, vi–IV–I–V. One reading, not two. The leading tone often tells which one it is, not always |
| Chord names | Do, La m |
| Learn mode | It starts with a full proposal (centre, bars, chords); he corrects, confirms or refines it. This replaces his first choice, typing the loop, which survives as a folded tool. The same screen as the solution mode, and it asks more (2026-12-29). One JSON with every song |
| Duration | The learn mode must also find the shortest and the best length: long recordings, trimmed by the site |
| Solution mode | Corrections stay in that browser. So do the last 10 recordings; songs from YouTube are heard from the video itself, never from a copy (2026-12-29) |
| Quiz | Embedded YouTube video. In steps: centre, then major or minor, then the degree of each bar. After a mistake the student compares by ear, without limit, and a button shows the solution. Short optional explanations: some users know what a degree is and some do not |
| Colours | I, iii, vi alike; IV, V alike; ii between IV and V. By degree number, also in minor. They fill the whole bar. Four palettes, one for colour-blind users and one without colour, and one of the user's own (2026-12-29) |
| Page | The song comes out little by little, like the lyrics of a song: the line that sounds in the middle, three buttons, the rest behind «···» and «Tota la cançó» (2026-12-29, with a prototype). It replaces the page set like a score, of the same day |
| What the user can change | Degrees or chords in large type, Do or C, palette. Nothing else: doubts, their threshold, sevenths, bars per row and light background are the same for everybody (2026-12-29) |
| Large type | The degree, unless the user changes it in the sheet: no switch in sight (2026-12-29) |
| Discarded (2026-12-29) | Playing in another key and capo; dark mode; slower playback; printing |
| Doubts | They come out where they sound, one at a time, and **the song does not stop**: a pill announces the question, and it leaves by itself (2026-12-29). A «?» marks the doubtful chords |
| Repeats | The song goes from beginning to end; each part once only in «Tota la cançó». A short recording that is a loop is shown there once, if all its laps are equal (2026-12-29) |
| Player | ▶ and the chords on top; song, chords, beat and repeating the part, in «···» (2026-12-29) |
| Reading at the piano | A view of its own, thought above all for the iPad (2026-12-29) |
| Audience | Amateur pianists by default; amateur singers with `?secondvoice=1` |
| Name | `harmonia` |
| Doubtful centre | The page asks between two centres (2026-12-27.6), with a button for each (2026-12-29). What it proposes is the most probable one, also when that is the relative minor (2026-12-29; before, he had preferred not to touch the proposal) |
| Parts | **Always A, B, C, D, E…**, by order of appearance. No names, no initials (I, V, O…), no renaming (2026-12-29) |
| Sevenths and suspended chords | Shown only when the engine is sure; in doubt, just major or minor (2026-12-28) |
| Fa/Sol, Sol9sus4 | Written «Sol11» (2026-12-29) |
| Copies | The site is the only copy; the private artifact is abandoned |

## Next in the engine

His words, 2026-12-30: concentrate on the engine; what strategy can improve it; other authors' programs may be looked at. The work of others was read and three of their models were run on his open recordings (`changes.md`, .17). What he decided then:

- [x] **.17: a network that hears what sounds around.**
- [x] **.18: where the chord changes** (his choice, 2026-12-30). Short chords recovered, and 909 invented recordings to learn from.
- [ ] **The chord itself.** Two thirds of the errors left in his recordings are another chord that shares one or two notes with the right one, for as long as it lasts: Fa over La read as La m, Mi♭ as Do m, Sol as Re. Ideas, in order: (1) what the bass does along the whole chord, not beat by beat; (2) invented recordings made for this: inversions, pedals, major sevenths without the root. More songs of the same kind may not be enough: half of Billboard less cost .17 1.6 points in his recordings, and .18, which has the invented ones, only 0.3; (3) several networks averaged into one, because training the same network again moves a song three or four points.
- [ ] **Recognise known songs, later** («Més endavant»: first the engine). When the recording is one of the 742 songs of Billboard, propose the chords that the musicians wrote (CC0) instead of the engine's. To build: a search by chroma that does not mind key or tempo, the alignment with the recording, and what to say on screen. It would only help with pop and rock of 1958–1991.
- **Not worth it:** learning from ChordMini's BTC, the best of the other engines. Added to .16 it gave +2.4 points, and added to .17, nothing.
- **His own six songs, from the files, fell from 84 to 82 % with .18** and rose from 79 to 81 through the simulated loudspeaker. No cause was found: it looks like the luck of a training (`changes.md`, .18). Look at them again with the next version.

## Open problems of the engine

Most useful first. Figures and failed attempts: `changes.md`.

- [ ] **Short chords.** 55 % right in his recordings if they last one beat (.16, 49; .17, 41), 78 % if two. Of the chord changes of those songs, 89 % are in their place and 8 % one beat away. What is not used yet: the second pass with the rhythm of the song itself (+0.21 ± 0.07 on .16), and which chords the song uses (ceiling, +3.7 points on .16; every attempt failed, `changes.md`, «Short chords»).
- [ ] **Weak chords in a loop.** «The Lazy Song» repeats B F# E and B D# E: many F# were read as B, and D# major as G#m. With .18, 98, 96 and 79 % in its three recordings of `corpus/` (90, 92 and 77 with .16).
- [ ] **Parts.** (0) Small changes in the evidence of the cuts move whole partitions: two versions with the same mean give different maps of the same song («Sea», «El pianista»). A consensus among the 200 best partitions gains 0.5 points on Billboard and loses 2 on his recordings. (a) In a slow song counted at double tempo the parts come out in halves; «la meitat» fixes it. (b) «Ain't No Sunshine»: every verse starts two bars early, because it ends as it begins; the voice would tell, and the engine does not listen to it. (c) Loudness, drums and voice are not used: Billboard has no audio, so any such cue has to be checked with his recordings.
- [ ] **Chords with the 3rd or the 5th in the bass** (69 % and 46 % right in RWC, against 83 % with the root). Without the bass they rise to 85 % and 72 %, but root-position chords fall to 71 %. In «Piano Man», 45 % of the time.
- [ ] **Page or recorder app?** He still doubts why the YouTube link gives worse results than a file from the app (2026-12-29). Measured with one song: 75 % with the page's old recorder, 90 % with the app, 91 % with the page's new recorder (`changes.md`, «Recorder of the page»). To settle it: two or three songs of batch 1 recorded from the link; the kit has them from the app.
- [ ] **Centre in Mixolydian**: right less than half of the time (table in `README.md`); natural minor, 6 times out of 10 since .15. Suggested: «Royals» (Lorde).
- [ ] **Tempo and metre, what is left** (.16). A song in 3/4 is read as 6/8 one time out of three (test songs made from MIDI): the bars are right, the beats are not. Half or double tempo in one song out of ten; one tap fixes it. Beats out of place in 4 of 92 RWC songs. In the last seconds of a song, or with only drums, anything can come out. `hipotesis` gives the points of every reading: when the first two are less than 1 apart («Piano Man», 0.3), the page could ask instead of deciding.
- [ ] **Sevenths**: figures in `README.md`. Adding a second look at the whole song, or the proportion of sevenths that the song already has, did not help (`changes.md`).
- [ ] **Suspended chords**: Fa/Sol is still read as Fa 29 % of the time (45 % right), above all next to a Fa: beats that look alike lend each other evidence (`plega`), and the treble is the same. To try: make `plega` ask for the same bass too.
- [ ] **Only drums** (.13): short breaks (1 or 2 bars) keep their invented chords, and so do breaks with a voice on top. Speech before the music (first 10 s of the video of «Hello») too, all doubtful.
- [ ] Ideas not tried: the snare, which marks beats 2 and 4 in half of his recordings, to place the bar line; evidence for a pedal.
- [ ] Beat errors in the middle of a song (one beat too many or too few) cannot be repaired in the page.
- [ ] Hypermetre: a loop that starts in the middle of a row does not line up in columns.

## Site: open and never checked

- [ ] Licence: no `LICENSE` or `LLICENCIA.md`. Ask whether it is the one of the other sites.
- [ ] Ask the owner: in his reviewed JSON of «Hello» (external speaker; not in `corpus/`) he confirmed bars that seem half a bar late against the chart. The corpus keeps the chart's.
- [ ] Never checked on a real phone: tapping the bars with a finger; comparing by ear, moving parts. Recording from the page worked on his Android.
- [ ] Title and artist from YouTube: the permission of the server is checked for the site's origin; in the page, only tested with a stand-in.
- [ ] Never checked on iPhone: recording (which of the types of `MENES`, in `js/so.js`, passes the test there), playback with the ring switch off, IndexedDB, and the sound of the video while the microphone is open.
