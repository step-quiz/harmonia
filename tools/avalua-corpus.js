// Què diu el corpus de cançons resoltes (corpus/*.json, copiats de ?learn=1): encert del motor d'ara, cançó per cançó, i durada que cal.
//   node tools/avalua-corpus.js [--detall] [--durades]
//   --detall: cada grau on el motor falla · --durades: encert amb 10, 15, 20, 30, 45, 60 i 90 s de la mateixa gravació (uns segons per cançó)
// Amb els JSON copiats des de la versió .7 («detall») refà l'anàlisi sencera, tempo inclòs. Amb els d'abans, només el descodificador.
// Si canvia senyal.js, cal «Torna a analitzar-les totes» al web i copiar un JSON nou.
const fs = require('fs'), path = require('path'), A = require('../js/motor/analisi.js'), D = require('../js/motor/descodifica.js'), J = require('../js/motor/json.js'), G = require('../js/motor/graus.js'), TA = require('../js/motor/taules.js'), RI = require('../js/motor/ritme.js');
const dir = path.join(__dirname, '..', 'corpus'), detall = process.argv.includes('--detall'), durades = process.argv.includes('--durades'), totes = {};
// Si una cançó surt en més d'un JSON, mana la del fitxer copiat més tard
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) { const o = JSON.parse(fs.readFileSync(path.join(dir, f))); if (o.format !== J.FORMAT) { console.log('Format desconegut a ' + f); continue; } for (const c of o['cançons']) if (!totes[c.id] || totes[c.id].copiat < o.copiat) totes[c.id] = { c, copiat: o.copiat }; }
const L = Object.values(totes).map(x => x.c); if (!L.length) { console.log('Encara no hi ha cap JSON a corpus/.'); process.exit(0); }
let s = [0, 0, 0, 0, 0, 0], n = 0; const corba = {}, inv = { propostes: 0, bones: 0, reals: 0 };
// Què va fer David amb la proposta: compassos que ha hagut de canviar, i si l'ha desada sense repassar-la
function repas(c, v) {
  const q = c.revisio, p = c.motor.primer, t = [], be = x => x === 'confirmat' || x === 'canviat'; if (q && !q.tocada && !q.revisats && !(be(q.centre) && be(q.compassos))) t.push('sense repassar');   // com E.repassada, a js/editor.js
  if (p && (p.compas !== v.real.compas || p.bpm !== c.motor.bpm)) t.push(`compassos: ${p.compas}/4 a ${p.bpm} → ${v.real.compas}/4 a ${c.motor.bpm}`); else if (p && p.fase !== v.real.fase && v.real.temps[0] === v.motor.temps[0]) t.push('compassos: començaven en un altre temps');
  return t.length ? '   (' + t.join('; ') + ')' : '';
}
// El que hauria sentit el motor si la gravació només fos el tros de t0 a t1: es retalla el croma i la corba d'atacs, i es torna a buscar el tempo
function retall(d, t0, t1) {
  const f0 = Math.round(t0 / d.croma.dt), f1 = Math.min(d.croma.n, Math.round(t1 / d.croma.dt)), x = d.atacs.taxa, v = d.atacs.v.slice(Math.round(t0 * x), Math.round(t1 * x));
  return { croma: Object.assign({}, d.croma, { n: f1 - f0, A: d.croma.A.slice(f0 * 12, f1 * 12), G: d.croma.G.slice(f0 * 12, f1 * 12) }), atacs: { v, taxa: x, durada: t1 - t0, candidats: RI.periodes(v, x).slice(0, 5).map(q => ({ ppm: 60 * x / q[0], valor: q[1], atacs: q[2] })) }, volum: d.volum, durada: t1 - t0 };
}
// Fins a vuit trossos de cada durada, repartits per la gravació. Sense «detall», la corba que va mesurar el mòbil, si n'hi ha
function mesura(c, real) {
  if (!c.detall) return c.corba || [];
  const d = A.desdetalla(c.detall), dur = d.durada, R = [];
  for (const s of [10, 15, 20, 30, 45, 60, 90].filter(s => s <= dur + 0.5)) {
    const n = Math.min(8, 1 + Math.floor((dur - s) / Math.max(5, s / 2))), z = []; for (let k = 0; k < n; k++) { const t0 = n === 1 ? 0 : k * (dur - s) / (n - 1), q = A.puntua(A.analitza(retall(d, t0, Math.min(dur, t0 + s))), real, t0); if (q.acords !== null) z.push(q); }
    const m = k => z.reduce((t, q) => t + q[k], 0) / z.length; if (z.length) R.push({ segons: s, acords: m('acords'), centre: m('centre'), graus: m('graus') });
  }
  return R;
}
for (const c of L) {
  const v = J.llegeix(c), q = A.desempaqueta(c.croma), r = D.descodifica(q.X, q.L, TA, { compassos: [v.motor.compas], confiança: false }), tot = c.detall ? A.analitza(A.desdetalla(c.detall)) : null, ara = A.puntua(tot || { temps: v.motor.temps, acord: Array.from(r.acord), centre: Array.from(r.centre) }, v.real), abans = A.puntua(v.motor, v.real);
  n++; [abans.acords, ara.acords, abans.centre, ara.centre, abans.graus, ara.graus].forEach((x, i) => { s[i] += x || 0; });
  console.log(`${(c.titol + (c.artista ? ', ' + c.artista : '')).slice(0, 38).padEnd(38)} ${G.nomCentre(v.real.centre[0]).padEnd(11)} acords ${String(abans.acords).padStart(5)} → ${String(ara.acords).padStart(5)}   centre ${String(abans.centre).padStart(5)} → ${String(ara.centre).padStart(5)}   tempo ${c.motor.bpm}${tot && tot.bpm !== c.motor.bpm ? ' → ' + tot.bpm : ''}   ${c.origen}${repas(c, v)}${c.notes ? '   «' + c.notes.slice(0, 80) + '»' : ''}`);
  if (detall) { let ant = null, t = []; for (let i = 0; i < q.L; i++) { let j = 0; const m = (v.motor.temps[i] + v.motor.temps[i + 1]) / 2; while (j < v.real.acord.length - 1 && v.real.temps[j + 1] <= m) j++; const x = G.nomGrau(v.real.acord[j], v.real.centre[j]) + (v.real.acord[j] === r.acord[i] ? '' : '≠' + G.nomGrau(r.acord[i], v.real.centre[j])); if (x !== ant) t.push(x); ant = x; } console.log('    ' + t.join(' ')); }
  if (v.real.acord.length === v.motor.acord.length) for (let i = 0; i < v.real.acord.length; i++) { const a = v.motor.baix[i], b = v.real.baix[i]; if (a) { inv.propostes++; if (a === b && v.motor.acord[i] === v.real.acord[i]) inv.bones++; } if (b) inv.reals++; }
  if (durades) for (const x of mesura(c, v.real)) { const k = corba[x.segons] = corba[x.segons] || { n: 0, a: 0, c: 0, g: 0 }; k.n++; k.a += x.acords; k.c += x.centre; k.g += x.graus; }
}
const m = i => (s[i] / n).toFixed(1); console.log(`\n${n} cançons (el motor de quan es van copiar → el d'ara): acords ${m(0)} → ${m(1)}, centre ${m(2)} → ${m(3)}, graus ${m(4)} → ${m(5)}`);
if (inv.reals || inv.propostes) console.log(`Inversions, en pulsacions: proposades ${inv.propostes}, bones ${inv.bones}, n'hi havia ${inv.reals}`);
const K = Object.keys(corba).map(Number).sort((a, b) => a - b);
if (K.length) {
  console.log('\nEncert segons la durada (mitjana dels retalls; amb el motor sencer: pulsació, croma i acords)'); for (const k of K) { const x = corba[k]; console.log(`${String(k).padStart(4)} s  ${String(x.n).padStart(3)} cançons  acords ${(x.a / x.n).toFixed(1).padStart(5)}  centre ${(x.c / x.n).toFixed(1).padStart(5)}  graus ${(x.g / x.n).toFixed(1).padStart(5)}`); }
  const g = k => corba[k].g / corba[k].n, millor = Math.max(...K.map(g)), min = K.find(k => g(k) >= 0.9 * millor), opt = K.find(k => g(k) >= millor - 1); console.log(`Mínima (90 % del millor encert): ${min} s. Òptima (a menys d'1 punt del millor): ${opt} s.`);
}
