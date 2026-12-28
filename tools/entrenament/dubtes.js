'use strict';
// Segment features are taken from the very decoding that produced the proposal.
const D = require('../../js/motor/descodifica.js');
const { dadesCalibratge, retall, croma } = require('./dades.js');
const sig = s => 1 / (1 + Math.exp(-s));
function prob(f, w) { return sig(w.reduce((s, v, k) => s + v * f[k + 2], 0)); }
function mostres(Y, z, b, grup) {
  const files = [];
  D.dubta(Y, b.length, z.prova, z.probabilitats.acords, z.acord, z.centre, z.compas, z.fase, (b0, b1, tr) => {
    let n = 0, e = 0;
    for (let i = b0; i < b1; i++) {
      const q = b[i][5];
      if (q >= 0 && q < 24) { n++; if (q !== z.acord[i]) e++; }
    }
    if (n) files.push([grup, e / n >= .5 ? 1 : 0, ...tr, 1]);
  });
  return files;
}

function ajusta(F) {          // regressió logística amb Newton; regularització suau
  const K = F[0].length - 2;
  let w = new Array(K).fill(0);
  for (let it = 0; it < 12; it++) {
    const g = new Array(K).fill(0), H = Array.from({ length: K }, () => new Array(K).fill(0));
    for (const f of F) { let s = 0; for (let i = 0; i < K; i++) s += w[i] * f[i + 2]; const p = sig(s), q = p * (1 - p); for (let i = 0; i < K; i++) { g[i] += (p - f[1]) * f[i + 2]; for (let k = 0; k <= i; k++) H[i][k] += q * f[i + 2] * f[k + 2]; } }
    for (let i = 0; i < K; i++) { const l = i < K - 1 ? 2e-3 * F.length : 1e-6; g[i] += l * w[i]; H[i][i] += l; for (let k = 0; k < i; k++) H[k][i] = H[i][k]; }
    for (let i = 0; i < K; i++) for (let k = i + 1; k < K; k++) { const c = H[k][i] / H[i][i]; for (let j = i; j < K; j++) H[k][j] -= c * H[i][j]; g[k] -= c * g[i]; }
    for (let i = K - 1; i >= 0; i--) { for (let k = i + 1; k < K; k++) g[i] -= H[i][k] * g[k]; g[i] /= H[i][i]; w[i] -= g[i]; }
  }
  return w;
}

module.exports = { ajusta, prob, mostres };
if (require.main === module) {
  const { T, M, X } = dadesCalibratge(process.argv[2]), files = [];
  for (const s of M) {
    const { i0, i1, L } = retall(s, 60);
    if (L < 16) continue;
    const Y = croma(X, s, i0, i1), z = D.descodifica(Y, L, T);
    files.push(...mostres(Y, z, s.b.slice(i0, i1), s.grup));
  }
  const p = new Float64Array(files.length); for (let c = 0; c < 5; c++) { const w = ajusta(files.filter(f => f[0] % 5 !== c)); files.forEach((f, i) => { if (f[0] % 5 === c) { p[i] = prob(f, w); } }); }
  const fmt = n => String(n).replace('.', ',');
  const E = files.reduce((a, f) => a + f[1], 0); console.log(`${files.length} trossos, ${fmt((100 * E / files.length).toFixed(1))} % d'errors`);
  for (const th of [0.3, 0.35, 0.4, 0.45, 0.5]) { let m = 0, e = 0; files.forEach((f, i) => { if (p[i] > th) { m++; e += f[1]; } }); console.log(`P(error) > ${fmt(th)}: marca el ${fmt((100 * m / files.length).toFixed(1))} %, encerta el ${m ? (100 * e / m).toFixed(0) : '—'} % i troba el ${E ? (100 * e / E).toFixed(0) : '—'} % dels errors`); }
  console.log('var PES_DUBTE = [' + ajusta(files).map(x => +x.toFixed(3)).join(', ') + '];');
}
