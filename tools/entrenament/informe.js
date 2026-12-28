'use strict';
// node tools/entrenament/informe.js resultats.json [variant.json] [--json]
const fs = require('node:fs'), assert = require('node:assert/strict');
const { camps, mitjana, decimal } = require('../mesura.js');

const B = 10000, seed = 20261228;
function estima(xs) {
  const values = xs.filter(Number.isFinite), n = values.length;
  const resultat = { n, mitjana: mitjana(values), ic95: null };
  if (n < 2) return resultat;
  let state = seed;
  const boot = new Float64Array(B);
  for (let i = 0; i < B; i++) {
    let suma = 0;
    for (let j = 0; j < n; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      suma += values[Math.floor(n * state / 4294967296)];
    }
    boot[i] = suma / n;
  }
  boot.sort();
  resultat.ic95 = [boot[Math.floor(B * .025)], boot[Math.ceil(B * .975) - 1]];
  return resultat;
}

const columnes = (cols, f) => Object.fromEntries(cols.map(k => [k, f(k)]));
function agrupa(files, cols) {
  const grups = new Map();
  for (const x of files) {
    if (!grups.has(x.grup)) grups.set(x.grup, []);
    grups.get(x.grup).push(x);
  }
  return Array.from(grups.keys()).sort().map(grup => ({
    grup, ...columnes(cols, k => mitjana(grups.get(grup).map(x => x.valors[k])))
  }));
}
function resumeix(files, cols) {
  const grups = agrupa(files, cols);
  return { grups, xifres: columnes(cols, k => estima(grups.map(g => g[k]))) };
}
function historic(files) {
  const aptes = files.filter(x => !x.exclos);
  return { total: files.length, n: aptes.length, grups: new Set(aptes.map(x => x.grup)).size,
    ...columnes(['triada', 'tonica', 'conjunt'], k => mitjana(aptes.map(x => x.valors[k]))) };
}

const preguntes = ['inicial', 'pregunta', 'sostre'];
function fila(x) {
  const valors = { ...x.valors };
  for (const k of preguntes) valors[k] = x.centre ? Number(x.centre[k]) * 100 : null;
  return { ...x, valors };
}
const clau = x => x.id + '/' + x.seg;
function diferencia(ref, ara, cols, subset = false) {
  const map = new Map(ara.map(x => [clau(x), x]));
  assert.equal(map.size, ara.length, 'Retall repetit');
  assert.equal(new Set(ref.map(clau)).size, ref.length, 'Retall repetit');
  if (!subset) assert.equal(ref.length, ara.length, 'Mostres diferents');
  const parelles = [];
  for (const a of ref) {
    const b = map.get(clau(a));
    assert(b, 'Manca el retall ' + clau(a));
    for (const k of ['grup', 'i0', 'i1', 'exclos']) assert.equal(a[k], b[k], 'Retalls incompatibles');
    if (a.exclos) continue;
    assert.deepEqual(a.segons, b.segons, 'Denominadors diferents');
    const valors = columnes(cols, k => {
      const x = a.valors[k], y = b.valors[k];
      assert.equal(Number.isFinite(x), Number.isFinite(y), 'Canvia la cobertura de ' + k);
      return Number.isFinite(x) ? y - x : null;
    });
    parelles.push({ grup: a.grup, valors });
  }
  return resumeix(parelles, cols);
}
function resum(resultat, variant) {
  if (variant) assert.equal(resultat.manifest, variant.manifest, 'Particions diferents');
  const files = obj => obj.rondes.flatMap(r => r.files).map(fila);
  const taula = files(resultat), comparacio = variant && files(variant);
  const cols = [...camps, ...preguntes];
  const durades = [30, 60].map(seg => {
    const durada = x => x.seg === seg;
    const antiga = resultat.historica.files.filter(durada);
    const grup = taula.filter(durada), aptes = grup.filter(x => !x.exclos);
    const dubtes = columnes(['n', 'errors', 'marcats', 'trobats'],
      k => aptes.reduce((s, f) => s + f.dubtes[k], 0));
    return {
      seg, historica: historic(antiga),
      coincidents: historic(antiga.filter(x => x.coincideix)),
      diferents: historic(antiga.filter(x => !x.coincideix)),
      total: grup.length, n: aptes.length, ...resumeix(aptes, cols),
      dubtes, observat: null,
      canviProtocol: diferencia(antiga, grup, camps, true),
      variant: variant ? diferencia(grup, comparacio.filter(durada), cols) : null
    };
  });
  return { manifest: resultat.manifest, seed, B, durades };
}
function imprimeix(r) {
  function linia(k, s) {
    const ic = s.ic95 ? ' [' + s.ic95.map(decimal).join(' · ') + ']' : '';
    console.log('  ' + k.padEnd(12) + decimal(s.mitjana) + ic + '   n = ' + s.n);
  }
  for (const f of r.durades) {
    console.log('\n' + f.seg + ' s · Històric per entrada (%) · tríada / tònica / totes dues');
    for (const k of ['historica', 'coincidents', 'diferents']) {
      const x = f[k];
      console.log('  ' + k + ' ' + x.n + '/' + x.total + ' · ' + [x.triada, x.tonica, x.conjunt].map(decimal).join(' / '));
    }
    console.log('Cinc rondes · ' + f.n + '/' + f.total + ' entrades · mitjana per grup (%) [IC del 95 %]');
    console.log('Tònica anotada, mode inferit. Conjunt = tríada i tònica. Graus = tríada i centre amb mode.');
    console.log('baseBaix = tríada on el baix és avaluable. ambBaix exigeix també el baix correcte.');
    for (const k of camps) linia(k, f.xifres[k]);
    console.log('Centre del retall · sostre amb tria perfecta · sense respostes humanes observades');
    for (const k of preguntes) linia(k, f.xifres[k]);
    const d = f.dubtes;
    console.log('Dubtes · ' + d.marcats + '/' + d.n + ' trams marcats, ' + d.trobats + '/' + d.errors + ' errors trobats');
    console.log('Canvi de protocol en els mateixos retalls (punts percentuals)');
    linia('conjunt', f.canviProtocol.xifres.conjunt);
    if (f.variant) {
      console.log('Variant menys referència en els mateixos retalls (punts percentuals)');
      for (const k of [...camps, ...preguntes]) linia(k, f.variant.xifres[k]);
    }
  }
}

module.exports = { estima, agrupa, diferencia, resum };
if (require.main === module) {
  const paths = process.argv.slice(2).filter(s => s !== '--json');
  if (paths.length < 1 || paths.length > 2) throw Error('Cal una referència i, opcionalment, una variant');
  const r = resum(...paths.map(p => JSON.parse(fs.readFileSync(p))));
  if (process.argv.includes('--json')) console.log(JSON.stringify(r));
  else imprimeix(r);
}
