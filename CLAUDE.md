# CLAUDE.md — harmonia

<!-- regles-comunes:inici -->
## Regles comunes de Step Quiz

*Aquest bloc és igual a tots els repositoris de `step-quiz`. Les regles específiques d'aquest
repositori, si n'hi ha més avall, manen sobre aquestes quan diuen una altra cosa.*

- **Llengua.** Parla amb l'usuari en català. Tot el que veu l'alumnat, també en català.
- **L'usuari.** David, llicenciat en Matemàtiques i professor d'ESO i Batxillerat a Catalunya.
  Programa en C i dissenya algorismes; d'HTML, CSS, JS, Git, GitHub, Codespaces i LaTeX en sap
  el que cal per fer-los servir, no més. Quan hagi de fer alguna cosa (pull, push, commit, pujar
  un ZIP, compilar…), dona-li els passos numerats, amb les ordres o els textos per copiar i
  enganxar, i explica què fa cada pas.
- **ZIP.** Els ZIP que lliuris, l'usuari els puja a `_uploads/` (GitHub → `_uploads/` →
  *Add file* → *Upload files*), i el workflow `unzip-upload.yml` els descomprimeix a l'arrel i en
  fa commit. Per tant, les rutes de dins del ZIP comencen a l'arrel del repositori (`js/app.js`,
  no `projecte/js/app.js`): cap carpeta que ho contingui tot. El que hi hagi a `.github/` s'ignora;
  els workflows es canvien des del web de GitHub.
- **Publicació.** Els webs es publiquen amb Cloudflare Pages a cada commit de `main`. Cap missatge
  de commit pot portar `[skip ci]`, `[ci skip]` ni `[cf-pages-skip]`, tampoc els dels workflows
  que desen fitxers generats: Cloudflare no publicaria aquell commit.
- **Webs estàtiques.** HTML, CSS i JavaScript sense compilació ni servidor, si aquest repositori
  no diu el contrari. Cap dada personal de l'alumnat en un repositori públic.
- **Documentació.** Si canvies el comportament, posa al dia el README i els documents que el
  descriuen en el mateix commit. Si el codi i un document no coincideixen, el que s'ha
  d'arreglar és el document.
- **Proves.** Abans de lliurar res, passa les proves del repositori i digues-ne el resultat.
<!-- regles-comunes:fi -->

## Aquest repositori

**Harmonia**: finds the tonal centre and the chord of every beat in a short recording of a pop song, in the browser.

Always read [`README.md`](README.md) (map, engine, formats: how it is now) and [`TODO.md`](TODO.md) (closed decisions, what is open). Read the others only when the task needs them:

| File | Read it when |
|---|---|
| [`corpus/README.md`](corpus/README.md) | The owner sends the JSON of `?learn=1` or a recording, or you need real songs to test the engine |
| [`QUADRA.md`](QUADRA.md) | You touch `?quadra=1`, the video clock or `video.inici`, or the owner sends the numbers of «Copia els números» |
| [`changes.md`](changes.md) | You are about to change the engine: figures of every version, and the ideas already tried and dropped |
| [`tools/entrenament/README.md`](tools/entrenament/README.md) | You retrain or recalibrate weights |

Rules of this repository:

- **One step at a time, with the owner deciding.** He asked for "step by step and always human in the loop": finish the current step of `TODO.md`, show it, and wait.
- He knows music, mathematics and algorithms: explain neither harmony nor Viterbi to him. He asks for opinions and expects a reasoned one.
- Never commit audio, except the owner's six songs in `audio/` (his decision), nor any data copied from Hooktheory/TheoryTab (its terms forbid copying it and using it to train or evaluate models), nor anything from the owner's private kit of recordings and answers (`TODO.md`, «Start here»): only figures.
- Any change that alters results: bump `VERSIO` in `js/motor/analisi.js`, run the tests and `node tools/avalua-corpus.js`, and give him the numbers before and after. Add the version to `changes.md`. If a change helps one song and hurts the average, do not ship it.
- Texts that users read follow the skill `estil-textos-mates` (second person singular, no generic masculine, no exam vocabulary). He reviews them.
- No variable or function may be called `claude` (owner's rule for every page). The site is the only copy: do not publish it as an artifact again unless he asks.

- **Documentation, one place for each fact.** `README.md`: how it is now, no history. `TODO.md`: decisions and open points; delete a point when it is closed. `changes.md`: versions, measurements, failed ideas. No new `.md` for a plan or a handoff: put it in `TODO.md` and delete it when done.

- **Every ZIP carries `MISSATGE.txt`** at its root: one line in Catalan, where and what («Quiz: les caselles equivocades es llegeixen bé»). The workflow uses it as the message of the commit and does not keep the file. He does not have to type anything.

Tests, from the root: `node tests/run-all.js` (no dependencies) and `node tests/run-navegador.js` (in Chrome, with Playwright; three minutes). Pass both before delivering: the workflow runs them too, and publishes nothing if one fails.
