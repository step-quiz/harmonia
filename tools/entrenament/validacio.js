'use strict';
// node tools/entrenament/validacio.js OUT [resultats.json]
// Fit calibration parameters on a disjoint block. No updates to shipped model files.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const D = require('../../js/motor/descodifica.js');
const C = require('./centre.js'), U = require('./dubtes.js');
const { dades, retall, croma, clau, empremta, verifica, verificaExportacio } = require('./dades.js');
const { baixos, mesura } = require('../mesura.js');

function* fragments({ M, T, X }, us, index, historic, decoder = D) {
  for (const s of M) {
    if (s.us !== us) continue;
    const ref = C.referencia(s.b);
    for (const seg of [30, 60]) {
      const { i0, i1, L } = retall(s, seg), b = s.b.slice(i0, i1);
      const fila = { id: s.id, grup: index.get(s.id).grup, seg, i0, i1 };
      if (L < 6 || !b.some(x => x[5] >= 0 && x[5] < 24)) {
        yield { fila: { ...fila, exclos: L < 6 ? 'curt' : 'sense tríades' } };
        continue;
      }
      const Y = croma(X, s, i0, i1);
      const z = decoder.descodifica(Y, L, T, { confiança: !historic });
      const mostra = { fila, b, z, Y, ref, baix: s.baix.slice(i0, i1) };
      if (!historic) {
        mostra.q = C.mostra(z, b, ref);
        // Check the decision rule against the decoder before replacing its probabilities.
        assert.deepEqual(C.alternatives({ ...mostra.q, p: z.pCentre }), z.dubteCentre);
        mostra.trossos = U.mostres(Y, z, b, fila.grup);
      }
      yield mostra;
    }
  }
}

function calibra(data, index, decoder = D) {
  const centres = [], errors = [];
  for (const { fila, q, trossos } of fragments(data, 'calibratge', index, false, decoder)) {
    if (fila.exclos || fila.i1 - fila.i0 < 16) continue;
    if (q.y !== null) centres.push(q);
    if (fila.seg === 60) errors.push(...trossos);
  }
  assert(centres.length && errors.length, 'Calibratge buit');
  const centre = C.ajusta(centres), dubte = U.ajusta(errors);
  assert([...centre, ...dubte].every(Number.isFinite));
  return { centre, dubte, fragments: centres.length, trossos: errors.length };
}

function pregunta(q, w) {
  if (q.y === null) return null;
  const p = C.prob(q, w), opcions = C.alternatives({ ...q, p });
  const inicial = q.e === q.y;
  return { mena: q.mena, inicial, pregunta: opcions.length > 0,
    sostre: inicial || opcions.includes(q.y), observat: null };
}
function dubtes(trossos, w) {
  let errors = 0, marcats = 0, trobats = 0;
  for (const f of trossos) {
    errors += f[1];
    if (U.prob(f, w) > .4) { marcats++; trobats += f[1]; }
  }
  return { n: trossos.length, errors, marcats, trobats };
}

function puntua({ z, Y, b, ref, baix }, T) {
  // Use the rounded durations of the historical control, not differences of rounded timestamps.
  const temps = [0];
  for (const y of b) temps.push(temps[temps.length - 1] + y[1]);
  const real = { temps, baix, acord: b.map(y => y[5]), tonica: b.map(y => y[4]),
    centre: b.map(y => ref[y[4]]?.y ?? null) };
  const r = { temps, acord: z.acord, centre: z.centre, baix: baixos(Y, z, T) };
  const { valors, segons } = mesura(r, real);
  return { valors, segons };
}

function ronda(dir, parts, index, historic) {
  const data = dades(dir, parts);
  verificaExportacio(parts, index, data.M, data.X);
  const pes = historic ? null : calibra(data, index);
  const fit = new Set(parts.ajust.map(id => clau(index.get(id))));
  const files = [];
  for (const m of fragments(data, 'prova', index, historic)) {
    const row = m.fila;
    if (historic) row.coincideix = fit.has(clau(index.get(row.id)));
    if (!row.exclos) {
      Object.assign(row, puntua(m, data.T));
      if (!historic) {
        row.centre = pregunta(m.q, pes.centre);
        row.dubtes = dubtes(m.trossos, pes.dubte);
      }
    }
    files.push(row);
  }
  console.log(path.basename(dir), files.length, 'retalls, exclosos', files.filter(x => x.exclos).length);
  return { pes, files, taules: empremta(fs.readFileSync(path.join(dir, 'taules.json'))) };
}

function executa(folder, nom = 'resultats.json') {
  const dir = fs.realpathSync(folder), root = path.resolve(__dirname, '../..');
  if (dir === root || dir.startsWith(root + path.sep) || !/^[\w-]+\.json$/.test(nom)) {
    throw Error('Desa els resultats fora del web');
  }
  const desti = path.join(dir, nom);
  if (fs.existsSync(desti)) throw Error('Aquest resultat ja existeix. Tria un nom nou.');
  const raw = fs.readFileSync(path.join(dir, 'manifest.json')), man = JSON.parse(raw);
  verifica(man);
  const index = new Map(man.files.map(s => [s.id, s]));
  const historica = ronda(path.join(dir, 'historica'), man.historica, index, true);
  const rondes = man.rondes.map((parts, k) => ronda(path.join(dir, 'ronda-' + k), parts, index, false));
  const decoder = empremta(fs.readFileSync(require.resolve('../../js/motor/descodifica.js')));
  const result = { manifest: empremta(raw), decoder, historica, rondes };
  fs.writeFileSync(desti, JSON.stringify(result) + '\n', { flag: 'wx' });
  return result;
}
module.exports = { pregunta, dubtes, executa, fragments, calibra, puntua };
if (require.main === module) executa(process.argv[2], process.argv[3]);
