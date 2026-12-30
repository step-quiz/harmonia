// Study view. Generated categorical inputs only. node tests/test-forma.js
'use strict';
const assert = require('node:assert/strict');
global.window = { HARMONIA: { graus: require('../js/motor/graus.js') } };
for (const name of ['ajustos', 'graella', 'estructura', 'forma']) require('../js/' + name);
const { forma: F, estructura: S, graella: G } = window.HARMONIA;
function song({ meter = 4, bars = 8, tail = 2, lead = 0, last = true, other = false } = {}) {
  const size = bars * meter;
  const pattern = Array.from({ length: size }, (_, i) => (Math.floor(i / meter) * 5 + 2) % 12);
  const extra = Array.from({ length: tail * meter }, (_, i) => 12 + i % 4);
  const sections = [Array(lead).fill(17).concat(pattern), pattern.concat(extra), pattern];
  if (other) sections.push(pattern.concat(extra), pattern);
  if (last) sections.push(pattern.slice(0, Math.floor(bars / 2) * meter + 1));
  const all = sections.flat(), trossos = [];
  let i = 0;
  for (const s of sections) { trossos.push([i, i + s.length, 0, 0]); i += s.length; }
  return {
    acord: all, compas: meter, fase: (meter - lead % meter) % meter,
    matis: all.map(() => ''), baix: all.map(() => 0), centre: all.map(() => 0),
    parts: { trossos, noms: ['A'], clares: [] }
  };
}
const labels = f => f.blocs.map(x => x.nom).join('');
for (const meter of [3, 4]) for (const bars of [4, 6, 8, 12]) for (const tail of [1, 2]) {
  for (const lead of [0, meter - 1, meter, meter + 1]) {
    const p = song({ meter, bars, tail, lead }), original = structuredClone(p);
    const f = F.estudi(p, original, {}), n = bars * meter;
    assert.equal(labels(f), 'ABAC');
    assert.equal(f.inici, lead);
    assert.equal(f.llarg, bars);
    const [, b, , last] = f.blocs;
    assert.deepEqual([b.b0,b.tall,b.b1], [lead + n, lead + 2*n, lead + 2*n + tail*meter]);
    assert.deepEqual(F.variants(p,b), []);
    assert.deepEqual([last.n,last.resta], [bars / 2,1]);
    const map = F.seguit(f);
    assert.equal(map.map(x => x.nom).join(''), 'ABAC');
    assert.equal(map[0].b0, 0);
    for (let i=1; i<map.length; i++) assert.equal(map[i].b0, map[i-1].b1);
    assert.equal(map.at(-1).b1, p.acord.length);
    assert.deepEqual(p, original);
  }
}
// A margin of one bar is required before ignoring a lead-in. Long, ambiguous,
// silent and discontinuous sequences should use the existing editor.
for (const issue of ['loop', 'unrelated', 'silence', 'pickup', 'gap', 'shift', 'label', 'noExtra', 'tooLong', 'noReference', 'partial']) {
  const p = song({ lead: issue === 'pickup' ? 4 : 0 });
  const [a,b,c,d] = p.parts.trossos;
  if (issue === 'loop') p.acord.copyWithin(64,0,8);
  if (issue === 'unrelated') p.acord.fill(21,b[0],b[0]+10);
  if (issue === 'silence') p.acord.fill(-1,64,72);
  if (issue === 'pickup') p.acord.fill(3,0,p.acord.length).fill(17,b[1]-8,b[1]);
  if (issue === 'gap') c[0] += 4;
  if (issue === 'shift') a[3] = 2;
  if (issue === 'label') d[2] = 2;
  if (issue === 'noExtra') { b[1] -= 8; c[0] -= 8; }
  if (issue === 'tooLong') { a[1] += 12; b[0] += 12; }
  if (issue === 'noReference') { c[1] = d[1]; p.parts.trossos.pop(); }
  if (issue === 'partial') { a[1] -= 1; b[0] -= 1; }
  assert.equal(F.proposta(p), null, issue);
}
assert.equal(F.proposta({ parts: null }), null);
assert.equal(labels(F.proposta(song({ last:false }))), 'ABA');
assert.equal(labels(F.proposta(song({ other:true }))), 'ABABAC');
{
  const p = song({ other:true });
  const t = p.parts.trossos[3];
  p.acord.fill(21,t[1]-8,t[1]);
  assert.equal(labels(F.proposta(p)), 'ABACAD');
}
// Proposals and annotations are independent. Compare the actual bars of
// each occurrence, including manual differences in colour and bass.
{
  const r = song({ lead: 6 }), p = structuredClone(r);
  const [a,b,c] = r.parts.trossos;
  r.acord[7] = p.acord[7] = 21;
  const f = F.estudi(p,r), x = f.blocs[1];
  assert.equal(x.com, c[0]);
  const bars = G.compassos(p);
  assert.deepEqual([f.blocs[0].b0,b[0],x.tall,c[0]].map(t => bars.find(k=>k.b0===t).num), [2,10,18,20]);
  p.matis[b[0]+2] = '7'; p.baix[b[0]+5] = 3; p.centre[b[0]+9] = 1;
  p.acord[b[0]+24] = 20;
  const old = structuredClone(p);
  assert.deepEqual(F.variants(p,x), [b[0],b[0]+4,b[0]+8,b[0]+24]);
  assert.deepEqual(F.estudi(p,r),f);
  assert.equal(F.estudi(p,null),null);
  assert.equal(F.estudi(p,r,{parts:true}),null);
  assert.deepEqual(p,old);
  const edit = S.edicio(p,bars.find(k=>k.b0===x.tall));
  assert.deepEqual(edit.altres,[]);
  p.acord[x.tall] = 14; edit.aplica(true);
  assert.equal(p.acord.filter((v,i)=>v!==old.acord[i]).length,1);
  assert.equal(F.estudi({...p, fase:0},r),null);
  p.parts.trossos[0][1] = a[1]-4;
  assert.equal(F.estudi(p,r),null);
}
// A new study view must remain optional for songs saved before modifiers.
{
  const p = song(), r = structuredClone(p);
  delete r.matis; delete r.baix;
  assert.equal(labels(F.estudi(p,r)), 'ABAC');
}
console.log('Mapa d’estudi · patrons, finals, anacrusi, fragments, variants i edició sense propagació');
