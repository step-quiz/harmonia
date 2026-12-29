// El que es veu, sense navegador: els noms segons els ajustos, el bucle d'una gravació curta i el rellotge del vídeo. node tests/test-interficie.js
global.window = {}; global.document = { dispatchEvent() {} }; global.CustomEvent = class {}; window.HARMONIA = { graus: require('../js/motor/graus.js') };
for (const f of ['ajustos', 'graella', 'estructura']) require('../js/' + f + '.js');
const H = window.HARMONIA, A = H.ajustos, S = H.estructura, G = H.graus; let mal = 0;
function igual(que, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { mal++; console.log('MAL', que, JSON.stringify(a), 'i havia de ser', JSON.stringify(b)); } }
function peça(centre, text, op) { const k = G.llegeixCentre(centre), p = Object.assign({ acord: [], centre: [], matis: [], baix: [], temps: [0], compas: 4, fase: 0, parts: null }, op); for (const x of text.split(' ')) { const [g, n] = x.split(':'), a = G.llegeixComplet(g, k); for (let i = 0; i < n; i++) { p.acord.push(a.a); p.centre.push(k); p.matis.push(a.matis); p.baix.push(a.baix); p.temps.push(p.temps.length / 2); } } return p; }

// Noms
const N = (g, k) => { const a = G.llegeixComplet(g, k); return [A.acord(a.a, k, a.matis, a.baix), A.noms(a.a, k, undefined, a.matis, a.baix).gran, A.noms(a.a, k, undefined, a.matis, a.baix).petit]; };
igual('graus, Do', N('V7/3', 7), ['Re7/Fa♯', 'V<sup>7</sup>', 'Re7/Fa♯']);
A.posa('gran', 'acords'); igual('acords, Do', N('ii7', 7), ['La m7', 'La\u2009m<sup>7</sup>', 'ii<sup>7</sup>']); igual('acords amb baix', N('V7/3', 7)[1], 'Re<sup>7</sup><wbr>/Fa♯'); igual('cap acord', A.noms(-1, 0), { gran: '—', petit: '' });
A.posa('noms', 'c'); igual('acords, C', [N('ii7', 7)[0], N('V7/3', 7)[1], N('Isus4', 0)[0], N('IVmaj7', 0)[0], N('bVII', 0)[0]], ['Am7', 'D<sup>7</sup><wbr>/F♯', 'Csus4', 'Fmaj7', 'B♭']); igual('centre', [A.centre(23), A.centre(8)], ['B menor', 'A♭ major']);
igual('el motor no se n\'adona', [G.nomAcord(21, 7, '7'), G.nomCentre(23)], ['La m7', 'Si menor']); igual('el que es veu es pot tornar a escriure', G.llegeixComplet(A.acord(2, 7, '7', 3), 7), { a: 2, matis: '7', baix: 3 });
A.posa('noms', 'do'); A.posa('gran', 'graus'); A.posa('vista', 'sencera'); igual('vista', A.val('vista'), 'sencera');

// Bucle: [compassos d'una volta, vegades, torna a començar]
const V = (p) => { const v = S.volta(p); return v && [v.n, v.vegades, v.resta]; }, B = 'I:4 V:4 vi:4 IV:4';
igual('tres voltes', V(peça('Do major', [B, B, B].join(' '))), [4, 3, false]); igual('dues i mitja', V(peça('Do major', [B, B, 'I:4 V:4'].join(' '))), [4, 2, true]);
igual('una i mitja no és un bucle', V(peça('Do major', B + ' I:4 V:4')), null); igual('una volta diferent', V(peça('Do major', [B, B, 'I:4 V:4 vi:4 iv:4'].join(' '))), null); igual('un matís diferent', V(peça('Do major', B + ' I:4 V7:4 vi:4 IV:4')), null);
igual('un sol acord', V(peça('Do major', 'I:32')), [1, 8, false]); igual('l\'últim compàs, tallat', V(peça('Do major', B + ' I:4 V:4 vi:4 IV:1')), [4, 2, false]);
const an = peça('Do major', 'IV:1 ' + B + ' ' + B, { fase: 3 }); igual('amb un temps abans del compàs 1', V(an), [4, 2, false]); igual('i les seves voltes', S.seguit(an).map(t => [t.b0, t.b1]), [[0, 17], [17, 33]]);
const f1 = peça('Do major', 'I:3 V:4 vi:4 IV:4 ' + B, { fase: 1 }); igual('sense el primer temps del compàs 1', V(f1), [4, 2, false]); igual('i les seves voltes', S.seguit(f1).map(t => [t.b0, t.b1]), [[0, 15], [15, 31]]);
const p = peça('Do major', [B, B, 'I:4 V:2'].join(' ')), v = S.volta(p); p.acord.fill(5 + 12, 4, 8); S.propagaVolta(p, v, 4, 8); igual('un canvi va a totes les voltes', [p.acord[20], p.acord[36], V(p)], [17, 17, [4, 2, true]]);
const P = (l) => Object.assign(peça('Do major', [B, B, B].join(' ')), { parts: { trossos: l.map((x, i) => [16 * i, 16 * i + 16, x, 0]), noms: ['Estrofa', 'Tornada'], clares: [] } });
igual('una sola part repetida és un bucle', [!!S.bucle(P([0, 0, 0])), S.ambParts(P([0, 0, 0])), !!S.bucle(P([0, 1, 0])), S.ambParts(P([0, 1, 0]))], [true, false, false, true]); igual('els noms de les parts, per ordre', S.seguit(P([0, 1, 0])).map(t => t.sigla), ['V1', 'C', 'V2']);

// El rellotge del vídeo: lectures cada quart de segon, que arriben entre 20 i 180 ms tard; i un salt des dels botons del vídeo
require('../js/video.js'); const R = H.video.rellotge(); let pitjor = 0, ultim = null, vist = 0; for (let ms = 0; ms < 12000; ms += 16) { const real = ms < 6000 ? 40 + ms / 1000 : 90 + ms / 1000, k = Math.floor(ms / 250), tard = 20 + (k * 73) % 160; if (ms - 250 * k >= tard) ultim = (250 * k < 6000 ? 40 : 90) + k / 4; if (ultim === null) continue; const v = R.llegeix(ms, ultim); if (v !== null && (ms > 2000 && ms < 6000 || ms > 8000)) { vist++; pitjor = Math.max(pitjor, Math.abs(v - real)); } } igual('el rellotge del vídeo s\'equivoca de menys de 75 ms, amb lectures que arriben fins a 430 ms tard', [vist > 400, pitjor < 0.075], [true, true]);
console.log(mal ? mal + ' errors' : 'Interfície: bé'); process.exit(mal ? 1 : 0);
