# Harmonia

Finds the harmony of a pop song from a recording: tonal centre, chord of every beat as a scale degree, harmonic rhythm and, if the whole song is recorded, its parts (A, B, C…), each one shown once. For the chords alone, 30–60 s are enough. Static HTML + CSS + JavaScript, no build, no server, no libraries. Audio never leaves the device. Published at <https://harmonia.step-quiz.net>.

> Written for an AI assistant that starts cold, after `CLAUDE.md`. It describes the current state only. History and failed ideas: `changes.md`. Everything the user sees is in Catalan.

## Modes

| Address | Mode | State |
|---|---|---|
| (none) | Quiz with the songs of the bank | Not built. The page says so and links to `?solution=1` |
| `?solution=1` | The site proposes the harmony of a recording and the user corrects it. Saved in that browser only | Built |
| `?learn=1` | Same proposal; the owner confirms, corrects or refines it, and downloads a JSON with every song. `js/learn.js` is not even requested in the other modes | Built |
| `?secondvoice=1` | Orientation, combinable with the others: second voices for amateur singers. The default orientation is amateur pianists | Not built |

`<html data-mode="learn|solution">` fixes the mode without a query string; `data-sense="youtube baixa"` hides what the host cannot run. Both served a private test copy (`tools/copia-prova.js`) that is no longer maintained.

## Map

```
index.html            Shell; js/app.js draws everything inside <main>
style.css             All styles. Neutral on purpose: colour only means harmony
js/app.js             Mode routing, landing page, ?solution=1
js/learn.js           ?learn=1
js/editor.js          A song, in both modes: what is asked and when, what an answer changes, the sheets, and undo
js/revisio.js         Pending beats, explicit decisions, applied changes, grid alignment and the review history
js/escena.js          The screen of a song: the chords come out as they sound, a line at a time. It only draws and follows the song
js/reproductor.js     Plays the song and, on top, the chords and the beat, live
js/ajustos.js         How each user wants to see it: two settings and the colours, and every chord and centre name on screen comes from here
js/forma.js           Read-only study map for repeated patterns with contrasting extensions, bounded playback, per-occurrence grids
js/estructura.js      The song by parts: letters, each part once, differences in words and by ear, moving, cutting and joining parts, and where else a place sounds (`llocs`). Loops of short recordings
js/piano.js           «Al piano»: full-screen view for the iPad on the music stand
js/taller.js          What both modes share: audio sources, worker calls, sheets, the one to correct a bar, which doubts there are, bar adjustments
js/graella.js         The chord chart: 4 bars per row, cursor, differences, a «?» on the doubts; names that do not fit shrink (`encabeix`)
js/colors.js          Degree colours: four palettes and one made by the user
js/so.js              Microphone and recorder, file decoding, how many songs a recording holds, sound colour, WAV, chord and click synthesis
js/youtube.js         IFrame player, URL parsing, title and artist of a video
js/video.js           A YouTube video as the recording: the clock that the cursor and the synthetic chords follow
js/magatzem.js        localStorage lists and IndexedDB recordings
js/worker.js          Runs the engine off the main thread and closes after 10 s without work; if the browser refuses it, taller.js runs it in the page
js/motor/             The engine. No browser APIs: the same files run in Node
  senyal.js             resampling, FFT, log spectrum, tuning, colour of the recording, whitening, NNLS, chroma
  ritme.js              onset curve, tempo, beat tracking
  descodifica.js        joint Viterbi over (centre, chord); PER_DEFECTE holds every parameter. Bass, suspended chords and stretches of drums too
  taules.js             GENERATED weights and degree tables (tools/entrenament/entrena.py)
  parts.js              the parts of the song: where they start, which ones repeat, a name, and the same chords in every repeat
  taules-parts.js       GENERATED trees and name weights for parts.js (tools/entrenament/parts.py)
  setimes.js            which chords carry a seventh (7, maj7), said only when it is sure
  taules-setimes.js     GENERATED trees for setimes.js (tools/entrenament/setimes.py)
  analisi.js            whole pipeline, silence at both ends, scoring, chroma packing, VERSIO
  graus.js              note, chord and degree names, nuances and bass; parser of what the user types
  json.js               learn JSON: write and read
corpus/               learn JSON files sent by the owner (chroma and answers, never audio)
tools/avalua-corpus.js  Accuracy of the current engine on the corpus; with flags, parts and useful duration
tools/avalua-revisio.js  Checks pending beats, independent trials, overlaps in both orders and sequential review on the detailed exports
tools/prova-abril.js  Runs the two editors with the public Abril analysis and substitute audio. Needs Playwright and Chromium. Set PLAYWRIGHT and CHROME for custom locations.
tools/avalua-rwc.js   The same on 100 RWC songs, one or more versions side by side, and whether the beats fall in place. Needs the owner's file
tools/captura.js      Plays a song (invented, or --audio) and opens all that can be opened, with screenshots, page errors and overflow, at phone size or any other (--amplada, --alt; iPad: 1180 × 745 and 768 × 954; phone on its side: 844 × 390). Needs Playwright and Chrome
tools/copia-prova.js  Not in use (private test copy)
tools/entrenament/    Training and evaluation with the McGill Billboard
tests/                node tests/run-all.js. Coverage includes editor scope, study map inference, names, loops and the video clock. Verify layout and audio in a browser.
```

## Flow of a song

Two rules of the owner. **The site proposes everything; he confirms, corrects or refines, and never starts from an empty chart.** And, since 2026-12-29, **«keep it simple, user-friendly, apple style, nice and easygoing»**: the song and its doubts come out little by little, with one thing to look at and one question at a time. Before adding anything to the screen of a song, look for its place in «···» or in «Tota la cançó».

1. **Audio arrives** (file, microphone or video) → analysis, with nothing else to do on the page → the screen of the song (`editor.js`, `escena.js`): the centre in large type, the first line of chords and ▶. The sentence under the centre says how to start, and warns only when the microphone clipped (`so.saturat` ≥ 8 % of the samples), when more than 35 % of the beats are doubtful, or when the song cannot be heard.
2. **While it plays**, like the lyrics of a song: four bars per line, the line that sounds in the middle, the one before and the next one paler, all the rest hidden. Dots mark the beat inside the bar. Below, a thin line with one stretch per part says where we are (drag, or arrow keys), and there are three buttons: «Tota la cançó», ▶, and the chords on top of the song. Moving the list with a finger shows it whole and stops following it, until «Torna on sona».
3. **Questions** (`pendents`, `programa`, `arriba`). Each one has its bar: in `?learn=1`, the bars at bar 4 and then the centre, always; in `?solution=1`, the centre only if the engine doubts between several; and in both, each doubtful chord where it sounds. When the song gets there, a black pill comes out («Aquí dubto: Sol o Fa?»). Nothing stops: if nobody taps it, it leaves after 8 bars, and at most one comes out every 4. Tapping it opens a **card**, and that place plays over and over with the bar before it. Each option is heard on top of the song and seen on the chart at once; «Continua» takes the one that is marked, and the song goes on from there. Leaving the card any other way puts back what there was.
   - *A chord*. The card identifies the exact bar and beats and offers up to three candidates. «Compara d’oïda» plays the nearby context of similar occurrences, including structural repeats. Chroma correlation above 0.8, the same chord, centre, length and strongest bass note suggest comparisons. Each answer still refers to the place named in the card.
   - *Pending chords*. Each low-confidence span of the initial chart contributes its beats before repeats are hidden. The list is ordered by time and splits at bar lines, musical differences and resolved beats. «Tria un dubte» in «···» reaches every outstanding span directly, including multiple spans in one bar. «Ara no» leaves the question open. With the original recording missing, «Tria un dubte» remains available and the player can only play the chart. A question mark shows where the pending beats are. This visual split does not retrigger the chord in playback.
   - *The centre*: two buttons; each plays 8 s that end on that tonic chord, then the chord alone.
   - *The bars*: eight bars with the click. If they are wrong, the user taps the first beat of a few bars with a finger, or picks another tempo, another first beat or another metre.
   - **At the end** a card says how many doubts are left; «Mira'ls» asks them in a row (`repassa`), without waiting for the song.
4. **Tapping any chord** opens the same card with the eight likeliest chords of that centre (`G.paleta`). «Més opcions» leads to the full sheet of the bar (`T.full`): beats, chord, nuance (7, maj7, sus4, 11, add9; «Si♭/Do» is read as Do11), bass (3rd or 5th), free text («V7/ii», «Fa♯ m7»), change of centre from there on. In a bar with two chords, nuance and bass change only the chord that is marked, the first of the chosen beats. A new chord gets its bass proposed again (`T.baix`), so re-picking a chord for the whole bar does not lose an inversion.
5. **Guided and manual scope.** Every edit starts at «Només aquí». The card and «Més opcions» share a draft. The display and player use that draft. Background saves only see the last committed chart. «Continua» or «Fet» commits once. Cancel, seeking, Escape and dismissing the sheet discard the draft. A single undo restores the chart and the review state.
   - Before audition, `S.edicio(p, co)` snapshots the source bar and filters `S.llocs` by exact bar boundaries and full length. All beats must agree on chord and centre under the part transposition, chord modifier and relative bass. Previously marked variants and protected human decisions exclude a destination. Pickups, clipped bars and uncertain alignment stay local.
   - The musician can select individual eligible bars. «Aplica també al 43» propagates only changed musical content and leaves the destination's review status intact. «Aplica i confirma tots dos» also confirms the corresponding triads. With no change, «Confirma també al 43» can approve both. A different scope requires a fresh selection. Changing only a modifier, bass or centre preserves pending triads. The centre selector retains its separate forward scope.
   - An A/B answer affects only the two occurrences heard. Writing a progression asks before replacing previous decisions and reopens an initial doubt if the approved triad changes. Neither action implicitly resolves pending triads. Human variants remain visible in the summary.
6. **«Tota la cançó»** (`estructura.js`): each part once, by letter, with how many times it sounds and, in words, in what the repeats differ. When the whole piece is one loop with identical laps (`bucle`: no parts, or a single part that repeats), only the first lap, with how many times it sounds. From each part: play the song from there; «Canvia-la» (the bar where it starts, in all its repeats or in one, the part before gaining or losing those bars, `mou`; cut it; join it with the next one; say that it is the same as another); and «Compara-ho d'oïda» (`fullCompara`), when a repeat differs: both places one after the other, song only, with one bar before if it belongs to the part, and he says whether they do the same.
   - **Parts are always A, B, C…**, by order of appearance, and a part that comes back keeps its letter (owner, 2026-12-29: no guessed names, no initials, no renaming). `copia` drops the name that the engine still guesses (`parts.js`), so old songs with names open with letters too.
   - **Study map** (`js/forma.js`, experimental). `estudi(p,r,revisio)` requires the original boundaries and metre, one untransposed family and no manual structure review. It reads triads and local centres from the immutable result. A unique candidate period of at least four whole bars must recur in full twice. Trimming at most two leading bars must improve agreement by at least one bar. Complete returns and extended prefixes need at least 75% agreement with the first return or best reference respectively. A known-chord extension of at most half the period may match at most half the beats of a restarted prefix in either pass. Matching endings use one letter. A short last excerpt of at least two bars and at most three quarters of the period receives a provisional separate letter. No match or ambiguous period keeps the original UI.
   - **Interaction.** «Mapa d’estudi» starts on the first extended occurrence. The leading beats remain accessible separately. The strip selects one actual occurrence. Its common prefix collapses and the ending stays visible. Expanded differences compare full bars using the current piece, including centre, modifier and bass. Boundaries are half-open beat intervals and auditions use `p.temps` at both ends. «Edita les parts» opens the original harmonic grouping. A manual structural edit takes precedence. The active view drives screen labels, piano pagination and playback ranges. Both views keep the same chord editor and opt-in edit scope. The derived map never enters `iguala`, `ajunta`, storage or JSON export.
7. **«···»**: undo (up to 60 changes: `canvia` stores the whole piece before each one), the doubts in a row, the centre, the bars, what sounds (song, chords, beat; one stays on always) and whether the part repeats, «Al piano» and the settings.
8. **Other bars or tempo**: the engine runs again with `op` (options of `analitza`: `ppm`, `meitat`, `compassos`, `fase` with `t0`, the beat it refers to, or `uns`, the tapped instants), and the parts are searched again. Moving a bar line preserves beat identity. Tempo and metre changes warn before rebuilding the chart. Human decisions transfer only if both endpoints match to the millisecond. Ambiguous overlaps remain pending. The previous register and edited values are retained for audit.
9. **Learn mode**: the song is saved as a draft at once, with its audio. «Desa la cançó» has its title, artist, link and notes; «Confirma-ho i desa» scores the engine against the answer. Only confirmed songs go into the JSON. A song saved as it came out is «sense repassar» (`E.repassada`): no accuracy on show, and a later «Torna a analitzar-les totes» replaces it with the new proposal, because its answer was only the old one.

`primer` keeps metre, tempo and centre of the first proposal, and `revisio` what he did with it: without them, a song whose bars he had to fix would look like a success.

The browser's back button closes what is on top: a sheet, then «Al piano», then the song. `history.state.harmonia` holds the id of the open song, so reloading the page opens it again.

## The player

`js/reproductor.js`. The song comes from the recording, untouched, or from the video. The chords and the click are not mixed with it: they are played live, one by one, a quarter of a second before their time (`mira`; 1.6 s when the page is hidden, because timers slow down). So what sounds is always what is on screen, also when a chord is changed while it plays, and with a recording a loop has no gap. `engega` starts anything: the whole song, a loop (`volta`), an excerpt (`fi`), an excerpt that ends on a chord alone (`final`). It has no buttons: whoever draws them (`escena.js`, `piano.js`) subscribes with `mira`. The song keeps its place while a card or a sheet plays something else (`lloc`). While it sounds, the screen is kept on: people watch it for minutes without touching it.

## How it is seen

- **Settings** (`ajustos.js`; sheet «Com ho vols veure», in «···»): degrees or chords in large type, names Do, La m or C, Am, and the palette. Everything else was decided once for everybody (`TODO.md`). They only change what is on screen: the engine, the player and the JSON always use `js/motor/graus.js`. **Any name shown must come from `H.ajustos`** (`acord`, `centre`, `noms`, `curt`), never from `H.graus`. `document` gets the event `ajustos` when a name setting changes.
- **Palettes** (`colors.js`): «Suau», «Viva», «Contrast», «Sense color» and «La teva». The first three keep the owner's grouping. «Contrast» was simulated (Machado 2009, severity 1): with deuteranopia the closest pair is at 13.6 (100 × ΔE in OKLab), against 0.7 in «Suau» (I and vi). `tinta` picks the ink with more contrast: 4.5 : 1 or better in the three. The page is always light.
- **Any size.** On a phone on its side the card goes to the right of the chords. If there is no room, the card scrolls inside: the buttons at the bottom are always in sight. Names that do not fit are shrunk again when the width changes (`centra`).
- **«Al piano»** (`piano.js`), made for the iPad: one part at a time, as it sounds that time (not the model), type that grows with the bar (container query units), the first row of the next part underneath if there is room, wake lock, full screen where the browser allows it. It turns the page by itself while the song plays; stopped, arrows, map, PageUp and PageDown (page-turner pedals) turn it in silence. The song is the same that sounds on the page.

## Hearing a song again

`?solution=1`, `js/app.js`. The song just analysed stays in memory with its recording (`viva`) while the page is open. Later, from «Les teves cançons» (`reobre`):

- **Recorded or from a file:** the last 10 recordings are kept in IndexedDB (`GRAVACIONS`, 2.6 MB per minute), with the engine's result, so everything works as on the first day, new bars included.
- **From YouTube:** the audio is never stored, because its policies forbid it. The song plays from the embedded video (`js/video.js`), second 0 of the piece being `video.inici`. The video commands: `reproductor` follows its clock (`rellotge`: the readings come late and in jerks, so the most advanced of the last 2.5 s is the good one), and a loop jumps back. Its own buttons work too. Doubts and centre can be asked, bars cannot (no audio to analyse). The video is above the chords, 356 × 200, never covered by a sheet; at the bottom right in «Al piano», and on the left on a phone on its side. It cannot be moved in the DOM: the iframe would reload.
- **Neither** (older songs, storage refused, video not embeddable): only chords and beat, and a sentence says why.

`video.inici` is good to a few tenths of a second: enough to follow it, noticeable when the chords sound on top of the video, so they start switched off there.

## Microphone

`micro()` in `js/so.js`, used by `panell()` in `js/taller.js`. It asks for raw sound: no echo cancellation, noise suppression or automatic gain.

- **Which microphone** (`quinMicro`). When a Bluetooth device with a microphone is connected, Chrome for Android opens that one by default, even for raw sound, and a Bluetooth speaker then switches to call mode. The owner's speaker has no microphone: on his phone the list is «Predeterminat, Speakerphone, Headset earpiece», and the default one is right. The page asks by `deviceId` for «Speakerphone», Chrome's name for the phone's own microphone. Names are hidden until there is permission: the first time it opens the default one, reads the names, and opens the right one if it was another (1.5 s more). On a computer it only intervenes if the default is Bluetooth.
- **How it records.** MediaRecorder, uncompressed (`audio/webm;codecs=pcm`); if not, Opus or AAC. It keeps the first type that passes a 0.3 s test of recording and decoding. Web Audio sample by sample (`ambMostres`) is the fallback only: the microphone fills a short queue that is emptied at the pace of the audio output, and blocks are lost when the output stalls. Besides, after 30 s of silent output Chrome swaps the device for a software clock (`SilentSinkSuspender`). The volume meter still uses Web Audio, apart from the recording.
- The elapsed time comes from `performance.now()`, not from the samples received, so lost sound cannot shift `video.inici`. The screen is kept on.
- **Why the air and not the digital sound.** Bluetooth is digital up to the speaker, but on Android a page only gets a microphone or a file: `getDisplayMedia` does not exist there. Chrome on a computer can give a page the sound of a tab. Not built: the song must play whole anyway, the air costs only 1–2 points, YouTube's Developer Policies (III.I.7, III.E.1.a) forbid separating the audio or keeping copies on sites that embed its player, and Spotify's guidelines forbid recording its music (2) and feeding it to machine learning models (5). The quick road is a file.
- `so` in the learn JSON says which microphone and recorder were used, how many ms are missing and the colour of the sound (header of `js/motor/json.js`). Nothing above 4 or 8 kHz in `so.espectre` means call mode.

## Several songs in one recording

The owner records several songs in a row with his app, and one file can hold five. Analysed as one, the centre and the parts of a song mix with those of the next. So every recording, whatever its origin, goes through `cançons` (`js/so.js`) before the engine: if it holds more than one song, `quina` (`js/taller.js`) lists them with their times and asks which one to analyse. The list stays at hand, folded, to choose another; «És una sola cançó» analyses everything together.

Songs are told apart by a silence, 20 dB below the usual level. One of 2.5 s or more, deep enough, always separates. A shorter or shallower one may be a stop inside a song: it only separates if the notes and the colour of the sound differ on both sides (`canvia`). A piece of less than 40 s is not a song: it joins its neighbour. Songs joined without a silence (crossfade, medley) are not found.

A song longer than 8 minutes is cut, and the page says so. Until one is chosen, the songs are kept at 22,050 Hz in 16 bits (55 MB for 20 minutes); the decoded file is returned at once.

## What it leaves behind

The page does no work until ▶. While a song of 8 minutes plays, with the processor slowed down 6 times, it takes a quarter of the main thread. Measured in Chrome on a computer with a 2-minute recording: about 60 MB while recording, 210 MB at the peak of the analysis (285 MB with 4 minutes), 75 MB 20 s later, 0 s of CPU afterwards. What makes it so, and must stay so: the microphone, the audio contexts and the YouTube player are closed at the end of the recording (`tanca`, `vid.treu`); the decoded sound is returned at once (`allibera`); the engine's thread closes after 10 s without work (`tanca` in `taller.js`), because a live worker keeps its memory. Typing in learn mode saves after a pause, since each save rewrites the whole list. The length curve is not computed on the phone: it cost five times the analysis (`node tools/avalua-corpus.js --durades`, from `detall`).

The JSON is long (30 kB per song). Offer the download before the copy: with a text like that on the clipboard, Android keyboards may take seconds to appear.

## Engine

At most the first 8 minutes (`DURADA_MAX`). A 4-minute song takes 2 s on a computer; `motor.trigat` in the JSON says how long on his phone.

1. Mono, 11,025 Hz. STFT 4096/1024 (372 ms, hop 93 ms). 3 bands per semitone, MIDI 21–104. Global tuning from the phase of the 3-band pattern.
2. **Colour of the recording** (`color`). A small speaker makes some notes louder and swallows others: the owner's rings at B2 (+12 dB), so every kick drum sounded like a Si, and Re m was read as Re. It is undone blindly, with one gain per band for the whole recording (−14 to +6 dB): the mean log level of each band is a smooth trend (±18 semitones), plus the notes of the song, which repeat in every octave, plus the colour. On a record it changes next to nothing, and the measured response of his speaker gives nothing more. Then each band minus the local mean (±6 semitones), over the local deviation plus a noise floor. NNLS per frame against 84 notes with 20 partials (0.7^h). Two 12-bin chromas: treble and bass. Same scheme as Mauch & Dixon's NNLS chroma (ISMIR 2010), written from scratch.
3. Beats: 36-band flux and autocorrelation give up to five tempos (`ritme.prepara`). Ellis-style dynamic programming tracks each of them (`pulsacions`), and also its subdivision, keeping every other beat in both ways, because the tracker slips to the off-beat: two or three grids per tempo (`graelles`). Chroma averaged per beat.
   - **Tempo, grid and metre are chosen together** (`hipotesis`, `puntuaGraella`): each tempo × grid × metre (4 or 3) gets a score, a conditional logit on six cues (`PES_COMPAS`). *Harmony* (`encaix`): a Viterbi over the 24 chords that may only change on the beats of the grid; its cues are the evidence it collects and whether the changes fall where they usually do (`CANVIS`: by beat and by length of the bar, counted on Billboard). The evidence is that of every frame (`provaSeguida`), not of the chroma of each beat: averaged over a beat that holds two chords, the chroma looks clean, and slow grids seemed better than they are. *Onsets*: how strong they are on the beats (`forca`), and whether the beats of a bar sound different from each other, always in the same way (`accents`). *Priors*: octaves to 100 bpm, squared, and 3 being rare.
   - 3/4 at 90 and at 180 are different metres, with their downbeats in different places, so they compete like any other. In 4/4, a tempo and its double are nearly the same to the harmony: onsets and prior decide, and the user has «la meitat» and «el doble». `tempos`: the two best tempos that are not half or double of another.
   - 6/8 comes out as 4 (the beat is the dotted quarter, or half of it) or as 3 counting eighths. One song in 3/4 out of three is read as 6/8: same bars, other beats.
4. Emission: a small network over the square-rooted, L2-normalised chroma (48 inputs: the beat and the mean of the whole song, `context`; 96 ReLU units; 3 outputs: major, minor and suspended), applied from each of the 12 roots; softmax over the 36 chords. The mean of the song says which notes are always there (a pedal, a drum with a pitch: not to be believed) and which ones the song uses (that settles a third that hardly sounds), but it pulls into the key the chords that leave it, such as V/ii. So the network looks twice, with and without it, and log-probabilities are mixed, 0.25 for the look with context (`PES_CONTEXT`). For the decoder a suspended chord is one more way of playing the major chord of its root: its probability, times e^−0.5 (`PES_SUSPES`), is added to it, so «Sol sus4», «Fa/Sol» and «Re m7/Sol» go where Sol would go. Run again without bass and blended when the bass cannot be trusted (`fiabilitatGreus`, small speakers).
5. Beats that look alike during ±4 beats share evidence (`plega`): pop repeats its loop, the voice does not.
6. Viterbi over 24 centres × 24 triads. Score = chord evidence + `kappa`·centre evidence + degree prior and transitions inside the centre + chance of a change at that position of the bar + fixed cost of modulating. Run once per phase: the best path decides where the bar starts.
7. Extra cues for major against relative minor: the first chord (`pesInici`; hence "start recording at the start of a verse or a chorus") and the leading tone (`sensible`, a reward for V→i in minor).
8. Forward–backward on the winning hypothesis gives the alternatives of each beat. The confidence of a chunk (same chord inside a bar) is 1 − P(error), a logistic regression on ten features (`dubta`): that posterior, the margin of the raw sound evidence, how the strongest bass note fits the chord, position, length. Calibrated on songs the network had not seen; below 0.6 it is a doubt. It marks 11.7 % of the chunks and catches 37 % of the errors; the posterior alone, marking as many, caught 33 % (before .12), because it is sure of itself exactly where grammar overrules sound.
9. **Probability of the centre** (`dubtaCentre`): conditional logit over the 24 centres (`PES_CENTRE`: four figures of the Viterbi, two of mode, share of time of each degree), fitted on songs the network had not seen (`tools/entrenament/centre.js`). Two uses. *It chooses the centre*: if the most probable one is not the main centre of the path, it takes its place, unless the path visits it somewhere else (then it is a modulation and nothing is touched). Two times out of three that means a relative minor instead of its major. *It says when to ask*, and between which ones (`dubteCentre` in the result; `motor.pregunta` in the JSON). It asks when P < 0.65, or when the centre is major and the 4-bar groups start on vi (and none on I) or on V (and V hardly ever goes to I): those are La m–Fa–Do–Sol and Sol–Fa–Do. If starting the bar half a bar later scores almost the same (less than 10 apart), the groups are also read from there. Do not use the Viterbi posterior for this: 0.95 means 7 right out of 10.
10. **Silence at both ends** (`musica`): with only room noise the whitened chroma falls 8 dB or more under the level of the song; inside music it never fell 7 (five whole songs). Beats outside are dropped, so `temps[0]` is where the music starts. A quiet stretch of less than 30 s with 8 s of music on both sides stays in: it may be a drum break.
    **Only drums** (`buits`): bars where nothing has a pitch carry no chord (−1, «—» in the page). Four cues per bar: level of the treble and of the bass chroma against the song's, entropy of the chord posterior, likeness of consecutive beats; logistic weights (`PES_BUIT`, `tools/entrenament/buits.js`) and a two-state Viterbi, so that it takes several bars to start or stop. The stretch must also have the treble 5 dB under the song on average; without that, rap falls in it. The song is then decoded again with those beats muted, so that the drums say nothing about the centre or the chords beside them.
11. **Parts** (`parts.js`), when there are 8 bars or more:
    - *Pairs of bars:* log-likelihood ratio that two bars are the same place of the same part, from equal chords, similar chord posteriors and correlation of treble and bass chroma (logistic, 5 numbers). If the engine hears another tonic up to 3 semitones away, it is also compared transposed.
    - *Cuts:* 120 small trees say how likely a part starts at each bar. Half of them (weight 0.65) look at how the 4 or 8 bars before resemble the ones after, whether from here on the song follows another place that did not match before, and the degrees around. The other half (0.35, `tretsRepeticions`) find the place that best matches the 2, 4 or 8 bars that start here, or that end here, and check the bar on the other side of the cut: if it matches too, the repeat started earlier. Inside a loop many places match and the best one says little; the features that compare bars keep loops whole.
    - *Search:* beam search over partitions. Each segment is a new part or one more time of an earlier one; it earns the ratios along the diagonal and the cut, and pays for unusual lengths (8, 16, 4 and 12 bars are the cheap ones), new parts and different lengths.
    - A 16-bar block whose halves differ is split: verse and chorus that always come together. One or two loose bars at an end go with their neighbour. An intro that only comes back at the end is the ending.
    - *Names:* a guess (logistic over place, length, count, neighbours). The page does not show it any more: letters only.
    - *Chords:* each beat of a part takes the chord heard most times, unless the sound of that time prefers its own. A difference is told to the user only if the sound prefers it by 5 nats (`clares`).
12. Bass of each chord inside a bar: root, 3rd or 5th, a 3-class logistic regression on the same chroma (`proposaBaix`). On unseen Billboard songs it finds 56 % of the inversions and 74 % of its proposals are right. A suspended chord keeps its root.
13. **Sevenths** (`setimes.js`), after everything else and without touching the triads: for each chord inside a bar, 7 or maj7 if major, 7 if minor, or nothing. The owner wants them only when the engine is sure.
    - *Cues.* A bar alone says little, because the note may belong to the melody. So: how loud the seventh is each time that chord sounds in the song, and whether it is always there (quantiles over its beats); how loud that same note is in the chords that own it and in those that do not, which makes the answer independent of a speaker that favours some notes; the degree and the neighbouring chords. The sound is the mean of the repeats of the part.
    - Three models of 100 small trees (major 7, maj7, minor 7), trained on Billboard, half of the weight on the songs as they are and half on the same songs through invented loudspeakers.
    - *Said or not:* on songs not seen, two thirds of what it says agree with the annotator (four fifths for maj7, the one it invents most; `ENCERT` in `setimes.py`). The rest are not all errors: when a musician writes a seventh and another writes the same triad, the second one also writes the seventh 37 % of the time (dominant), 63 % (maj7) or 64 % (minor), in the 50 songs with four annotators of CASD. On the owner's songs, 98 % of what it says is right. The repeats of a part share the answer; 30 % of the score is the mean of that chord in the whole song, and a chunk next to one that has the seventh gets it at a lower price.
14. **Suspended chords** (`suspesos` in `descodifica.js`): a major chord is told as `sus4` or `11` when the network, on the mean sound of the repeats, finds the suspended chord likely enough against the major one (log ratio above −1, mean over the chord inside a bar). A bar is split in halves only when they differ by more than 3.5 (La sus4 – La). `11` if the minor seventh sounds: mean over all the suspended beats of that root in the song, so that a chord does not change its name on the way. The nuance replaces the seventh. sus2 is not told apart.

Codes: chord 0–11 major, 12–23 minor, 24–35 diminished (typed by the user only), −1 none; centre 0–11 major, 12–23 minor; root = code % 12, Do = 0; bass 0 (root), 3, 5 or 7. −1 comes from the engine where there are only drums, or from the user. The engine decodes triads and may add a nuance (`matis`: `7`, `maj7`, `sus4`, `11`); ninths and the rest are the user's. Minor degrees carry no flats: i, III, iv, v/V, VI, VII. `V/x` is printed only when the chord does resolve a fifth down.

## Measured accuracy

Half of the McGill Billboard (445 real songs, 1958–1991) never seen in training, studio audio, annotated bars, one random excerpt per song. Chords: % of time with the right major/minor triad. Centre: % of time with the right tonic.

| Seconds | Chords | Centre | Both |
|---|---|---|---|
| 10 | 81.4 % | 67.3 % | 57.5 % |
| 15 | 82.1 % | 70.5 % | 60.9 % |
| 20 | 83.2 % | 74.7 % | 64.6 % |
| 30 | 83.8 % | 76.3 % | 66.5 % |
| 45 | 84.5 % | 79.1 % | 69.2 % |
| 60 | 85.2 % | 80.7 % | 71.0 % |
| 90 | 85.1 % | 82.1 % | 72.0 % |

The other half, with a network trained on the first one: 82.2 % of the chords and 80.5 % of the centre with 60 s. With automatic beats (another tracker's) chords drop by about 3 points.

**Parts**, 890 whole Billboard songs, annotated bars, weights fitted without the song: 62 % of the cuts at the exact bar and 66 % within one (F-measure); pairs of bars rightly put together or apart, 75 %; names, 65 % of the time. The chart to learn goes from 96 bars to 32 (medians) and its chords, unfolded, are as right as bar by bar (82.7 %). `node tools/entrenament/parts.js avalua`.

**Sevenths**, on 890 Billboard songs, chords decoded and trees fitted without the song, where the triad is right: 68 % of what it says is what the annotator wrote (dominant 65, maj7 82, minor 68) and it finds 58 % of the sevenths (53, 41, 74). Through invented loudspeakers, 66 and 55 %. In one song out of four, more than 5 % of the time carries one that is not written. `node tools/entrenament/setimes.js avalua`.

**Suspended chords**, same songs and tool (4.5 % of the time, in 43 % of the songs): 57 % of what it says is annotated as suspended on that root, and it finds 29 %. Most of the rest is written as the plain chord of that root, or had the wrong root anyway. Musicians hardly agree here either: 27 % in CASD.

**Only drums**, same songs, weights fitted without the song: it says so 0.2 % of the time, and 74 % of that is annotated without chord. It finds 41 % of the breaks of 8 bars or more and 28 % of those of 4 or more. More than 4 s wrong in 6 songs of 890. In the owner's recordings, the end of «Abril» and the last five seconds of two others.

**RWC Popular** (`tools/avalua-rwc.js`; it needs the owner's `rwc100.json.gz`), 93 studio recordings, all in 4/4, with the engine's own beats, first 120 s: chords 81.0 % (50 songs) and 82.2 % (43 songs); metre and tempo right in the 92 with a steady metre (octaves count as right), beats in place in 88, the annotated tempo itself in 84. Of .9: centre in 31 of 46, and by the bass of the chord, on the 50 development songs, root 83 %, 3rd 69 %, 5th 46 %.

**Through a loudspeaker and a microphone**, whole songs that the owner recorded with his phone, against answers that are private (`TODO.md`, «Recordings»):

| Songs | Chords | Roots |
|---|---|---|
| **Closed songs of the bench, never heard while the version was made (8)** | **88.8 %** | **89.0 %** |
| Bench, batch 1: soul and pop, 1960–1971 (5) | 84.3 % | 86.7 % |
| Bench, batch 2: 1973–2013 (5) | 79.1 % | 85.2 % |
| Bench, the open ones of batches 3 and 4 (2) | 90.3 % | 91.5 % |
| Carole King, «Tapestry» (3) | 79.0 % | 83.7 % |
| Jorge Drexler (5) | 81.1 % | 83.0 % |
| The 20 open songs | 82.0 % | 85.4 % |
| The owner's own six, from the files | 80.0 % | 80.6 % |
| The same six through the measured response of his loudspeaker | 76.3 % | 78.0 % |

The two groups of the bench were drawn from the same list; the open one is lower because of «I Want You Back» (60 %) and «Piano Man» (69 %). The version was chosen while looking at the open songs. Tempo and metre are right in the 26 of them, counting as right «Alto el fuego», in 6/8, which comes out with its bars and four beats in each (four songs were wrong in .15). In 30-second excerpts, in 86 of 94. By length of the chord (.10): 94 % if it lasts a bar or more, 86 % two beats, 74 % one beat. Sevenths, where the triad is right: 82 % of what it says is written there, and it finds 54 %. The page's own recorder and a separate app give the same in the one song compared (91 and 90 %); the phone's own speaker gave 61 % of another.

The centre has a ceiling: loops such as La m–Fa–Do–Sol are heard as major or as minor by different people, and the chords alone do not settle it.

**Where the centre fails.** Both halves of Billboard, two excerpts of 60 s of each song; centre = tonic and mode of the excerpt. Last column: if the user always picks well between the centres offered.

| Kind of song | Excerpts | Path alone | Proposed | Asks in | Right after asking |
|---|---|---|---|---|---|
| Major | 1358 | 86.5 % | 85.3 % | 17.8 % | 89.4 % |
| Natural minor (V major < 5 % of the time) | 213 | 51.2 % | 65.2 % | 31.9 % | 72.8 % |
| Minor with V major | 95 | 62.1 % | 67.4 % | 28.4 % | 80.0 % |
| Mixolydian (♭VII ≥ 10 %, V < 12 %) | 101 | 43.5 % | 41.6 % | 51.5 % | 71.3 % |
| All | 1767 | 78.5 % | 79.5 % | 22.0 % | 85.9 % |

Natural minor is taken for its relative major, and Mixolydian for the major key a 4th up.

**Against other methods**, whole songs, MIREX weighted score (exact 1, fifth 0.5, relative 0.3, parallel 0.2), engine .6: 87.0; Krumhansl–Kessler profiles with Pearson correlation on the same chroma 81.8 at best (4–6 points below at every length, and worth nothing as an extra feature); Korzeniowski and Widmer's CNN (ISMIR 2018) reports 85.1 on another split, from audio: only a reference.

## Data formats

Piece (in memory and in `localStorage`): `{ temps: [L+1 s], acord: [L], centre: [L], matis: [L strings], baix: [L], seguretat: [L], compas: 3|4, fase, parts }`; `matis` and `baix` are missing in pieces saved before 2026-12-27.2 (`H.editor.completa` adds them); `parts` is null, or missing before 2026-12-28.10, or `{ trossos: [[b0, b1, letter, semitones]…], noms: [A, B, C…; in older pieces, a name], clares: [[b0, b1, 1?]…] }`, in beats (the 1: the user says that those beats differ from the other repeats; without it, only the sound does), covering the whole piece: the chords of the piece are always complete, and the view by parts only hides repeats; `fase` is the position in the bar of beat 0. Learn JSON: header of `js/motor/json.js`. The result of the engine has the same fields (`matis` since 2026-12-29.11; before, always empty in the piece until the user wrote one) and also carries `ppm` and `meitat` (to rebuild the same grid) and `tempos` (the other candidates). Chroma: 12 characters per beat, 3 bits per value (`empaqueta`); decoding from it gives the same accuracy. `detall` (learn JSON, since .7; `detalla`, `desdetalla` in `analisi.js`) is the chroma of every frame plus the onset curve, 240 characters per second: `analitza(desdetalla(d))` repeats the whole analysis, tempo included, without the audio, which cannot be rebuilt from it.

### Review data

Both modes persist `revisio.acords` with the song. Learn JSON includes it as an optional extension to `revisio`. The current grid is identified by its millisecond boundaries in `ms`. Version 1 stores the initial half-open beat intervals in `inicials`. Each entry of `accions` records its origin, explicitly confirmed triad indices, selected destination indices and changed beat indices per field. Replaying the entries yields the pending beats and protected locations. The engine's confidence stays unchanged. Derived sets on the editable piece are non-enumerable.

| Field in `revisio` | Unit on the current grid |
|---|---|
| `dubtes` | Initial spans |
| `acords.accions.length` | Committed editing actions |
| `revisats` | Actions with at least one explicit triad confirmation |
| `resolts`, `pendents` | Distinct initial beats resolved and still open |
| `aplicats` | Changed beat locations summed across actions, counting each beat once per action |

Older charts keep their edited values. The previous counts are stored in `anterior`. Confidence 1 alone cannot establish approval. The aligned engine proposal supplies the original doubts when available. `historial` preserves previous grids and `trasllat` identifies exact transfers without counting another human action.

### Storage

| Browser key | Contents |
|---|---|
| `harmonia_solucions` | pieces of `?solution=1`, no audio, 60 at most; `video` `{ url, id, inici }`, `so` (its recording is in IndexedDB), `op`, `primer`, `revisio` |
| `harmonia_learn` | songs of `?learn=1`, no audio; `estat` is `esborrany` or `confirmada` |
| `harmonia_colors` | `{ paleta, c }`; `paleta`: `suau`, `viva`, `contrast`, `cap` or `propia`; `c`: `{ degree: hex }` of the user's own palette, or null. The older `{ actius, c }` is still read |
| `harmonia_ajustos` | `{ gran: graus\|acords, noms: do\|c }` |
| IndexedDB `harmonia` / `gravacions` | audio of the learn songs (16-bit, 22,050 Hz), so that a new engine can be tried on the same recordings, and of the last 10 of `?solution=1`; with `r-` before the id, the engine's result of each `?solution=1` song |

Safari deletes all of it after seven days without a visit: the JSON must be copied often.

## YouTube

Title and artist come from `https://www.youtube.com/oembed` (no key; it answers CORS with the caller's origin). `separa()` in `js/youtube.js` splits «Artist - Title (Official Video)»; tests in `tests/test-youtube.js`. Only empty fields, or fields the site itself had filled (`c.auto`), are written.

A page cannot read the sound of an embedded video. The site plays it and listens through the microphone, and stores the second where the excerpt starts. YouTube's rules: the player must be visible, at least 200 × 200 px, with nothing on top; no downloading or separating audio; the `Referer` header must be sent (hence the `referrer` meta).

## Sources

Where real songs for tests come from, and what must never be committed: `corpus/README.md`.

McGill Billboard: J. A. Burgoyne, J. Wild, I. Fujinaga, «An Expert Ground Truth Set for Audio Chord Recognition and Music Analysis», ISMIR 2011 (CC0). Its authors ask to be cited: keep the credit in the footer. Joint key and chord model: Pauwels and Martens; Mauch and Dixon (2010). Beat tracking: Ellis (2007).
