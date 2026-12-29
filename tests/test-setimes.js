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
// Cançons amb sèptimes a tots els acords o només al V, tal com són i per un altaveu que fa cada nota més forta o més fluixa. Quatre de cada mena, perquè
// amb una de sola mana la sort: el V7 d'un bucle clar queda just al llindar
{
  const Z = [0, 1].map(() => ({ dites: 0, bones: 0, reals: 0 })), D = [[], []]; let matisos = true;
  for (const [nom, op] of [['ii7 V7 Imaj7 vi7', { centre: 'Fa major', graus: 'ii7 V7 Imaj7 vi7', bpm: 92, segons: 60 }], ['només el V7', { centre: 'Re major', graus: 'I vi IV V7', bpm: 104, segons: 60 }]]) {
    const b0 = Z.map(z => z.bones), r0 = Z.map(z => z.reals); for (const llavor of [1, 2, 3, 4]) {
      const c = canço(Object.assign({ llavor }, op)), p = A.prepara(c.mostres, c.freq), r = A.analitza(p); let v = 3;
      const g = Array.from({ length: 24 }, () => { v = (v * 16807) % 2147483647; return Math.exp(0.7 * (v / 2147483647 - 0.5)); }), q = A.desdetalla(A.detalla(p)); for (let i = 0; i < q.croma.n * 12; i++) { q.croma.A[i] *= g[i % 12]; q.croma.G[i] *= g[12 + i % 12]; }
      [r, A.analitza(q)].forEach((x, k) => { const z = compta(x, c.real); for (const m in Z[k]) Z[k][m] += z[m]; matisos = matisos && x.matis.length === x.acord.length && x.matis.every((m, i) => m === '' || m === '7' || ['maj7', 'sus4', '11'].includes(m) && x.acord[i] < 12); });
    } Z.forEach((z, k) => D[k].push(`${nom} ${z.bones - b0[k]} de ${z.reals - r0[k]}`));
  }
  ['amb sèptimes, vuit cançons', '  i per un altaveu'].forEach((nom, k) => prova(nom, Z[k].bones >= 0.95 * Z[k].dites && Z[k].bones >= [0.5, 0.4][k] * Z[k].reals, `n'encerta ${Z[k].bones} de ${Z[k].dites}; n'hi ha ${Z[k].reals} (${D[k].join(', ')})`));
  prova('  un matís per pulsació, i cap menor és maj7', matisos);
}
// Els suspesos, a tot un compàs o a mig: la fonamental és la del baix, i Fa/Sol no és Fa. Quatre cançons de cada mena, perquè amb una de sola mana la sort
{
  const T = { dits: 0, bons: 0, reals: 0, mena: 0, baix: 0 }, es = m => /sus|11/.test(m), D = [];
  for (const [nom, op] of [['I vi ii V11', { centre: 'Do major', graus: 'I vi ii V11', bpm: 90, segons: 64, greus: 2 }], ['Isus4 I IV V', { centre: 'Re major', graus: 'Isus4 I IV V', bpm: 100, segons: 60 }], ['V11 V a cada compàs', { centre: 'Sol major', graus: 'I | IV | I | V11 V', bpm: 84, segons: 64 }]]) {
    let b0 = T.bons, r0 = T.reals; for (const llavor of [1, 2, 3, 4]) {
      const c = canço(Object.assign({ llavor }, op)), r = A.analitza(A.prepara(c.mostres, c.freq));
      r.acord.forEach((a, i) => { const t = (r.temps[i] + r.temps[i + 1]) / 2, j = c.real.temps.findIndex((x, k) => t >= x && t < c.real.temps[k + 1]); if (j < 0) return; const x = es(c.real.matis[j]), y = es(r.matis[i]); T.reals += x; T.dits += y; if (y && r.baix[i]) T.baix++; if (x && y && a === c.real.acord[j]) { T.bons++; T.mena += r.matis[i] === c.real.matis[j]; } });
    } D.push(`${nom} ${T.bons - b0} de ${T.reals - r0}`);
  }
  prova('amb suspesos, dotze cançons', T.bons >= 0.9 * T.dits && T.bons >= 0.7 * T.reals && T.mena >= 0.9 * T.bons && !T.baix, `n'encerta ${T.bons} de ${T.dits}; n'hi ha ${T.reals} (${D.join(', ')}); sus4 o 11, bé ${T.mena}`);
}
// La mateixa part, les mateixes sèptimes totes les vegades, encara que una soni més bruta o en un altre to
{
  const L = 96, d = { L, acord: [], centre: [], lloc: [], X: new Float32Array(L * 24) }; let v = 9; const r = () => (v = (v * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < L; b++) { const to = b < 64 ? 0 : 2, a = [14, 7, 0, 21][Math.floor(b / 4) % 4], f = (a + to) % 12, n = [0, a < 12 ? 4 : 3, 7, a === 0 ? 11 : 10], brut = b >= 32 && b < 64 ? 0.5 : 0.1; d.acord.push(f + (a < 12 ? 0 : 12)); d.centre.push(to); d.lloc.push(b % 4); for (let k = 0; k < 12; k++) { d.X[b * 24 + k] = brut * r(); d.X[b * 24 + 12 + k] = 0.1 * r(); } n.forEach((x, i) => { d.X[b * 24 + (f + x) % 12] += i === 3 ? 0.6 : 1; }); d.X[b * 24 + 12 + f] += 1; }
  const M = S.troba(d, [0, 32, 64].map(b => ({ b0: b, b1: b + 32, l: 0, to: b < 64 ? 0 : 2 }))); prova('les mateixes cada vegada', M.slice(0, 32).join() === M.slice(32, 64).join() && M.slice(0, 32).join() === M.slice(64).join() && M.some(x => x), [0, 4, 8, 12].map(b => G.nomAcord(d.acord[b], 0, M[b])).join(', '));
}
console.log(mal ? mal + ' casos malament' : 'Sèptimes i suspesos: tots els casos correctes'); process.exit(mal ? 1 : 0);
