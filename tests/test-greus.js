'use strict';
// Self-contained. Uses synthetic feature vectors only.
const assert = require('node:assert/strict'), fs = require('node:fs');
const G = require('../tools/greus/local.js');
const { pins, laboratori } = require('../tools/greus/motor.js');
const { contrast } = require('../tools/greus/contrast.js');
const { classes } = require('../tools/greus/resum.js');
const { empremta } = require('../tools/entrenament/dades.js');
const original = require('../js/motor/descodifica.js'), tables = require('../js/motor/taules.js');

function close(x, y, tol = 1e-8) { assert(Math.abs(x - y) < tol, x + ' != ' + y); }
function test() {
  const N = 22;
  const X = Float32Array.from({ length: 24 * N }, (_, j) => .02 + (Math.sin(j * 2.4) + Math.cos(j * .31)) ** 2);
  const a = original.provaAcords(X, N, tables.xarxa, true), b = original.provaAcords(X, N, tables.xarxa, false);
  for (const w of [0, .35, 1]) {
    const L = G.barreja(a, b, Array(N).fill(w));
    for (let t = 0; t < N; t++) {
      const row = L.slice(24 * t, 24 * (t + 1));
      close(row.reduce((s, v) => s + Math.exp(v), 0), 1);
      const offset = 24 * t;
      for (let i = offset; i < offset + 24; i++) {
        const f = j => w * b[j] + (1 - w) * a[j];
        close(L[i] - L[offset], f(i) - f(offset));
        if (w === 0 || w === 1) close(L[i], w ? b[i] : a[i]);
      }
    }
  }
  assert.throws(() => G.barreja(a, b, [1]));
  assert.throws(() => G.barreja(a, b, Array(N).fill(-.1)));
  const empty = new Float32Array(24);
  const features = G.trets(empty, empty, empty, 0);
  assert(features[0].every(Number.isFinite));
  assert.equal(G.pesos(features, { noms: G.noms, beta: Array(G.noms.length + 1).fill(0) })[0], .5);
  const rot = y => y.map((_, i) => y[12 * Math.floor(i / 12) + (i + 5) % 12]);
  const F = G.trets(X, a, b, .5), R = G.trets(rot(X), rot(a), rot(b), .5);
  R.forEach((f, i) => f.forEach((v, j) => close(v, F[i][j], 1e-6)));
  const rows = ['a', 'a', 'b'].map((grup, j) => ({ grup, diagnostic: {
    classes: { 3: { segons: 1, abans: 0, ara: +(j === 2) } } } }));
  assert.equal(classes(rows, 3).mitjana, 50);
  assert.equal(classes(rows, 5).n, 0);
  // A later production engine must not be prevented from shipping by an archived offline study.
  for (const [file, hash] of Object.entries(pins)) {
    const src = fs.readFileSync(require.resolve('../js/motor/' + file + '.js'), 'utf8');
    if (empremta(src.replace(/\r\n/g, '\n')) !== hash) {
      console.log('Control 003 arxivat. Cal el descodificador 2026-12-27.8 per repetir la comparació.');
      return;
    }
  }
  let f;
  const { D } = laboratori(null, trace => { f = trace; });
  for (const w of [0, .35, 1, undefined]) {
    const before = original.descodifica(X, N, tables, { greus: w });
    const after = D.descodifica(X, N, tables, { greus: w });
    for (const k of ['centre', 'acord', 'compas', 'fase', 'greus', 'dubteCentre']) {
      assert.deepEqual(after[k], before[k]);
    }
    before.probabilitats.acords.forEach((v, j) => close(after.probabilitats.acords[j], v, 1e-6));
  }
  const opts = { greus: 1, fase: 1, compassos: [4], modula: 1e9 };
  const base = D.descodifica(X, N, tables, opts);
  const real = { centre: base.centre, acord: base.acord.slice() };
  const idx = [5, 6, 14, 15];
  for (const i of idx) real.acord[i] = (base.acord[i] + 1) % 24;
  const info = contrast(D, f, base, real, idx, tables);
  assert.equal(info.length, 2);
  for (const x of info) {
    close(x.total, x.prior + x.plegat);
    assert(x.min <= x.mig + 1e-9 && x.mig <= x.max + 1e-9);
  }
  console.log('Greus · mescla, extrems, rotació, grups, control i contrast de Viterbi correctes');
}
test();
