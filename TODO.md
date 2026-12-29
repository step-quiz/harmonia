# Harmonia: decisions and open points

> Talk to the owner in Catalan. He wants to go step by step, deciding at each one. What was tried before: `changes.md`.

## Steps

- [ ] **1. Engine, `?solution=1`, `?learn=1`.** Built. Done when 10–15 songs are in `corpus/` and the accuracy on them is known. Now: 15 songs, 18 entries (12 recordings and six files of his own songs). Recorded but not in `corpus/`: five of Drexler, four of Carole King, three of the bench.
- [ ] **2. Improve the engine with the corpus.** In progress: the bench of 20 songs, his own six and Carole King (below). Sevenths came with .11; suspended chords, with .12. Other songs, one at a time (`corpus/README.md`). The learn mode must also tell the shortest useful recording and the best length.
- [ ] **2b. Parts of the song.** Since .14 he can compare two repeats by ear, move where a part starts and undo; he chose the three from the work of another AI (`changes.md`, .14). Goal of the owner (2026-12-28): the user does not want to see the same chords three times; he wants to see the structure and then learn the chords of each part. Built in .10 as he approved it: the map on top, each part once, with guessed names that he can change. Next: he tries it with songs he knows. Open, below: «Parts».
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
- **Recording:** speaker and phone always in the same place, half volume, the app he used for «The Lazy Song», no noise reduction or automatic gain, WAV or MP3 of 128 kbps or more, one file per song, the version of the list. He keeps the files. With the speaker 15 cm from the phone and the volume at 40 % the five first ones lost 2 points against the disc, so the test with the phone in other places is no longer needed. A file from his own CD or a bought MP3, same version, is also good, and quicker. He can record several songs in one go: the gaps and the known lengths are enough to split them (tried on the first five, joined).
- **Spotify.** Its user guidelines forbid recording its music and feeding it to machine learning models (read on 2026-12-28, after the first five). He has been told: whether to go on is his decision.

## Second group: Jorge Drexler

Suggested by the owner on 2026-12-28: well recorded, rich harmony, a very clear voice, and he knows all the songs. A group apart from the 20, with its own figure, so that tuning for it cannot spoil ordinary pop. It is the first real check of the sevenths (.11) through his speaker.

- **Source.** «Cancionero para guitarra: Jorge Drexler» (TUMP, Montevideo, 2002, ISBN 9974-7598-4-6): 24 songs up to 2001. The authors filmed him playing each song alone and checked it against the record. The owner attached a scan to the chat on 2026-12-28: ask him for it again. **All rights reserved: neither the scan nor its chords ever enter this repository, only figures.**
- **How to read it.** A dash joins chords of the same bar; a chord that lasts longer than a bar is written once. «Requinto en el N» = capo: what sounds is N semitones above what is written (La edad del cielo and Madre Tierra 3; Edén, Un país con el nombre de un río and Uno 2; Crece 1). No chord names, only score and tablature, in Aquellos tiempos, Luna del Cabo, Un país con el nombre de un río and Vaivén. Frontera is written as he plays it alone, not as on the record.
- **The five proposed**, from the records that the book names (Spotify id): El pianista del gueto de Varsovia 43EVN2D60aYJf8PMuGuQH9 (E minor, plain triads), La edad del cielo 75lisbgzhfJdIt5YdPuAWP (chords outside the key; many without the third), Sea 6z98uNlBjkisBUnv5zMQWE (the bridge modulates), Alto el fuego 1IEPilueltPcdDHL3RvNyD (zamba in 6/8, sevenths), Horas 736D1R1c4aoGcn7ZEmtyH4 (sevenths and ninths, two chords per bar, changes an eighth early). He records them like the bench. The chords of the 87 fingerings of these five songs agree with their names.
- **Times.** The order of the chords is enough: a Viterbi over the network's probabilities, one slot per written chord, with a prior on its length (1, 2, 4… bars; a fraction if it shares the bar). On the five recordings of the bench, given only the order of McGill's chords, 92 % of the time is well placed (83–96).
- **Done without the records.** The book's fingerings played by a synthetic guitar, with or without a bass: 97 % of the chords right. Sevenths and ninths do not confuse the triads. Always misread: half-diminished (F♯ø as A minor), diminished, a minor sixth chord over its third (Cm6/E♭ as E♭). In 6/8 the bar comes out as 3/4 or 4/4.
- Outside the book, only «Al otro lado del río» has a published score with chords (2005). For the rest there are only fans' tabs, which disagree in the tensions: he would decide by ear.

The clear voice also makes them good for `?secondvoice=1` (melody).

- **Recorded by him on 2026-12-29**, whole, through his speaker. Chords with .13: El pianista 87 %, Horas 82 % (every seventh it says is right, 72 % found), Sea 81 %, La edad del cielo 76 %, Alto el fuego 68 % (6/8 counted as 3/4 with the right bar length; other grids only give 2 points more). El pianista is longer on the record than in the book, and ends differently; 13 s of voice and drums get an invented chord. What repeats: a major chord over its 3rd read as the minor chord of that bass note; a chord over its 7th read as the major chord of the bass; chords without third, with 6th and 9th, read as the chord a fifth above; diminished and minor sixth chords; and the bass that the speaker distorts (below).

## Third group: the owner's six songs

Offered by him on 2026-12-28: «Darío», «Abril», «Violeta», «Fotut mirall», «Germana meva» and «Carnaval». He wrote them, so the harmony is certain. He attached the MP3 files and the scores. **Chords and audio may be public** (his decision; he knows that other musicians play in them), but the audio only enters the repository when step 3 is built: they can be the first songs of the bank, without YouTube and with exact timing.

- **In the repository:** `corpus/2026-12-29.json`, the scores unrolled as the records sound, with chords, sevenths, bass and parts, and the `detall` of each file. Bars that are not in the scores (the start and the end of «Germana meva» and «Carnaval», the drums of «Abril» from 2:47 to 4:01) carry no chord and do not count.
- **Decided by him:** the end of «Abril» is only percussion, and its Am and D/F♯ are La m7 and Re7/Fa♯, as the engine says, although the score does not; the solo of «Violeta» goes over the chords of the verse; the centre of «Fotut mirall» is Sol menor; that of «Darío», Si menor: the opening motif suggests Re major, but the bass of the first chord is a Si (the engine proposes Re major and the page asks between the two); the second bar of the verse of «Germana meva» is Do maj7 and, halfway, Sol sus4 9 (an F shape with G in the bass), as the engine heard, not Sol all bar as in the score; the Sol sus2 of its chorus is that same chord; there are no separate tracks.
- **What fails, engine .12 (80 %; .11, 76 %):** solos are read as chords («Violeta» 25 %); Fmaj7 over a C pedal is read as Do; most A♭/B♭ of «Fotut mirall» as La♭; Em7 as Sol, F♯m as La, B/D♯ as Mi m (the bass lies, or the chord shares two notes with another). Tempo and metre are right in the six; the bar line, in five («Fotut mirall» starts a beat early). Every place where the wheel of chords changes is found, except in one solo.
- **Ideas that they suggest, not tried in the engine yet:** the snare, which marks beats 2 and 4 in two of the six and in three of the first five of the bench, to place the bar line; evidence for a pedal. None may lower the Billboard figures.
- **His loudspeaker, measured** (2026-12-29) from the sweep of a test file played through it: +12 dB at B2 (123 Hz) and +8 at B♭2 against the mean, −9 at G2, −22 at E2, −40 at D2; flat within 5 dB from 300 Hz to 12 kHz; reverberation 0.2 s. 44 s of «Darío» filtered with that response match what he recorded (chroma, 0.97 treble and 0.98 bass), so any file can be turned into one of his recordings. The rest of the bench can be done with files.

## Fourth group: Carole King

Asked for by him on 2026-12-29 («Els acords suspesos, per exemple, surten en moltes cançons de Carole King»). He recorded four songs of «Tapestry» through his speaker the same day, incomplete: So Far Away (2:50), It's Too Late (2:02), Natural Woman (3:25) and Way Over Yonder (2:20).

- **Answers.** The reference annotations of Isophonics (Queen Mary University of London, <https://isophonics.net>): chords with times for seven songs of the record. They state no licence and say that they are «not carefully checked»: never commit them, only figures. One offset and no change of speed fit the three songs (0.1–0.15 s everywhere). Way Over Yonder is written in C and sounds in D♭: add a semitone.
- **Figures** of .12, which had never seen them, against .11: So Far Away 72 → 81 %, It's Too Late 84 → 82 %, Way Over Yonder 69 → 80 %. Suspended chords: 43 of the 46 s that it says are right, and there are 62.
- **Natural Woman** has no chords there, only parts. The engine proposes, for the verse, La | La | Mi | Mi | Sol | Sol | Re | Re La/Do♯ Si m7. He is to correct it on the page (`?learn=1`).

## Bench, second batch

Three songs recorded on 2026-12-29, in one file: Back to Black (first 2:35; a phone call cut it), …Baby One More Time, All of Me. With .13: 55, 62 and 74 % of the chords, but 98, 73 and 81 % of the roots: minor chords come out as major. See «The loudspeaker», below. Left of the batch: Piano Man, Someone Like You. He has been told not to record more until that is solved.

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
| Sevenths and suspended chords | Shown only when the engine is sure; in doubt, just major or minor (2026-12-28) |
| Fa/Sol, Sol9sus4 | Written «Sol11» (2026-12-29) |
| Copies | The site is the only copy; the private artifact is abandoned |

## Open problems of the engine

Most useful first. Figures and failed attempts: `changes.md`.

- [ ] **The loudspeaker.** Every kick drum rings at B2 in his speaker, so there is a B in almost every beat of the bass, and its partials in the treble. Dm + B is heard as Re (6th), Gm + B as Sol, silence with drums as Si7. Next version: remove it. To check any idea: his files filtered with the measured response (above), and the twelve recordings of 2026-12-29. Any small speaker will do something similar at another note, so the cure must find the note by itself.

- [ ] **Short chords.** One beat, 74 % right; a bar or more, 94 %. «I Want You Back» (a chord per beat in half of its bars) stays at 65 %, and 76 % with the disc's chroma and the right beats: it is the decoder, not the sound.
- [ ] **Tempo of «I Want You Back»**: 131 for 98 (4/3). Slow grids fit fast harmony better than they should (`encaix`). Scoring each family of tempos by the member that is finally chosen gives 79, wrong too. Any change needs the RWC figures: ask him for `rwc100.json.gz`. Its 2/4 bars also break the bar line, which the engine takes as constant.
- [ ] **Weak chords in a loop.** «The Lazy Song» repeats B F# E and B D# E: many F# are read as B, and D# major as G#m. Averaging the repeats does not solve it (`changes.md`, .10).
- [ ] **Parts.** (0) Small changes in the evidence of the cuts move whole partitions: two versions with the same mean give different maps of the same song («Sea», «El pianista»). A consensus among the 200 best partitions gains 0.5 points on Billboard and loses 2 on his recordings. (a) In a slow song counted at double tempo the parts come out in halves; «la meitat» fixes it («Unchained Melody»). (b) «Ain't No Sunshine»: every verse starts two bars early, because it ends as it begins; the voice would tell, and the engine does not listen to it. (c) Names: right two times out of three. (d) Loudness, drums and voice are not used: Billboard has no audio, so any such cue has to be checked with his recordings.
- [ ] **Chords with the 3rd or the 5th in the bass** (69 % and 46 % right in RWC, against 83 % with the root). Without the bass they rise to 85 % and 72 %, but root-position chords fall to 71 %.
- [ ] **Page or recorder app?** With the recorder of 2026-12-28 the page gives the same as the app on «The Lazy Song» (`changes.md`). One song: to be checked with the first five of the bench.
- [ ] **Beat or off-beat**: right in .9 for that song by a small margin (onset weight 12; it needs 10.2).
- [ ] **Centre in natural minor and Mixolydian**: right only half of the time (table in `README.md`). Few such songs in the corpora: it needs the owner's. Suggested next: «Royals» (Lorde).
- [ ] Octave of the tempo: slow songs come out doubled (137 for 68). The user fixes it with one tap («la meitat»). Tried on the Billboard: beats per chord barely help to choose the level (77 % → 79 % right), and songs at 60–75 bpm would still be doubled. If his JSON files show it often (`motor.primer` against `real`), lower the prior of `ritme.js`.
- [ ] **Sevenths**: it finds 57 % of them on Billboard and 70 % in his songs, but through his speaker 25 % of those in the bench (84 % in «Tapestry»). Next: the recording of his six songs, and Drexler. Adding a second look at the whole song, or the proportion of sevenths that the song already has, did not help (`changes.md`).
- [ ] **Suspended chords** (.12): it finds 28 % on Billboard and 52 % in his songs. Fa/Sol is still read as Fa 29 % of the time (45 % right), above all next to a Fa: beats that look alike lend each other evidence (`plega`), and the treble is the same. To try: make `plega` ask for the same bass too.
- [ ] Tempo of «Carnaval»: 102 wins over 68 by little (`triaTempo`). With another network of the same size and the same figures on Billboard it came out as 136. Check it whenever the network changes.
- [ ] **Only drums** (.13): short breaks (1 or 2 bars) keep their invented chords, and so do breaks with a voice on top. Speech before the music (first 10 s of the video of «Hello») too, all doubtful. Silence at both ends is dropped since .10.
- [ ] Beat errors in the middle of a song (one beat too many or too few) cannot be repaired in the page.
- [ ] Hypermetre: a loop that starts in the middle of a row does not line up in columns.

## Site: open and never checked

- [ ] Texts of the pages: drafts, not read by the owner yet.
- [ ] Licence: no `LICENSE` or `LLICENCIA.md`. Ask whether it is the one of the other sites.
- [ ] Ask the owner: in his reviewed JSON of «Hello» (external speaker; not in `corpus/`) he confirmed bars that seem half a bar late against the chart. The corpus keeps the chart's.
- [ ] Never checked on a real phone: tapping the bars with a finger. Recording from the page worked on his Android (two songs) with the recorder used until 2026-12-28.
- [ ] Title and artist from YouTube: the permission of the server is checked for the site's origin; in the page, only tested with a stand-in.
- [ ] Never checked on iPhone: recording (which of the types of `MENES`, in `js/so.js`, passes the test there), playback with the ring switch off, IndexedDB, and the sound of the video while the microphone is open.
