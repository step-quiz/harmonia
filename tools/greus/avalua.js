'use strict';
// Paired experiment with independent refitting of centre and doubt calibrators.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const E = require('../entrenament/dades.js'), V = require('../entrenament/validacio.js');
const { resum } = require('../entrenament/informe.js');
const D = require('../../js/motor/descodifica.js');
const { laboratori, pins } = require('./motor.js');
const { maxim } = require('./local.js');
const read = f => JSON.parse(fs.readFileSync(f));
const write = (f, x) => fs.writeFileSync(f, JSON.stringify(x) + '\n', { flag: 'wx' });

function diagnostica(m, control, classe, Gt) {
  const stats = { n: 0, canvisPes: 0, deuPunts: 0, acustic: 0, viterbi: 0,
    centre: 0, pes: 0, global: 0, classes: {} };
  for (const [t, beat] of m.b.entries()) {
    const y = beat[5], dt = beat[1], key = classe[t];
    if (y < 0 || y >= 24) continue;
    const g = Gt ? Gt[t] : m.z.greus;
    const diff = Math.abs(g - control.greus);
    stats.n++; stats.canvisPes += +(diff > 1e-8); stats.deuPunts += +(diff >= .1);
    stats.global += control.greus; stats.pes += g;
    stats.acustic += +(maxim(control.prova, 24 * t, 24) !== maxim(m.z.prova, 24 * t, 24));
    stats.viterbi += +(control.acord[t] !== m.z.acord[t]);
    stats.centre += +(control.centre[t] !== m.z.centre[t]);
    if (key == null) continue;
    const a = stats.classes[key] ??= { segons: 0, abans: 0, ara: 0 };
    a.segons += dt;
    if (control.acord[t] === y) a.abans += dt;
    if (m.z.acord[t] === y) a.ara += dt;
  }
  return stats;
}
function avalua(base, out, ref, nom, k) {
  const raw = fs.readFileSync(path.join(base, 'manifest.json')), man = JSON.parse(raw);
  E.verifica(man);
  assert.equal(ref.manifest, E.empremta(raw));
  assert.equal(ref.decoder, pins.descodifica);
  const index = new Map(man.files.map(s => [s.id, s])), parts = man.rondes[k];
  const folder = path.join(base, 'ronda-' + k), data = E.dades(folder, parts);
  E.verificaExportacio(parts, index, data.M, data.X);
  const ant = ref.rondes[k], T = data.T;
  assert.equal(ant.taules, E.empremta(fs.readFileSync(path.join(folder, 'taules.json'))));
  const file = path.join(out, nom + '-' + k + '.json'), model = read(file);
  assert.equal(model.manifest, ref.manifest);
  assert.deepEqual(model.ids, [...parts.ajust].sort());
  const baix = read(path.join(out, 'baix.json'));
  let Gt = null, decoder;
  if (nom === 'local') decoder = laboratori(model, trace => { Gt = trace.Gt; }).D;
  else {
    assert.equal(nom, 'aux');
    data.T = { ...T, xarxa: model.xarxa };
    decoder = D;
  }
  const pes = V.calibra(data, index, decoder), files = [];
  let ms0 = 0, ms1 = 0;
  const start = performance.now();
  for (const m of V.fragments(data, 'prova', index, false, decoder)) {
    const row = m.fila, old = ant.files[files.length];
    assert.equal(old.id, row.id);
    assert.equal(old.seg, row.seg);
    if (!row.exclos) {
      // Additional direct decoder timings use the same options and no calibration work.
      const opts = { confiança: false }, L = m.b.length;
      const t0 = performance.now();
      const ctrl = D.descodifica(m.Y, L, T, opts);
      const t1 = performance.now();
      const replay = decoder.descodifica(m.Y, L, data.T, opts);
      const t2 = performance.now();
      ms0 += t1 - t0; ms1 += t2 - t1;
      assert.deepEqual(replay.acord, m.z.acord);
      const check = V.puntua({ ...m, z: ctrl }, T);
      for (const [key, x] of Object.entries(check.valors)) {
        const y = old.valors[key];
        assert(x === y || (x != null && y != null && Math.abs(x - y) < 1e-10));
      }
      if (nom === 'local') assert.equal(ctrl.greus, m.z.greus);
      const labels = baix[row.id].slice(row.i0, row.i1);
      assert.equal(labels.length, L);
      assert(labels.every(b => [0, 3, 5, 'altre', null].includes(b)));
      row.diagnostic = diagnostica(m, ctrl, labels, Gt);
      Object.assign(row, V.puntua(m, data.T));
      row.centre = V.pregunta(m.q, pes.centre);
      row.dubtes = V.dubtes(m.trossos, pes.dubte);
    }
    files.push(row);
  }
  console.log(nom, k, files.length, Math.round(performance.now() - start), 'ms');
  return { pes, files, model: E.empremta(fs.readFileSync(file)), base: ant.taules, ms0, ms1 };
}

function executa(base, out, refPath, nom, fold) {
  if (!['local', 'aux'].includes(nom)) throw Error('Cal triar local o aux');
  const root = path.resolve(__dirname, '../..');
  if (out === root || out.startsWith(root + path.sep)) throw Error('Cal un directori fora del web');
  const ref = read(refPath);
  const file = k => path.join(out, nom + '-ronda-' + k + '.json');
  if (fold !== undefined) {
    const k = Number(fold);
    assert(Number.isInteger(k) && k >= 0 && k < 5);
    write(file(k), avalua(base, out, ref, nom, k));
    return;
  }
  const rondes = ref.rondes.map((r, k) => {
    const result = read(file(k));
    assert.equal(result.base, r.taules);
    assert.equal(result.model, E.empremta(fs.readFileSync(path.join(out, nom + '-' + k + '.json'))));
    return result;
  });
  const result = { nom, manifest: ref.manifest, decoder: ref.decoder, historica: ref.historica, rondes };
  const report = resum(ref, result);
  write(path.join(out, nom + '.json'), result);
  write(path.join(out, nom + '-comparacio.json'), report);
  for (const row of report.durades) console.log(row.seg, row.variant.xifres);
}
if (require.main === module) executa(process.argv[2], fs.realpathSync(process.argv[3]), ...process.argv.slice(4));
module.exports = { diagnostica };
