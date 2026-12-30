// Proves del registre de pendents. Cap àudio. node tests/test-revisio.js
'use strict';
const assert = require('node:assert/strict');
const A = require('../js/motor/analisi');
const J = require('../js/motor/json');
global.window = { HARMONIA: { graus: require('../js/motor/graus') } };
for (const name of ['ajustos', 'graella', 'taller', 'estructura', 'forma', 'revisio', 'editor']) require('../js/' + name);
const { editor: E, graella: G, taller: T, estructura: S, revisio: R } = window.HARMONIA;
const row = require('../corpus/2026-12-29.json').cançons.find((x) => x.id === 'pro-abril');
const r = A.analitza(A.desdetalla(row.detall)),
  engine = structuredClone(r);
const bar = (p, n) => G.compassos(p).find((c) => c.num === n);
const copy = (p) => JSON.parse(JSON.stringify(p));
const beats = (L) => L.flatMap((t) => Array.from({ length: t.b1 - t.b0 }, (_, i) => t.b0 + i));
function start(p = E.proposta(r), v = E.revisioNova()) {
  R.inicia(p, r, v);
  return { p, v };
}
function check(p, v, expected) {
  assert.deepEqual(new Set(beats(R.trams(p))), expected);
  assert.equal(beats(R.trams(p)).length, expected.size);
  assert.deepEqual(p.pendents, expected);
  assert.equal(v.pendents, expected.size);
  assert.deepEqual(new Set(beats(T.dubtes(p, r, () => true).flat())), expected);
}
const pending = start().p.pendents;
assert.equal(pending.size, 35);
assert.equal(bar(r, 11).b1 - 1, 42);
assert.equal(bar(r, 43).b1 - 1, 170);
assert.equal(bar(r, 47).b1 - 1, 186);
assert.ok(!pending.has(89) && !pending.has(90)); // 23 és context d'escolta
for (const order of [
  [42, 186],
  [186, 42]
]) {
  const { p, v } = start(),
    expected = new Set(pending);
  for (const b of order) {
    const before = copy(p);
    R.anota(p, v, before, 'guiada', [b], []);
    expected.delete(b);
    check(p, v, expected);
    assert.deepEqual(copy(p), before); // ni una sola confiança canviada
  }
  assert.equal(v.revisats, 2);
  assert.equal(v.resolts, 2);
  assert.equal(v.aplicats, 0);
  assert.ok(p.pendents.has(185) && p.pendents.has(170));
  assert.deepEqual(
    R.trams(p)
      .filter((t) => t.c.num === 47)
      .map((t) => [t.b0, t.b1]),
    [[185, 186]]
  );
  assert.ok(G.dubtos(p, { b0: 185, b1: 187 }) && !G.dubtos(p, { b0: 186, b1: 187 }));
  assert.ok(!S.edicio(p, bar(p, 43)).altres.includes(11));
}
for (const mode of ['local', 'aplica', 'confirma']) {
  const { p, v } = start(),
    old = copy(p),
    ed = S.edicio(p, bar(p, 11)),
    snapshot = { ...v };
  assert.deepEqual(ed.altres, [43]);
  p.acord[42] = (p.acord[42] + 1) % 12;
  p.matis[42] = '';
  const targets = ed.aplica(mode === 'local' ? [] : [43, 15, 19]).map((x) => x.b0 + 3);
  const closed = mode === 'confirma' ? [42, 170] : [42];
  R.anota(p, v, old, 'guiada', closed, targets);
  const expected = new Set([...pending].filter((b) => !closed.includes(b)));
  check(p, v, expected);
  assert.equal(v.revisats, 1);
  assert.equal(v.resolts, closed.length);
  assert.equal(v.aplicats, mode === 'local' ? 1 : 2);
  assert.deepEqual(p.seguretat, old.seguretat);
  for (let b = 0; b < p.acord.length; b++) {
    if (b === 42 || (b === 170 && mode !== 'local')) assert.equal(p.acord[b], p.acord[42]);
    else for (const k of ['acord', 'matis', 'baix', 'centre']) assert.equal(p[k][b], old[k][b]);
  }
  const reloaded = start(copy(p), copy(v));
  check(reloaded.p, reloaded.v, expected);
  const json = J.escriu({ resultat: r, peça: p, revisio: v, durada: r.durada });
  assert.deepEqual(copy(json.revisio.acords), copy(v.acords));
  assert.deepEqual(snapshot.acords.accions, []); // desfer no comparteix accions noves
  R.indexa(old, snapshot);
  check(old, snapshot, pending);
}
for (const k of ['matis', 'baix', 'centre']) {
  const { p, v } = start(),
    old = copy(p);
  p[k][42] = k === 'matis' ? 'sus4' : 3;
  R.anota(p, v, old, 'manual', [], []);
  check(p, v, pending);
  assert.equal(v.revisats, 0);
  assert.equal(v.aplicats, 1);
  assert.deepEqual(v.acords.accions[0].canvis, { [k]: [42] });
}
{
  const { p, v } = start();
  R.anota(p, v, copy(p), 'guiada', [42], []);
  p.fase = (p.fase + 1) % p.compas;
  assert.ok(!start(copy(p), copy(v)).p.pendents.has(42));
  const q = E.proposta(r);
  R.realinea(p, q, r, v);
  assert.equal(q.pendents.has(42), false);
  assert.equal(v.revisats, 0); // cap gest humà nou
  const x = E.proposta(r);
  x.temps[43] -= 0.05;
  R.realinea(q, x, x, v);
  assert.ok(x.pendents.has(42) && x.pendents.has(43));
  assert.deepEqual(v.historial[0].registre.accions[0].confirmats, [42]);
}
{
  const p = E.proposta(r);
  p.seguretat[42] = 1;
  p.baix[42] = 3;
  const { v } = start(p, { revisats: 2, dubtes: 11, tocada: true });
  assert.deepEqual([p.baix[42], v.anterior.revisats, v.revisats], [3, 2, 0]);
  assert.ok(p.protegits.has(42) && p.pendents.has(42));
}
{
  const { p, v } = start();
  R.anota(p, v, copy(p), 'guiada', [42], []);
  const old = copy(p);
  p.acord[42] = (p.acord[42] + 1) % 12;
  R.anota(p, v, old, 'progressio', [], []);
  check(p, v, pending);
  assert.equal(v.resolts, 0);
}
assert.deepEqual(r, engine);
console.log('Abril · confirmacions locals i conjuntes, propagació, solapaments, persistència i canvis de graella');
