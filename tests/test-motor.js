// El motor sencer amb cançons sintètiques: encert mínim en cada situació. node tests/test-motor.js
const A = require('../js/motor/analisi.js'), G = require('../js/motor/graus.js'), { canço } = require('./sintetitza.js');
const CASOS = [
  ['bucle I V vi IV', { centre: 'Do major', graus: 'I V vi IV' }, 95, 95],
  ['desafinada 35 centèsimes', { centre: 'La♭ major', graus: 'I vi IV V', bpm: 122, desafina: 35 }, 95, 95],
  ['menor amb la sensible', { centre: 'La menor', graus: 'i VI III V', bpm: 88 }, 95, 95],
  ['menor, dues cadències amb la sensible', { centre: 'Mi menor', graus: 'i iv i V', bpm: 110 }, 95, 95],
  // una dominant secundària cap al vi no ha de fer creure que la cançó és menor
  ['major amb V/vi a cada volta', { centre: 'Sol major', graus: 'I V vi IV I V/vi vi V', bpm: 96 }, 95, 95],
  // sense la sensible, el centre és ambigu de debò (Mi menor o Sol major): només es demanen els acords
  ['menor sense la sensible', { centre: 'Mi menor', graus: 'i VI III VII', bpm: 96 }, 95, 0],
  ['ii V I amb dos acords per compàs', { centre: 'Fa major', graus: 'I | vi | ii V | I', bpm: 84 }, 85, 95],
  ['dominant secundària i iv', { centre: 'Sol major', graus: 'I V/vi vi IV iv I', bpm: 104 }, 90, 95],
  ['compàs de 3', { centre: 'Re major', graus: 'I IV V I', bpm: 132, compas: 3 }, 90, 95],
  ['sense greus', { centre: 'Si♭ major', graus: 'I V vi IV', greus: 0, bpm: 110 }, 90, 95],
  ['molt soroll', { centre: 'Mi major', graus: 'I IV vi V', soroll: 0.2, bpm: 100 }, 85, 95],
  // el piano toca cada 3/4 de temps: la pulsació no és aquesta (Rocket Man, 2026-12-27: en sortia 4/3 del tempo)
  ['piano sincopat, lenta', { centre: 'Si♭ major', graus: 'vi II vi II | IV I | ii | V | V', bpm: 69, piano: [0, 0.75, 1.5, 2.25, 3, 3.75], bateria: 0.05, melodia: 0.2, segons: 60, llavor: 3 }, 90, 95],
  ['piano sincopat, una altra', { centre: 'Si♭ major', graus: 'vi II vi II | IV I | ii | V | V', bpm: 76, piano: [0, 0.75, 1.5, 2.5, 3.25], bateria: 0.05, melodia: 0.2, segons: 60, llavor: 5 }, 90, 95],
  // un vals de pressa, amb un acord a cada compàs: comptat a la meitat, els compassos de dos en dos, la meitat dels canvis cau entre pulsacions («Piano Man»)
  ['vals a 178, un acord per compàs', { centre: 'Do major', graus: 'I V vi iii IV I ii V', bpm: 178, compas: 3, segons: 50, exacte: true }, 95, 95],
  ['vals a 160, amb corxeres', { centre: 'Sol major', graus: 'I V vi IV', bpm: 160, compas: 3, segons: 50, piano: [0, 1, 1.5, 2, 2.5], bateria: 0.1, exacte: true }, 95, 95],
  ['lenta amb corxeres: no s\'ha de comptar al doble', { centre: 'Fa major', graus: 'I vi IV V', bpm: 70, segons: 60, piano: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], bateria: 0.05, exacte: true }, 95, 95],
  ['modulació una tercera amunt', { graus: [['Do major', 'I V vi IV', 12], ['Mi♭ major', 'I V vi IV', 12]], bpm: 120, segons: 48 }, 90, 85],
];
let mal = 0;
for (const [nom, op, minA, minC] of CASOS) {
  const c = canço(op), t = Date.now(), p = A.prepara(c.mostres, c.freq), r = A.analitza(p), z = A.puntua(r, c.real), octava = Math.log2(r.bpm / (op.bpm || 100)), ok = !(op.exacte && Math.abs(octava) > 0.04) && z.acords >= minA && z.centre >= minC && r.compas === (op.compas || 4) && Math.abs(octava - Math.round(octava)) < 0.04; if (!ok) mal++;
  console.log((ok ? 'bé   ' : 'MAL  ') + nom.padEnd(42), 'acords', String(z.acords).padStart(5), ' centre', String(z.centre).padStart(5), ' ' + G.nomCentre(r.centre[0]), ' tempo', r.bpm, 'compàs', r.compas, 'fase', r.fase, 'afinació', r.afinacio, (Date.now() - t) + ' ms');
}
// els compassos marcats amb el dit: tocs imprecisos i 100 ms tard, i un que s'ha saltat; tots els primers temps han d'anar al seu lloc
{
  const bpm = 72, c = canço({ centre: 'Do major', graus: 'I V vi IV', bpm, segons: 50 }), bar = 240 / bpm, uns = [2, 3, 5, 6, 7].map((k, i) => k * bar + 0.1 + [0.03, -0.04, 0.02, -0.02, 0.04][i]), r = A.analitza(A.prepara(c.mostres, c.freq), { uns, compassos: [4] });
  const P = r.temps.filter((t, i) => (i + r.fase) % 4 === 0), be = P.filter(t => Math.abs(t / bar - Math.round(t / bar)) * bar < 0.06).length, ok = be >= P.length - 1 && Math.abs(r.bpm - bpm) < 1; if (!ok) mal++;
  console.log((ok ? 'bé   ' : 'MAL  ') + `compassos marcats amb el dit: ${be} de ${P.length} al seu lloc, tempo ${r.bpm}`);
}
// quan el centre és ambigu, el motor ha de preguntar entre els dos que podrien ser; quan no ho és, no ha de preguntar res
for (const [nom, op, pregunta] of [
  ['bucle La m–Fa–Do–Sol', { centre: 'La menor', graus: 'i VI III VII' }, ['Do major', 'La menor']],
  ['La m–Sol–Fa–Sol', { centre: 'La menor', graus: 'i VII VI VII' }, ['Do major', 'La menor']],
  ['La m–Do–Sol–Fa', { centre: 'La menor', graus: 'i III VII VI', bpm: 80 }, ['Do major', 'La menor']],
  ['mixolidi Sol–Fa–Do–Do', { centre: 'Sol major', graus: 'I ♭VII IV IV' }, ['Do major', 'Sol major']],
  ['mixolidi Sol–Fa–Do–Sol', { centre: 'Sol major', graus: 'I ♭VII IV I' }, ['Do major', 'Sol major']],
  ['bucle Do–Sol–La m–Fa', { centre: 'Do major', graus: 'I V vi IV' }, null],
  ['Do–Fa–Sol–Do', { centre: 'Do major', graus: 'I IV V I' }, null],
  ['menor amb la sensible', { centre: 'La menor', graus: 'i iv i V' }, null],
  ['dòric La m–Re', { centre: 'La menor', graus: 'i IV' }, null]
]) {
  const c = canço(Object.assign({ segons: 45, bpm: 96 }, op)), r = A.analitza(A.prepara(c.mostres, c.freq)), h = {}; r.centre.forEach(k => { h[k] = (h[k] || 0) + 1; });
  const e = +Object.keys(h).sort((a, b) => h[b] - h[a])[0], diu = r.dubteCentre.length ? [e].concat(r.dubteCentre).map(G.nomCentre).sort() : null, ok = pregunta ? diu && pregunta.every(x => diu.includes(x)) : !diu && G.nomCentre(e) === op.centre; if (!ok) mal++;
  console.log((ok ? 'bé   ' : 'MAL  ') + ('dubte del centre: ' + nom).padEnd(42), diu ? diu.join(' o ') + '?' : 'segur: ' + G.nomCentre(e));
}
// amb el detall del JSON s'ha de poder repetir tota l'anàlisi, tempo inclòs, sense l'àudio
{
  const c = canço({ centre: 'Si♭ major', graus: 'vi II vi II | IV I | ii | V | V', bpm: 69, piano: [0, 0.75, 1.5, 2.25, 3, 3.75], bateria: 0.05, segons: 40 }), p = A.prepara(c.mostres, c.freq), a = A.analitza(p), t = JSON.stringify(A.detalla(p)), b = A.analitza(A.desdetalla(JSON.parse(t)));
  let dif = 0; a.acord.forEach((x, i) => { if (x !== b.acord[i]) dif++; }); const ok = a.bpm === b.bpm && dif <= 1 && t.length < 300 * p.durada; if (!ok) mal++;
  console.log((ok ? 'bé   ' : 'MAL  ') + `anàlisi refeta amb el detall: tempo ${b.bpm}, ${dif} pulsacions diferents, ${Math.round(t.length / 1024)} kB`);
  const S = require('../js/motor/senyal.js'), net = S.saturat(c.mostres), ret = S.saturat(c.mostres.map(v => Math.max(-0.35, Math.min(0.35, v)))), bo = net < 0.001 && ret > 0.05; if (!bo) mal++;
  console.log((bo ? 'bé   ' : 'MAL  ') + `saturació: ${net.toFixed(4)} en net, ${ret.toFixed(2)} amb els pics retallats`);
}
// balada amb el segon acord de cada compàs avançat una corxera, com a «Hello», i deu segons sense música al davant
{
  const c = canço({ centre: 'Fa menor', graus: 'i III | VII VI', bpm: 79, anticipa: 0.5, piano: [0, 1, 1.5, 2.5, 3], bateria: 0.03, melodia: 0.4, abans: 10, segons: 50, llavor: 4 }), r = A.analitza(A.prepara(c.mostres, c.freq)), z = A.puntua(r, c.real), o = Math.log2(r.bpm / 79), ok = Math.abs(o - Math.round(o)) < 0.04 && z.acords > 80; if (!ok) mal++;
  console.log((ok ? 'bé   ' : 'MAL  ') + `balada sincopada: tempo ${r.bpm}, acords ${z.acords}, dubte del centre: ${r.dubteCentre.map(G.nomCentre).join(', ') || 'cap'}`);
}
// només bateria: cap acord allà, i a la resta, com si no hi fos. I una cançó amb l'entrada fluixa no hi ha de caure
for (const [nom, op, on] of [['quatre compassos al mig', { graus: [['Sol major', 'I vi IV V', 12], ['Sol major', 'N', 4], ['Sol major', 'I vi IV V', 12]], bpm: 100, segons: 67.2 }, [28.8, 38.4]], ['vuit al mig', { graus: [['La menor', 'i iv i V', 8], ['La menor', 'N', 8], ['La menor', 'i iv i V', 8]], bpm: 92, segons: 62.6 }, [20.9, 41.7]], ['cap', { centre: 'Do major', graus: 'I V vi IV', segons: 45 }, [0, 0]]]) {
  const c = canço(Object.assign({ bateria: 0.4 }, op)); if (nom === 'cap') for (let i = 0; i < 12 * c.freq; i++) c.mostres[i] *= 0.2;
  const r = A.analitza(A.prepara(c.mostres, c.freq)), calla = r.acord.map((a, i) => [a < 0, (r.temps[i] + r.temps[i + 1]) / 2]), dins = t => t > on[0] && t < on[1], b = calla.filter(x => x[0] && dins(x[1])).length, m = calla.filter(x => x[0] && !dins(x[1])).length, n = calla.filter(x => dins(x[1])).length, ok = b >= 0.8 * n && m <= 2 && A.puntua(r, c.real).acords > 85 && r.centre.every(x => x === c.real.centre[0]); if (!ok) mal++;
  console.log((ok ? 'bé   ' : 'MAL  ') + `només bateria, ${nom}: calla ${b} de ${n} pulsacions, i ${m} fora de lloc`);
}
// el croma comprimit del JSON dona el mateix resultat que el d'origen
const D = require('../js/motor/descodifica.js'), TA = require('../js/motor/taules.js'), c = canço({ centre: 'Do major', graus: 'I V vi IV' }), r = A.analitza(A.prepara(c.mostres, c.freq)), q = A.desempaqueta(r.croma), z = D.descodifica(q.X, q.L, TA, {}); let dif = 0; z.acord.forEach((a, i) => { if (a !== r.acord[i]) dif++; });
if (dif > q.L * 0.02) mal++; console.log((dif > q.L * 0.02 ? 'MAL  ' : 'bé   ') + 'croma comprimit: ' + dif + ' pulsacions diferents de ' + q.L);
console.log(mal ? mal + ' casos malament' : 'Motor: tots els casos correctes'); process.exit(mal ? 1 : 0);
