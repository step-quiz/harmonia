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
igual(G.llegeixProgressio('I V vi IV', DoM), { compassos: [[0], [7], [21], [5]] }, 'sense barres');
igual(G.llegeixProgressio('| I | V | vi | IV V |', DoM), { compassos: [[0], [7], [21], [5, 7]] }, 'amb barres');
igual(G.llegeixProgressio('i – VI – III – VII', Lam), { compassos: [[21], [5], [0], [7]] }, 'guions'); igual(G.llegeixProgressio('i bVI bIII bVII', Lam), { compassos: [[21], [5], [0], [7]] }, 'bemolls en menor');
igual(G.llegeixProgressio('I % V/V V7', DoM), { compassos: [[0], [0], [2], [7]] }, '% i V/V'); igual(G.llegeixProgressio('Do Sol La m Fa', DoM), { compassos: [[0], [7], [21], [5]] }, 'noms'); igual(G.llegeixProgressio('C G Am F', DoM), { compassos: [[0], [7], [21], [5]] }, 'xifrat');
igual(G.llegeixProgressio('I X', DoM), { error: 'X' }, 'error'); igual(G.llegeixAcord('iv', DoM), 17, 'iv'); igual(G.llegeixAcord('V7/ii', DoM), 9, 'V7/ii'); igual(G.llegeixAcord('ii°', Lam), 35, 'ii°'); igual(G.llegeixAcord('vii°', Lam), 32, 'vii° de La menor'); igual(G.llegeixAcord('♭VII', DoM), 10, '♭VII'); igual(G.llegeixAcord('F#m7', DoM), 18, 'F#m7'); igual(G.llegeixAcord('Sib', DoM), 10, 'Sib'); igual(G.llegeixAcord('Cmaj7', DoM), 0, 'Cmaj7');
igual(G.llegeixCentre('La menor'), 21, 'La menor'); igual(G.llegeixCentre('Mi♭ major'), 3, 'Mi♭ major'); igual(G.llegeixCentre('Bb'), 10, 'Bb');
// anada i tornada: cada acord de la paleta es torna a llegir igual, en tots els centres
for (let c = 0; c < 24; c++) for (const a of G.paleta(c)) { igual(G.llegeixAcord(G.nomGrau(a, c), c), a, 'grau ' + G.nomGrau(a, c) + ' en ' + G.nomCentre(c)); igual(G.llegeixAcord(G.nomAcord(a, c), c), a, 'nom ' + G.nomAcord(a, c) + ' en ' + G.nomCentre(c)); }
console.log(mal ? mal + ' errors de ' + n : 'Graus: ' + n + ' comprovacions correctes'); process.exit(mal ? 1 : 0);
