'use strict';
// Feature extraction is shared by the inner training loop and the test decoder.
// No pitch class, song ID, absolute position or annotated label is a predictor.
const assert = require('node:assert/strict');
const D = require('../../js/motor/descodifica.js');
const noms = ['desacord', 'margeAguts', 'margeComplet', 'baixSostingut',
  'canviAguts', 'canviAmbBaixFix', 'pesPic', 'picAmbArrelAguts', 'global'];

function maxim(a, from, n) {
  let k = 0;
  for (let j = 1; j < n; j++) if (a[from + j] > a[from + k]) k = j;
  return k;
}
function marge(a, i, k) {
  let segon = -Infinity;
  for (let j = 0; j < 24; j++) if (j !== k) segon = Math.max(segon, a[i + j]);
  return a[i + k] - segon;
}
function trets(X, A0, A1, g) {
  const N = X.length / 24;
  assert.equal(A0.length, X.length);
  assert.equal(A1.length, X.length);
  const F = new Float32Array(X.length), greu = new Int8Array(N);
  for (let t = 0; t < N; t++) {
    const off = t * 24;
    for (const i of [off, off + 12]) D.normalitza(X, i, F, i);
    const k = maxim(F, off + 12, 12);
    greu[t] = F[off + 12 + k] > 0 ? k : -1;
  }
  return Array.from({ length: N }, (_, t) => {
    const i = t * 24, a = maxim(A0, i, 24), b = maxim(A1, i, 24), k = greu[t];
    let n = 0, sostingut = 0, canvi = 0, pedal = 0;
    for (let u = Math.max(t - 4, 0); u <= Math.min(t + 4, N - 1); u++) {
      if (u === t) continue;
      let d = 0;
      for (let j = 0; j < 12; j++) d += (F[i + j] - F[24 * u + j]) ** 2 / 2;
      if (k >= 0 && k === greu[u]) { sostingut++; pedal += d; }
      canvi += d;
      n++;
    }
    const den = n || 1;
    return [+(a !== b), marge(A0, i, a), marge(A1, i, b), sostingut / den,
      canvi / den, pedal / den, k < 0 ? 0 : F[i + 12 + k], +(k === a % 12), g];
  });
}
function pesos(files, model) {
  assert.deepEqual(model.noms, noms);
  assert.equal(model.beta.length, noms.length + 1);
  return files.map(f => {
    const a = f.reduce((s, v, j) => s + v * model.beta[j + 1], model.beta[0]);
    return 1 / (1 + Math.exp(-a));
  });
}
function barreja(A0, A1, G) {
  const L = new Float64Array(A0.length);
  assert.equal(A0.length, A1.length);
  assert.equal(G.length * 24, L.length);
  for (let t = 0; t < G.length; t++) {
    const i = 24 * t, g = G[t];
    assert(g >= 0 && g <= 1);
    let m = -Infinity, s = 0;
    for (let k = i; k < i + 24; k++) {
      L[k] = A0[k] + g * (A1[k] - A0[k]);
      m = Math.max(m, L[k]);
    }
    for (let k = i; k < i + 24; k++) s += Math.exp(L[k] - m);
    const z = m + Math.log(s);
    for (let k = i; k < i + 24; k++) L[k] -= z;
  }
  return L;
}
module.exports = { noms, maxim, trets, pesos, barreja };
