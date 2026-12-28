'use strict';
// Reproduce the historical per-ID control, including its tonic-only joint metric.
const D = require('../../js/motor/descodifica.js');
const { dades, retall, croma } = require('./dades.js');
const { T, M, X } = dades(process.argv[2]);
if (M.some(s => s.us === 'calibratge')) throw Error('Per a les rondes agrupades, fes servir validacio.js');
for (const seg of (process.argv.slice(3).length ? process.argv.slice(3) : ['10', '15', '20', '30', '45', '60', '90']).map(Number)) {
  let n = 0, A = 0, C = 0, G = 0;
  for (const s of M) {
    const { i0, i1, L } = retall(s, seg), b = s.b;
    if (L < 6) continue;
    const z = D.descodifica(croma(X, s, i0, i1), L, T, { confiança: false }); let a = 0, c = 0, g = 0, w = 0, wa = 0;
    for (let i = 0; i < L; i++) { const y = b[i0 + i], k = z.centre[i] % 12 === y[4]; w += y[1]; if (k) c += y[1]; if (y[5] < 24) { wa += y[1]; if (z.acord[i] === y[5]) { a += y[1]; if (k) g += y[1]; } } }
    if (!wa) continue; n++; A += a / wa; C += c / w; G += g / wa;
  }
  const p = x => n ? (100 * x / n).toFixed(1).replace('.', ',') : '—'; console.log(`${String(seg).padStart(3)} s  ${n} entrades  acords ${p(A)}  tònica ${p(C)}  tríada+tònica ${p(G)}`);
}
