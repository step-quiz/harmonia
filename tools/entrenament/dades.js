'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createHash } = require('node:crypto');

function verificaOrigen(origen, parts, taules, cancons) {
  if (parts) assert.deepEqual(origen.ajust, parts.ajust);
  assert.equal(empremta(taules), origen.taules, 'Taules alienes a la ronda');
  assert.equal(empremta(cancons), origen.cancons, 'Referències alienes a la ronda');
}

function dades(dir, parts) {
  const read = f => fs.readFileSync(path.join(dir, f));
  const taules = read('taules.json'), cancons = read('cancons.json');
  if (parts || fs.existsSync(path.join(dir, 'origen.json'))) {
    const origen = JSON.parse(read('origen.json'));
    verificaOrigen(origen, parts, taules, cancons);
  }
  const T = JSON.parse(taules), M = JSON.parse(cancons);
  const buf = read('croma.f32');
  const X = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  return { M, T, X };
}

// Same JavaScript double arithmetic, first draw, start and stop conditions as avalua.js.
const atzar = l => () => (l = (l * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function retall(s, seg, rnd = atzar(7919 * (parseInt(s.id) + 1))) {
  const b = s.b, fi = b[b.length - 1][0];
  const t0 = b[0][0] + 8 + rnd() * Math.max(0, fi - b[0][0] - seg - 16);
  const i0 = Math.max(0, b.findIndex(x => x[0] >= t0));
  let i1 = i0;
  while (i1 < b.length && b[i1][0] < b[i0][0] + seg) i1++;
  return { i0, i1, L: i1 - i0 };
}
function croma(X, s, i0 = 0, i1 = s.b.length) {
  return X.subarray((s.off + i0) * 24, (s.off + i1) * 24);
}
function empremta(x) { return createHash('sha256').update(x).digest('hex'); }
function clau(s) { return JSON.stringify([s.titol, s.artista]); }

// Compatibility for old single-directory exports. Keep related excerpts in one inner fold.
function dadesCalibratge(dir) {
  const { M, T, X } = dades(dir);
  const parts = M.some(s => s.us);
  const subset = parts ? M.filter(s => s.us === 'calibratge') : M;
  if (!subset.length) throw Error('Aquesta exportació no té calibratge independent');
  if (!parts) console.error('Control històric. Pot haver-hi coincidències amb la xarxa entrenada.');
  const grups = new Map(), ids = new Map();
  for (const [j, s] of subset.entries()) {
    const g = clau(s), h = empremta(croma(X, s));
    const a = grups.get(g), b = ids.get(h);
    if (a != null && b != null && a !== b) throw Error('Agrupa les coincidències amb particions.py');
    s.grup = a ?? b ?? j;
    grups.set(g, s.grup);
    ids.set(h, s.grup);
  }
  return { T, X, M: subset };
}

function verifica(man) {
  assert.equal(man.rondes.length, 5);
  const ids = man.files.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(man.historica.ajust, ids.filter((_, j) => !(j % 2)));
  assert.deepEqual(man.historica.prova, ids.filter((_, j) => j % 2));
  for (const key of [clau, s => s.chordino, s => s.croma]) {
    const seen = new Map();
    for (const s of man.files) {
      assert(Number.isInteger(s.bloc) && s.bloc >= 0 && s.bloc < 5);
      const k = key(s);
      assert(k);
      if (seen.has(k)) assert.equal(seen.get(k), s.grup, 'Grup dividit');
      seen.set(k, s.grup);
    }
  }
  const reps = new Map(man.files.filter(s => s.id === s.grup).map(s => [s.id, s.bloc]));
  for (const s of man.files) assert.equal(reps.get(s.grup), s.bloc, 'Solapament entre blocs');
  for (const [k, r] of man.rondes.entries()) {
    const cal = (k + 1) % 5;
    const select = fn => man.files.filter(fn).map(s => s.id);
    assert.deepEqual(r.prova, select(s => s.bloc === k));
    assert.deepEqual(r.calibratge, select(s => s.id === s.grup && s.bloc === cal));
    assert.deepEqual(r.ajust, select(s => s.id === s.grup && s.bloc !== cal && s.bloc !== k));
    assert(r.ajust.length && r.calibratge.length && r.prova.length);
  }
}
function verificaExportacio(parts, index, M, X) {
  const cal = parts.calibratge;
  assert.deepEqual(M.map(s => s.id), cal.concat(parts.prova));
  let off = 0;
  for (const [i, s] of M.entries()) {
    const row = index.get(s.id);
    assert.equal(s.us, i < cal.length ? 'calibratge' : 'prova');
    assert.equal(clau(s), clau(row));
    assert.equal(s.off, off);
    assert.equal(s.baix.length, s.b.length);
    assert.equal(empremta(croma(X, s)), row.croma);
    off += s.b.length;
  }
  assert.equal(X.length, off * 24);
}

module.exports = { dades, dadesCalibratge, atzar, retall, croma, clau, empremta, verifica, verificaOrigen, verificaExportacio };
