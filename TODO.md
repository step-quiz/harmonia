# Harmonia: decisions and open points

> Talk to the owner in Catalan. He wants to go step by step, deciding at each one. What was tried before: `changes.md`.

## Start here (2026-12-29, engine .15)

The conversation that built everything up to .15 is closed for good, at the owner's wish. Nothing was left half done in the repository. Keep this section short and true at the end of every conversation.

- **Two lines of work, one conversation each:** the interface («Next: the interface», below), which needs only this repository, and the engine («Open problems of the engine»).
- **For the engine, ask him first for `harmonia-PRIVAT-no-pujar-a-GitHub.zip`** (24 MB; only he has it). It holds his recordings, the timed answers, the list of closed songs and the scripts that measure a version against another; its README says how to set it up in five minutes and which figures must come out. **Tell him whether they do:** he keeps the old conversation until then. Unpack it outside the clone. Without it, only `corpus/` and Billboard can be measured.
- **How he works.** On an Android phone nearly always: short messages, the result first. Send him a line every time something is finished; he complained once of an hour of silence. One to four decisions go in one multiple-choice dialog; five or more, in a review page (skill `artifact-revisio`). Deliveries: skill `web-step-quiz` (a ZIP for `_uploads/`, with the numbered steps every time). He plays the music through a Bluetooth speaker and records it with an app, and answers musical doubts by ear: give him the second, or a short MP3 of the place.
- **Branches.** `MILLORES-MOTOR-CHATGPT` belongs to another AI. His words: «NO vull que les seves idees et facin influència». Do not fetch, read, search or list it. `MILLORES-MOTOR-OPENAI` he did open to us; what was useful came in with .14.
- **Waiting for him:** nothing urgent. Two or three songs of batch 1 again, from the YouTube link, to settle a doubt of his («Page or recorder app?», below); `rwc100.json.gz`, when the tempo is touched.

## Next: the interface

He asked for it on 2026-12-29: «En algun moment voldré decidir amb tu quina UI UX ha de tenir l'usuari amb la app i les possibilitats de configurar (colors, notació musical, repeticions o no, suggeriments, com expressar dubtes, etc)».

How it was proposed to him: a review page where **every option is drawn**, so that he chooses by looking (his own song «Abril» can be used, its chords are public: `corpus/2026-12-29.json`). First question: what the user can change and what we decide once for everybody; few settings are better than many. `node tools/captura.js` gives six screenshots of the page as it is now, at phone width. Then one group of questions per row:

| Topic | Today | Settled by him | Open |
|---|---|---|---|
| Colours | One per degree number: 1, 3, 6 blues; 4, 2, 5, 7 warm. A legend at the end of the page where each one can be changed, a switch to turn them off (`js/colors.js`, saved in the browser) | The grouping, by degree, also in minor | Seven pickers or a few palettes; colour-blind users; dark mode (there is none); whether colour could also say «not sure» |
| Notation | Degree in large type (I, ♭II, V7), chord name small under it (Do, La m, Sol11). Lower case for minor | Names Do, La m; degrees from the centre found; minor degrees without flats; sevenths only when sure; «Sol11» | Only chords or only degrees; C, Am; both sizes swapped for whoever just wants to play; another key or a capo (nothing today) |
| Repeats | Map of the song (I, V1, C, V2, B, O) and each part once; what changes in a repeat is told in a sentence, with «Compara-ho d'oïda»; a link shows the whole song | Parts once by default; names that he can change | What a short recording shows; whether the choice is remembered (today it is not) |
| Suggestions | «Repassa la proposta»: centre, bars and doubts, one sheet each. A tapped bar offers the engine's alternatives | The site proposes, the person corrects | Whether an amateur in `?solution=1` wants to be asked at all, and how much |
| Doubts | «?» after the degree when confidence < 0.6; their number on top; «Do major o La menor?» when the centre is not clear | Ask rather than guess | Other ways to draw them (paler, both chords, nothing); a threshold per user |
| Playback | Song with synthetic chords, song alone, chords alone, song with a click. Cursor on the chart | — | Loop of a part; slower |
| Chart | Four bars per row, numbers of the bar, half bars by width | — | Large type for reading at the piano; printing |
| Quiz | Not built | See «Closed decisions» | It will inherit these settings |

Texts of the page are drafts that he has not read: they can be reviewed in the same round (skill `estil-textos-mates`).

## Steps

- [ ] **1. Engine, `?solution=1`, `?learn=1`.** Built. 16 songs in `corpus/`, 19 entries.
- [ ] **2. Improve the engine with recordings.** In progress; the bench of 20 is complete, and there are 35 songs with answers (29 recorded through his speaker), most of them only in the private kit. The learn mode must also tell the shortest useful recording and the best length.
- [ ] **2b. Parts of the song.** Goal of the owner (2026-12-28): the user does not want to see the same chords three times; he wants to see the structure and then learn the chords of each part. Built in .10, compared by ear and moved by hand since .14. Next: he tries it with songs he knows. Open, below: «Parts».
- [ ] **3. Bank of songs and quiz** (default mode, for amateur pianists). Bank = verified learn songs turned into one JSON. Needs the exact alignment between the chart and the video: `video.inici` is within a few tenths of a second; plan a «tap on the first beat» tool.
- [ ] **4. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published. Drexler's clear voice makes his songs good for it.

## Recordings

34 songs with timed answers in the private kit; the owner's six and batch 1 of the bench are also in `corpus/` (chroma, no audio). Chords with .15:

| Group | Songs | Chords | What to know |
|---|---|---|---|
| **Bench, closed** | 8 songs | **89 %** | The exam of .15 (80 % with .14): they arrived when the version was finished |
| Bench, batch 1 | Ain't No Sunshine, Will You Love Me Tomorrow, Dock of the Bay, I Want You Back, Unchained Melody | 86 % | |
| Bench, batch 2 | Back to Black (first 2:35), …Baby One More Time, All of Me, Piano Man, Someone Like You | 79 % | Metre wrong in two |
| Bench, batches 3 and 4, open | Don't Leave Me This Way, Torn | 90 % | |
| Jorge Drexler | El pianista del gueto de Varsovia, La edad del cielo, Sea, Alto el fuego, Horas | 80 % | |
| Carole King | So Far Away, It's Too Late, Way Over Yonder | 80 % | «Natural Woman» is apart, in `corpus/2026-12-29-2.json`: its answer began as the engine's proposal |
| The owner's six | from his files; through his speaker, simulated | 80; 76 % | |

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
| Learn mode | It starts with a full proposal (centre, bars, chords); he corrects, confirms or refines it. This replaces his first choice, typing the loop, which survives as a folded tool. One JSON with every song |
| Duration | The learn mode must also find the shortest and the best length: long recordings, trimmed by the site |
| Solution mode | Corrections stay in that browser |
| Quiz | Embedded YouTube video. In steps: centre, then major or minor, then the degree of each bar. After a mistake the student compares by ear, without limit, and a button shows the solution. Short optional explanations: some users know what a degree is and some do not |
| Colours | I, iii, vi alike; IV, V alike; ii between IV and V. By degree number, also in minor. The user can change them and turn them off |
| Audience | Amateur pianists by default; amateur singers with `?secondvoice=1` |
| Name | `harmonia` |
| Doubtful centre | The page asks between two centres (2026-12-27.6). What it proposes is the most probable one, also when that is the relative minor (2026-12-29; before, he had preferred not to touch the proposal) |
| Parts | Map of the song on top, each part once under it, with guessed names that he can change by tapping them (2026-12-28) |
| Sevenths and suspended chords | Shown only when the engine is sure; in doubt, just major or minor (2026-12-28) |
| Fa/Sol, Sol9sus4 | Written «Sol11» (2026-12-29) |
| Copies | The site is the only copy; the private artifact is abandoned |

## Open problems of the engine

Most useful first. Figures and failed attempts: `changes.md`.

- [ ] **Metre: 3 or 4, and which beat.** Wrong in three of the 26 open songs, right bar lengths in two of them. «Piano Man» (3/4 at 178) is counted at 89.6 in 3: each bar of the engine holds two of the song and half of the changes fall between beats; the chords stay at 63 %, and with the right grid they rise to 69–71 %. «All of Me» (4/4 at 126) comes out at 94.5 in 3, and «Alto el fuego» (6/8, 167 or 111) at 84 in 3: same bar, other beats, few chords lost, but the page shows 3/4. The candidates are there (`atacs.candidats`); what fails is the choice: `triaTempo` compares families of octaves by `encaix`, which is nearly blind to a grid with the right bar, and inside a family only the onsets decide, although 89 and 178 are not the same metre in 3. To try: how strong each beat of the bar is (in 4/4 the snare falls on 2 and 4), and the double when the best grid is in 3. Any change needs the RWC figures: ask him for `rwc100.json.gz`.
- [ ] **Short chords.** One beat, 74 % right; a bar or more, 94 %. «I Want You Back» (a chord per beat in half of its bars) stays at 66 %, and 76 % with the disc's chroma and the right beats: it is the decoder, not the sound.
- [ ] **Tempo of «I Want You Back»**: 131 for 98 (4/3). Slow grids fit fast harmony better than they should (`encaix`). Scoring each family of tempos by the member that is finally chosen gives 79, wrong too. Its 2/4 bars also break the bar line, which the engine takes as constant.
- [ ] **Weak chords in a loop.** «The Lazy Song» repeats B F# E and B D# E: many F# are read as B, and D# major as G#m. Averaging the repeats does not solve it (`changes.md`, .10).
- [ ] **Parts.** (0) Small changes in the evidence of the cuts move whole partitions: two versions with the same mean give different maps of the same song («Sea», «El pianista»). A consensus among the 200 best partitions gains 0.5 points on Billboard and loses 2 on his recordings. (a) In a slow song counted at double tempo the parts come out in halves; «la meitat» fixes it («Unchained Melody»). (b) «Ain't No Sunshine»: every verse starts two bars early, because it ends as it begins; the voice would tell, and the engine does not listen to it. (c) Names: right two times out of three. (d) Loudness, drums and voice are not used: Billboard has no audio, so any such cue has to be checked with his recordings.
- [ ] **Chords with the 3rd or the 5th in the bass** (69 % and 46 % right in RWC, against 83 % with the root). Without the bass they rise to 85 % and 72 %, but root-position chords fall to 71 %. In «Piano Man», 45 % of the time.
- [ ] **Page or recorder app?** He still doubts why the YouTube link gives worse results than a file from the app (2026-12-29). Measured with one song: 75 % with the page's old recorder, 90 % with the app, 91 % with the page's new recorder (`changes.md`, «Recorder of the page»). To settle it: two or three songs of batch 1 recorded from the link; the kit has them from the app.
- [ ] **Beat or off-beat**: right in .9 for that song by a small margin (onset weight 12; it needs 10.2).
- [ ] **Centre in Mixolydian**: right less than half of the time (table in `README.md`); natural minor, 6 times out of 10 since .15. Suggested: «Royals» (Lorde).
- [ ] Octave of the tempo: slow songs come out doubled (135 for 67). The user fixes it with one tap («la meitat»). Tried on the Billboard: beats per chord barely help to choose the level (77 % → 79 % right), and songs at 60–75 bpm would still be doubled. If his JSON files show it often (`motor.primer` against `real`), lower the prior of `ritme.js`.
- [ ] **Sevenths**: figures in `README.md`. Adding a second look at the whole song, or the proportion of sevenths that the song already has, did not help (`changes.md`).
- [ ] **Suspended chords**: Fa/Sol is still read as Fa 29 % of the time (45 % right), above all next to a Fa: beats that look alike lend each other evidence (`plega`), and the treble is the same. To try: make `plega` ask for the same bass too.
- [ ] Tempo of «Carnaval»: 102 wins over 68 by little (`triaTempo`); with other networks, or through the simulated speaker, it has come out as 136 and as 82. Check it whenever the network or the sound changes.
- [ ] **Only drums** (.13): short breaks (1 or 2 bars) keep their invented chords, and so do breaks with a voice on top. Speech before the music (first 10 s of the video of «Hello») too, all doubtful.
- [ ] Ideas not tried: the snare, which marks beats 2 and 4 in half of his recordings, to place the bar line; evidence for a pedal.
- [ ] Beat errors in the middle of a song (one beat too many or too few) cannot be repaired in the page.
- [ ] Hypermetre: a loop that starts in the middle of a row does not line up in columns.

## Site: open and never checked

- [ ] Texts of the pages: drafts, not read by the owner yet.
- [ ] Licence: no `LICENSE` or `LLICENCIA.md`. Ask whether it is the one of the other sites.
- [ ] Ask the owner: in his reviewed JSON of «Hello» (external speaker; not in `corpus/`) he confirmed bars that seem half a bar late against the chart. The corpus keeps the chart's.
- [ ] Never checked on a real phone: tapping the bars with a finger; comparing by ear, moving and undoing (.14). Recording from the page worked on his Android.
- [ ] Title and artist from YouTube: the permission of the server is checked for the site's origin; in the page, only tested with a stand-in.
- [ ] Never checked on iPhone: recording (which of the types of `MENES`, in `js/so.js`, passes the test there), playback with the ring switch off, IndexedDB, and the sound of the video while the microphone is open.
