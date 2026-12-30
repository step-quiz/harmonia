// Les parts de la cançó: que el motor les trobi, i que la pàgina les pugui canviar. node tests/test-parts.js
const A = require('../js/motor/analisi.js'), J = require('../js/motor/json.js'), G = require('../js/motor/graus.js'), P = require('../js/motor/parts.js'), { canço } = require('./sintetitza.js'); let mal = 0;
function prova(nom, be, diu) { if (!be) mal++; console.log((be ? 'bé   ' : 'MAL  ') + nom + (diu ? ': ' + diu : '')); }
const V = 'I IV vi V', C = 'IV V iii vi', B = 'ii V iii vi ii II V V';

// Intro, estrofa, tornada, estrofa, tornada, pont i tornada, amb sis segons de silenci al davant i vuit al darrere
{
  const mapa = [[4, 'I'], [8, V], [8, C], [8, V], [8, C], [8, B], [8, C]], bpm = 112, bar = 240 / bpm, c = canço({ graus: mapa.map(([n, g]) => ['Do major', g, n]), bpm, segons: 52 * bar, soroll: 0.05, abans: 6, llavor: 5 });
  const x = new Float32Array(c.mostres.length + 8 * c.freq); x.set(c.mostres); let v = 7; for (let i = c.mostres.length; i < x.length; i++) { v = (v * 16807) % 2147483647; x[i] = 0.004 * (v / 2147483647 - 0.5); }
  const r = A.analitza(A.prepara(x, c.freq)), z = A.puntua(r, c.real), Q = r.parts.trossos, on = Q.map(t => (r.temps[t[0]] - 6) / bar), noms = Q.map(t => r.parts.noms[t[2]]), bons = [0, 4, 12, 20, 28, 36, 44];
  prova('silencis de les puntes', Math.abs(r.temps[0] - 6) < 1 && Math.abs(r.temps[r.temps.length - 1] - 6 - 52 * bar) < 1.5, `música de ${r.temps[0].toFixed(1)} a ${r.temps[r.temps.length - 1].toFixed(1)} s, de ${(x.length / c.freq).toFixed(1)}`);
  prova('acords de la cançó sencera', z.acords > 93, z.acords + ' %');
  prova('on comença cada part', on.length === 7 && on.every((u, i) => Math.abs(u - bons[i]) < 0.3), on.map(u => u.toFixed(1)).join(' '));
  prova('quines són la mateixa', Q.length === 7 && Q[1][2] === Q[3][2] && Q[2][2] === Q[4][2] && Q[2][2] === Q[6][2] && new Set(Q.map(t => t[2])).size === 4, Q.map(t => 'ABCDEF'[t[2]]).join(' ') + ' (' + noms.join(', ') + ')');
  prova('les parts cobreixen tota la peça', Q[0][0] === 0 && Q[Q.length - 1][1] === r.acord.length && Q.every((t, i) => !i || t[0] === Q[i - 1][1]));
  const p = { temps: r.temps, acord: r.acord, centre: r.centre, compas: r.compas, fase: r.fase, parts: r.parts }, o = JSON.parse(JSON.stringify(J.escriu({ id: 'x', durada: r.durada, resultat: r, peça: p }))), w = J.llegeix(o);
  prova('anada i tornada pel JSON', JSON.stringify(w.real.parts.trossos.map(t => [t[0], t[1], w.real.parts.noms[t[2]]])) === JSON.stringify(Q.map(t => [t[0], t[1], r.parts.noms[t[2]]])), JSON.stringify(o.real.parts[1]));
}
// L'última tornada, un to més amunt
{
  const c = canço({ graus: [['Do major', V, 8], ['Do major', C, 8], ['Do major', V, 8], ['Do major', C, 8], ['Re major', C, 8]], bpm: 104, segons: 40 * 240 / 104, llavor: 2 }), r = A.analitza(A.prepara(c.mostres, c.freq)), Q = r.parts.trossos, u = Q[Q.length - 1];
  prova('la tornada en un altre to és la mateixa part', Q.length === 5 && u[2] === Q[1][2] && u[3] === 2, Q.map(t => r.parts.noms[t[2]] + (t[3] ? ' +' + t[3] : '')).join(', '));
}
// Un acord mal sentit en una de tres vegades: manen les altres, si el so d'aquella no s'estima més el seu
{
  const L = 48, acord = [], X = new Float32Array(L * 24), L1 = new Float64Array(L * 24).fill(-6); for (let b = 0; b < L; b++) { acord.push([0, 5, 9 + 12, 7][Math.floor(b / 4) % 4]); L1[b * 24 + acord[b]] = -0.1; } acord[20] = 2; L1[20 * 24 + 2] = -3; L1[20 * 24 + acord[4]] = -1; acord[40] = 4; L1[40 * 24 + 4] = -0.1; L1[40 * 24 + acord[8]] = -9;
  const T = [0, 16, 32].map(b => ({ b0: b, b1: b + 16, l: 0, to: 0 })), r = P.iguala(T, { acord, seguretat: acord.map(() => 0.9), P: L1 });
  prova('iguala les vegades d\'una part', r.acord[20] === 5 && r.acord[40] === 4 && JSON.stringify(r.clares) === '[[40,41]]', G.nomGrau(2, 0) + ' → ' + G.nomGrau(r.acord[20], 0) + ', i ' + G.nomGrau(4, 0) + ' es queda');
}
// La pàgina (js/estructura.js), sense navegador: canviar, partir i ajuntar
{
  global.window = { HARMONIA: { graus: G, taller: {} } }; require('../js/ajustos.js'); require('../js/graella.js'); require('../js/estructura.js'); const H = window.HARMONIA, E = H.estructura;
  const nova = () => { const t = [], a = [], F = [[16, 'I'], [32, 'IV'], [32, 'V'], [32, 'IV'], [32, 'V'], [32, 'V']]; F.forEach(([n, g]) => { for (let i = 0; i < n; i++) a.push(g === 'I' ? 0 : [g === 'IV' ? 5 : 7, 0, 21, 2][Math.floor(i / 8)]); }); a.forEach((x, i) => t.push(i / 2)); t.push(a.length / 2);
    for (let i = 144; i < 176; i++) a[i] = P.puja(a[i], 2); return { temps: t, acord: a, centre: a.map((x, i) => i < 144 ? 0 : 2), matis: a.map(() => ''), baix: a.map(() => 0), compas: 4, fase: 0, parts: { trossos: [[0, 16, 0, 0], [16, 48, 1, 0], [48, 80, 2, 0], [80, 112, 1, 0], [112, 144, 2, 0], [144, 176, 2, 2]], noms: ['A', 'B', 'C'], clares: [] } }; };
  const mapa = p => p.parts.trossos.map(t => p.parts.noms[t[2]] + ':' + (t[1] - t[0]) / 4).join(' ');
  let p = nova(); p.acord[114] = 9; let L = E.llocs(p, 50, 51); p.acord[50] = 4; E.copiaA(p, L); prova('el que es canvia val per a les altres vegades que feien el mateix', p.acord[146] === 6 && p.acord[114] === 9 && p.acord[82] === 5, 'un to més amunt, ' + G.nomAcord(p.acord[146], 2));
  p = nova(); E.parteix(p, 1, 16); prova('partir una part', mapa(p) === 'A:4 B:4 C:4 D:8 B:4 C:4 D:8 D:8', mapa(p));
  E.ajunta(p, 1); prova('tornar-la a ajuntar', mapa(p) === mapa(nova()), mapa(p));
  p = nova(); E.ajunta(p, 1); prova('ajuntar-la amb la següent només on hi va', mapa(p) === 'A:4 B:16 B:16 C:8', mapa(p));
  prova('les parts es diuen A, B, C…, diguin el que diguin el motor o una cançó desada', E.copia({ trossos: [[0, 4, 2, 0], [4, 8, 0, 0], [8, 12, 2, 0]], noms: ['Intro', 'Estrofa', 'Tornada'] }).trossos.map(t => t[2]).join() === '0,1,0' && E.copia({ trossos: [[0, 4, 2, 0], [4, 8, 0, 0]], noms: ['Intro', 'Estrofa', 'Tornada'] }).noms.join() === 'A,B' && E.lletra(27) === 'AB');
  p = nova(); E.fusiona(p, 0, 1); prova('dir que dues són la mateixa', mapa(p) === 'A:4 A:8 B:8 A:8 B:8 B:8' && p.parts.noms.length === 2, mapa(p));
  p = nova(); E.mou(p, 2, -1); prova('una part comença un compàs abans, a tot arreu', mapa(p) === 'A:4 B:7 C:9 B:7 C:8 C:9', mapa(p));
  E.mou(p, 2, 1); prova('i tornar-ho enrere', mapa(p) === mapa(nova()), mapa(p));
  p = nova(); E.mou(p, 1, 1, 1); prova('només la segona vegada', mapa(p) === 'A:4 B:8 C:9 B:7 C:8 C:8', mapa(p));
  p = nova(); E.fusiona(p, 0, 1); E.mou(p, 0, 2, 0); prova('si la cançó comença amb la part, el que se\'n treu és una part nova', mapa(p) === 'A:2 B:2 B:8 C:8 B:8 C:8 C:8', mapa(p));
  p = nova(); prova('cap part no es queda sense compassos', E.mogudes(p, 1, -4) === null && E.mogudes(p, 1, -3) !== null && E.mogudes(p, 0, -1) === null && E.mogudes(p, 1, 8) === null && E.mou(p, 1, 8) === false && mapa(p) === mapa(nova()));
  p = nova(); p.fase = 2; E.quadra(p); E.mou(p, 1, 1); prova('amb un primer compàs incomplet, els talls són a les barres', p.parts.trossos.every((t, i) => !i || (t[0] + 2) % 4 === 0), p.parts.trossos.map(t => t[0]).join(' '));
  p = nova(); p.fase = 1; E.quadra(p); prova('moure els compassos mou les parts', p.parts.trossos.every((t, i) => !i || t[0] % 4 === 3) && p.parts.trossos[5][1] === 176, p.parts.trossos.map(t => t[0]).join(' '));
  p = nova(); p.acord[88] = 2; E.marca(p, 88, 92); const x = E.lletres(p), N = x.map(y => E.notes(p, H.graella.compassos(p), y)); prova('les diferències, amb paraules', N[1].join() === 'La 2a vegada, el compàs 7 és II I.' && N[2].join() === 'La 3a vegada, tot sona un to més amunt.', N.flat().join(' '));
  p = nova(); p.acord[88] = 2; p.acord[93] = 4; p.parts.clares.push([88, 94]); let R = E.perComparar(p, E.lletres(p)[1]); prova('les diferències per comparar d\'oïda: els compassos seguits, junts', R.length === 1 && JSON.stringify(R[0]) === '{"i":1,"m0":24,"m1":32,"t0":88,"t1":96,"num":7,"fi":8}', JSON.stringify(R));
  E.marca(p, 88, 96); prova('un cop comprovades, ja no es pregunten, però es continuen dient', E.perComparar(p, E.lletres(p)[1]).length === 0 && E.notes(p, H.graella.compassos(p), E.lletres(p)[1]).length === 2);
}
// La primera vegada d'una part pot portar coses al davant (una pulsació d'anacrusi i dos compassos solts) o començar a mig compàs. Es compara des d'on comença
{
  const E = window.HARMONIA.estructura, C = window.HARMONIA.graella.compassos, A8 = [0, 5, 7, 0, 9 + 12, 2 + 12, 7, 0], bloc = A8.flatMap(x => [x, x, x, x]), J = require('../js/motor/json.js');
  const peça = (davant, fase, ini) => { const a = davant.concat(bloc, bloc), n = davant.length + 32; return { temps: a.map((x, i) => i / 2).concat(a.length / 2), acord: a, centre: a.map(() => 0), matis: a.map(() => ''), baix: a.map(() => 0), seguretat: a.map(() => 1), compas: 4, fase, parts: { trossos: [[0, n, 0, 0].concat(ini ? [ini] : []), [n, n + 32, 0, 0]], noms: ['A'], clares: [] } }; };
  // el motor: a la pulsació 20 de la segona vegada hi sent un acord que el so no prefereix. Amb la primera a lloc, el corregeix; desquadrada, no podria
  const p = peça([7, 5, 5, 5, 5, 7, 7, 7, 7], 3, 9), L = p.acord.length, ac = p.acord.slice(), Q = new Float64Array(L * 24).fill(-5); p.acord.forEach((x, i) => { Q[i * 24 + x] = -0.5; }); ac[41 + 6] = 9;
  let r = P.iguala([{ b0: 0, b1: 41, ini: 9, l: 0, to: 0 }, { b0: 41, b1: 73, ini: 41, l: 0, to: 0 }], { acord: ac, P: Q }); prova('amb coses al davant de la primera vegada, s\'igualen des d\'on comença la part', r.acord.join() === p.acord.join() && !r.clares.length, r.clares.length + ' diferències clares');
  const bucle = E.lletres(p)[0]; prova('la pàgina en troba el mateix lloc', E.llocs(p, 13, 17).map(x => x.b0).join() === '13,45' && bucle.model[0] === 41, E.llocs(p, 13, 17).map(x => x.b0).join(' i '));
  prova('i diu què porta al davant', E.notes(p, C(p), bucle).join() === 'La 1a vegada, hi ha 2 compassos al davant: IV | V.', E.notes(p, C(p), bucle).join(' '));
  const q = JSON.parse(JSON.stringify(J.llegeix(J.escriu({ resultat: Object.assign({ centres: [], altres: p.acord.map(() => []) }, p, { croma: '' }), peça: p, revisio: null, durada: 40 })).real.parts.trossos)); prova('anada i tornada pel JSON, amb el començament', JSON.stringify(q) === '[[0,41,0,0,9],[41,73,0,0]]', JSON.stringify(q));
  E.parteix(p, 0, 16); prova('partir-la, des d\'on comença', p.parts.trossos.map(t => t[0]).join() === '0,25,41,57' && p.parts.trossos[0][4] === 9, p.parts.trossos.map(t => t[0]).join(' '));
  // comença al segon temps: li falta la primera pulsació
  const u = peça([], 1, 0); ['acord', 'centre', 'matis', 'baix', 'seguretat'].forEach(k => u[k].shift()); u.temps.pop(); u.parts.trossos = [[0, 31, 0, 0, -1], [31, 63, 0, 0]];
  prova('si li falta el primer temps, també', E.llocs(u, 3, 7).map(x => x.b0).join() === '3,35' && !E.notes(u, C(u), E.lletres(u)[0]).length, E.llocs(u, 3, 7).map(x => x.b0).join(' i '));
  u.fase = 0; E.quadra(u); u.fase = 1; E.quadra(u); prova('i en moure els compassos i tornar-los a lloc', JSON.stringify(u.parts.trossos) === '[[0,31,0,0,-1],[31,63,0,0]]', JSON.stringify(u.parts.trossos));
}
console.log(mal ? mal + ' casos malament' : 'Parts: tots els casos correctes'); process.exit(mal ? 1 : 0);
