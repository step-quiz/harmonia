// Isolated editing tests. Generated bars only. Run with node tests/test-edicio.js.
'use strict';
const assert = require('node:assert/strict');
global.window = { HARMONIA: { graus: require('../js/motor/graus.js') } };
for (const name of ['ajustos', 'graella', 'estructura']) require('../js/' + name);
const { estructura: S, graella: G } = window.HARMONIA;
function song(meter = 4) {
  const size = 4 * meter, all = fn => Array.from({ length: size }, (_, i) => fn(i));
  // Three passes of A with an interlude B. Last A is two semitones higher.
  const key = i => i >= 3 * meter ? 2 : 0;
  return {
    compas: meter, fase: 0, centre: all(key),
    acord: all(i => S.puja(i % meter < 2 ? 0 : 7, key(i))),
    matis: all(() => ''), baix: all(() => 0), seguretat: all(i => (30 + i) / 100),
    parts: { noms: ['A', 'B'], trossos: [0, 1, 0, 0].map((l, i) => [meter*i, meter*(i+1), l, key(i*meter)]), clares: [] }
  };
}
const edit = (p, bar = 1) => S.edicio(p, G.compassos(p).find(c => c.num === bar));
const before = p => JSON.parse(JSON.stringify(p));
const beats = (p, b) => [p.acord[b], p.matis[b], p.baix[b], p.seguretat[b]];
function unchanged(p, old, touched) {
  for (let b = 0; b < p.acord.length; b++) if (!touched.includes(b)) assert.deepEqual(beats(p, b), beats(old, b), 'Unexpected change at ' + b);
}
for (const scope of [undefined, false, true]) {
  const p = song(), old = before(p), e = edit(p);
  assert.deepEqual(e.altres, [3, 4]);
  // Even a legacy source marked with 1 must never replace a destination's confidence.
  p.matis[2] = p.matis[3] = '7'; p.seguretat[2] = p.seguretat[3] = 1;
  e.aplica(scope);
  const touched = scope ? [2,3,10,11,14,15] : [2,3];
  unchanged(p, old, touched);
  for (const i of touched) assert.deepEqual(beats(p,i), [i >= 12 ? 9 : 7, '7', 0, i < 4 ? 1 : old.seguretat[i]]);
  if (!scope) {
    assert.deepEqual(p.parts.clares, [[2,4,1]]);
    assert.ok(S.notes(p, G.compassos(p), S.lletres(p)[0]).some(n => n.includes('compàs 1')));
    assert.ok(!S.llocs(p, 10, 12).some(t => t.b0 === 2));
  }
}
// Non-adjacent edits, transposition down, inversions and a previously different confidence.
for (const meter of [3,4]) {
  const p = song(meter), old = before(p), e = edit(p, 4), b = 3 * meter;
  assert.deepEqual(e.altres, [1,3]);
  p.acord[b] = 23; p.baix[b] = 3; p.matis[b+2] = 'sus4';
  p.seguretat[b] = p.seguretat[b+2] = 1;
  e.aplica(true);
  for (const i of [0, 2 * meter]) {
    assert.deepEqual(beats(p,i), [21,'',3,old.seguretat[i]]);
    assert.deepEqual(beats(p,i+2), [7,'sus4',0,old.seguretat[i+2]]);
  }
  unchanged(p, old, [0,2,2*meter,2*meter+2,b,b+2]);
}
// A subset is one edit. Selecting the transposed pass never selects the other one.
{
  const p = song(), old = before(p), e = edit(p);
  p.acord[3] = 4;
  assert.deepEqual(e.aplica([4, 99]).map(x => x.num), [4]);
  assert.equal(p.acord[15], 6);
  assert.deepEqual(p.seguretat, old.seguretat);
  unchanged(p, old, [3, 15]);
}
// Every beat of the proposed destination must match before the edit starts.
for (const mismatch of ['acord', 'matis', 'baix', 'centre', 'review']) {
  const p = song();
  if (mismatch === 'review') S.marca(p,8,9);
  else p[mismatch][8] = mismatch === 'matis' ? 'maj7' : 5;
  const old = before(p), e = edit(p);
  assert.deepEqual(e.altres, [4], mismatch);
  p.acord[3] = -1; e.aplica(true);
  assert.equal(p.acord[15], -1);
  unchanged(p, old, [3,15]);
}
// A classification match or a matching chord can still be off by two beats.
{
  const p = song(); p.fase = 2; p.acord.fill(0); p.centre.fill(0);
  p.parts.trossos = [[0,6,0,0],[6,10,0,0],[10,14,1,0],[14,16,0,0]];
  assert.deepEqual(edit(p,1).altres, []); // x=0 spans the pickup and the next downbeat
  assert.deepEqual(S.edicio(p,G.compassos(p)[0]).altres, []);
  assert.deepEqual(S.edicio(p,G.compassos(p).at(-1)).altres, []);
}
// A local preview breaks the periodicity. The opt-in targets must remain stable.
{
  const p = song(); p.parts = null; p.centre.fill(0); p.acord.splice(12,4,0,0,7,7);
  const old = before(p), e = edit(p,2);
  assert.deepEqual(e.altres, [1,3,4]); p.baix[6] = 5; assert.equal(S.bucle(p), null);
  e.aplica(true); assert.ok(S.bucle(p));
  unchanged(p,old,[2,6,10,14]);
}
{
  const p = song(), old = before(p), e = edit(p);
  p.seguretat[2] = 1; p.centre.fill(1);
  e.aplica(true);
  unchanged(p,old,[2]); assert.deepEqual(p.parts.clares,[]);
}
console.log('Edició manual · abast local, repeticions, variants, transposició, anacrusi i bucles');
