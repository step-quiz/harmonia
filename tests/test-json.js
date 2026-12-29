// El JSON del mode learn: escriure i tornar a llegir dona el mateix. node tests/test-json.js
const A = require('../js/motor/analisi.js'), J = require('../js/motor/json.js'), { canço } = require('./sintetitza.js'); let mal = 0;
function igual(a, b, que) { if (JSON.stringify(a) !== JSON.stringify(b)) { mal++; console.log('MAL', que, JSON.stringify(a).slice(0, 200), '≠', JSON.stringify(b).slice(0, 200)); } }
for (const op of [{ centre: 'Do major', graus: 'I V/vi vi IV iv V/V V' }, { centre: 'La menor', graus: 'i ii° V i VII III | iv V/iv' }, { centre: 'Fa major', graus: 'ii7 V7 Imaj7 vi7' }, { graus: [['Do major', 'I IV', 6], ['La♭ major', 'I V', 20]] }]) {
  const c = canço(Object.assign({ segons: 30 }, op)), r = A.analitza(A.prepara(c.mostres, c.freq)), L = r.acord.length, p = { temps: r.temps, compas: r.compas, fase: r.fase, acord: [], centre: [], matis: [], baix: [] };
  for (let i = 0; i < L; i++) { const j = Math.min(c.real.acord.length - 1, i); p.acord.push(i % 17 === 16 ? -1 : c.real.acord[j]); p.centre.push(c.real.centre[j]); const z = p.acord[i] < 0; p.matis.push(z ? '' : ['', '', '7', 'sus4', 'maj7'][Math.floor(i / 4) % 5]); p.baix.push(z ? 0 : [0, 3, 0, 5][Math.floor(i / 4) % 4]); }
  const o = JSON.parse(JSON.stringify(J.escriu({ id: 'x', titol: 'Prova «1»', artista: '', durada: 30, quan: '2026-12-27', origen: 'micro', resultat: r, peça: p, punts: A.puntua(r, p) }))), v = J.llegeix(o);
  igual(v.real.acord, p.acord, 'acords'); igual(v.real.centre, p.centre, 'centres'); igual(v.real.matis, p.matis, 'matisos'); igual(v.real.baix, p.baix, 'baix'); igual(v.motor.baix, r.baix, 'baix del motor'); igual(v.motor.matis, r.matis, 'matisos del motor'); igual(v.motor.acord, r.acord, 'acords del motor'); igual(v.motor.centre, r.centre, 'centres del motor'); igual(v.real.temps.map(x => Math.round(x * 100)), p.temps.map(x => Math.round(x * 100)), 'temps');
}
console.log(mal ? mal + ' errors' : 'JSON: anada i tornada correcta'); process.exit(mal ? 1 : 0);
