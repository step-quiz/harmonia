'use strict';
// node tools/avalua-corpus.js [--detall] [--json]
const fs = require('node:fs'), path = require('node:path');
const A = require('../js/motor/analisi.js'), D = require('../js/motor/descodifica.js');
const J = require('../js/motor/json.js'), G = require('../js/motor/graus.js');
const TA = require('../js/motor/taules.js');
const { baixos, mesura, camps, mitjana, decimal } = require('./mesura.js');

function carrega(dir) {
  const ultimes = new Map();
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const o = JSON.parse(fs.readFileSync(path.join(dir, f)));
    if (o.format !== J.FORMAT) { console.error('Format desconegut a ' + f); continue; }
    for (const c of o['cançons']) {
      const ant = ultimes.get(c.id);
      if (!ant || ant.copiat < o.copiat) ultimes.set(c.id, { c, copiat: o.copiat });
    }
  }
  return Array.from(ultimes.values(), x => x.c);
}

// Stricter than editor.repassada, which also allows a partially reviewed draft.
// A chart-based replacement is separate evidence, not a confirmed human choice.
function evidencia(c) {
  const v = c.revisio, ok = x => ['confirmat', 'canviat'].includes(x);
  const contrast = !!c.contrast;
  const revisada = !!v && ok(v.centre) && ok(v.compassos) &&
    Number.isInteger(v.dubtes) && v.dubtes >= 0 && (v.dubtes === 0 || v.revisats >= v.dubtes) &&
    !contrast;
  return { revisada, contrast };
}

function prediu(c, guardada) {
  if (c.detall) return A.analitza(A.desdetalla(c.detall));
  const { X, L } = A.desempaqueta(c.croma);
  if (guardada.temps.length !== L + 1) throw Error('Croma i graella incompatibles a ' + c.id);
  const z = D.descodifica(X, L, TA, { compassos: [guardada.compas], confiança: false });
  return { temps: guardada.temps, acord: z.acord, centre: z.centre, baix: baixos(X, z, TA),
    bpm: c.motor.bpm, compas: z.compas, fase: z.fase };
}

function etiqueta(p, i) {
  const a = p.acord[i], k = p.centre[i];
  return G.nomCentre(k) + ' · ' + G.nomGrau(a, k) + (p.baix[i] ? '/' + p.baix[i] : '');
}
function diagnosi(r, real, detall) {
  const errors = [];
  const resum = mesura(r, real, detall ? ({ i, j, inici, fi }) => {
    const triada = real.acord[j] >= 0 && real.acord[j] < 24;
    if (real.centre[j] === r.centre[i] &&
        (!triada || (real.acord[j] === r.acord[i] && real.baix[j] === r.baix[i]))) return;
    const esperat = etiqueta(real, j), proposat = etiqueta(r, i), ant = errors.at(-1);
    if (ant && ant.fi === inici && ant.esperat === esperat && ant.proposat === proposat) ant.fi = fi;
    else errors.push({ inici, fi, esperat, proposat });
  } : null);
  return { ...resum, errors };
}
function avalua(c, detall) {
  const { real, motor } = J.llegeix(c);
  const r = prediu(c, motor);
  const anterior = mesura(motor, real);
  const actual = diagnosi(r, real, detall);
  const primer = c.motor.primer;
  return {
    id: c.id, titol: c.titol, artista: c.artista, origen: c.origen, notes: c.notes,
    ...evidencia(c), via: c.detall ? 'detall' : 'graella desada',
    versio: c.motor.versio, revisio: c.revisio, primer, bpm: r.bpm, fase: r.fase, compas: r.compas,
    dubtosos: c.contrast?.dubtosos ?? [], anterior, actual,
    historic50ms: { abans: A.puntua(motor, real), ara: A.puntua(r, real) },
    corbaDesada: c.corba || []
  };
}

function perCanço(files) {
  const grups = new Map();
  for (const x of files) {
    const k = x.titol && x.artista ? JSON.stringify([x.titol, x.artista]) : x.id;
    if (!grups.has(k)) grups.set(k, []);
    grups.get(k).push(x);
  }
  const valors = {}, n = {};
  for (const k of camps) {
    const xs = Array.from(grups.values(), g => mitjana(g.map(x => x.actual.valors[k])));
    valors[k] = mitjana(xs);
    n[k] = xs.filter(Number.isFinite).length;
  }
  return { captures: files.length, cançons: grups.size, valors, n };
}

function informe(files) {
  const historic50ms = {};
  for (const k of ['acords', 'centre', 'graus']) {
    historic50ms[k] = ['abans', 'ara'].map(t => mitjana(files.map(x => x.historic50ms[t][k])));
  }
  return { motor: A.VERSIO, principal: perCanço(files.filter(x => x.revisada)),
    contrast: perCanço(files.filter(x => x.contrast)), historic50ms, files };
}
function imprimeix(r) {
  const cat = t => t.toFixed(3).replace('.', ',');
  console.log('Motor ' + r.motor + '. Percentatges per durada comuna. Centre = tònica i mode de la referència.');
  console.log('Graus = tríada i centre. Abans → ara compara la proposta desada amb la recalculada.');
  for (const x of r.files) {
    const { actual, anterior } = x, { inv } = actual;
    const font = x.revisada ? 'revisada' : x.contrast ? 'contrast extern' : 'pendent de revisió';
    console.log('\n' + x.titol + ' · ' + x.artista + ' · ' + x.origen + ' · ' + x.via + ' · ' + font);
    console.log('  ' + x.versio + ' → ' + r.motor + ' · ' + decimal(actual.durada) + ' s en comú · ' +
      x.compas + '/4 · ' + decimal(x.bpm) + ' ppm · fase ' + x.fase);
    if (x.primer) console.log('  Primera proposta ' + x.primer.compas + '/4 · ' + decimal(x.primer.bpm) +
      ' ppm · fase ' + x.primer.fase + ' · ' + x.primer.centre);
    if (x.dubtosos.length) console.log('  Compassos de referència dubtosos: ' + x.dubtosos.join(', '));
    if (x.notes) console.log('  «' + x.notes + '»');
    for (const [k, nom] of [['triada', 'Tríada'], ['tonica', 'Tònica'], ['centre', 'Centre'],
        ['ambBaix', 'Tríada i baix'], ['graus', 'Graus']]) {
      console.log('  ' + nom.padEnd(15) + decimal(anterior.valors[k]) + ' → ' + decimal(actual.valors[k]));
    }
    console.log('  Inversions en segons · proposades ' + decimal(inv.proposades) +
      ' · correctes ' + decimal(inv.bones) + ' · referència ' + decimal(inv.reals));
    for (const e of actual.errors) console.log('  ' + cat(e.inici) + '–' + cat(e.fi) +
      ' s · referència ' + e.esperat + ' ≠ proposta ' + e.proposat);
  }
  console.log('\nMitjanes per cançó · tríada / tònica / centre / tríada i baix / graus (%)');
  for (const [k, nom] of [['principal', 'Revisió completa'], ['contrast', 'Contrast extern']]) {
    const m = r[k];
    console.log(nom + ' (' + m.captures + ' captures, ' + m.cançons + ' cançons) · ' +
      (m.captures ? ['triada', 'tonica', 'centre', 'ambBaix', 'graus'].map(c => decimal(m.valors[c])).join(' / ') : 'sense dades'));
  }
  console.log('Històric cada 50 ms, totes les captures, sense agrupar (abans → ara)');
  for (const [k, pair] of Object.entries(r.historic50ms)) console.log('  ' + k + ' ' + pair.map(decimal).join(' → '));
  console.log('Corbes desades de graus per durada, sense recalcular, separades per versió');
  for (const x of r.files) if (x.corbaDesada.length) console.log('  ' + x.titol + ' · ' + x.versio +
    ' · ' + x.corbaDesada.map(q => q.segons + ' s ' + decimal(q.graus) + ' %').join(' · '));
}

module.exports = { evidencia, prediu, diagnosi, perCanço, avalua, informe, carrega };
if (require.main === module) {
  const detall = process.argv.includes('--detall');
  const files = carrega(path.join(__dirname, '../corpus')).map(c => avalua(c, detall));
  const result = informe(files);
  if (process.argv.includes('--json')) console.log(JSON.stringify(result));
  else if (!files.length) console.log('Encara no hi ha cap JSON a corpus/.');
  else imprimeix(result);
}
