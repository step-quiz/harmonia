'use strict';
// Exercise the actual grouping and private option builder. Only local, pinned JS enters the VM.
// No DOM, audio, user-supplied scripts, writes or edits.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const { empremta } = require('../entrenament/dades');
const H = { graus: require('../../js/motor/graus') };
const context = vm.createContext({ window: { HARMONIA: H } });
for (const [file, hash] of [
  ['graella', 'e8f8c6a3d84f2f8b60e4cb26ad8656aed109febcf692ca88e85415eea3cb9a9e'],
  ['taller', 'a9270e894303a1f885018ec4ef3d8e9e37d2593e0b1b17480ccebef3f94506ac']
]) {
  const name = require.resolve('../../js/' + file), raw = fs.readFileSync(name);
  assert.equal(empremta(raw), hash, 'Revalida les preguntes contra la interfície actual');
  const src = raw.toString().replace('H.taller = {', 'H.taller = { opcions: opcions,');
  vm.runInContext(src, context, { filename: name });
}

function inicial(r) {
  const grups = H.taller.dubtes(r, r);
  return Array.from(grups, g => {
    const t = g[0];
    const trams = Array.from(g, u => ({ b0: u.b0, b1: u.b1, a: u.a, c: { ...u.c }, unit: !!u.c1 }));
    return { trams, opcions: Array.from(H.taller.opcions(r, r, t)), tipus: 'actual' };
  });
}
function sencers(r) {
  if (r.compas !== 4) return [];
  return Array.from(H.graella.compassos(r), c => ({ ...c })).filter(c => c.b1 - c.b0 === 4);
}
function uniforme(r, c) {
  const t = H.graella.trossos(r, c);
  return t.length === 1 && !H.graella.dubtos(r, t[0]);
}
module.exports = { inicial, sencers, uniforme, compassos: H.graella.compassos };
