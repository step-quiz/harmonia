# Harmonia: decisions and open points

> Talk to the owner in Catalan. He wants to go step by step, deciding at each one. What was tried before: `changes.md`.

## Start here (2027-01-01, engine .19)

Keep this section short and true at the end of every conversation.

- **Where we are.** An audit of the whole project on 2027-01-01 left 23 points, and he decided all of them (his private artifact «Auditoria d'Harmonia»). What he approved is built, and so is «Atura't aquí», his own proposal of that day. The engine has not changed. Everything has only run in Chrome on a computer, with a simulated YouTube: the test browser cannot play the real one.
- **Waiting for him:**
  1. what `?prova=1` says on his phone and on his iPad. It gathers in one text what was pending: the numbers of `?quadra=1` (they go to `tools/banc.js` with `quadrat: 'dit'`; `QUADRA.md`, 8), whether the video and the chords are heard together, the microphone, «Al piano» and the home screen;
  2. his opinion of the quiz with his six songs: the stretch of each one and the sentence at the end (`tros` and `diu`, in `tools/banc.js`) are drafts;
  3. his review of the texts, all drafts.
- **Next step:** his to choose. Interface: «Steps», 3. Engine: «Next in the engine».
- **Put off by him** («Ja ho farem més endavant», 2027-01-01): cleaning up. The two branches below (a tag on each before deleting them, so that the study map is not lost), `PLA-RWC100.md` (checked: its plan was carried out on .8, `changes.md`, «Tried and dropped») and what is left of the private copy (`data-sense`, `data-mode`, `tools/copia-prova.js`).
- **Left undone:** the README of the private kit still describes .16. Its third edition only adds `xarxes/` (the networks of halves of .19, for `mitja.js` and `compara.js`) and `experiments/` (scripts as they were, with the paths of that session). To do: its «Expected» table with .19, and tools of its own for the accuracy by length of the chord and the doubts (`experiments/durada-junts19.js`, `dubtes20.js`).
- **His motto for the interface:** «keep it simple, user-friendly, apple style, nice and easygoing». A page with everything on show was «frustrating, overwhelming» to him.
- **For the engine, ask him for `harmonia-PRIVAT-no-pujar-a-GitHub.zip`** (his recordings, the timed answers, the closed songs, the tools that compare versions; its README says how to set it up) **and for `rwc100.json.gz`** (`corpus/README.md`). Unpack them outside the clone. With .19 the kit must print: closed (8) 92.6 / 92.8, his recordings (20) 87.0 / 88.4. Nothing of the kit goes into the repository, only figures; the one exception he allowed is `renderitza.c`. Without it, only `corpus/` and Billboard can be measured.
- **Engines of other authors:** on 2026-12-30 he allowed running ChordMini and ACE in the private session, with PyTorch's safe loader and only his open recordings, publishing nothing but a table. Ask again before repeating it.
- **How he works.** Nearly always on an Android phone: short messages, the result first. Send him a line whenever something is finished, and at least every half hour: he has complained of hours of silence. One to four decisions in one multiple-choice question; five or more, in a page he can click on. Deliveries: a ZIP for `_uploads/`, with the numbered steps every time, and `MISSATGE.txt` inside (`CLAUDE.md`). He answers musical doubts by ear: give him the second.
- **Branches of another AI**, opened to us by him: `MILLORES-MOTOR-OPENAI`, read up to `179ea7d` (what served came in with .14), and `OPENAI-EDICIO-PARTS-16`, read up to `6c496dc` (its way of correcting chords came in with .19; its study map stays there, by his decision).
- **Not urgent:** two or three songs of batch 1 again, from the YouTube link («Page or recorder app?», below).

## The interface

Rebuilt on 2026-12-29 after his motto (above), from a working prototype that he approved. What is left:

- [ ] **On a real phone and on the iPad.** He likes all of it so far (2026-12-30). We have only run the new screen in Chrome on a computer, at the sizes of a phone (upright and on its side) and of an iPad. To look at on a real one: the sound of the chords against the song, the system's back button, dragging the line of the song, and whether a slow phone keeps up. «Al piano» has never been on an iPad: full screen (the system's own close button may cover the top left corner), wake lock, a page-turner pedal.
- [ ] **Correcting chords on his Android** (.19; only tried in Chrome on a computer, `tools/prova-edicio.js`). With «Abril»: whether «Només aquí | Aplica també al 43» and «Aplica i confirma tots dos» are understood without reading twice, what is left to ask in a bar after answering one of its beats, «Cancel·la» in the full sheet, undo, and opening the song again.
- [ ] **Texts of the pages**: drafts, none read by him, and nearly all are new. Ask him whether he wants them in an artifact or on the site (`?frases=1`).
- [ ] **YouTube and the page's chords at the same time**, in the quiz and in the reopened songs: only tested with a simulated player, never with YouTube nor on an iPad. On 2026-12-29 he had tried «Cocaine» on the iPad and could only hear the chords; the likely cause is corrected (`README.md`, «The player», Safari), and he has to confirm it. To look at too: whether ▶ starts the video without touching it, what an advertisement does to the clock, and how far the chords are from the song. In a song of his own, reopened, `video.inici` comes from the microphone and may be late by a tenth or two: the tool of the quiz (`quadra`) could be offered there as well.
- [ ] Next version of the engine: stop guessing the names of the parts (`parts.js`, `taules-parts.js`, `tools/entrenament/parts.py`). The page only uses letters.

## Steps

- [ ] **1. Engine, `?solution=1`, `?learn=1`.** Built. 16 songs in `corpus/`, 19 entries.
- [ ] **2. Improve the engine with recordings.** In progress; the bench of 20 is complete, and there are 35 songs with answers (29 recorded through his speaker), most of them only in the private kit. The learn mode must also tell the shortest useful recording and the best length.
- [ ] **2b. Parts of the song.** Goal of the owner (2026-12-28): the user does not want to see the same chords three times; he wants to see the structure and then learn the chords of each part. Built in .10, compared by ear and moved by hand since .14, in «Tota la cançó» since the new screen. Next: he tries it with songs he knows. Open, below: «Parts».
- [ ] **3. Bank of songs and quiz** (default mode, for amateur pianists). Built on 2026-12-30 (`README.md`, «The quiz»), and eight songs are visible since 2027-01-01. Next, one at a time and in the order that he says:
  - his opinion of the three questions, on the phone and at the piano, with the iPad;
  - the videos of the four songs lined up, and «Elefants» and «The Dock of the Bay» shown to everybody;
  - more songs. For each one: a video that lets itself be embedded, its chords in `corpus/`, and a stretch of 4 to 8 bars with one centre. The songs whose answer is only in the private kit cannot go in. His own six are in since 2027-01-01, from their MP3;
  - the texts, all drafts;
  - what a song asks could depend on how hard it is (a loop of four chords, then a verse of eight bars): today they come in the order of the bank.
- [ ] **4. `?secondvoice=1`** for amateur singers. Non-obvious voices (common tones, pedal, chromatic line, ostinato) are shortest paths over chord tones with a different cost for each kind. Thirds, sixths and motif repetition need the melody: proposal, not yet decided, that the singer sings it alone into the microphone (monophonic pitch tracking), kept in the browser and never published. Drexler's clear voice makes his songs good for it.

## Recordings

34 songs with timed answers in the private kit; the owner's six and batch 1 of the bench are also in `corpus/` (chroma, no audio). Chords with .19:

| Group | Songs | Chords | What to know |
|---|---|---|---|
| **Bench, closed** | 8 songs | **93 %** | The exam of every version: 80 % with .14, 89 % with .15 and .16, 91 % with .17, 92 % with .18, 93 % with .19 |
| Bench, batch 1 | Ain't No Sunshine, Will You Love Me Tomorrow, Dock of the Bay, I Want You Back, Unchained Melody | 89 % | |
| Bench, batch 2 | Back to Black (first 2:35), …Baby One More Time, All of Me, Piano Man, Someone Like You | 88 % | |
| Bench, batches 3 and 4, open | Don't Leave Me This Way, Torn | 91 % | |
| Jorge Drexler | El pianista del gueto de Varsovia, La edad del cielo, Sea, Alto el fuego, Horas | 85 % | |
| Carole King | So Far Away, It's Too Late, Way Over Yonder | 81 % | «Natural Woman» is apart, in `corpus/2026-12-29-2.json`: its answer began as the engine's proposal |
| The owner's six | from his files; through his speaker, simulated | 83; 82 % | |

**Rules of the bench** (20 pop, rock and soul songs; approved by him on 2026-12-28; list, links and lengths in his private review page and in the kit):

- **12 to work with, 8 closed.** Of the closed ones only the mean is looked at, once per version, just before publishing (the tools of the kit see to it). Do not write here which ones they are.
- **When a change ships:** the mean of the open recordings rises, and neither Billboard nor RWC drops. If the rise is under 2 points, Billboard decides: with 20 songs, 1–2 points are noise (93 of RWC: 0.5–1; 442 of Billboard: under 0.5). If the mean of the 8 drops by more than 2 points, it does not ship.
- **Twenty songs do not train a network.** They measure, and tune the few parameters that have a musical reading.
- **Answers:** McGill Billboard (10 songs), the annotations of New York University (7; no licence stated: never commit their files, only the checked answer in degrees) and, for the 3 newest, voted tabs that agree. Bars where two sources disagree go to a short list with their second, and he decides by ear.
- **How he records:** speaker 15 cm from the phone, volume at 40 %, recorder app, no noise reduction or automatic gain, MP3 of 128 kbps or more. Several songs in one file are fine.

**Jorge Drexler**, suggested by him: rich harmony, and he knows all the songs. A group apart, so that tuning for it cannot spoil ordinary pop. Answers: «Cancionero para guitarra: Jorge Drexler» (TUMP, Montevideo, 2002), 24 songs checked with the author; he has the scan. **All rights reserved: neither the scan nor its chords ever enter this repository, only figures.** A dash joins chords of the same bar; a chord that lasts longer than a bar is written once; «Requinto en el N» = capo, N semitones up (La edad del cielo and Madre Tierra 3; Edén, Un país con el nombre de un río and Uno 2; Crece 1). No chord names in Aquellos tiempos, Luna del Cabo, Un país con el nombre de un río and Vaivén. What repeats in the errors: a major chord over its 3rd read as the minor chord of the bass note; chords without third, with 6th and 9th; diminished, half-diminished and minor sixth chords.

**The owner's six songs** («Darío», «Abril», «Violeta», «Fotut mirall», «Germana meva», «Carnaval»): `corpus/2026-12-29.json`, from his MP3 and his scores. **Chords and audio are public** (his decision): `audio/` has the MP3 of each one, for the quiz, compressed again (VBR, about 155 kbps) from the same files that were analysed, with the same timing to the millisecond. Decided by him: the end of «Abril» is only percussion, and its Am and D/F♯ are La m7 and Re7/Fa♯, although the score does not say so; the solo of «Violeta» goes over the chords of the verse; the centre of «Fotut mirall» is Sol menor, and that of «Darío», Si menor (the engine proposes Re major and asks between the two); the second bar of the verse of «Germana meva» is Do maj7 and, halfway, Sol sus4 9; there are no separate tracks. What fails: solos read as chords; Fmaj7 over a C pedal read as Do; A♭/B♭ as La♭.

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
| Quiz | Known songs, with the embedded YouTube video; a stretch of 4 to 8 bars that repeats, and at the end the whole song; the centre is looked for on a keyboard; the chords are put into empty boxes, in any order, heard over the song and checked when the user wants (2026-12-30). In steps: centre, then major or minor, then the degree of each bar. After a mistake the student compares by ear, without limit, and a button shows the solution. Short optional explanations: some users know what a degree is and some do not |
| Colours | I, iii, vi alike; IV, V alike; ii between IV and V. By degree number, also in minor. They fill the whole bar. Four palettes, one for colour-blind users and one without colour, and one of the user's own (2026-12-29) |
| Page | The song comes out little by little, like the lyrics of a song: the line that sounds in the middle, three buttons, the rest behind «···» and «Tota la cançó» (2026-12-29, with a prototype). It replaces the page set like a score, of the same day |
| What the user can change | Degrees or chords in large type, Do or C, palette. Nothing else: doubts, their threshold, sevenths, bars per row and light background are the same for everybody (2026-12-29) |
| Large type | The degree, unless the user changes it in the sheet: no switch in sight (2026-12-29) |
| Discarded (2026-12-29) | Playing in another key and capo; dark mode; slower playback; printing |
| Doubts | They come out where they sound, one at a time, and **the song does not stop by itself** (2026-12-29). Since 2027-01-01, by his own proposal, it must be very easy to say «atura't aquí»: a big button for every doubt, one bar ahead, and the same when tapping a chord with «?». A «?» marks the doubtful chords |
| Front page | «Analitza una cançó teva» at the very top, as a card (2027-01-01) |
| Keys of each chord | Not shown (2027-01-01) |
| Licence | None: all rights reserved (2027-01-01) |
| YouTube in the learn mode | It goes on keeping the recorded sound in his browser; the README says so (2027-01-01) |
| Correcting a chord | Only that place, unless the user says otherwise with one more tap; and applying it to another repeat does not settle the doubt of that one (2026-12-30). Before, every repeat with the same chords changed with it |
| Study map | The one of the branch `OPENAI-EDICIO-PARTS-16` stays in that branch (2026-12-30) |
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
- [x] **.19: chords that share notes** (his choice, 2026-12-30): Fa over La read as La m, Mi♭ as Do m, Sol as Re. 909 more invented recordings with inversions, pedals and a voice that sings, and a larger network: every set of real sound rises between 0.2 and 0.9 points. Not the jump that he expected, and he knows it.
- [ ] **What could still be tried for the chords.** (1) A finer chroma: more than 24 values per beat (octaves, or thirds of a semitone). Billboard does not have it, but there are 1,818 recordings of our own to learn from. (2) Several networks averaged into one, because training the same network again moves a song three or four points. **Tried and useless:** telling the network what the first pass has heard, teaching it the bass and the notes too, and learning from the user's corrections (`changes.md`, .19).
- [ ] **With the next version: songs of the exam that the network has seen** (approved, 2027-01-01). `README.md` calls the 8 closed songs the fair measure, but 10 of the 20 songs of the bench are in Billboard and only 6 of those are open: the other 4 are closed, and the published network is trained with all of Billboard. Measure each of them with the half network that has not seen it (the kit has both). And 82 of the 445 entries of the Billboard exam have an identical copy in the training half: on .11 it did not matter (under 3,000 weights); repeat the check, now that there are 170,000. The effect must be small: 90.6 % on entries already seen against 87.8 on the others.
- [ ] **Recognise known songs, later** («Més endavant»: first the engine). When the recording is one of the 742 songs of Billboard, propose the chords that the musicians wrote (CC0) instead of the engine's. To build: a search by chroma that does not mind key or tempo, the alignment with the recording, and what to say on screen. It would only help with pop and rock of 1958–1991.
- **Not worth it:** learning from ChordMini's BTC, the best of the other engines. Added to .16 it gave +2.4 points, and added to .17, nothing.
- **His own six songs**, from the files: 84 % with .17, 82 with .18, 83 with .19; through the simulated loudspeaker 79, 81 and 82. The songs move much more than the mean: «Fotut mirall» 70 → 79 %, «Darío» 99 → 92. It looks like the luck of a training (`changes.md`, .18).

## Open problems of the engine

Most useful first. Figures and failed attempts: `changes.md`.

- [ ] **Short chords.** 55 % right in his recordings if they last one beat (.16, 49; .17, 41), 79 % if two. Of the chord changes of those songs, 89 % are in their place and 8 % one beat away. What is not used yet: the second pass with the rhythm of the song itself (+0.21 ± 0.07 on .16), and which chords the song uses (ceiling, +3.7 points on .16; every attempt failed, `changes.md`, «Short chords»).
- [ ] **Weak chords in a loop.** «The Lazy Song» repeats B F# E and B D# E: many F# were read as B, and D# major as G#m. With .19, 98, 96 and 81 % in its three recordings of `corpus/` (90, 92 and 77 with .16).
- [ ] **Parts.** (0) Small changes in the evidence of the cuts move whole partitions: two versions with the same mean give different maps of the same song («Sea», «El pianista»). A consensus among the 200 best partitions gains 0.5 points on Billboard and loses 2 on his recordings. (a) In a slow song counted at double tempo the parts come out in halves; «la meitat» fixes it. (b) «Ain't No Sunshine»: every verse starts two bars early, because it ends as it begins; the voice would tell, and the engine does not listen to it. (c) Loudness, drums and voice are not used: Billboard has no audio, so any such cue has to be checked with his recordings.
- [ ] **Chords with the 3rd or the 5th in the bass** (77 % and 60 % right in RWC, against 88 % with the root; .9, 69, 46 and 83). In «Piano Man», 45 % of the time. The second batch of invented recordings was made for them and gave little (`changes.md`, .19): the network hears them in the invented songs (80 %) and not in the real ones. Not tried: a finer chroma, now that there are 1,818 recordings of our own to learn from (Billboard only has 24 values per beat).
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

- [ ] Ask the owner: in his reviewed JSON of «Hello» (external speaker; not in `corpus/`) he confirmed bars that seem half a bar late against the chart. The corpus keeps the chart's. He also heard a Do m at second 60.
- [ ] Never checked on a real phone: tapping the bars with a finger; comparing by ear, moving parts. Recording from the page worked on his Android.
- [ ] Title and artist from YouTube: the permission of the server is checked for the site's origin; in the page, only tested with a stand-in.
- [ ] Never checked on iPhone: recording (which of the types of `MENES`, in `js/so.js`, passes the test there), playback with the ring switch off, IndexedDB, and the sound of the video while the microphone is open.
