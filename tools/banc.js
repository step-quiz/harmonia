// Fa js/banc.js, les cançons del qüestionari, amb les que hi ha resoltes al corpus: node tools/banc.js
//
// Per afegir-ne una, una fitxa a TRIA. tros: compassos sencers, del primer a l'últim (el qüestionari en vol entre 4 i 8). Si és un bucle, l'usuari només
// n'omple una volta (js/quiz.js, «volta»). El vídeo s'ha de deixar incrustar, i moltes discogràfiques no ho permeten; els que diuen «Provided to YouTube
// by…», tampoc (vist el 2026-12-30): es comprova a ?solution=1, «Escolta un vídeo de YouTube».
//   inici    el segon del vídeo on cau l'instant 0 de la cançó
//   quadrat  d'on surt aquest número: 'dit', l'ha trobat David amb ?quadra=1; 'micro', d'una gravació d'aquest vídeo amb el micròfon, i pot anar un parell
//            de dècims tard; si no hi és, és a ull, i la cançó encara no surt a l'inici
//   comenca  com es reconeix el primer compàs del tros, per a qui quadra el vídeo: «Fes el primer toc quan arrenqui la guitarra»
//   diu      una frase, exacta, per quan la cançó ja està resolta
const fs = require('fs'), path = require('path'), J = require('../js/motor/json.js'), C = path.join(__dirname, '..', 'corpus');
const TRIA = [
  { id: 'lazy-song', de: '2026-12-28-2.json', cançó: 'The Lazy Song', tros: [1, 6], video: { id: 'fLexgOxsZu0', inici: 7.53 }, quadrat: 'micro', comenca: 'quan arrenqui la guitarra', diu: 'I, IV i V són els tres únics acords majors que es poden fer amb les notes de l\'escala de Si major.' },
  { id: 'elefants', de: '2026-12-27.json', cançó: 'Elefants', tros: [1, 8], video: { id: 'ksLd3Tm_uLs', inici: 0 }, comenca: 'al començament de la cançó', diu: 'El I i el vi comparteixen dues notes, Re♭ i Fa. Per això, d\'oïda, és fàcil confondre\'ls.' },
  { id: 'hello', de: '2026-12-27-3.json', cançó: 'Hello', tros: [4, 11], video: { id: 'YQHsXMglC9A', inici: 65.33 }, quadrat: 'micro', comenca: 'quan entri el piano', diu: 'Amb les notes de l\'escala menor natural, els acords del tercer grau, del sisè i del setè són majors: III, VI i VII.' },
  { id: 'dock-of-the-bay', de: '2026-12-28-3.json', cançó: '(Sittin\' On) The Dock of the Bay', tros: [5, 12], video: { id: 'rTVjnBo96Ug', inici: -2 }, comenca: 'quan comenci a cantar', diu: 'Tots quatre acords són majors. Amb les notes de l\'escala de Sol major, el II i el III serien menors: per això sorprenen.' }
];
const B = TRIA.map(t => {
  const c = JSON.parse(fs.readFileSync(path.join(C, t.de)))['cançons'].find(x => x.titol === t.cançó); if (!c) throw new Error('No hi és: ' + t.cançó);
  const p = J.llegeix(c).real, a = (p.compas - p.fase) % p.compas, b = [a + (t.tros[0] - 1) * p.compas, a + t.tros[1] * p.compas]; if (p.fase === 1) throw new Error(t.cançó + ': el compàs 1 és escapçat'); if (b[1] > p.acord.length) throw new Error(t.cançó + ': el tros no hi cap');
  return { id: t.id, titol: c.titol, artista: c.artista, video: t.video, quadrat: t.quadrat || null, tros: b, comenca: t.comenca, diu: t.diu, temps: c.temps, real: c.real };
});
const js = '// GENERAT per tools/banc.js: no l\'editis a mà. Les cançons del qüestionari (js/quiz.js). temps i real, com al JSON del mode learn (js/motor/json.js); tros, en pulsacions\n' +
  '(function (H) {\n  H.banc = [\n    ' + B.map(x => JSON.stringify(x)).join(',\n    ') + '\n  ];\n})(typeof window !== \'undefined\' ? window.HARMONIA = window.HARMONIA || {} : (module.exports = {}));\n';
module.exports = js; if (require.main !== module) return;       // tests/test-quiz.js mira que js/banc.js sigui aquest
fs.writeFileSync(path.join(__dirname, '..', 'js', 'banc.js'), js); B.forEach(x => console.log(x.titol, '·', x.artista, '· tros', x.tros.join('–'), '· vídeo', x.video.id, 'inici', x.video.inici, x.quadrat ? '' : '(per quadrar)')); console.log('escrit js/banc.js,', js.length, 'caràcters');
