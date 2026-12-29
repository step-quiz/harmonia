// Què diu el corpus de cançons resoltes (corpus/*.json, copiats de ?learn=1): encert del motor d'ara, cançó per cançó, i durada que cal.
//   node tools/avalua-corpus.js [--detall] [--durades] [--parts]
//   --detall: cada grau on el motor falla · --parts: les parts de la cançó, si la resposta les porta · --durades: encert amb 10, 15, 20, 30, 45, 60 i 90 s de la mateixa gravació (uns segons per cançó)
// Amb els JSON copiats des de la versió .7 («detall») refà l'anàlisi sencera, tempo inclòs. Amb els d'abans, només el descodificador.
// Si canvia senyal.js, cal «Torna a analitzar-les totes» al web i copiar un JSON nou.
const fs = require('fs'), path = require('path'), A = require('../js/motor/analisi.js'), D = require('../js/motor/descodifica.js'), J = require('../js/motor/json.js'), G = require('../js/motor/graus.js'), TA = require('../js/motor/taules.js'), RI = require('../js/motor/ritme.js');
const dir = path.join(__dirname, '..', 'corpus'), detall = process.argv.includes('--detall'), durades = process.argv.includes('--durades'), parts = process.argv.includes('--parts'), totes = {};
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
// Les parts trobades contra les de la resposta: talls a menys d'un compàs, i si dos moments de la cançó són la mateixa part o no
const M = { n: 0, talls: 0, parelles: 0 };
function mostraParts(v, r) {
  if (!v.parts || !r.parts) return; const T = (p, t) => p.parts.trossos.map(x => [t[x[0]], t[x[1]], x[2], p.parts.noms[x[2]]]), a = T(v, v.temps), b = T(r, r.temps), bar = v.compas * (v.temps[v.temps.length - 1] - v.temps[0]) / v.acord.length, us = new Set(); let ok = 0;
  for (const x of b.slice(1)) { const i = a.findIndex((y, i) => i && !us.has(i) && Math.abs(y[0] - x[0]) <= bar); if (i > 0) { us.add(i); ok++; } }
  const q = (L, t) => { const x = L.find(y => t >= y[0] && t < y[1]); return x ? x[2] : -1; }, S = []; for (let t = v.temps[0]; t < v.temps[v.temps.length - 1]; t += bar) S.push([q(a, t), q(b, t)]);
  let u = 0, w = 0, z = 0; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const x = S[i][0] === S[j][0], y = S[i][1] === S[j][1]; u += x && y; w += x; z += y; }
  const f = 2 * ok / (a.length + b.length - 2), g = 2 * u / (w + z); M.n++; M.talls += f; M.parelles += g; const s = L => L.map(x => `${x[3]} ${Math.round((x[1] - x[0]) / bar)}`).join(', ');
  console.log(`    parts: talls ${(100 * f).toFixed(0)} %, les mateixes ${(100 * g).toFixed(0)} %\n      resposta: ${s(a)}\n      motor:    ${s(b)}`);
}
// Les sèptimes que diu el motor contra les de la resposta, en pulsacions, on la tríada és bona. Només de les cançons que en porten alguna: en una altra,
// que no n'hi hagi pot voler dir que ningú no l'ha escrita
// Els suspesos (sus4, 9sus4, 11…), a part: allà compten també els que el motor diu amb una altra fonamental, que són dolents
const S7 = { n: 0, dites: 0, bones: 0, reals: 0 }, US = { n: 0, dits: 0, bons: 0, reals: 0 }, es = m => /sus|11/.test(m);
function setima(m) { return es(m) ? null : /maj/.test(m) ? 'maj7' : /7|9|13/.test(m.replace(/add\d+/, '')) ? '7' : ''; }
function setimes(v, r) {
  if (!r || !v.matis.some(m => m)) return ''; const z = { dites: 0, bones: 0, reals: 0 }, u = { dits: 0, bons: 0, reals: 0 }, algun = v.matis.some(m => setima(m)); let j = 0;
  for (let i = 0; i < r.acord.length; i++) { const t = (r.temps[i] + r.temps[i + 1]) / 2; if (t < v.temps[0] || t >= v.temps[v.temps.length - 1]) continue; while (v.temps[j + 1] <= t) j++; const x = setima(v.matis[j]), m = es(r.matis[i]) ? '' : r.matis[i]; if (v.acord[j] < 0) continue;
    if (es(r.matis[i])) { u.dits++; if (x === null && v.acord[j] === r.acord[i]) u.bons++; } if (x === null) u.reals++; else if (v.acord[j] === r.acord[i]) { if (x) z.reals++; if (m) { z.dites++; if (m === x) z.bones++; } } }
  if (algun) { S7.n++; for (const k in z) S7[k] += z[k]; } if (u.dits || u.reals) { US.n++; for (const k in u) US[k] += u[k]; }
  return (algun ? `   sèptimes: ${z.bones} de ${z.dites} bones, n'hi ha ${z.reals}` : '') + (u.dits || u.reals ? `   suspesos: ${u.bons} de ${u.dits} bons, n'hi ha ${u.reals}` : '');
}
for (const c of L) {
  const v = J.llegeix(c), q = A.desempaqueta(c.croma), r = D.descodifica(q.X, q.L, TA, { compassos: [v.motor.compas], confiança: false }), tot = c.detall ? A.analitza(A.desdetalla(c.detall)) : null, ara = A.puntua(tot || { temps: v.motor.temps, acord: Array.from(r.acord), centre: Array.from(r.centre) }, v.real), abans = A.puntua(v.motor, v.real);
  n++; [abans.acords, ara.acords, abans.centre, ara.centre, abans.graus, ara.graus].forEach((x, i) => { s[i] += x || 0; });
  console.log(`${(c.titol + (c.artista ? ', ' + c.artista : '')).slice(0, 38).padEnd(38)} ${G.nomCentre(v.real.centre[0]).padEnd(11)} acords ${String(abans.acords).padStart(5)} → ${String(ara.acords).padStart(5)}   centre ${String(abans.centre).padStart(5)} → ${String(ara.centre).padStart(5)}   tempo ${c.motor.bpm}${tot && tot.bpm !== c.motor.bpm ? ' → ' + tot.bpm : ''}   ${c.origen}${repas(c, v)}${c.notes ? '   «' + c.notes.slice(0, 80) + '»' : ''}${setimes(v.real, tot)}`);
  if (parts && tot) mostraParts(v.real, tot);
  if (detall) { let ant = null, t = []; for (let i = 0; i < q.L; i++) { let j = 0; const m = (v.motor.temps[i] + v.motor.temps[i + 1]) / 2; while (j < v.real.acord.length - 1 && v.real.temps[j + 1] <= m) j++; const x = G.nomGrau(v.real.acord[j], v.real.centre[j]) + (v.real.acord[j] === r.acord[i] ? '' : '≠' + G.nomGrau(r.acord[i], v.real.centre[j])); if (x !== ant) t.push(x); ant = x; } console.log('    ' + t.join(' ')); }
  if (v.real.acord.length === v.motor.acord.length) for (let i = 0; i < v.real.acord.length; i++) { const a = v.motor.baix[i], b = v.real.baix[i]; if (a) { inv.propostes++; if (a === b && v.motor.acord[i] === v.real.acord[i]) inv.bones++; } if (b) inv.reals++; }
  if (durades) for (const x of mesura(c, v.real)) { const k = corba[x.segons] = corba[x.segons] || { n: 0, a: 0, c: 0, g: 0 }; k.n++; k.a += x.acords; k.c += x.centre; k.g += x.graus; }
}
const m = i => (s[i] / n).toFixed(1); console.log(`\n${n} cançons (el motor de quan es van copiar → el d'ara): acords ${m(0)} → ${m(1)}, centre ${m(2)} → ${m(3)}, graus ${m(4)} → ${m(5)}`);
if (inv.reals || inv.propostes) console.log(`Inversions, en pulsacions: proposades ${inv.propostes}, bones ${inv.bones}, n'hi havia ${inv.reals}`);
if (S7.n) console.log(`Sèptimes, en pulsacions, en ${S7.n} cançons: dites ${S7.dites}, bones ${S7.bones}, n'hi havia ${S7.reals}`);
if (US.n) console.log(`Suspesos, en pulsacions, en ${US.n} cançons: dits ${US.dits}, bons ${US.bons}, n'hi havia ${US.reals}`);
if (M.n) console.log(`Parts, en ${M.n} cançons: talls a menys d'un compàs, ${(100 * M.talls / M.n).toFixed(0)} %; les mateixes parts, ${(100 * M.parelles / M.n).toFixed(0)} %`);
const K = Object.keys(corba).map(Number).sort((a, b) => a - b);
if (K.length) {
  console.log('\nEncert segons la durada (mitjana dels retalls; amb el motor sencer: pulsació, croma i acords)'); for (const k of K) { const x = corba[k]; console.log(`${String(k).padStart(4)} s  ${String(x.n).padStart(3)} cançons  acords ${(x.a / x.n).toFixed(1).padStart(5)}  centre ${(x.c / x.n).toFixed(1).padStart(5)}  graus ${(x.g / x.n).toFixed(1).padStart(5)}`); }
  const g = k => corba[k].g / corba[k].n, millor = Math.max(...K.map(g)), min = K.find(k => g(k) >= 0.9 * millor), opt = K.find(k => g(k) >= millor - 1); console.log(`Mínima (90 % del millor encert): ${min} s. Òptima (a menys d'1 punt del millor): ${opt} s.`);
}
