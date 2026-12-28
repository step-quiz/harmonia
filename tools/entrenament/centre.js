'use strict';
// Refit P(centre) only on calibration data. The grouped evaluation calls this as a module.
const D = require('../../js/motor/descodifica.js');
const { dadesCalibratge, retall, atzar, croma } = require('./dades.js');
const COST = 40;

function referencia(b) {
  // Billboard annotates tonic, not mode. Recover a separate proxy for each tonic.
  const g = Array.from({ length: 12 }, () => new Float64Array(24));
  for (const [, dt, , , t, a] of b) {
    if (t >= 0 && a >= 0 && a < 24) g[t][(a % 12 - t + 12) % 12 + (a < 12 ? 0 : 12)] += dt;
  }
  return g.map((x, t) => {
    if (!(x[0] + x[12])) return null;
    const tot = x.reduce((a, b) => a + b, 0), menor = x[12] > x[0];
    const mena = menor ? (x[7] > .05 * tot ? 'menor amb sensible' : 'menor sense sensible')
      : x[10] >= .1 * tot && x[7] < .12 * tot ? 'mixolidi' : 'major';
    return { y: t + (menor ? 12 : 0), mena };
  });
}

// Mirror dubtaCentre, including the strictly smaller than 10 gap on the opposite 4/4 phase.
function regla(z, e) {
  const { acord, compas, fase, hipotesis, punts } = z;
  let a = D.comencaPer(e, acord, acord.length, compas, fase);
  const oposada = (fase + 2) % 4;
  if (a < 0 && compas === 4 && hipotesis.some(([n, f, v]) => n === 4 && f === oposada && punts - v < 10)) {
    a = D.comencaPer(e, acord, acord.length, compas, oposada);
  }
  return a < 0 ? [] : [a];
}
function alternatives(q, th = D.LLINDAR_CENTRE) {
  const a = q.a.slice();
  if (q.p[q.e] < th) {
    let altre = -1;
    q.p.forEach((v, k) => { if (k !== q.e && (altre < 0 || v > q.p[altre])) altre = k; });
    if (!a.includes(altre)) a.push(altre);
  }
  return a;
}
function mostra(z, b, ref) {
  const ton = new Float64Array(12), h = new Uint32Array(24);
  for (const y of b) if (y[4] >= 0) ton[y[4]] += y[1];
  z.centre.forEach(k => h[k]++);
  const e = h.indexOf(Math.max(...h)), t = ton.indexOf(Math.max(...ton));
  const real = ton[t] && ref[t] ? ref[t] : { y: null, mena: null };
  return { ...real, e, F: z.tretsCentre, a: regla(z, e) };
}

// Logit condicional amb Newton: P(k) ∝ exp(w · trets de k). Els trets es tipifiquen; COST regularitza
function ajusta(Q) {
  const K = Q[0].F[0].length;
  const mu = new Array(K).fill(0), sd = new Array(K).fill(0), n = Q.length * 24; Q.forEach(q => q.F.forEach(f => f.forEach((v, i) => { mu[i] += v / n; }))); Q.forEach(q => q.F.forEach(f => f.forEach((v, i) => { sd[i] += (v - mu[i]) ** 2 / n; }))); for (let i = 0; i < K; i++) sd[i] = Math.sqrt(sd[i]) + 1e-6;
  const G0 = Q.map(q => q.F.map(f => f.map((v, i) => v / sd[i]))), cost = w => G0.reduce((s, G, j) => { const z = G.map(f => f.reduce((a, v, i) => a + v * w[i], 0)), m = Math.max(...z); return s - z[Q[j].y] + m + Math.log(z.reduce((a, v) => a + Math.exp(v - m), 0)); }, COST * w.reduce((a, v) => a + v * v, 0));
  let w = new Array(K).fill(0), f0 = cost(w);
  for (let it = 0; it < 30; it++) {
    const g = w.map(v => 2 * COST * v), H = Array.from({ length: K }, (_, i) => { const l = new Array(K).fill(0); l[i] = 2 * COST; return l; });
    for (const [j, q] of Q.entries()) {
      const G = G0[j], z = G.map(f => f.reduce((s, v, i) => s + v * w[i], 0)), m = Math.max(...z), p = z.map(v => Math.exp(v - m)), s = p.reduce((a, b) => a + b, 0), me = new Array(K).fill(0);
      for (let k = 0; k < 24; k++) { p[k] /= s; for (let i = 0; i < K; i++) me[i] += p[k] * G[k][i]; }
      for (let i = 0; i < K; i++) g[i] += me[i] - G[q.y][i];
      for (let k = 0; k < 24; k++) if (p[k] > 1e-6) for (let i = 0; i < K; i++) { const u = p[k] * (G[k][i] - me[i]); if (u) for (let l = 0; l <= i; l++) H[i][l] += u * (G[k][l] - me[l]); }
    }
    for (let i = 0; i < K; i++) for (let k = 0; k < i; k++) H[k][i] = H[i][k];
    for (let i = 0; i < K; i++) for (let k = i + 1; k < K; k++) { const c = H[k][i] / H[i][i]; for (let l = i; l < K; l++) H[k][l] -= c * H[i][l]; g[k] -= c * g[i]; }
    for (let i = K - 1; i >= 0; i--) { for (let k = i + 1; k < K; k++) g[i] -= H[i][k] * g[k]; g[i] /= H[i][i]; }
    // pas de Newton, escurçat mentre no millori
    let u = 1, w1, f1; do { w1 = w.map((v, i) => v - u * g[i]); f1 = cost(w1); u /= 2; } while (f1 > f0 && u > 1e-6);
    if (f1 > f0 - 1e-6) break; w = w1; f0 = f1;
  }
  return w.map((v, i) => v / sd[i]);
}
function prob(q, w) { const z = q.F.map(f => f.reduce((s, v, i) => s + v * w[i], 0)), m = Math.max(...z), p = z.map(v => Math.exp(v - m)), s = p.reduce((a, b) => a + b, 0); return p.map(v => v / s); }
function nota(y, e) { if (y === e) return 1; const d = (e % 12 - y % 12 + 12) % 12, igual = (y < 12) === (e < 12); return igual ? (d === 5 || d === 7 ? 0.5 : 0) : d === 0 ? 0.2 : d === (y < 12 ? 9 : 3) ? 0.3 : 0; }

module.exports = { ajusta, prob, mostra, referencia, regla, alternatives };
if (require.main === module) {
  const { T, M, X } = dadesCalibratge(process.argv[2]), C = [];
  for (const s of M) {
    const rnd = atzar(7919 * (parseInt(s.id) + 1)), ref = referencia(s.b);
    for (const seg of [30, 30, 60, 60]) {
      const { i0, i1, L } = retall(s, seg, rnd);
      if (L < 16) continue;
      const z = D.descodifica(croma(X, s, i0, i1), L, T);
      const q = mostra(z, s.b.slice(i0, i1), ref);
      if (q.y !== null) C.push({ ...q, canço: s.grup, seg });
    }
  }
  const fmt = x => String(x).replace('.', ',');
  const pc = (a, b) => b ? fmt((100 * a / b).toFixed(1)).padStart(5) : '—';
  for (const seg of [30, 60]) { const Q = C.filter(q => q.seg === seg); console.log(`${seg} s, ${Q.length} trossos: exacte ${pc(Q.filter(q => q.e === q.y).length, Q.length)} %, ponderat MIREX ${pc(Q.reduce((s, q) => s + nota(q.y, q.e), 0), Q.length)}`); for (const m of [...new Set(C.map(q => q.mena))]) { const R = Q.filter(q => q.mena === m); console.log(`   ${m.padEnd(22)} ${String(R.length).padStart(4)} trossos, exacte ${pc(R.filter(q => q.e === q.y).length, R.length)} %`); } }
  for (let c = 0; c < 10; c++) { const w = ajusta(C.filter(q => q.canço % 10 !== c)); C.forEach(q => { if (q.canço % 10 === c) q.p = prob(q, w); }); }
  console.log('Calibratge (P del centre triat → encert): ' + [[0, 0.5], [0.5, 0.65], [0.65, 0.8], [0.8, 0.9], [0.9, 1.01]].map(([a, b]) => { const R = C.filter(q => q.p[q.e] >= a && q.p[q.e] < b); return `${fmt(a)}–${fmt(Math.min(1, b))}: ${pc(R.filter(q => q.e === q.y).length, R.length)} %`; }).join('  '));
  for (const th of [0.55, 0.6, 0.65, 0.7, 0.75]) for (const seg of [30, 60]) {
    let dub = 0, mal = 0, troba = 0, final = 0, segurs = 0, be = 0; const Q = C.filter(q => q.seg === seg);
    for (const q of Q) { const A = alternatives(q, th); const ok = q.e === q.y; if (A.length) dub++; else { segurs++; if (ok) be++; } if (!ok) { mal++; if (A.length) troba++; } if (ok || A.includes(q.y)) final++; }
    console.log(`P < ${fmt(th)}, ${seg} s: pregunta en el ${pc(dub, Q.length)} %, hi ha el ${pc(troba, mal)} % dels errors; si no pregunta, encerta el ${pc(be, segurs)} %; si qui escolta tria bé, de ${pc(Q.length - mal, Q.length)} a ${pc(final, Q.length)} %`);
  }
  for (const m of [...new Set(C.map(q => q.mena))]) for (const seg of [30, 60]) {     // amb el llindar del motor
    const Q = C.filter(q => q.mena === m && q.seg === seg), alt = q => alternatives(q);
    console.log(`   ${m.padEnd(22)} ${seg} s: pregunta en el ${pc(Q.filter(q => alt(q).length).length, Q.length)} %, de ${pc(Q.filter(q => q.e === q.y).length, Q.length)} a ${pc(Q.filter(q => q.e === q.y || alt(q).includes(q.y)).length, Q.length)} %`);
  }
  console.log('var PES_CENTRE = [' + ajusta(C).map(x => +x.toFixed(4)).join(', ') + '];');
}
