// El motor sencer amb cançons sintètiques: encert mínim en cada situació. node tests/test-motor.js
const A = require('../js/motor/analisi.js'), G = require('../js/motor/graus.js'), { canço } = require('./sintetitza.js');
const CASOS = [
  ['bucle I V vi IV', { centre: 'Do major', graus: 'I V vi IV' }, 95, 95],
  ['desafinada 35 centèsimes', { centre: 'La♭ major', graus: 'I vi IV V', bpm: 122, desafina: 35 }, 95, 95],
  ['menor amb la sensible', { centre: 'La menor', graus: 'i VI III V', bpm: 88 }, 95, 95],
  ['menor, dues cadències amb la sensible', { centre: 'Mi menor', graus: 'i iv i V', bpm: 110 }, 95, 95],
  // una dominant secundària cap al vi no ha de fer creure que la cançó és menor
  ['major amb V/vi a cada volta', { centre: 'Sol major', graus: 'I V vi IV I V/vi vi V', bpm: 96 }, 95, 95],
  // sense la sensible, el centre és ambigu de debò (Mi menor o Sol major): només es demanen els acords
  ['menor sense la sensible', { centre: 'Mi menor', graus: 'i VI III VII', bpm: 96 }, 95, 0],
  ['ii V I amb dos acords per compàs', { centre: 'Fa major', graus: 'I | vi | ii V | I', bpm: 84 }, 85, 95],
  ['dominant secundària i iv', { centre: 'Sol major', graus: 'I V/vi vi IV iv I', bpm: 104 }, 90, 95],
  ['compàs de 3', { centre: 'Re major', graus: 'I IV V I', bpm: 132, compas: 3 }, 90, 95],
  ['sense greus', { centre: 'Si♭ major', graus: 'I V vi IV', greus: 0, bpm: 110 }, 90, 95],
  ['molt soroll', { centre: 'Mi major', graus: 'I IV vi V', soroll: 0.2, bpm: 100 }, 85, 95],
  ['modulació una tercera amunt', { graus: [['Do major', 'I V vi IV', 12], ['Mi♭ major', 'I V vi IV', 12]], bpm: 120, segons: 48 }, 90, 85],
];
let mal = 0;
for (const [nom, op, minA, minC] of CASOS) {
  const c = canço(op), t = Date.now(), p = A.prepara(c.mostres, c.freq), r = A.analitza(p), z = A.puntua(r, c.real), ok = z.acords >= minA && z.centre >= minC && r.compas === (op.compas || 4); if (!ok) mal++;
  console.log((ok ? 'bé   ' : 'MAL  ') + nom.padEnd(42), 'acords', String(z.acords).padStart(5), ' centre', String(z.centre).padStart(5), ' ' + G.nomCentre(r.centre[0]), ' tempo', r.bpm, 'compàs', r.compas, 'fase', r.fase, 'afinació', r.afinacio, (Date.now() - t) + ' ms');
}
// el croma comprimit del JSON dona el mateix resultat que el d'origen
const D = require('../js/motor/descodifica.js'), TA = require('../js/motor/taules.js'), c = canço({ centre: 'Do major', graus: 'I V vi IV' }), r = A.analitza(A.prepara(c.mostres, c.freq)), q = A.desempaqueta(r.croma), z = D.descodifica(q.X, q.L, TA, {}); let dif = 0; z.acord.forEach((a, i) => { if (a !== r.acord[i]) dif++; });
if (dif > q.L * 0.02) mal++; console.log((dif > q.L * 0.02 ? 'MAL  ' : 'bé   ') + 'croma comprimit: ' + dif + ' pulsacions diferents de ' + q.L);
console.log(mal ? mal + ' casos malament' : 'Motor: tots els casos correctes'); process.exit(mal ? 1 : 0);
