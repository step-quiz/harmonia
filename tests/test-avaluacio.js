'use strict';
const assert = require('node:assert/strict');
const { mesura, baixos } = require('../tools/mesura.js');
const { evidencia, diagnosi, perCanço } = require('../tools/avalua-corpus.js');
const { verifica, verificaOrigen, empremta, retall } = require('../tools/entrenament/dades.js');
const { diferencia, estima } = require('../tools/entrenament/informe.js');
const C = require('../tools/entrenament/centre.js'), U = require('../tools/entrenament/dubtes.js');
const { pregunta } = require('../tools/entrenament/validacio.js');
const D = require('../js/motor/descodifica.js');
const TA = { baix: Array.from({ length: 3 }, () => new Array(50).fill(0)) };
TA.baix[1][12 + 4] = 8;
TA.baix[2][12 + 7] = 8;

function peça(temps, acord, baix, centre = acord.map(() => 0)) { return { temps, acord, baix, centre }; }
const real = peça([0, 1, 4], [0, 7], [3, 0]);
const nou = peça([0, .5, 2, 4], [0, 0, 7], [0, 3, 0]);
const m = diagnosi(nou, real, true);
assert.equal(m.valors.triada, 75);
assert.equal(m.valors.ambBaix, 62.5);
assert.deepEqual(m.inv, { proposades: 1.5, bones: .5, reals: 1 });
assert.deepEqual(m.errors.map(e => [e.inici, e.fi]), [[0, .5], [1, 2]]);
assert.deepEqual(diagnosi(real, real, true).errors, []);
assert.equal(mesura(peça([.25, 2], [0], [3]), real).durada, 1.75);
assert.equal(mesura(peça([5, 6], [0], [3]), real).valors.centre, null);
assert.throws(() => mesura(peça([0, 0], [0], [0]), real), /Graella/);

const mode = mesura(peça([0, 2], [0], [3], [12]), peça([0, 2], [0], [3]));
assert.deepEqual(mode.valors, { triada: 100, tonica: 100, centre: 0, baseBaix: 100, ambBaix: 100, conjunt: 100, graus: 0 });
const N = mesura(nou, peça([0, 2, 4], [-1, 7], [0, 0]));
assert.equal(N.segons.triada, 2);
assert.equal(N.valors.triada, 100);
assert.equal(N.inv.proposades, 0);
assert.equal(mesura(nou, peça([0, 4], [25], [0])).valors.graus, null);
const senseMode = mesura(nou, { ...peça([0, 4], [7], [null], [null]), tonica: [0] });
assert.equal(senseMode.valors.tonica, 100);
assert.equal(senseMode.valors.centre, null);
assert.equal(senseMode.valors.ambBaix, null);
const parcial = mesura(nou, peça([0, 2, 4], [7, 7], [null, 3]));
assert.equal(parcial.valors.triada, 50);
assert.equal(parcial.valors.baseBaix, 100);
assert.equal(parcial.valors.ambBaix, 0);

// Same root on different sides of a bar line. The bass calculation must split there.
const X = new Float32Array(24 * 5);
for (let t = 0; t < 5; t++) X[t * 24 + 12 + (t < 3 ? 4 : 7)] = 1;
const b0 = D.proposaBaix(X, 0, 3, 0, TA.baix), b1 = D.proposaBaix(X, 3, 5, 0, TA.baix);
assert.deepEqual([b0, b1], [3, 5]);
assert.deepEqual(baixos(X, { acord: [0, 0, 0, 0, 0], compas: 4, fase: 1 }, TA), [b0, b0, b0, b1, b1]);
const revisio = { centre: 'confirmat', compassos: 'canviat', dubtes: 2, revisats: 2 };
assert(evidencia({ revisio }).revisada);
assert(!evidencia({ revisio: { ...revisio, centre: 'acceptat' } }).revisada);
assert(!evidencia({ revisio: { ...revisio, revisats: 1 } }).revisada);
assert(!evidencia({}).revisada);
assert(!evidencia({ revisio, contrast: { primeraResposta: null } }).revisada);
const captures = [0, 0, 100].map((triada, i) => ({
  id: i, artista: 'A', titol: i === 2 ? 'Y' : 'X', actual: { valors: { triada } }
}));
assert.equal(perCanço(captures).valors.triada, 50);

// Only the rival phase starts on vi. Exact gap of 10 must NOT trigger it.
const z = { acord: Array(32).fill(0), compas: 4, fase: 0, punts: 100, hipotesis: [[4, 2, 90.01]] };
z.acord[2] = z.acord[18] = 21;
assert.deepEqual(C.regla(z, 0), [21]);
z.hipotesis[0][2] = 90;
assert.deepEqual(C.regla(z, 0), []);
z.compas = 3; z.hipotesis[0][2] = 99;
assert.deepEqual(C.regla(z, 0), []);
const q = { e: 0, y: 21, a: [21], F: Array.from({ length: 24 }, (_, k) => [k === 21 ? 9 : 0]) };
assert.deepEqual(C.alternatives({ ...q, p: C.prob(q, [1]) }), [21]);
assert.deepEqual(pregunta(q, [1]), { mena: undefined, inicial: false, pregunta: true, sostre: true, observat: null });
assert.equal(pregunta({ ...q, y: null }, [1]), null);
assert.equal(U.prob([4, 1, 3, 1], [1, -3]), .5);
assert.equal(C.referencia([[0, 1, 0, 4, 0, 7]])[0], null);

// Five roles rotated across five blocks. Duplicate ID 5 belongs to group 0.
const files = Array.from({ length: 6 }, (_, j) => {
  const b = j % 5;
  return { id: String(j), titol: 'T' + b, artista: 'A', croma: 'X' + b,
    chordino: 'C' + b, grup: String(b), bloc: b };
});
const rondes = Array.from({ length: 5 }, (_, i) => ({
  prova: i ? [String(i)] : ['0', '5'], calibratge: [String((i + 1) % 5)],
  ajust: files.slice(0, 5).filter(x => x.bloc !== i && x.bloc !== (i + 1) % 5).map(x => x.id)
}));
const man = { files, rondes, historica: { ajust: ['0', '2', '4'], prova: ['1', '3', '5'] } };
verifica(man);
const origen = { ajust: rondes[0].ajust, taules: empremta('A'), cancons: empremta('B') };
verificaOrigen(origen, rondes[0], 'A', 'B');
assert.throws(() => verificaOrigen(origen, rondes[1], 'A', 'B'));
assert.throws(() => verificaOrigen(origen, rondes[0], 'C', 'B'), /Taules/);
assert.throws(() => verificaOrigen(origen, rondes[0], 'A', 'C'), /Referències/);
for (const canvi of [m => m.files[5].bloc++, m => m.files[1].chordino = 'C0', m => m.files[1].titol = 'T0',
    m => m.rondes[1].ajust.push('1'), m => m.rondes[1].calibratge.push('1')]) {
  const mal = JSON.parse(JSON.stringify(man));
  canvi(mal);
  assert.throws(() => verifica(mal));
}
const canço = { id: '0003', b: Array.from({ length: 240 }, (_, j) => [j]) };
assert.deepEqual(retall(canço, 30), { i0: 41, i1: 71, L: 30 });
const ref = captures.map((x, i) => ({ id: i, grup: x.titol, seg: 30, i0: 0, i1: 30, valors: x.actual.valors }));
const alt = ref.map(x => ({ ...x, valors: { triada: 50 } }));
const dif = diferencia(ref, alt, ['triada']);
assert.equal(dif.xifres.triada.n, 2);
assert.equal(dif.xifres.triada.mitjana, 0);
assert.deepEqual(estima([0, 0, null]).ic95, [0, 0]);
assert.throws(() => diferencia(ref, [{ ...alt[0], i0: 1 }, ...alt.slice(1)], ['triada']));
assert.throws(() => diferencia(ref, alt.slice(1), ['triada']));
console.log('Avaluació correcta · temps, baixos, mode, referències, fase rival, particions i comparació aparellada');
