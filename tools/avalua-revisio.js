// Regressió de cobertura de la cua. node tools/avalua-revisio.js
// Recalcula la proposta de cada captura amb detall. No llegeix les respostes musicals.
'use strict';
const fs = require('node:fs'),
  assert = require('node:assert/strict');
const path = require('node:path'),
  corpus = path.join(__dirname, '../corpus');
const A = require('../js/motor/analisi'),
  J = require('../js/motor/json'),
  H = (global.window = { HARMONIA: { graus: require('../js/motor/graus') } });
for (const m of ['ajustos', 'graella', 'taller', 'estructura', 'forma', 'revisio', 'editor']) require('../js/' + m);
const { editor: E, estructura: S, taller: T, revisio: R } = H.HARMONIA;
const rows = new Map(),
  beats = (trams) => new Set(trams.flatMap((t) => Array.from({ length: t.b1 - t.b0 }, (_, i) => t.b0 + i)));
let count = 0,
  total = 0,
  totalQ = 0,
  probes = 0,
  pairs = 0,
  touched = 0,
  joint = 0;
for (const f of fs
  .readdirSync(corpus)
  .filter((n) => n.endsWith('.json'))
  .sort()) {
  const batch = JSON.parse(fs.readFileSync(path.join(corpus, f)));
  if (batch.format === J.FORMAT)
    for (const row of batch.cançons)
      if (!rows.has(row.id) || rows.get(row.id).date < batch.copiat) rows.set(row.id, { row, date: batch.copiat });
}
for (const { row } of rows.values())
  if (row.detall) {
    const r = A.analitza(A.desdetalla(row.detall)),
      p = E.proposta(r),
      v = E.revisioNova();
    const loop = S.bucle(p),
      hide = S.ambParts(p) ? (i) => S.repetida(p, i) : loop ? (i) => i >= loop.fi : null;
    const before = beats(T.dubtes(p, r).flat());
    const older = T.dubtes(p, r, hide).map((g) => ({ t: g[0], places: beats(g.flatMap((t) => S.llocs(p, t.b0, t.b1))) }));
    R.inicia(p, r, v);
    assert.deepEqual(p.pendents, before);
    const original = R.trams(p);
    assert.deepEqual(beats(original), before);
    total += before.size;
    totalQ += original.length;
    count++;
    // Una acceptació aïllada per cadascun dels grups de la versió de partida.
    for (const g of older) {
      const q = E.proposta(r),
        u = E.revisioNova();
      R.inicia(q, r, u);
      R.anota(q, u, q, 'guiada', [...beats([g.t])], []);
      assert.deepEqual(beats(R.trams(q)), before.difference(beats([g.t])));
      probes++;
    }
    // Mateixos trams focals, en els dos ordres. Cada temps compta una vegada.
    for (let i = 0; i < older.length; i++)
      for (let j = i + 1; j < older.length; j++) {
        const a = older[i],
          b = older[j];
        if (!a.places.intersection(b.places).size) continue;
        pairs++;
        for (const order of [
          [a, b],
          [b, a]
        ]) {
          const q = E.proposta(r),
            u = E.revisioNova();
          R.inicia(q, r, u);
          for (const g of order) R.anota(q, u, q, 'guiada', [...beats([g.t]).intersection(q.pendents)], []);
          assert.deepEqual(beats(R.trams(q)), before.difference(beats([a.t, b.t])));
        }
      }
    // Recórrer tota la cua. «all» suposa consentiment explícit per a cada
    // destí elegible i no diu res sobre l'encert musical de la tria.
    for (const policy of ['local', 'all']) {
      const q = E.proposta(r),
        u = E.revisioNova();
      R.inicia(q, r, u);
      let actions = 0,
        expected = new Set(before);
      while (expected.size) {
        const l = R.trams(q),
          t = l[0];
        assert.ok(t);
        assert.deepEqual(beats(l), expected);
        const locals = [...beats([t])],
          ed = S.edicio(q, t.c),
          targets = policy === 'local' ? [] : ed.aplica(ed.altres).flatMap((x) => locals.map((i) => x.b0 + i - t.c.b0));
        R.anota(q, u, q, 'guiada', locals.concat(targets), targets);
        actions++;
        if (policy === 'local') touched += locals.length;
        expected = expected.difference(new Set(locals.concat(targets)));
        assert.deepEqual(q.pendents, expected);
      }
      assert.equal(q.pendents.size, 0);
      assert.deepEqual(q.seguretat, r.seguretat);
      if (policy === 'all') joint += actions;
      if (row.id === 'pro-abril') console.log(row.id, policy, { actions, coverage: before.size });
    }
  }
assert.equal(touched, total);
console.log({
  captures: count,
  pulsacions: total,
  locals: totalQ,
  conjuntes: joint,
  comprovades: touched,
  assajos: probes,
  solapaments: pairs
});
