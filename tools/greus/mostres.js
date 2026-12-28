'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const E = require('../entrenament/dades.js');
const D = require('../../js/motor/descodifica.js');
const G = require('./local.js');
function llegeix(base, out) {
  const raw = fs.readFileSync(path.join(base, 'manifest.json')), man = JSON.parse(raw);
  E.verifica(man);
  const index = new Map(man.files.map(s => [s.id, s])), songs = new Map();
  for (const [k, parts] of man.rondes.entries()) {
    const { M, X } = E.dades(path.join(base, 'ronda-' + k), parts);
    E.verificaExportacio(parts, index, M, X);
    for (const s of M) if (s.us === 'prova') songs.set(s.id, { s, X: E.croma(X, s) });
  }
  for (const [k, parts] of man.rondes.entries()) {
    const blocs = Array.from(new Set(parts.ajust.map(i => index.get(i).bloc))).sort();
    assert.equal(blocs.length, 3);
    const ids = [], dest = path.join(out, 'oof-' + k);
    const fd = fs.openSync(dest + '.f64', 'wx');
    let n = 0;
    try {
      for (const target of blocs) {
        const pair = blocs.filter(b => b !== target);
        const net = JSON.parse(fs.readFileSync(path.join(out, 'parell-' + pair.join('-') + '.json')));
        assert.equal(net.manifest, E.empremta(raw));
        assert.deepEqual(net.ajust, parts.ajust.filter(i => index.get(i).bloc !== target));
        const hold = parts.ajust.filter(i => index.get(i).bloc === target);
        for (const i of hold) {
          const { s, X } = songs.get(i), L = s.b.length;
          const A0 = D.provaAcords(X, L, net.xarxa, true), A1 = D.provaAcords(X, L, net.xarxa, false);
          const f = G.trets(X, A0, A1, D.fiabilitatGreus(X, L, net));
          const row = new Float64Array((49 + G.noms.length) * L);
          let p = 0;
          for (let t = 0; t < L; t++) {
            const y = s.b[t][5];
            if (y < 0 || y >= 24) continue;
            row[p++] = y;
            row.set(f[t], p); p += G.noms.length;
            for (const a of [A0, A1]) { row.set(a.subarray(t * 24, t * 24 + 24), p); p += 24; }
            n++;
          }
          fs.writeFileSync(fd, row.subarray(0, p));
          ids.push(i);
        }
      }
    } finally { fs.closeSync(fd); }
    assert.deepEqual(ids.sort(), [...parts.ajust].sort());
    fs.writeFileSync(dest + '.json', JSON.stringify({ noms: G.noms, n, ids, manifest: E.empremta(raw),
      sha: E.empremta(fs.readFileSync(dest + '.f64')) }), { flag: 'wx' });
    console.log(k, ids.length, n);
  }
}
if (require.main === module) {
  const out = fs.realpathSync(process.argv[3]), root = path.resolve(__dirname, '../..');
  if (out === root || out.startsWith(root + path.sep)) throw Error('Cal un directori fora del web');
  llegeix(process.argv[2], out);
}
