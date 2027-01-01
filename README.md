# Harmonia

Finds the harmony of a pop song from a recording: tonal centre, chord of every beat as a scale degree, harmonic rhythm and, if the whole song is recorded, its parts (A, B, C…), each one shown once. For the chords alone, 30–60 s are enough. Static HTML + CSS + JavaScript, no build, no server, no libraries. Audio never leaves the device. Published at <https://harmonia.step-quiz.net>.

> Written for an AI assistant that starts cold, after `CLAUDE.md`. It describes the current state only. History and failed ideas: `changes.md`. Everything the user sees is in Catalan.

## Modes

| Address | Mode | State |
|---|---|---|
| (none) | The way in to `?solution=1`, the last three songs analysed, and the quiz: the user finds by ear the centre and the chords of a stretch of a song, over its YouTube video or its MP3 | Built: ten songs, two of them hidden until their video is lined up |
| `?quadra=1` | The owner's tool to line up the videos of the bank with their chords | Built |
| `?solution=1` | The site proposes the harmony of a recording and the user corrects it. Saved in that browser only. `&obre=<id>` opens a saved song | Built |
| `?prova=1` | The owner tries the site on a real device, step by step, and copies what he has seen and what the page has measured | Built |
| `?learn=1` | Same proposal; the owner confirms, corrects or refines it, and downloads a JSON with every song | Built |
| `?secondvoice=1` | Orientation, combinable with the others: second voices for amateur singers. The default orientation is amateur pianists | Not built |

What only one mode needs is requested by `js/app.js` when that mode opens (`carrega`), and is not in `index.html`: the quiz never loads the engine, nor the others the bank.

`<html data-mode="learn|solution">` fixes the mode without a query string; `data-sense="youtube baixa"` hides what the host cannot run. Both served a private test copy (`tools/copia-prova.js`) that is no longer maintained.

## Map

```
index.html            Shell; js/app.js draws everything inside <main>
style.css             All styles. Neutral on purpose: colour only means harmony
manifest.webmanifest  With icones/: the site can be put on the home screen. No service worker, on purpose: nothing old can stay there
js/app.js             Mode routing, and loading what only that mode needs
js/solucio.js         ?solution=1: the list of songs, saving them, and their copies (a file to keep them or move them to another device)
js/portada.js         The front page: the way in to ?solution=1, the last songs analysed, and the list of songs of the quiz (or of ?quadra=1)
js/quiz.js            The quiz: its sums (no DOM, tests/test-quiz.js), what it saves, and the screen of one song. Its pieces:
  quiz-passos.js        the first two questions: the centre, and major or minor
  quiz-acords.js        the third one, the chords box by box, and the song solved
  quiz-quadra.js        the tool to line up a video
js/prova.js           ?prova=1
audio/                The owner's six songs (his decision: public), for the quiz. Any other audio stays out of the repository
js/banc.js            GENERATED bank of songs of the quiz (tools/banc.js)
js/learn.js           ?learn=1
js/editor.js          A song, in both modes: what sounds, every change and its undo, going in and out. Its pieces:
  editor-dubtes.js      what is asked and when, «Atura't aquí», and the card
  editor-acord.js       the card of a chord, and how far an answer reaches
  editor-compassos.js   the centre, the bars, and another proposal with other bars
  editor-fulls.js       «···», and the sheets that ask nothing
js/revisio.js         What the user has decided: which beats are still doubtful, which ones he confirmed or changed, and what survives when the bars change
js/capes.js           What opens on top of the page (a song, a sheet, «Al piano»): where the keyboard focus is, what sleeps behind (`inert`), and the notice that shows above everything
js/escena.js          The screen of a song: the chords come out as they sound, a line at a time. It only draws and follows the song
js/reproductor.js     Plays the song and, on top, the chords and the beat, live
js/ajustos.js         How each user wants to see it: two settings and the colours, and every chord and centre name on screen comes from here
js/estructura.js      The song by parts: letters, each part once, differences in words and by ear, moving, cutting and joining parts, and where else a place sounds (`llocs`). Loops of short recordings
js/piano.js           «Al piano»: full-screen view for the iPad on the music stand
js/taller.js          What both modes share: audio sources, worker calls, sheets, the one to correct a bar, which doubts there are, bar adjustments
js/graella.js         The chord chart: 4 bars per row, cursor, differences, a «?» on the doubts; names that do not fit shrink (`encabeix`)
js/colors.js          Degree colours: four palettes and one made by the user
js/so.js              Microphone and recorder, file decoding, how many songs a recording holds, sound colour, WAV, chord and click synthesis
js/youtube.js         IFrame player, URL parsing, title and artist of a video
js/video.js           A YouTube video as the recording: the clock that the cursor and the synthetic chords follow
js/magatzem.js        What is kept in the browser: songs, recordings and results, in IndexedDB
js/worker.js          Runs the engine off the main thread and closes after 10 s without work; if the browser refuses it, taller.js runs it in the page
js/motor/             The engine. No browser APIs: the same files run in Node
  senyal.js             resampling, FFT, log spectrum, tuning, colour of the recording, whitening, NNLS, chroma
  ritme.js              onset curve, tempo, beat tracking
  descodifica.js        joint Viterbi over (centre, chord); PER_DEFECTE holds every parameter. Bass, suspended chords and stretches of drums too
  taules.js             GENERATED weights and degree tables (tools/entrenament/entrena.py)
  entorn.js             the second chord network: it also hears what sounds around each beat and in the other places of the song that sound like it, knows the bar, and says where the chord changes
  taules-entorn.js      GENERATED weights for entorn.js (tools/entrenament/entorn.py)
  parts.js              the parts of the song: where they start, which ones repeat, a name, and the same chords in every repeat
  taules-parts.js       GENERATED trees and name weights for parts.js (tools/entrenament/parts.py)
  setimes.js            which chords carry a seventh (7, maj7), said only when it is sure
  taules-setimes.js     GENERATED trees for setimes.js (tools/entrenament/setimes.py)
  analisi.js            whole pipeline, silence at both ends, scoring, chroma packing, VERSIO
  graus.js              note, chord and degree names, nuances and bass; parser of what the user types
  json.js               learn JSON: write and read
QUADRA.md             How `?quadra=1` works, in detail
corpus/               learn JSON files sent by the owner (chroma and answers, never audio)
tools/avalua-corpus.js  Accuracy of the current engine on the corpus; with flags, parts and useful duration
tools/banc.js         Makes js/banc.js from the corpus. A song is one line of TRIA; what a video must fulfil, in its header
tools/prova-quiz.js   The quiz in Chrome, from end to end, with a stand-in for YouTube: mistakes, what sounds and when, lining up, a video that only a finger can start, and seven screen sizes. Needs Playwright
tools/avalua-revisio.js  With the songs of the corpus: no doubt is lost or counted twice, whatever the order of the answers
tools/prova-solucio.js  Analysing a song, in Chrome: «Atura't aquí», nothing can be touched while the proposal is redone, bars tapped with a finger, a song without its recording, saving and copies, bad connections, and where the focus is. Needs Playwright
tools/prova-edicio.js  The corrections, in Chrome and in both modes, with a made-up song: only here, also in another bar, not now, cancel, undo, reopening. Needs Playwright
tools/avalua-rwc.js   The same on 100 RWC songs, one or more versions side by side, and whether the beats fall in place. Needs the owner's file
tools/captura.js      Plays a song (invented, or --audio) and opens all that can be opened, with screenshots, page errors and overflow, at phone size or any other (--amplada, --alt; iPad: 1180 × 745 and 768 × 954; phone on its side: 844 × 390). Needs Playwright and Chrome
tools/copia-prova.js  Not in use (private test copy)
tools/entrenament/    Training and evaluation with the McGill Billboard, and with recordings that `fabrica.py` and `fabrica2.py` invent. `mitja.js`: a copy of the engine with the networks of half of Billboard, to try a version before it is finished. `compara.js`: two versions of the engine song by song, with the margin of the difference
tests/                node tests/run-all.js. Without a browser: names, loops, parts, the scope of a correction (test-edicio.js, test-revisio.js), the bank and the logic of the quiz (test-quiz.js) and the video clock. What is seen on screen: node tests/run-navegador.js (prova-solucio.js, prova-quiz.js, prova-edicio.js and captura.js; three minutes). Both run before anything uploaded is published
```

**A screen in pieces** (the song and the quiz, since 2027-01-01). `obre` makes one object, `pan`, for the song that opens, and hands it to every piece (`H.editorAcord(pan)`), which adds to it what the others ask of it. So `pan` holds only what two pieces or more share, state and functions; the rest is inside its piece, and nothing of a closed song is left behind. A piece never calls another one: it goes through `pan`.

The files of `js/` are in Prettier's format (`printWidth` 120, `singleQuote`, `trailingComma: 'none'`, `quoteProps: 'preserve'`), except the engine and what is generated. Nothing checks it: keep it by hand.

If a file of the site does not arrive, a script in `index.html` says so, with a button to try again: it is there because the missing file could be any other. The files of each mode are requested at once and run in order.

## Flow of a song

Two rules of the owner. **The site proposes everything; he confirms, corrects or refines, and never starts from an empty chart.** And, since 2026-12-29, **«keep it simple, user-friendly, apple style, nice and easygoing»**: the song and its doubts come out little by little, with one thing to look at and one question at a time. Before adding anything to the screen of a song, look for its place in «···» or in «Tota la cançó».

1. **Audio arrives** (file, microphone or video) → analysis, with nothing else to do on the page → the screen of the song (`editor.js`, `escena.js`): the centre in large type, the first line of chords and ▶. The sentence under the centre says how to start, and warns only when the microphone clipped (`so.saturat` ≥ 8 % of the samples), when more than 35 % of the beats are doubtful, or when the song cannot be heard.
2. **While it plays**, like the lyrics of a song: four bars per line, the line that sounds in the middle, the one before and the next one paler, all the rest hidden. Dots mark the beat inside the bar. Below, a thin line with one stretch per part says where we are (drag, or arrow keys), and there are three buttons: «Tota», ▶, and «Acords» (the chords on top of the song). Moving the list with a finger shows it whole and stops following it, until «Torna on sona».
3. **Questions** (`pendents`, `programa`, `arriba`, in `editor-dubtes.js`). Each one has its bar: in `?learn=1`, the bars at bar 4 and then the centre, always; in `?solution=1`, the centre only if the engine doubts between several; and in both, each doubtful chord where it sounds. For the bars and the centre, a black pill comes out when the song gets there, and leaves after 8 bars. For the doubts there is a big button, **«Atura't aquí»** (owner, 2027-01-01), with the two chords in doubt: it offers the doubt of the bar that sounds; if there is none, the one of the next bar; if not, the one just heard; and the chart marks which (`ofereix`). Nothing stops by itself. The button is always the same element, with its place kept from the start: one that moved or was replaced would lose taps. Tapping it opens a **card**, and that place plays over and over with the bar before it: if the song is already there, without any cut (`queda`, in the player). Each option is heard on top of the song and seen on the chart at once; «Continua» takes the one that is marked, and the song goes on from where it is, also without a cut (`amolla`). Leaving the card any other way, Esc included, puts back what there was.
   - *A chord*. The card says which bar and beats it is about, and offers up to three options, the engine's most likely ones. «Compara d'oïda» plays other places that sound alike (correlation of their chroma > 0.8, same chord, centre, length and strongest bass note) and the same place in the repeats of the part. They are only to listen: the answer is about the place that the card names.
   - *Which ones are left* (`revisio.js`). Doubts are counted beat by beat, in every repeat: `R.trams` lists the spans still open, in order, cut at the bar lines and where a beat has already been settled. «Ara no» leaves one open. «Tria un dubte», in «···», goes straight to any of them, also when the song cannot be heard.
   - *The centre*: two buttons; each plays 8 s that end on that tonic chord, then the chord alone.
   - *The bars*: eight bars with the click. If they are wrong, the user taps the first beat of a few bars with a finger, or picks another tempo, another first beat or another metre.
   - **At the end** a card says how many doubts are left; «Mira'ls» asks them in a row (`repassa`), without waiting for the song.
4. **Tapping a chord with «?»** asks the same as the button. **Tapping any other chord** opens the same card with the eight likeliest chords of that centre (`G.paleta`). «Més opcions» leads to the full sheet of the bar (`T.full`): beats, chord, nuance (7, maj7, sus4, 11, add9; «Si♭/Do» is read as Do11), bass (3rd or 5th), free text («V7/ii», «Fa♯ m7»), change of centre from there on. In a bar with two chords, nuance and bass change only the chord that is marked, the first of the chosen beats. A new chord gets its bass proposed again (`T.baix`), so re-picking a chord for the whole bar does not lose an inversion.
5. **What an answer reaches** (owner, 2026-12-30: «Només aquí» by default; before, every repeat that had the same chords). While the card or the full sheet is open, the chart and the player use a copy of the piece; «Continua» and «Fet» make it the good one, in one step that a single undo takes back, and anything else throws it away. Nothing half done is ever saved.
   - *The other bars* (`S.edicio`, decided before the first option is heard): the same bar in the repeats of the part, or in the laps of a loop, if it is a whole bar with the same chords, nuances, bass and centre, and nobody has decided anything there. One bar: a switch, «Només aquí | Aplica també al 43»; several: a list to pick from.
   - *Applying is not confirming.* «Aplica també al 43» copies the beats that have changed and leaves the doubt of that bar open; «Aplica i confirma tots dos» settles both; with no change, «Confirma també al 43». A new nuance, bass or centre does not settle the doubt of a chord. The centre is changed from that bar on, as before.
   - Comparing two repeats by ear changes only those two. Writing a progression asks before replacing what was decided, and opens the doubt again if the chord changes.
6. **«Tota la cançó»** (`estructura.js`): each part once, by letter, with how many times it sounds and, in words, in what the repeats differ. When the whole piece is one loop with identical laps (`bucle`: no parts, or a single part that repeats), only the first lap, with how many times it sounds. From each part: play the song from there; «Canvia-la» (the bar where it starts, in all its repeats or in one, the part before gaining or losing those bars, `mou`; cut it; join it with the next one; say that it is the same as another); and «Compara-ho d'oïda» (`fullCompara`), when a repeat differs: both places one after the other, song only, with one bar before if it belongs to the part, and he says whether they do the same.
   - **Parts are always A, B, C…**, by order of appearance, and a part that comes back keeps its letter (owner, 2026-12-29: no guessed names, no initials, no renaming). The first time of a part may carry a pickup or one or two loose bars in front, or lack its first beats: its fifth value, `ini`, says where it really starts, and the repeats are compared from there (`S.ini`). `copia` drops the name that the engine still guesses (`parts.js`), so old songs with names open with letters too.
7. **«···»**: undo (up to 60 changes: `canvia` stores the whole piece before each one), the doubts in a row, the centre, the bars, what sounds (song, chords, beat; one stays on always) and whether the part repeats, «Al piano» and the settings.
8. **Other bars or tempo**: the engine runs again with `op` (options of `analitza`: `ppm`, `meitat`, `compassos`, `fase` with `t0`, the beat it refers to, or `uns`, the tapped instants), and the parts are searched again. Meanwhile the song sleeps behind the sheet, which has only «Cancel·la»: what was changed there would land on another grid. A result that arrives after cancelling or leaving the song is thrown away (`refesProposta`). Moving the bar line after corrections only moves it. Changing metre or tempo after corrections warns first, and keeps those on beats that begin and end at the same millisecond in the new grid (`R.realinea`); the others become doubts again.
9. **Learn mode**: the song is saved as a draft at once, with its audio. «Desa la cançó» has its title, artist, link and notes; «Confirma-ho i desa» scores the engine against the answer. Only confirmed songs go into the JSON. A song saved as it came out is «sense repassar» (`E.repassada`): no accuracy on show, and a later «Torna a analitzar-les totes» replaces it with the new proposal, because its answer was only the old one.

`primer` keeps metre, tempo and centre of the first proposal, and `revisio` what he did with it: without them, a song whose bars he had to fix would look like a success.

The browser's back button closes what is on top: a sheet, then «Al piano», then the song. Every one of them is a layer (`capes.js`): the keyboard focus goes in when it opens and back to where it was when it closes, and what is behind cannot be reached. `history.state.harmonia` holds the id of the open song, so reloading the page opens it again.

## The quiz

`js/quiz.js` and its pieces, default mode. First version, 2026-12-30, with the owner's four answers of that day (`TODO.md`, «Closed decisions»). The user hears a stretch of 4 to 8 bars of a song, over and over, from its video or, in the owner's six, from its MP3 (downloaded when the song is opened, `baixa`), and there are three questions, one at a time, in a card under the thumb:

1. **`centre`**: «On descansa la cançó?», on a keyboard of one octave that sounds over the song. After a mistake the song plays again and stops where it rests (`descans`: seven seconds that end on the tonic chord, better if it comes from the fifth, with the tonic in the bass, because the hint sends to the lowest note), and «Digues-me-la» gives the answer.
2. **`mode`**: major or minor. Each button plays the end of that stretch and then its chord alone. With two options a mistake leaves nothing to look for, so it says which one it is, and both can still be compared.
3. **`acords`**: one empty box per chord and bar (`caselles`), and under them the chords of the stretch with at least one that is not there (`fitxes`: the usual ones of the key, four in all at the very least). If the stretch is a loop, only one lap is filled in (`volta`), and it counts for all of them. A chord goes to the chosen box and sounds there at once, over the song; when the song leaves that box behind, the choice moves on to the next one (`posa`). The right chord sounds with the seventh and the bass it has in the song, because a plain triad would clash; its full name is only shown at the end. «Acords» takes the chords away and brings them back without stopping the song. «Comprova» can be used as soon as one box has changed, even if others are empty: it leaves the right ones and marks the wrong ones with «?»; «Ensenya-me'ls» appears after the first mistake. «Què són els números?» explains the degrees with the chords of that song.

Then the chords with their nuances and basses, one exact sentence about them (`diu`), another song, or the whole song on the usual screen, only to listen (`editor.js`, `op.nomes`). No points, no counts. **What sounds is always what the user has put**, never the answer: the piece that the player reads is his, with −1 where there is nothing.

**Lining up a video** (`quadra`): how `video.inici` is found, by tapping the first beat of a few bars and checking with a click, for the owner with `?quadra=1` and for everybody in «···». All of it, in `QUADRA.md`.

Which videos: those of the record company's own channel that let themselves be embedded, checked one by one on 2026-12-30. «Provided to YouTube by…» uploads and the official audios of Universal and Sony that were tried do not: `te51eVrFWEc`, `cENNxOOdytM`, `KQXY8zwQgmc`, `DtVBCG6ThDk`, `YuKfiH0Scao`.

## The player

`js/reproductor.js`. The song comes from the recording, untouched, or from the video. The chords and the click are not mixed with it: they are played live, one by one, a quarter of a second before their time (`mira`; 1.6 s when the page is hidden, because timers slow down). So what sounds is always what is on screen, also when a chord is changed while it plays, and with a recording a loop has no gap. `engega` starts anything: the whole song, a loop (`volta`), an excerpt (`fi`), an excerpt that ends on a chord alone (`final`). `sentir` changes what a loop lets hear without restarting it, and `nota` plays one key over it. It has no buttons: whoever draws them (`escena.js`, `piano.js`) subscribes with `mira`. The song keeps its place while a card or a sheet plays something else (`lloc`). While it sounds, the screen is kept on: people watch it for minutes without touching it.

**On Safari, the audio session.** With a recording the page asks for `playback`, so that it sounds with the ring switch off. With a video it must not: `playback` is an exclusive type, and when it becomes active the other sessions of the page, the iframe's included, become inactive (W3C, Audio Session, «update all AudioSession states»). That is the likely reason why the owner heard only the chords on his iPad (2026-12-29). With `auto`, Web Audio counts as ambient sound and mixes with the video. Not yet confirmed on his iPad.

## How it is seen

- **Settings** (`ajustos.js`; sheet «Com ho vols veure», in «···»): degrees or chords in large type, names Do, La m or C, Am, and the palette. Everything else was decided once for everybody (`TODO.md`). They only change what is on screen: the engine, the player and the JSON always use `js/motor/graus.js`. **Any name shown must come from `H.ajustos`** (`acord`, `centre`, `noms`, `curt`), never from `H.graus`. `document` gets the event `ajustos` when a name setting changes.
- **Palettes** (`colors.js`): «Suau», «Viva», «Contrast», «Sense color» and «La teva». The first three keep the owner's grouping. «Contrast» was simulated (Machado 2009, severity 1): with deuteranopia the closest pair is at 13.6 (100 × ΔE in OKLab), against 0.7 in «Suau» (I and vi). `tinta` picks the ink with more contrast: 4.5 : 1 or better in the three. The page is always light.
- **Any size.** On a phone on its side the card goes to the right of the chords. If there is no room, the card scrolls inside: the buttons at the bottom are always in sight. Names that do not fit are shrunk again when the width changes (`centra`).
- **«Al piano»** (`piano.js`), made for the iPad: one part at a time, as it sounds that time (not the model), type that grows with the bar (container query units), the first row of the next part underneath if there is room, wake lock, full screen where the browser allows it. It turns the page by itself while the song plays; stopped, arrows, map, PageUp and PageDown (page-turner pedals) turn it in silence. The song is the same that sounds on the page.

## Hearing a song again

`?solution=1`, `js/solucio.js`. Songs are never deleted by the site. Safari deletes everything after seven days of use without opening the site, unless it is on the home screen: the page says so there, offers a copy (songs and results, no sound), and asks the browser to keep the data (`persist`). If a song cannot be written, a notice says so at once. The song just analysed stays in memory with its recording (`viva`) while the page is open. Later, from «Les teves cançons» (`reobre`):

- **Recorded or from a file:** the last 10 recordings are kept in IndexedDB (`GRAVACIONS`, 2.6 MB per minute), with the engine's result, so everything works as on the first day, new bars included.
- **From YouTube:** this mode never stores the audio, because YouTube's policies forbid it. (`?learn=1`, which only the owner uses, does: what the microphone recorded stays in his browser, to analyse it again with a new engine.) The song plays from the embedded video (`js/video.js`), second 0 of the piece being `video.inici`. The video commands: `reproductor` follows its clock (`rellotge`: the readings come late and in jerks, so the most advanced of the last 2.5 s is the good one), and a loop jumps back. If the first jump is lost (on an iPad the finger has to start the video, and it may start somewhere else) it jumps again. Its own buttons work too. Doubts and centre can be asked, bars cannot (no audio to analyse). The video is above the chords, 356 × 200, never covered by a sheet; at the bottom right in «Al piano», and on the left on a phone on its side. It cannot be moved in the DOM: the iframe would reload.
- **Neither** (older songs, storage refused, video not embeddable): only chords and beat, and a sentence says why.

`video.inici` is good to a few tenths of a second: enough to follow it, noticeable when the chords sound on top of the video, so they start switched off there.

## Microphone

`micro()` in `js/so.js`, used by `panell()` in `js/taller.js`. It asks for raw sound: no echo cancellation, noise suppression or automatic gain.

- **Which microphone** (`quinMicro`). When a Bluetooth device with a microphone is connected, Chrome for Android opens that one by default, even for raw sound, and a Bluetooth speaker then switches to call mode. The owner's speaker has no microphone: on his phone the list is «Predeterminat, Speakerphone, Headset earpiece», and the default one is right. The page asks by `deviceId` for «Speakerphone», Chrome's name for the phone's own microphone. Names are hidden until there is permission: the first time it opens the default one, reads the names, and opens the right one if it was another (1.5 s more). On a computer it only intervenes if the default is Bluetooth.
- **How it records.** MediaRecorder, uncompressed (`audio/webm;codecs=pcm`); if not, Opus or AAC. It keeps the first type that passes a 0.3 s test of recording and decoding. Web Audio sample by sample (`ambMostres`) is the fallback only: the microphone fills a short queue that is emptied at the pace of the audio output, and blocks are lost when the output stalls. Besides, after 30 s of silent output Chrome swaps the device for a software clock (`SilentSinkSuspender`). The volume meter still uses Web Audio, apart from the recording.
- The elapsed time comes from `performance.now()`, not from the samples received, so lost sound cannot shift `video.inici`. The screen is kept on.
- **Why the air and not the digital sound.** Bluetooth is digital up to the speaker, but on Android a page only gets a microphone or a file: `getDisplayMedia` does not exist there. Chrome on a computer can give a page the sound of a tab. Not built: the song must play whole anyway, the air costs only 1–2 points, YouTube's Developer Policies (III.I.7, III.E.1.a) forbid separating the audio or keeping copies on sites that embed its player. The quick road is a file.
- `so` in the learn JSON says which microphone and recorder were used, how many ms are missing and the colour of the sound (header of `js/motor/json.js`). Nothing above 4 or 8 kHz in `so.espectre` means call mode.

## Several songs in one recording

The owner records several songs in a row with his app, and one file can hold five. Analysed as one, the centre and the parts of a song mix with those of the next. So every recording, whatever its origin, goes through `cançons` (`js/so.js`) before the engine: if it holds more than one song, `quina` (`js/taller.js`) lists them with their times and asks which one to analyse. The list stays at hand, folded, to choose another; «És una sola cançó» analyses everything together.

Songs are told apart by a silence, 20 dB below the usual level. One of 2.5 s or more, deep enough, always separates. A shorter or shallower one may be a stop inside a song: it only separates if the notes and the colour of the sound differ on both sides (`canvia`). A piece of less than 40 s is not a song: it joins its neighbour. Songs joined without a silence (crossfade, medley) are not found.

A song longer than 8 minutes is cut, and the page says so. Until one is chosen, the songs are kept at 22,050 Hz in 16 bits (55 MB for 20 minutes); the decoded file is returned at once.

## What it leaves behind

The page does no work until ▶. While a song of 8 minutes plays, with the processor slowed down 6 times, it takes a quarter of the main thread. Measured in Chrome on a computer with a 2-minute recording: about 60 MB while recording, 210 MB at the peak of the analysis (285 MB with 4 minutes), 75 MB 20 s later, 0 s of CPU afterwards. What makes it so, and must stay so: the microphone, the audio contexts and the YouTube player are closed at the end of the recording (`tanca`, `vid.treu`); the decoded sound is returned at once (`allibera`); the engine's thread closes after 10 s without work (`tanca` in `taller.js`), because a live worker keeps its memory. Typing in learn mode saves after a pause. The length curve is not computed on the phone: it cost five times the analysis (`node tools/avalua-corpus.js --durades`, from `detall`).

The JSON is long (30 kB per song). Offer the download before the copy: with a text like that on the clipboard, Android keyboards may take seconds to appear.

## Engine

At most the first 8 minutes (`DURADA_MAX`). A 4-minute song takes 3 s on a computer, one of them in the network of step 4 that hears around; `motor.trigat` in the JSON says how long on his phone.

1. Mono, 11,025 Hz. STFT 4096/1024 (372 ms, hop 93 ms). 3 bands per semitone, MIDI 21–104. Global tuning from the phase of the 3-band pattern.
2. **Colour of the recording** (`color`). A small speaker makes some notes louder and swallows others: the owner's rings at B2 (+12 dB), so every kick drum sounded like a Si, and Re m was read as Re. It is undone blindly, with one gain per band for the whole recording (−14 to +6 dB): the mean log level of each band is a smooth trend (±18 semitones), plus the notes of the song, which repeat in every octave, plus the colour. On a record it changes next to nothing, and the measured response of his speaker gives nothing more. Then each band minus the local mean (±6 semitones), over the local deviation plus a noise floor. NNLS per frame against 84 notes with 20 partials (0.7^h). Two 12-bin chromas: treble and bass. Same scheme as Mauch & Dixon's NNLS chroma (ISMIR 2010), written from scratch.
3. Beats: 36-band flux and autocorrelation give up to five tempos (`ritme.prepara`). Ellis-style dynamic programming tracks each of them (`pulsacions`), and also its subdivision, keeping every other beat in both ways, because the tracker slips to the off-beat: two or three grids per tempo (`graelles`). Chroma averaged per beat.
   - **Tempo, grid and metre are chosen together** (`hipotesis`, `puntuaGraella`): each tempo × grid × metre (4 or 3) gets a score, a conditional logit on six cues (`PES_COMPAS`). *Harmony* (`encaix`): a Viterbi over the 24 chords that may only change on the beats of the grid; its cues are the evidence it collects and whether the changes fall where they usually do (`CANVIS`: by beat and by length of the bar, counted on Billboard). The evidence is that of every frame (`provaSeguida`), not of the chroma of each beat: averaged over a beat that holds two chords, the chroma looks clean, and slow grids seemed better than they are. *Onsets*: how strong they are on the beats (`forca`), and whether the beats of a bar sound different from each other, always in the same way (`accents`). *Priors*: octaves to 100 bpm, squared, and 3 being rare.
   - 3/4 at 90 and at 180 are different metres, with their downbeats in different places, so they compete like any other. In 4/4, a tempo and its double are nearly the same to the harmony: onsets and prior decide, and the user has «la meitat» and «el doble». `tempos`: the two best tempos that are not half or double of another.
   - 6/8 comes out as 4 (the beat is the dotted quarter, or half of it) or as 3 counting eighths. One song in 3/4 out of three is read as 6/8: same bars, other beats.
4. Emission: a small network over the square-rooted, L2-normalised chroma (48 inputs: the beat and the mean of the whole song, `context`; 96 ReLU units; 3 outputs: major, minor and suspended), applied from each of the 12 roots; softmax over the 36 chords. The mean of the song says which notes are always there (a pedal, a drum with a pitch: not to be believed) and which ones the song uses (that settles a third that hardly sounds), but it pulls into the key the chords that leave it, such as V/ii. So the network looks twice, with and without it, and log-probabilities are mixed, 0.25 for the look with context (`PES_CONTEXT`). For the decoder a suspended chord is one more way of playing the major chord of its root: its probability, times e^−0.5 (`PES_SUSPES`), is added to it, so «Sol sus4», «Fa/Sol» and «Re m7/Sol» go where Sol would go. Run again without bass and blended when the bass cannot be trusted (`fiabilitatGreus`, small speakers).
   - **What sounds around** (`entorn.js`). That network hears each beat almost alone. A second one, since .17, also hears the 15 beats before, the 15 after, and the other places of the song that sound like this one (`semblants`, the same likeness as `plega`): their mean chroma and, since .19, their **background**, the value that two thirds of those places exceed on each note. What sounds there every time is the accompaniment; what the voice sings once is not in it. Since .18 it is told on which beat of the bar it is, and it also says **how likely it is that the chord changes on each beat**. 102 inputs from each of the 12 roots; a layer of 96 ReLU, four dilated convolutions (1, 2, 4 and 8 beats) that add to what was there; the same 3 outputs, plus the change, from the mean and the maximum over the 12 roots; 165,000 weights in `taules-entorn.js`, 330 kB. It looks once, always with the mean of the song (until .18, twice, like the first network: the same result). Trained on Billboard and on 1,818 invented recordings (`tools/entrenament/README.md`). The log-probabilities of both networks are mixed, 0.6 for this one (`provaTot`, `PES_ENTORN`): alone it is right more often beat by beat, but it swallows the short chords.
   - The choice of tempo and grid, the pairs of bars of the parts, the drums and the suspended chords still use only the first one.
5. Beats that look alike during ±4 beats share evidence (`plega`): pop repeats its loop, the voice does not.
6. Viterbi over 24 centres × 24 triads. Score = chord evidence + `kappa`·centre evidence + degree prior and transitions inside the centre + chance of a change on that beat + fixed cost of modulating. **Two passes.** The first one uses only the first network, and the chance of a change depends on the position in the bar (`canvi4`, `canvi3`); it runs once per phase, and the best path decides where the bar starts. The second one, with that bar, uses both networks, and the chance of a change is the one that `entorn.js` gives (`pCanvi`).
7. Extra cues for major against relative minor: the first chord (`pesInici`; hence "start recording at the start of a verse or a chorus") and the leading tone (`sensible`, a reward for V→i in minor).
8. Forward–backward on the winning hypothesis gives the alternatives of each beat. The confidence of a chunk (same chord inside a bar) is 1 − P(error), a logistic regression on ten features (`dubta`): that posterior, the margin of the raw sound evidence, how the strongest bass note fits the chord, position, length. Calibrated on songs the network had not seen; below 0.6 it is a doubt. It marks 8 % of the chunks, half of them wrong, and catches 30 % of the errors (.16, with more errors to catch, 12 and 37 %). The posterior alone caught less (33 against 37 %, .12), because it is sure of itself exactly where grammar overrules sound.
9. **Probability of the centre** (`dubtaCentre`): conditional logit over the 24 centres (`PES_CENTRE`: four figures of the Viterbi, two of mode, share of time of each degree), fitted on songs the network had not seen (`tools/entrenament/centre.js`). Two uses. *It chooses the centre*: if the most probable one is not the main centre of the path, it takes its place, unless the path visits it somewhere else (then it is a modulation and nothing is touched). Two times out of three that means a relative minor instead of its major. *It says when to ask*, and between which ones (`dubteCentre` in the result; `motor.pregunta` in the JSON). It asks when P < 0.65, or when the centre is major and the 4-bar groups start on vi (and none on I) or on V (and V hardly ever goes to I): those are La m–Fa–Do–Sol and Sol–Fa–Do. If starting the bar half a bar later scores almost the same (less than 10 apart), the groups are also read from there. Do not use the Viterbi posterior for this: 0.95 means 7 right out of 10.
10. **Silence at both ends** (`musica`): with only room noise the whitened chroma falls 8 dB or more under the level of the song; inside music it never fell 7 (five whole songs). Beats outside are dropped, so `temps[0]` is where the music starts. A quiet stretch of less than 30 s with 8 s of music on both sides stays in: it may be a drum break.
    **Only drums** (`buits`): bars where nothing has a pitch carry no chord (−1, «—» in the page). Four cues per bar: level of the treble and of the bass chroma against the song's, entropy of the chord posterior, likeness of consecutive beats; logistic weights (`PES_BUIT`, `tools/entrenament/buits.js`) and a two-state Viterbi, so that it takes several bars to start or stop. The stretch must also have the treble 5 dB under the song on average; without that, rap falls in it. The song is then decoded again with those beats muted, so that the drums say nothing about the centre or the chords beside them.
11. **Parts** (`parts.js`), when there are 8 bars or more:
    - *Pairs of bars:* log-likelihood ratio that two bars are the same place of the same part, from equal chords, similar chord posteriors and correlation of treble and bass chroma (logistic, 5 numbers). If the engine hears another tonic up to 3 semitones away, it is also compared transposed.
    - *Cuts:* 120 small trees say how likely a part starts at each bar. Half of them (weight 0.65) look at how the 4 or 8 bars before resemble the ones after, whether from here on the song follows another place that did not match before, and the degrees around. The other half (0.35, `tretsRepeticions`) find the place that best matches the 2, 4 or 8 bars that start here, or that end here, and check the bar on the other side of the cut: if it matches too, the repeat started earlier. Inside a loop many places match and the best one says little; the features that compare bars keep loops whole.
    - *Search:* beam search over partitions. Each segment is a new part or one more time of an earlier one; it earns the ratios along the diagonal and the cut, and pays for unusual lengths (8, 16, 4 and 12 bars are the cheap ones), new parts and different lengths.
    - A 16-bar block whose halves differ is split: verse and chorus that always come together. One or two loose bars at an end go with their neighbour. An intro that only comes back at the end is the ending.
    - *Names:* a guess (logistic over place, length, count, neighbours). The page does not show it any more: letters only.
    - *Chords:* each beat of a part takes the chord heard most times, unless the sound of that time prefers its own. A difference is told to the user only if the sound prefers it by 5 nats (`clares`). The repeats are compared from where the part really starts (`ini`, since .19): the first time of a song may bring a pickup or loose bars in front, or lack the beginning of its first bar. Sevenths, suspended chords and the page use the same start.
12. Bass of each chord inside a bar: root, 3rd or 5th, a 3-class logistic regression on the same chroma (`proposaBaix`). On unseen Billboard songs it finds 56 % of the inversions and 74 % of its proposals are right. A suspended chord keeps its root.
13. **Sevenths** (`setimes.js`), after everything else and without touching the triads: for each chord inside a bar, 7 or maj7 if major, 7 if minor, or nothing. The owner wants them only when the engine is sure.
    - *Cues.* A bar alone says little, because the note may belong to the melody. So: how loud the seventh is each time that chord sounds in the song, and whether it is always there (quantiles over its beats); how loud that same note is in the chords that own it and in those that do not, which makes the answer independent of a speaker that favours some notes; the degree and the neighbouring chords. The sound is the mean of the repeats of the part.
    - Three models of 100 small trees (major 7, maj7, minor 7), trained on Billboard, half of the weight on the songs as they are and half on the same songs through invented loudspeakers.
    - *Said or not:* on songs not seen, two thirds of what it says agree with the annotator (four fifths for maj7, the one it invents most; `ENCERT` in `setimes.py`). The rest are not all errors: when a musician writes a seventh and another writes the same triad, the second one also writes the seventh 37 % of the time (dominant), 63 % (maj7) or 64 % (minor), in the 50 songs with four annotators of CASD. On the owner's six songs, 97 % of what it says is right. The repeats of a part share the answer; 30 % of the score is the mean of that chord in the whole song, and a chunk next to one that has the seventh gets it at a lower price.
14. **Suspended chords** (`suspesos` in `descodifica.js`): a major chord is told as `sus4` or `11` when the network, on the mean sound of the repeats, finds the suspended chord likely enough against the major one (log ratio above −1, mean over the chord inside a bar). A bar is split in halves only when they differ by more than 3.5 (La sus4 – La). `11` if the minor seventh sounds: mean over all the suspended beats of that root in the song, so that a chord does not change its name on the way. The nuance replaces the seventh. sus2 is not told apart.

Codes: chord 0–11 major, 12–23 minor, 24–35 diminished (typed by the user only), −1 none; centre 0–11 major, 12–23 minor; root = code % 12, Do = 0; bass 0 (root), 3, 5 or 7. −1 comes from the engine where there are only drums, or from the user. The engine decodes triads and may add a nuance (`matis`: `7`, `maj7`, `sus4`, `11`); ninths and the rest are the user's. Minor degrees carry no flats: i, III, iv, v/V, VI, VII. `V/x` is printed only when the chord does resolve a fifth down.

## Measured accuracy

Half of the McGill Billboard (445 real songs, 1958–1991) never seen in training, studio audio, annotated bars, one random excerpt per song. Chords: % of time with the right major/minor triad. Centre: % of time with the right tonic.

| Seconds | Chords | Centre | Both |
|---|---|---|---|
| 10 | 84.2 % | 67.3 % | 59.2 % |
| 15 | 84.6 % | 71.2 % | 63.3 % |
| 20 | 85.8 % | 74.2 % | 65.9 % |
| 30 | 86.4 % | 75.7 % | 68.0 % |
| 45 | 87.0 % | 79.9 % | 71.3 % |
| 60 | 87.8 % | 82.2 % | 74.2 % |
| 90 | 87.9 % | 82.3 % | 74.4 % |

The other half, with networks trained on the first one: 86.4 % of the chords and 82.1 % of the centre with 60 s. Whole songs, one out of three of both halves: 86.6 and 79.1 %. With automatic beats (another tracker's) chords drop by about 3 points (measured in .1).

**By length of the chord** (equal chords in a row are one), in 883 excerpts of 60 s of Billboard and in the owner's 32 open recordings:

| Beats | Billboard, .17 | Billboard, .18 | Billboard, .19 | Recordings, .17 | Recordings, .18 | Recordings, .19 | Share of the recordings |
|---|---|---|---|---|---|---|---|
| 1 | 46 % | 53 % | 52 % | 41 % | 55 % | 55 % | 4 % |
| 2 | 80 % | 82 % | 83 % | 77 % | 78 % | 79 % | 16 % |
| 3 | 86 % | 86 % | 87 % | 86 % | 81 % | 83 % | 8 % |
| 4 or more | 89 % | 89 % | 89 % | 89 % | 88 % | 89 % | 72 % |

**Parts**, 890 whole Billboard songs, annotated bars, weights fitted without the song: 63 % of the cuts at the exact bar and 67 % within one (F-measure); pairs of bars rightly put together or apart, 75 %; names, 65 % of the time. The chart to learn goes from 96 bars to 32 (medians) and its chords, unfolded, are as right as bar by bar (86.4 %). `node tools/entrenament/parts.js avalua`.

**Sevenths**, on 890 Billboard songs, chords decoded and trees fitted without the song, where the triad is right: 68 % of what it says is what the annotator wrote (dominant 67, maj7 85, minor 66) and it finds 60 % of the sevenths (55, 47, 74). Through invented loudspeakers, 67 and 57 %. In one song out of four, more than 5 % of the time carries one that is not written. `node tools/entrenament/setimes.js avalua`.

**Suspended chords**, same songs and tool (4.5 % of the time, in 43 % of the songs): 60 % of what it says is annotated as suspended on that root, and it finds 33 %. Most of the rest is written as the plain chord of that root, or had the wrong root anyway. Musicians hardly agree here either: 27 % in CASD.

**Only drums**, same songs, weights fitted without the song: it says so 0.2 % of the time, and 74 % of that is annotated without chord. It finds 41 % of the breaks of 8 bars or more and 28 % of those of 4 or more. More than 4 s wrong in 6 songs of 890. In the owner's recordings, the end of «Abril» and the last five seconds of two others.

**RWC Popular** (`tools/avalua-rwc.js`; it needs the owner's `rwc100.json.gz`), 93 studio recordings, all in 4/4, with the engine's own beats, first 120 s: chords 85.0 % (50 songs) and 84.2 % (43 songs); metre and tempo right in the 92 with a steady metre (octaves count as right), beats in place in 88, the annotated tempo itself in 84. By the bass of the chord, on the 50 development songs: root 88 % right, 3rd 77 %, 5th 60 %. Of .9: centre in 31 of 46.

**Through a loudspeaker and a microphone**, whole songs that the owner recorded with his phone, against answers that are private (`TODO.md`, «Recordings»):

| Songs | Chords | Roots |
|---|---|---|
| **Closed songs of the bench, never heard while the version was made (8)** | **92.6 %** | **92.8 %** |
| Bench, batch 1: soul and pop, 1960–1971 (5) | 89.3 % | 89.5 % |
| Bench, batch 2: 1973–2013 (5) | 88.2 % | 89.1 % |
| Bench, the open ones of batches 3 and 4 (2) | 91.3 % | 92.2 % |
| Carole King, «Tapestry» (3) | 81.4 % | 86.1 % |
| Jorge Drexler (5) | 85.2 % | 86.5 % |
| The 20 open songs | 87.0 % | 88.4 % |
| The owner's own six, from the files | 82.9 % | 82.9 % |
| The same six through the measured response of his loudspeaker | 81.8 % | 84.1 % |

Figures of the second edition of the private kit. The lowest ones: «I Want You Back» (67 %; a chord per beat in half of its bars), «Way Over Yonder» (74 %) and «Piano Man» (77 %). A mean of the 32 open recordings moves half a point, and a single song three or four, only by training the same network again. The version was chosen while looking at the open songs. Tempo and metre (.16) are right in the 26 of them, counting as right «Alto el fuego», in 6/8, which comes out with its bars and four beats in each; in 30-second excerpts, in 86 of 94. Doubts: it marks 12 % of the chunks of the 20 open songs (.16, 17 %), six out of ten of them are wrong, and they hold a third of the errors. Sevenths, in the 11 songs of `corpus/` whose answer has them: 94 % of what it says is written there (579 beats of 617), and it finds 55 % (of 1,060). The page's own recorder and a separate app give the same in the one song compared (91 and 90 %); the phone's own speaker gave 61 % of another.

The centre has a ceiling: loops such as La m–Fa–Do–Sol are heard as major or as minor by different people, and the chords alone do not settle it.

**Where the centre fails.** Both halves of Billboard, two excerpts of 60 s of each song; centre = tonic and mode of the excerpt. Last column: if the user always picks well between the centres offered.

| Kind of song | Excerpts | Path alone | Proposed | Asks in | Right after asking |
|---|---|---|---|---|---|
| Major | 1358 | 87.0 % | 86.2 % | 17.8 % | 90.1 % |
| Natural minor (V major < 5 % of the time) | 213 | 53.1 % | 66.6 % | 31.0 % | 75.6 % |
| Minor with V major | 95 | 57.9 % | 68.5 % | 32.6 % | 81.0 % |
| Mixolydian (♭VII ≥ 10 %, V < 12 %) | 101 | 41.6 % | 41.6 % | 49.5 % | 70.3 % |
| All | 1767 | 78.8 % | 80.3 % | 22.0 % | 86.7 % |

Natural minor is taken for its relative major, and Mixolydian for the major key a 4th up.

**Against other engines**, run here on 2026-12-30 with their published weights over the owner's 20 open recordings (the kit's audio, 11 kHz), same answers and same rule. Chords and roots:

| Engine | Weights | Chords | Roots |
|---|---|---|---|
| Harmonia .19; .16 | 170,000; 5,000 | 87.0; 82.7 % | 88.4; 85.5 % |
| ChordMini, BTC model (<https://github.com/ptnghia-j/ChordMini>) | 3.0 M | 80.4 % | 82.4 % |
| ChordMini, 2E1D model | 2.3 M | 75.5 % | 77.4 % |
| Consonance-ACE (<https://github.com/andreamust/consonance-ACE>) | 5.3 M | 71.7 % | 75.7 % |

They tell many more kinds of chord apart (reduced here to major and minor) and hear a few seconds at a time, not the whole song. Harmonia was tuned while looking at these songs: the fair measure of it are the closed ones.

**The centre, against other methods**, whole songs, MIREX weighted score (exact 1, fifth 0.5, relative 0.3, parallel 0.2), engine .6: 87.0; Krumhansl–Kessler profiles with Pearson correlation on the same chroma 81.8 at best (4–6 points below at every length, and worth nothing as an extra feature); Korzeniowski and Widmer's CNN (ISMIR 2018) reports 85.1 on another split, from audio: only a reference.

## Data formats

Piece (in memory and in the browser's database): `{ temps: [L+1 s], acord: [L], centre: [L], matis: [L strings], baix: [L], seguretat: [L], compas: 3|4, fase, parts }`; `matis` and `baix` are missing in pieces saved before 2026-12-27.2 (`H.editor.completa` adds them); `parts` is null, or missing before 2026-12-28.10, or `{ trossos: [[b0, b1, letter, semitones, start?]…], noms: [A, B, C…; in older pieces, a name], clares: [[b0, b1, 1?]…] }`, in beats (the 1: the user says that those beats differ from the other repeats; without it, only the sound does), covering the whole piece: the chords of the piece are always complete, and the view by parts only hides repeats; `fase` is the position in the bar of beat 0. Learn JSON: header of `js/motor/json.js`. Bank of the quiz: `tools/banc.js`; `temps` and `real` as in the learn JSON, `tros` in beats. The result of the engine has the same fields (`matis` since 2026-12-29.11; before, always empty in the piece until the user wrote one) and also carries `ppm` and `meitat` (to rebuild the same grid) and `tempos` (the other candidates). Chroma: 12 characters per beat, 3 bits per value (`empaqueta`); decoding from it gives the same accuracy. `detall` (learn JSON, since .7; `detalla`, `desdetalla` in `analisi.js`) is the chroma of every frame plus the onset curve, 240 characters per second: `analitza(desdetalla(d))` repeats the whole analysis, tempo included, without the audio, which cannot be rebuilt from it.

**What has been decided** (`revisio.acords`, `js/revisio.js`; in both modes, and in the learn JSON): `{ versio: 1, ms (the beats of the grid it belongs to, in ms), inicials: [[b0, b1]…] (the first doubts), accions: [{ origen, confirmats: [beats], destins: [beats], canvis: { acord|matis|baix|centre: [beats] } }…], antics?, trasllat? }`. Replaying the actions gives the beats still open (`p.pendents`) and those that nobody may overwrite (`p.protegits`); the engine's confidence is never touched. In `revisio`: `dubtes`, the first spans; `revisats`, actions that confirmed something; `resolts` and `pendents`, beats; `aplicats`, beats changed. Songs saved before this keep their chords, with the old counters in `anterior`; after a change of grid, the old one goes to `historial`.

| Browser key | Contents |
|---|---|
| IndexedDB `harmonia-cançons` / `cançons` | one record per song, without its sound: `{ clau: 'solution/id', mode, id, tocada (ms, last saved), text (the song, as JSON) }`. Songs of `?solution=1`: `video` `{ url, id, inici }`, `so` (its recording is kept), `op`, `primer`, `revisio`. Songs of `?learn=1`: `estat` is `esborrany` or `confirmada` |
| `harmonia_solucions`, `harmonia_learn` | the same songs until 2027-01-01, as lists in `localStorage`. They are moved to the database when the site opens, and only used if the browser has none |
| `harmonia_prova` | the answers of `?prova=1` |
| `harmonia_quiz` | `{ fetes: { id: date }, inici: { id: second of the video, if it has been lined up here } }` |
| `harmonia_colors` | `{ paleta, c }`; `paleta`: `suau`, `viva`, `contrast`, `cap` or `propia`; `c`: `{ degree: hex }` of the user's own palette, or null. The older `{ actius, c }` is still read |
| `harmonia_ajustos` | `{ gran: graus\|acords, noms: do\|c }` |
| IndexedDB `harmonia` / `gravacions` | audio of the learn songs (16-bit, 22,050 Hz), so that a new engine can be tried on the same recordings, and of the last 10 of `?solution=1`; with `r-` before the id, the engine's result of each `?solution=1` song |

Safari deletes all of it after seven days of use without a visit, unless the site is on the home screen (<https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>). Hence the copies of `?solution=1`, `{ format: 'harmonia-copia', versio: 1, quan, cançons: [the song, tocada, resultat] }`, and the JSON of `?learn=1`.

## YouTube

Title and artist come from `https://www.youtube.com/oembed` (no key; it answers CORS with the caller's origin). `separa()` in `js/youtube.js` splits «Artist - Title (Official Video)»; tests in `tests/test-youtube.js`. Only empty fields, or fields the site itself had filled (`c.auto`), are written.

A page cannot read the sound of an embedded video. The site plays it and listens through the microphone, and stores the second where the excerpt starts. YouTube's rules: the player must be visible, at least 200 × 200 px, with nothing on top; no downloading or separating audio; the `Referer` header must be sent (hence the `referrer` meta).

## Sources

Where real songs for tests come from, and what must never be committed: `corpus/README.md`.

McGill Billboard: J. A. Burgoyne, J. Wild, I. Fujinaga, «An Expert Ground Truth Set for Audio Chord Recognition and Music Analysis», ISMIR 2011 (CC0). Its authors ask to be cited: keep the credit in the footer. Joint key and chord model: Pauwels and Martens; Mauch and Dixon (2010). Beat tracking: Ellis (2007).

## Licence

None, on purpose: all rights reserved (owner, 2027-01-01). That includes the six songs in `audio/`, which are his.
