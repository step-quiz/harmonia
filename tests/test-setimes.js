// Les sèptimes i els acords suspesos: que es diguin els que hi ha, que no se n'inventin, i que un altaveu no els canviï. node tests/test-setimes.js
const A = require('../js/motor/analisi.js'), G = require('../js/motor/graus.js'), S = require('../js/motor/setimes.js'), { canço } = require('./sintetitza.js'); let mal = 0;
function prova(nom, be, diu) { if (!be) mal++; console.log((be ? 'bé   ' : 'MAL  ') + nom + (diu ? ': ' + diu : '')); }
// De les pulsacions amb la tríada bona: quantes en diu, quantes n'encerta i quantes n'hi ha
function compta(r, real) {
  const z = { dites: 0, bones: 0, reals: 0, tot: 0 }; r.acord.forEach((a, i) => { const t = (r.temps[i] + r.temps[i + 1]) / 2, j = real.temps.findIndex((x, k) => t >= x && t < real.temps[k + 1]); if (j < 0 || real.acord[j] !== a) return; z.tot++; if (r.matis[i]) z.dites++; if (real.matis[j]) z.reals++; if (r.matis[i] && r.matis[i] === real.matis[j]) z.bones++; }); return z;
}
// Cançons sense cap matís, amb una melodia que toca totes les notes de l'escala: en un acord que surt poc, alguna la pot fer creure
for (const [nom, op] of [['I V vi IV', { centre: 'Do major', graus: 'I V vi IV' }], ['menor', { centre: 'La menor', graus: 'i VI III V', bpm: 88 }], ['estrofa i tornada', { graus: [['Sol major', 'I vi IV V', 8], ['Sol major', 'IV V iii vi', 8], ['Sol major', 'I vi IV V', 8]], segons: 58 }]]) {
  const c = canço(Object.assign({ melodia: 0.3 }, op)), z = compta(A.analitza(A.prepara(c.mostres, c.freq)), c.real); prova('sense sèptimes ni suspesos, ' + nom, z.dites <= 0.1 * z.tot, `en diu ${z.dites} de ${z.tot}`);
}
// Cançons amb sèptimes a la meitat dels acords o a tots, tal com són i per un altaveu que fa cada nota més forta o més fluixa
for (const [nom, op] of [['ii7 V7 Imaj7 vi7', { centre: 'Fa major', graus: 'ii7 V7 Imaj7 vi7', bpm: 92, segons: 60 }], ['només el V7', { centre: 'Re major', graus: 'I vi IV V7', bpm: 104, segons: 60 }]]) {
  const c = canço(op), p = A.prepara(c.mostres, c.freq), r = A.analitza(p), z = compta(r, c.real); prova('amb sèptimes, ' + nom, z.bones >= 0.95 * z.dites && z.bones >= 0.5 * z.reals, `n'encerta ${z.bones} de ${z.dites}; n'hi ha ${z.reals}`);
  let v = 3; const g = Array.from({ length: 24 }, () => { v = (v * 16807) % 2147483647; return Math.exp(0.7 * (v / 2147483647 - 0.5)); }), q = A.desdetalla(A.detalla(p)); for (let i = 0; i < q.croma.n * 12; i++) { q.croma.A[i] *= g[i % 12]; q.croma.G[i] *= g[12 + i % 12]; }
  const y = compta(A.analitza(q), c.real); prova('  i per un altaveu', y.bones >= 0.95 * y.dites && y.bones >= 0.4 * y.reals, `n'encerta ${y.bones} de ${y.dites}; n'hi ha ${y.reals}`);
  prova('  un matís per pulsació, i cap menor és maj7', r.matis.length === r.acord.length && r.matis.every((m, i) => m === '' || m === '7' || ['maj7', 'sus4', '11'].includes(m) && r.acord[i] < 12));
}
// Els suspesos, a tot un compàs o a mig: la fonamental és la del baix, i Fa/Sol no és Fa
for (const [nom, op] of [['I vi ii V11', { centre: 'Do major', graus: 'I vi ii V11', bpm: 90, segons: 64, greus: 2 }], ['Isus4 I IV V', { centre: 'Re major', graus: 'Isus4 I IV V', bpm: 100, segons: 60 }], ['V11 V a cada compàs', { centre: 'Sol major', graus: 'I | IV | I | V11 V', bpm: 84, segons: 64 }]]) {
  const c = canço(op), r = A.analitza(A.prepara(c.mostres, c.freq)), es = m => /sus|11/.test(m); let dits = 0, bons = 0, reals = 0, mena = 0;
  r.acord.forEach((a, i) => { const t = (r.temps[i] + r.temps[i + 1]) / 2, j = c.real.temps.findIndex((x, k) => t >= x && t < c.real.temps[k + 1]); if (j < 0) return; const x = es(c.real.matis[j]), y = es(r.matis[i]); reals += x; dits += y; if (x && y && a === c.real.acord[j]) { bons++; mena += r.matis[i] === c.real.matis[j]; } });
  prova('amb suspesos, ' + nom, bons >= 0.9 * dits && bons >= 0.7 * reals && mena >= 0.9 * bons && r.baix.every((b, i) => !b || !es(r.matis[i])), `n'encerta ${bons} de ${dits}; n'hi ha ${reals}; sus4 o 11, bé ${mena}`);
}
// La mateixa part, les mateixes sèptimes totes les vegades, encara que una soni més bruta o en un altre to
{
  const L = 96, d = { L, acord: [], centre: [], lloc: [], X: new Float32Array(L * 24) }; let v = 9; const r = () => (v = (v * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < L; b++) { const to = b < 64 ? 0 : 2, a = [14, 7, 0, 21][Math.floor(b / 4) % 4], f = (a + to) % 12, n = [0, a < 12 ? 4 : 3, 7, a === 0 ? 11 : 10], brut = b >= 32 && b < 64 ? 0.5 : 0.1; d.acord.push(f + (a < 12 ? 0 : 12)); d.centre.push(to); d.lloc.push(b % 4); for (let k = 0; k < 12; k++) { d.X[b * 24 + k] = brut * r(); d.X[b * 24 + 12 + k] = 0.1 * r(); } n.forEach((x, i) => { d.X[b * 24 + (f + x) % 12] += i === 3 ? 0.6 : 1; }); d.X[b * 24 + 12 + f] += 1; }
  const M = S.troba(d, [0, 32, 64].map(b => ({ b0: b, b1: b + 32, l: 0, to: b < 64 ? 0 : 2 }))); prova('les mateixes cada vegada', M.slice(0, 32).join() === M.slice(32, 64).join() && M.slice(0, 32).join() === M.slice(64).join() && M.some(x => x), [0, 4, 8, 12].map(b => G.nomAcord(d.acord[b], 0, M[b])).join(', '));
}
console.log(mal ? mal + ' casos malament' : 'Sèptimes i suspesos: tots els casos correctes'); process.exit(mal ? 1 : 0);
