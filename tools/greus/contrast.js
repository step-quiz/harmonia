'use strict';
// Score a proposed local edit vs the original path with identical context, key and beat grid.
// The interval is [a,b). Both its incoming and outgoing transitions matter.
const assert = require('node:assert/strict');
const { barreja } = require('./local.js');
function transicio(u, v, t, base, ta, p) {
  const centre = base.centre[t], n = base.compas;
  const prob = (n === 3 ? p.canvi3 : p.canvi4)[(t + base.fase) % n];
  return u === v ? Math.log(1 - prob)
    : Math.log(prob) + p.pesTrans * ta.tr[centre * 576 + u * 24 + v];
}
function trams(base, real, changes, ta, p) {
  const blocks = [];
  for (const i of changes) {
    if (blocks.at(-1)?.b === i) blocks.at(-1).b++;
    else blocks.push({ a: i, b: i + 1 });
  }
  const inRange = n => Number.isInteger(n) && n >= 0 && n < 24;
  return blocks.flatMap(({ a, b }) => {
    if (a <= (base.fase <= 1 ? 0 : base.compas - base.fase) || b >= base.acord.length) return [];
    let prior = 0, posicio = 0;
    for (let t = a; t <= b; t++) {
      if (!inRange(real.acord[t]) || base.centre[t - 1] !== base.centre[t] ||
          base.centre[t] !== real.centre[t]) return [];
      const score = seq => transicio(seq[t - 1], seq[t], t, base, ta, p);
      const old = base.acord, next = real.acord;
      const repeat = (s, i) => s[i] === s[i - 1];
      const pp = (base.compas === 3 ? p.canvi3 : p.canvi4)[(t + base.fase) % base.compas];
      posicio += (Number(repeat(old, t)) - Number(repeat(next, t))) * Math.log(pp / (1 - pp));
      prior += score(next) - score(old);
    }
    const margin = L => {
      let x = 0;
      for (let t = a; t < b; t++) x += L[24 * t + real.acord[t]] - L[24 * t + base.acord[t]];
      return p.alfa * x;
    };
    return [{ a, b, prior, posicio, margin }];
  });
}
function contrast(decoder, trace, base, real, changes, taules) {
  const { X, A0, A1, g } = trace, p = decoder.PER_DEFECTE, L = base.acord.length;
  const ta = decoder.preparaTaules(taules.graus, p.sensible);
  const blocks = trams(base, real, changes, ta, p);
  if (!blocks.length) return [];
  const evidence = weights => {
    const raw = barreja(A0, A1, weights);
    const pooled = decoder.plega(X, raw, L, p);
    return blocks.map(b => ({ cru: b.margin(raw), plegat: b.margin(pooled), total: b.margin(pooled) + b.prior }));
  };
  const normal = Array(L).fill(g);
  const full = evidence(normal);
  // Cross-check the analytic margin using the actual DP with all other states masked out.
  // Since centres stay the same, their emission cancels in the paired difference.
  const pooled = decoder.plega(X, barreja(A0, A1, normal), L, p);
  const fixed = seq => {
    const Y = new Float64Array(24 * L).fill(-1e8), K = new Float64Array(24 * L).fill(-1e8);
    for (let t = 0; t < L; t++) {
      K[24 * t + base.centre[t]] = 0;
      const i = 24 * t + seq[t];
      Y[i] = pooled[i];
    }
    return decoder.viterbi(Y, K, L, ta, p, base.compas, base.fase).punts;
  };
  const old = fixed(base.acord);
  // Pairwise differences cancel each per-beat log normalizer. Pooling is linear for fixed X.
  // Hence the score margin is affine in the weights. Recover its coefficients and exact extrema.
  const at = (sel, x) => {
    const w = Array(L).fill(g);
    for (const t of sel) w[t] = x;
    return evidence(w);
  };
  const half = at(changes, .5);
  const zero = at(changes, 0), one = at(changes, 1);
  const slope = changes.map(t => at([t], g === 1 ? 0 : 1));
  return blocks.map(({ a, b, prior, posicio }, j) => {
    const coef = slope.map(v => (v[j].total - full[j].total) / ((g === 1 ? 0 : 1) - g));
    const max = zero[j].total + coef.reduce((s, x) => s + Math.max(x, 0), 0);
    const min = zero[j].total + coef.reduce((s, x) => s + Math.min(x, 0), 0);
    assert(Math.abs(half[j].total - (zero[j].total + one[j].total) / 2) < 1e-8);
    const best = normal.slice();
    changes.forEach((t, i) => { best[t] = coef[i] >= 0 ? 1 : 0; });
    assert(Math.abs(evidence(best)[j].total - max) < 1e-8);
    const patch = base.acord.slice();
    for (let t = a; t < b; t++) patch[t] = real.acord[t];
    assert(Math.abs(fixed(patch) - old - full[j].total) < 1e-7, 'La diferència no coincideix amb Viterbi');
    return { a, b, prior, posicio, ...full[j], mig: half[j].total, coef, min, max };
  });
}
module.exports = { contrast, trams };
