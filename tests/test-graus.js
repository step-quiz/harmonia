// Noms i lectura de graus. Es passa amb: node tests/test-graus.js
const G = require('../js/motor/graus.js'); let mal = 0, n = 0;
function igual(a, b, que) { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { mal++; console.log('MAL', que, '→', JSON.stringify(a), 'i havia de ser', JSON.stringify(b)); } }
const DoM = 0, LaM_ = 8, Lam = 21, Dom = 12, ReM = 2;
igual(G.nomCentre(8), 'La♭ major', 'centre 8'); igual(G.nomCentre(13), 'Do♯ menor', 'centre 13');
igual([0, 7, 21, 5].map(a => G.nomGrau(a, DoM)), ['I', 'V', 'vi', 'IV'], 'I V vi IV');
igual([21, 5, 0, 7].map(a => G.nomGrau(a, Lam)), ['i', 'VI', 'III', 'VII'], 'el mateix bucle en La menor');
igual(G.nomAcord(1, LaM_), 'Re♭', 'IV de La♭'); igual(G.nomAcord(16, 0), 'Mi m', 'iii de Do'); igual(G.nomAcord(6, ReM), 'Fa♯', 'III de Re'); igual(G.nomAcord(4, Lam), 'Mi', 'V de La menor');
igual(G.nomGrau(2, DoM, 7), 'V/V', 'V/V'); igual(G.nomGrau(4, DoM, 21), 'V/vi', 'V/vi'); igual(G.nomGrau(4, DoM, 5), 'III', 'III que no resol'); igual(G.nomGrau(0, DoM, 5), 'I', 'I cap a IV no és V/IV'); igual(G.nomGrau(7, Lam, 0), 'VII', 'VII cap a III');
igual(G.nomGrau(0 + 0, Dom + 0, 17), 'V/iv', 'Do major cap a Fa menor en Do menor'); igual(G.numero(2, DoM, 7), 5, 'color del V/V'); igual(G.numero(10, DoM), 7, 'número del ♭VII');
const prog = (t, c) => { const r = G.llegeixProgressio(t, c); return r.error ? r : { compassos: r.compassos.map(x => x.map(y => y.a)) }; };
igual(prog('I V vi IV', DoM), { compassos: [[0], [7], [21], [5]] }, 'sense barres');
igual(prog('| I | V | vi | IV V |', DoM), { compassos: [[0], [7], [21], [5, 7]] }, 'amb barres');
igual(prog('i – VI – III – VII', Lam), { compassos: [[21], [5], [0], [7]] }, 'guions'); igual(prog('i bVI bIII bVII', Lam), { compassos: [[21], [5], [0], [7]] }, 'bemolls en menor');
igual(prog('I % V/V V7', DoM), { compassos: [[0], [0], [2], [7]] }, '% i V/V'); igual(prog('Do Sol La m Fa', DoM), { compassos: [[0], [7], [21], [5]] }, 'noms'); igual(prog('C G Am F', DoM), { compassos: [[0], [7], [21], [5]] }, 'xifrat');
igual(prog('I X', DoM), { error: 'X' }, 'error'); igual(G.llegeixAcord('iv', DoM), 17, 'iv'); igual(G.llegeixAcord('V7/ii', DoM), 9, 'V7/ii'); igual(G.llegeixAcord('ii°', Lam), 35, 'ii°'); igual(G.llegeixAcord('vii°', Lam), 32, 'vii° de La menor'); igual(G.llegeixAcord('♭VII', DoM), 10, '♭VII'); igual(G.llegeixAcord('F#m7', DoM), 18, 'F#m7'); igual(G.llegeixAcord('Sib', DoM), 10, 'Sib'); igual(G.llegeixAcord('Cmaj7', DoM), 0, 'Cmaj7');
igual(G.llegeixCentre('La menor'), 21, 'La menor'); igual(G.llegeixCentre('Mi♭ major'), 3, 'Mi♭ major'); igual(G.llegeixCentre('Bb'), 10, 'Bb');
// matisos i baix
igual(G.llegeixComplet('V7/3', DoM), { a: 7, matis: '7', baix: 3 }, 'V7/3'); igual(G.llegeixComplet('V7/vi/3', DoM), { a: 4, matis: '7', baix: 3 }, 'V7/vi/3'); igual(G.llegeixComplet('Do/Mi', DoM), { a: 0, matis: '', baix: 3 }, 'Do/Mi'); igual(G.llegeixComplet('Lam7/Sol', DoM), { a: 21, matis: '7', baix: 7 }, 'Lam7/Sol'); igual(G.llegeixComplet('Fmaj7', DoM), { a: 5, matis: 'maj7', baix: 0 }, 'Fmaj7'); igual(G.llegeixComplet('IVadd9', DoM), { a: 5, matis: 'add9', baix: 0 }, 'IVadd9');
igual(G.llegeixComplet('Si♭/Do', 10), { a: 0, matis: '11', baix: 0 }, 'Si♭/Do = Do11'); igual(G.llegeixComplet('Cm7/F', 10), { a: 5, matis: '11', baix: 0 }, 'Cm7/F = Fa11'); igual(G.llegeixComplet('II11', 10), { a: 0, matis: '11', baix: 0 }, 'II11'); igual(G.llegeixComplet('Do/Fa', 0), null, 'Do/Fa no és cap inversió'); igual(G.nomAcord(0, 10, '11', 0), 'Do11', 'Do11');
igual(G.nomAcord(8, 1, '', 3), 'La♭/Do', 'V amb la tercera al baix, en Re♭'); igual(G.nomAcord(17, 0, '7', 3), 'Fa m7/La♭', 'Fa m7/La♭'); igual(G.nomAcord(0, 0, 'maj7', 7), 'Do maj7/Si', 'Domaj7/Si'); igual(G.ambMatis('V/vi', '7', 3), 'V7/vi/3', 'escriu V7/vi/3'); igual(G.ambMatis('IV', 'add9', 0), 'IVadd9', 'escriu IVadd9');
// anada i tornada: cada acord de la paleta es torna a llegir igual, en tots els centres
for (let c = 0; c < 24; c++) for (const a of G.paleta(c)) { igual(G.llegeixAcord(G.nomGrau(a, c), c), a, 'grau ' + G.nomGrau(a, c) + ' en ' + G.nomCentre(c)); igual(G.llegeixAcord(G.nomAcord(a, c), c), a, 'nom ' + G.nomAcord(a, c) + ' en ' + G.nomCentre(c)); }
// Tot nom que escriu la pàgina s'ha de poder tornar a llegir, també amb matís i amb el baix
for (let c = 0; c < 24; c++) for (let a = 0; a < 36; a++) for (const m of ['', '7', 'maj7', 'sus4', 'add9']) for (const b of [0, 3, 5, 7]) if (b < 7 || /7/.test(m)) { const r = G.llegeixComplet(G.nomAcord(a, c, m, b), c); igual([r.a, r.matis, r.baix].join(), [a, m, b].join(), G.nomAcord(a, c, m, b)); }
console.log(mal ? mal + ' errors de ' + n : 'Graus: ' + n + ' comprovacions correctes'); process.exit(mal ? 1 : 0);
