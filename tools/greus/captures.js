'use strict';
// Local feature/audio replay. No new corpus entries, media or transcriptions are written.
const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const A = require('../../js/motor/analisi.js'), J = require('../../js/motor/json.js');
const D = require('../../js/motor/descodifica.js'), T = require('../../js/motor/taules.js');
const { laboratori, ambXarxa } = require('./motor.js');
const { mesura, baixos } = require('../mesura.js');
const { evidencia, carrega } = require('../avalua-corpus.js');
const { contrast } = require('./contrast.js');
const { maxim } = require('./local.js');
const read = f => JSON.parse(fs.readFileSync(f));
function variants(dir) {
  const versions = { web: { A, D } };
  if (!dir) return versions;
  for (let k = 0; k < 5; k++) versions['local' + k] = laboratori(read(path.join(dir, 'local-' + k + '.json')));
  for (const nom of ['base', 'aux']) {
    const { xarxa } = read(path.join(dir, 'extern-' + nom + '.json'));
    versions[nom] = ambXarxa({ ...T, xarxa });
  }
  return versions;
}

function prediccio(m, c, saved, raw) {
  if (raw || c.detall) return m.A.analitza(raw ? m.A.prepara(raw, 22050) : m.A.desdetalla(c.detall));
  const { X, L } = A.desempaqueta(c.croma), tables = m.tables || T;
  const z = m.D.descodifica(X, L, tables, { compassos: [saved.compas], confiança: false });
  return { acord: z.acord, centre: z.centre, fase: z.fase, compas: z.compas, bpm: c.motor.bpm,
    temps: saved.temps, baix: baixos(X, z, tables) };
}

function resultat(c, versions, raw) {
  const { motor, real } = J.llegeix(c);
  const fila = { id: c.id, ...evidencia(c), graella: raw ? 'pcm' : c.detall ? 'detall' : 'croma',
    versio: c.motor.versio, desat: mesura(motor, real).valors };
  for (const [nom, m] of Object.entries(versions)) {
    const r = prediccio(m, c, motor, raw);
    fila[nom] = { bpm: r.bpm, fase: r.fase, compas: r.compas, ...mesura(r, real).valors,
      coincidencia: mesura(r, motor).valors.triada };
    if (raw && motor.temps.length === r.temps.length && motor.temps.every((x, i) => x === r.temps[i])) {
      const revisats = dif(motor.acord, real.acord);
      fila[nom].tria = revisats.map(i => r.acord[i]);
    }
  }
  return fila;
}

function dif(a, b) {
  assert.equal(a.length, b.length);
  const idx = [];
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) idx.push(i);
  return idx;
}
function edicio(c, raw, versions) {
  // Intervene only where the stored answer differs. No training on user edits.
  const { motor, real } = J.llegeix(c);
  assert.deepEqual(motor.temps, real.temps, 'La revisió canvia la graella');
  const p = A.prepara(raw, 22050), base = A.analitza(p);
  assert.deepEqual(base.temps, motor.temps, 'El PCM no reprodueix la graella desada');
  assert.deepEqual(base.acord, motor.acord, 'El PCM no reprodueix els acords desats');
  assert.deepEqual(base.centre, motor.centre);
  assert.deepEqual(base.baix, motor.baix);
  let frame;
  const lab = laboratori(null, f => { frame = f; });
  // Keep the unrounded chroma from the final decoder invocation.
  const replay = lab.A.analitza(A.prepara(raw, 22050));
  assert.deepEqual(replay.temps, base.temps);
  assert.deepEqual(replay.acord, base.acord);
  const { X, g, A0, A1 } = frame, L = base.acord.length, canvis = dif(motor.acord, real.acord);
  const opts = { compassos: [base.compas], fase: base.fase };
  const control = D.descodifica(X, L, T, opts);
  assert.deepEqual(Array.from(control.acord), base.acord);
  const beats = canvis.map(i => {
    const x = real.acord[i], y = motor.acord[i];
    const marge = L => L[i * 24 + x] - L[i * 24 + y];
    return { i, t0: base.temps[i], t1: base.temps[i + 1], x, y, seguretat: base.seguretat[i],
      sense: maxim(A0, i * 24, 24), amb: maxim(A1, i * 24, 24), marge0: marge(A0), marge1: marge(A1) };
  });
  const result = { beats, n: L, g, proves: {},
    contrast: contrast(lab.D, frame, base, real, canvis, T) };
  const test = (m, pesLocal) => {
    const z = m.descodifica(X, L, T, { ...opts, pesLocal });
    assert.equal(z.greus, control.greus);
    return { tria: canvis.map(t => z.acord[t]), canvis: dif(z.acord, base.acord), centres: dif(z.centre, base.centre) };
  };
  for (const x of [0, .25, .5, .75, 1]) {
    const weights = Array(L).fill(g);
    for (const i of canvis) weights[i] = x;
    result.proves[x] = test(lab.D, weights);
  }
  for (const [nom, m] of Object.entries(versions)) if (nom.startsWith('local')) {
    result.proves[nom] = test(m.D);
  }
  const compact = A.analitza(A.desdetalla(A.detalla(A.prepara(raw, 22050))));
  result.compacte = { bpm: compact.bpm, ...mesura(compact, base).valors,
    canvis: compact.temps.length === base.temps.length ? dif(compact.acord, base.acord) : null };
  return result;
}

function main(dir, file, id, pcm) {
  const motors = variants(dir === '-' ? null : dir);
  if (!file) return carrega(path.resolve(__dirname, '../../corpus')).map(c => resultat(c, motors));
  const obj = read(file);
  assert.equal(obj.format, J.FORMAT);
  const list = obj['cançons'].filter(c => c.id === id);
  assert.equal(list.length, 1, 'Identificador absent o ambigu');
  const c = list[0], detal = resultat(c, motors);
  if (!pcm) return detal;
  const buf = fs.readFileSync(pcm);
  assert.equal(buf.length % 4, 0);
  const raw = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  assert(Math.abs(raw.length / 22050 - c.durada) < .1, 'Durada incompatible');
  return { detall: detal, audio: resultat(c, motors, raw), edicio: edicio(c, raw, motors) };
}
module.exports = { dif, edicio };
if (require.main === module) console.log(JSON.stringify(main(...process.argv.slice(2)), null, 2));
