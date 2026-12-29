// Ajusta PES_BUIT (js/motor/descodifica.js): els compassos sense cap acord, amb les 890 cançons de Billboard.
//   node tools/entrenament/buits.js /tmp/billboard      # abans: entrena.py --meitat i --altra
// Resposta: l'anotador hi posa N (cap acord), entre el primer acord i l'últim de la cançó. Escriu els pesos ajustats amb totes per enganxar-los i, amb els
// ajustats sense la meitat de les cançons (g, a cancons.js), com va. BIAIX: quant s'afavoreix el silenci; el límit dels aguts en treu els que hi sobren.
const D = require('../../js/motor/descodifica.js'), { cançons } = require('./cancons.js'), BIAIX = 3, C = [];
for (const c of cançons(process.argv[2])) {
  const b = c.s.b, d = { L: c.L, X: c.d.X, P: c.d.P, lloc: b.map(x => x[2]) }, hi = b.map(x => x[5] < 24 || x[6] >= 0), pr = hi.indexOf(true), ul = hi.lastIndexOf(true);
  C.push({ g: c.g, d, T: D.tretsBuits(d).map(t => { let n = 0; for (let i = t.b0; i < t.b1; i++) n += b[i][5] === 24; const u = b[t.b1 - 1]; return { x: t.x, b0: t.b0, n: n / (t.b1 - t.b0), dins: t.b0 >= pr && t.b1 <= ul + 1, s: u[0] + u[1] - b[t.b0][0] }; }) });
}
function ajusta(L) {          // regressió logística amb Newton
  const F = [].concat(...L.map(c => c.T.filter(t => !t.n || t.n >= 0.75 && t.dins).map(t => [t.n ? 1 : 0, ...t.x, 1]))), K = 5; let w = new Array(K).fill(0); w[4] = -4;
  for (let it = 0; it < 15; it++) {
    const g = new Array(K).fill(0), H = Array.from({ length: K }, () => new Array(K).fill(0));
    for (const f of F) { let s = 0; for (let i = 0; i < K; i++) s += w[i] * f[i + 1]; const p = 1 / (1 + Math.exp(-s)), q = p * (1 - p); for (let i = 0; i < K; i++) { g[i] += (p - f[0]) * f[i + 1]; for (let k = 0; k < K; k++) H[i][k] += q * f[i + 1] * f[k + 1]; } }
    for (let i = 0; i < K; i++) H[i][i] += 1e-3;
    for (let i = 0; i < K; i++) for (let k = i + 1; k < K; k++) { const c = H[k][i] / H[i][i]; for (let j = i; j < K; j++) H[k][j] -= c * H[i][j]; g[k] -= c * g[i]; }
    for (let i = K - 1; i >= 0; i--) { for (let k = i + 1; k < K; k++) g[i] -= H[i][k] * g[k]; g[i] /= H[i][i]; w[i] -= g[i]; }
  }
  w[4] += BIAIX; return w;
}
const W = [0, 1].map(h => ajusta(C.filter(c => c.g % 2 !== h))), z = { dit: 0, be: 0, mal: 0, tot: 0 }, H = [[2, 0, 0], [4, 0, 0], [8, 0, 0]];
for (const c of C) {
  const R = D.buits(c.d, W[c.g % 2]); let mal = 0;
  for (const t of c.T) { z.tot += t.s; if (t.n && !t.dins) continue; if (R[t.b0]) { z.dit += t.s; if (t.n >= 0.5) z.be += t.s; else mal += t.s; } } if (mal > 4) z.mal++;
  for (let i = 0, j; i < c.T.length; i = j) { const es = t => t && t.n >= 0.75 && t.dins; j = i + 1; if (!es(c.T[i])) continue; while (es(c.T[j])) j++; const n = c.T.slice(i, j).filter(t => R[t.b0]).length; H.forEach(h => { if (j - i >= h[0]) { h[1]++; if (2 * n >= j - i) h[2]++; } }); }
}
const pc = (a, b) => (100 * a / b).toFixed(0) + ' %';
console.log(`diu ${z.dit.toFixed(0)} s (${(100 * z.dit / z.tot).toFixed(2)} % del temps), i ${pc(z.be, z.dit)} són sense acord; ${H.map(h => `de ${h[0]} compassos o més, troba ${pc(h[2], h[1])} de ${h[1]}`).join('; ')}; cançons amb més de 4 s de dolents, ${z.mal} de ${C.length}`);
console.log('var PES_BUIT = [' + ajusta(C).map((x, i) => +x.toFixed(i < 4 ? 3 : 2)).join(', ') + '];');
