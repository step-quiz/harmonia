'use strict';
// Exact overlap on half-open intervals. Never index a prediction by a reference beat number.
const D = require('../js/motor/descodifica.js');

function baixos(X, r, taules) {
  // The same chord in the same bar is one bass decision (analisi.analitza).
  const n = r.acord.length, v = new Array(n);
  if (X.length !== 24 * n) throw new Error('Croma i graella incompatibles');
  let a = 0;
  for (let b = 1; b <= n; b++) {
    if (b === n || r.acord[b] !== r.acord[a] || (b + r.fase) % r.compas === 0) {
      v.fill(D.proposaBaix(X, a, b, r.acord[a], taules.baix), a, b);
      a = b;
    }
  }
  return v;
}

function comprova(p) {
  const n = p.acord.length;
  if (!n || p.temps.length !== n + 1 || p.centre.length !== n ||
      (p.baix && p.baix.length !== n) || (p.tonica && p.tonica.length !== n) ||
      p.temps.some((t, i) => !Number.isFinite(t) || (i && t <= p.temps[i - 1]))) {
    throw new Error('Graella inconsistent');
  }
}

function* solapaments(r, real) {
  comprova(r);
  comprova(real);
  let i = 0, j = 0;
  while (i < r.acord.length && j < real.acord.length) {
    const a = r.temps[i + 1], b = real.temps[j + 1];
    const inici = Math.max(r.temps[i], real.temps[j]), fi = Math.min(a, b);
    if (fi > inici) yield { i, j, inici, fi };
    if (a <= b) i++;
    if (b <= a) j++;
  }
}

const camps = ['triada', 'tonica', 'centre', 'baseBaix', 'ambBaix', 'conjunt', 'graus'];
const valid = n => Number.isInteger(n) && n >= 0 && n < 24;
function mesura(r, real, visita) {
  const bons = {}, segons = {}, inv = { proposades: 0, bones: 0, reals: 0 };
  for (const k of camps) bons[k] = segons[k] = 0;
  let durada = 0;
  for (const p of solapaments(r, real)) {
    const { i, j, inici, fi } = p, dt = fi - inici;
    durada += dt;
    const anota = (k, be) => { segons[k] += dt; if (be) bons[k] += dt; };
    const c = real.centre[j], t = real.tonica ? real.tonica[j] : valid(c) ? c % 12 : null;
    const teTonica = valid(t) && t < 12;
    const tonica = valid(r.centre[i]) && r.centre[i] % 12 === t;
    const centre = r.centre[i] === c;
    if (teTonica) anota('tonica', tonica);
    if (valid(c)) anota('centre', centre);
    if (valid(real.acord[j])) {
      const triada = real.acord[j] === r.acord[i];
      anota('triada', triada);
      if (teTonica) anota('conjunt', triada && tonica);
      if (valid(c)) anota('graus', triada && centre);
      const b = real.baix?.[j], a = r.baix?.[i];
      if (b != null && a != null) {
        anota('baseBaix', triada);
        anota('ambBaix', triada && a === b);
        if (b) inv.reals += dt;
        if (a) inv.proposades += dt;
        if (a && a === b && triada) inv.bones += dt;
      }
    }
    if (visita) visita(p);
  }
  const valors = {};
  for (const k of camps) valors[k] = segons[k] ? 100 * (bons[k] / segons[k]) : null;
  return { valors, segons, inv, durada };
}

function mitjana(xs) {
  const valids = xs.filter(Number.isFinite);
  return valids.length ? valids.reduce((a, b) => a + b, 0) / valids.length : null;
}
function decimal(n) { return Number.isFinite(n) ? n.toFixed(1).replace('.', ',') : '—'; }
module.exports = { baixos, solapaments, mesura, camps, mitjana, decimal };
