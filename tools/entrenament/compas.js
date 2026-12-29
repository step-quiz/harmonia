// Ajusta PES_COMPAS (js/motor/analisi.js): quin tempo, quina graella i quin compàs. Cal àudio: a Billboard no n'hi ha.
//   node tools/entrenament/compas.js llista.json
// llista.json: [{ id, so, grup, pes, ppm, m, primers | canvis }]
//   so       fitxer amb les mostres (float32, mono, 11.025 Hz)
//   ppm, m   el tempo de debò i el compàs: 4 (també val la meitat o el doble), 3 (només aquell nivell) o 6 (6/8 i 12/8, amb ppm = negres amb punt; també
//            val comptar corxeres a 3)
//   primers  segons on comença cada compàs. Si no se saben, canvis: els segons on canvia l'acord, que una anotació sol posar una mica abans
//   pes      0: no s'ajusta amb aquest so, només s'hi mira el resultat (RWC, sempre)
// Cada so entra sencer i en tres trossos de 30 s, que pesen la meitat. Logit condicional amb validació creuada: les còpies d'una cançó han de dur el mateix
// grup i un id que només canviï a partir del «@». Escriu l'encert per grups i els pesos. «tres» surt del que hi ha a la llista, on els compassos de 3 són
// molts més que al món: després es baixa a mà (de −0,6 a −1,4), mirant que cap 4/4 no surti a 3.
const fs = require('fs'), A = require('../../js/motor/analisi.js'), RI = require('../../js/motor/ritme.js');
const L = JSON.parse(fs.readFileSync(process.argv[2])), prop = (a, b) => Math.abs(Math.log(a / b)) < 0.045, D = [];
function bona(c, h) { return c.m === 3 ? h.n === 3 && prop(h.ppm, c.ppm) : h.n === 4 ? [0.5, 1, 2].some(k => prop(h.ppm, c.ppm * k)) : c.m === 6 && prop(h.ppm, 3 * c.ppm); }
function exacta(c, h) { return bona(c, h) && (c.m === 3 || h.n === 4 && prop(h.ppm, c.ppm)); }
function retall(d, t0, t1) {
  const f0 = Math.round(t0 / d.croma.dt), f1 = Math.min(d.croma.n, Math.round(t1 / d.croma.dt)), x = d.atacs.taxa, v = d.atacs.v.slice(Math.round(t0 * x), Math.round(t1 * x));
  return { croma: Object.assign({}, d.croma, { n: f1 - f0, A: d.croma.A.slice(f0 * 12, f1 * 12), G: d.croma.G.slice(f0 * 12, f1 * 12) }), atacs: { v, taxa: x, durada: t1 - t0, candidats: RI.periodes(v, x).slice(0, 5).map(q => ({ ppm: 60 * x / q[0], valor: q[1], atacs: q[2] })) }, volum: d.volum, durada: t1 - t0 };
}
// Una hipòtesi és bona si ho són el tempo i el compàs i, a més, té una pulsació a tocar de gairebé tots els primers temps
function mira(c, p, t0) {
  const H = A.hipotesis(p).filter(h => h.trets), cob = h => { const T = 60 / h.ppm, t = h.g.t, R = (c.primers || c.canvis).map(x => x - t0).filter(x => x > t[0] - T / 2 && x < t[t.length - 1] + T / 2); return R.length ? R.filter(r => t.some(y => c.primers ? Math.abs(y - r) < Math.max(0.07, 0.17 * T) : r - y > -0.35 * T && r - y < 0.17 * T)).length / R.length : 0; };
  H.forEach(h => { h.cob = bona(c, h) ? cob(h) : 0; }); const M = Math.max(...H.map(h => h.cob)); if (M < 0.4) return;
  D.push({ c, tros: t0 > 0 || p.durada <= 30, pes: c.pes * (p.durada <= 30 ? 0.5 : 1), X: H.map(h => Object.values(h.trets)), bo: H.map(h => bona(c, h)), ok: H.map(h => h.cob >= 0.75 * M && bona(c, h)), ex: H.map(h => h.cob >= 0.75 * M && exacta(c, h)), noms: Object.keys(H[0].trets), n: H.map(h => h.n) });
}
for (const c of L) { const b = fs.readFileSync(c.so), p = A.prepara(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), 11025), d = p.durada; mira(c, p, 0); if (d > 45) for (const u of [0.1, 0.4, 0.65]) { const t0 = Math.round(u * d); if (t0 + 30 <= d) mira(c, retall(p, t0, t0 + 30), t0); } }
const K = D[0].noms.length, EXACTE = 0.25, COST = 1e-4;        // a més de ser bona, val una mica més si el nivell és exactament l'anotat
// −log P(bona) − EXACTE · log P(exacta), i el gradient; descens amb el pas adaptat a cada pes (Adam)
function ajusta(Q) {
  const sd = Array.from({ length: K }, (_, i) => { const v = Q.flatMap(q => q.X.map(x => x[i])), m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) + 1e-6; }), w = new Array(K).fill(0), m1 = w.slice(), m2 = w.slice(), tot = Q.reduce((s, q) => s + q.pes, 0);
  for (let t = 1; t <= 1500; t++) {
    const g = w.map(v => 2 * COST * v);
    for (const q of Q) { const z = q.X.map(x => x.reduce((s, v, i) => s + v / sd[i] * w[i], 0)), m = Math.max(...z), e = z.map(v => Math.exp(v - m)), Z = e.reduce((a, b) => a + b, 0); for (const [y, l] of [[q.ok, 1], [q.ex, EXACTE]]) { const o = e.reduce((s, v, j) => s + (y[j] ? v : 0), 0); if (!o) continue; e.forEach((v, j) => { const u = q.pes * l / tot * (v / Z - (y[j] ? v / o : 0)); if (u) for (let i = 0; i < K; i++) g[i] += u * q.X[j][i] / sd[i]; }); } }
    for (let i = 0; i < K; i++) { m1[i] = 0.9 * m1[i] + 0.1 * g[i]; m2[i] = 0.99 * m2[i] + 0.01 * g[i] ** 2; w[i] -= 0.1 / (1 + t / 300) * (m1[i] / (1 - 0.9 ** t)) / (Math.sqrt(m2[i] / (1 - 0.99 ** t)) + 1e-9); }
  }
  return w.map((v, i) => v / sd[i]);
}
const base = c => c.id.split('@')[0], ids = [...new Set(L.map(base))], de = q => ids.indexOf(base(q.c)) % 5, tria = (q, w) => { let b = 0, m = -Infinity; q.X.forEach((x, j) => { const s = x.reduce((a, v, i) => a + v * w[i], 0); if (s > m) { m = s; b = j; } }); return b; };
const F = D.filter(q => q.pes > 0), tots = ajusta(F), W = [0, 1, 2, 3, 4].map(k => ajusta(F.filter(q => de(q) !== k))), publicats = q => tria(q, D[0].noms.map(k => A.PES_COMPAS[k]));
for (const [nom, f] of [['validació creuada', q => tria(q, q.pes ? W[de(q)] : tots)], ['els pesos publicats', publicats]]) {
  console.log(nom + ': tempo i compàs bons, i al seu lloc, i al nivell exacte, de quants; i quants a 3');
  for (const tros of [false, true]) for (const g of [...new Set(D.map(q => q.c.grup))]) { const Q = D.filter(q => q.c.grup === g && q.tros === tros).map(q => [q, f(q)]); if (Q.length) console.log(`  ${(tros ? '30 s ' : 'sencera ').padEnd(9)}${g.padEnd(12)} ${['bo', 'ok', 'ex'].map(k => String(Q.filter(([q, j]) => q[k][j]).length).padStart(4)).join(' ')} de ${Q.length}; a 3, ${Q.filter(([q, j]) => q.n[j] === 3).length}`); }
}
console.log('var PES_COMPAS = { ' + D[0].noms.map((k, i) => `${k}: ${tots[i].toFixed(2)}`).join(', ') + ' };');
