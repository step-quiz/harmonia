// Ajusta PES_CENTRE (js/motor/descodifica.js): la probabilitat que el centre sigui cada un dels 24, amb cançons que la xarxa no ha vist.
//   python3 tools/entrenament/entrena.py /tmp/billboard --meitat && node tools/entrenament/centre.js /tmp/harmonia-meitat
// Escriu l'encert del centre amb la mètrica habitual (MIREX: exacte 1, quinta 0,5, relatiu 0,3, paral·lel 0,2), per menes de cançó, del camí del Viterbi
// i del que es proposa (el més probable; vegeu «dubtaCentre»); què guanya de preguntar quan en dubta, amb validació creuada per cançons, i els pesos per
// enganxar-los.
const fs = require('fs'), path = require('path'), D = require('../../js/motor/descodifica.js');
const dir = process.argv[2], T = JSON.parse(fs.readFileSync(path.join(dir, 'taules.json'))), M = JSON.parse(fs.readFileSync(path.join(dir, 'cancons.json'))), buf = fs.readFileSync(path.join(dir, 'croma.f32')), X = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
const atzar = l => () => (l = (l * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, COST = 40, C = [];
M.forEach((s, j) => {
  const r = atzar(7919 * (parseInt(s.id) + 1)), b = s.b, fi = b[b.length - 1][0];
  for (const seg of [30, 30, 60, 60]) {
    const t0 = b[0][0] + 8 + r() * Math.max(0, fi - b[0][0] - seg - 16), i0 = Math.max(0, b.findIndex(x => x[0] >= t0)); let i1 = i0; while (i1 < b.length && b[i1][0] < b[i0][0] + seg) i1++;
    const L = i1 - i0; if (L < 16) continue;
    // referència: la tònica que dura més dins del tros, i el mode dels acords de tònica
    const ton = new Array(12).fill(0); for (let i = i0; i < i1; i++) ton[b[i][4]] += b[i][1];
    const t = ton.indexOf(Math.max(...ton)), g = new Array(24).fill(0); let tot = 0; for (const y of b) if (y[4] === t && y[5] < 24) { g[(y[5] % 12 - t + 12) % 12 + (y[5] < 12 ? 0 : 12)] += y[1]; tot += y[1]; }
    if (!(g[0] + g[12])) continue;
    const menor = g[12] > g[0], mena = menor ? (g[7] > 0.05 * tot ? 'menor amb sensible' : 'menor sense sensible') : g[10] >= 0.1 * tot && g[7] < 0.12 * tot ? 'mixolidi' : 'major';
    const z = D.descodifica(X.subarray((s.off + i0) * 24, (s.off + i1) * 24), L, T, { triaCentre: false }), h = new Array(24).fill(0); z.centre.forEach(k => h[k]++);
    const e = h.indexOf(Math.max(...h)); C.push({ canço: j, seg, y: t + (menor ? 12 : 0), e, h, mena, F: z.tretsCentre, a: [D.comencaPer(e, z.acord, L, z.compas, z.fase)].filter(k => k >= 0) });
  }
});
const K = C[0].F[0].length;
// Logit condicional amb Newton: P(k) ∝ exp(w · trets de k). Els trets es tipifiquen; COST regularitza
function ajusta(Q) {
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
const pc = (a, b) => (100 * a / b).toFixed(1).padStart(5), menes = [...new Set(C.map(q => q.mena))];
for (let c = 0; c < 10; c++) { const w = ajusta(C.filter(q => q.canço % 10 !== c)); C.forEach(q => { if (q.canço % 10 === c) q.p = prob(q, w); }); }
// El que proposa el motor: el més probable, si no és un altre centre de la mateixa cançó. I entre quins pregunta
C.forEach(q => { const k = q.p.indexOf(Math.max(...q.p)); q.c = k !== q.e && !q.h[k] ? k : q.e; });
function altres(q, th) { const A = q.a.length ? (q.c === q.e ? q.a.slice() : [q.e]) : []; if (q.p[q.c] < th) { let s = -1; q.p.forEach((v, k) => { if (k !== q.c && (s < 0 || v > q.p[s])) s = k; }); if (!A.includes(s)) A.push(s); } return A; }
for (const seg of [30, 60]) for (const m of [null, ...menes]) {
  const Q = C.filter(q => q.seg === seg && (!m || q.mena === m)), be = f => pc(Q.filter(q => f(q) === q.y).length, Q.length), mx = f => pc(Q.reduce((s, q) => s + nota(q.y, f(q)), 0), Q.length), A = q => altres(q, D.LLINDAR_CENTRE);
  console.log(`${seg} s, ${(m || 'totes').padEnd(22)} ${String(Q.length).padStart(4)} trossos: camí ${be(q => q.e)} %, proposta ${be(q => q.c)} % (MIREX ${mx(q => q.e)} i ${mx(q => q.c)}); pregunta en el ${pc(Q.filter(q => A(q).length).length, Q.length)} %, i si qui escolta tria bé, ${pc(Q.filter(q => q.c === q.y || A(q).includes(q.y)).length, Q.length)} %`);
}
console.log('Calibratge (P del centre proposat → encert): ' + [[0, 0.5], [0.5, 0.65], [0.65, 0.8], [0.8, 0.9], [0.9, 1.01]].map(([a, b]) => { const R = C.filter(q => q.p[q.c] >= a && q.p[q.c] < b); return `${a}–${Math.min(1, b)}: ${pc(R.filter(q => q.c === q.y).length, R.length)} %`; }).join('  '));
for (const th of [0.55, 0.6, 0.65, 0.7, 0.75]) for (const seg of [30, 60]) {
  let dub = 0, mal = 0, troba = 0, final = 0, segurs = 0, be = 0; const Q = C.filter(q => q.seg === seg);
  for (const q of Q) { const A = altres(q, th), ok = q.c === q.y; if (A.length) dub++; else { segurs++; if (ok) be++; } if (!ok) { mal++; if (A.length) troba++; } if (ok || A.includes(q.y)) final++; }
  console.log(`P < ${th}, ${seg} s: pregunta en el ${pc(dub, Q.length)} %, hi ha el ${pc(troba, mal)} % dels errors; si no pregunta, encerta el ${pc(be, segurs)} %; si qui escolta tria bé, de ${pc(Q.length - mal, Q.length)} a ${pc(final, Q.length)} %`);
}
console.log('var PES_CENTRE = [' + ajusta(C).map(x => +x.toFixed(4)).join(', ') + '];');
