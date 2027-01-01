// El qüestionari, sense navegador: el banc, les caselles, els acords per triar i l'eina de quadrar el vídeo. node tests/test-quiz.js
global.window = {}; global.document = { dispatchEvent() {} }; global.CustomEvent = class {}; window.HARMONIA = { graus: require('../js/motor/graus.js'), json: require('../js/motor/json.js') };
for (const f of ['ajustos', 'graella', 'banc', 'quiz']) require('../js/' + f + '.js');
const fs = require('fs'), path = require('path'), H = window.HARMONIA, G = H.graus, Q = H.quiz, A = H.ajustos; let mal = 0;
function bé(que, si, mes) { if (!si) { mal++; console.log('MAL', que, mes === undefined ? '' : JSON.stringify(mes)); } }
function igual(que, a, b) { bé(que, JSON.stringify(a) === JSON.stringify(b), [a, 'i havia de ser', b]); }
let llavor = 7; const atzar = (n) => (llavor = llavor * 48271 % 2147483647) % n;

// ── El banc
const B = H.banc = H.banc || require('../js/banc.js').banc; bé('js/banc.js és el que fa tools/banc.js', require('../tools/banc.js') === fs.readFileSync(path.join(__dirname, '..', 'js', 'banc.js'), 'utf8'));
igual('cada cançó, una vegada', new Set(B.map(c => c.id)).size, B.length); bé('alguna cançó per a tothom', B.some(c => c.quadrat || c.audio));
for (const c of B) {
  const p = H.json.peça(c.temps, c.real), [b0, b1] = c.tros, n = (b1 - b0) / p.compas, k = p.centre[b0], P = Q.volta(p, b0, b1), C = Q.caselles(p, b0, P), F = Q.fitxes(C, k), R = Q.descans(p, b0, b1);
  bé(c.id + ': entre 4 i 8 compassos sencers', Number.isInteger(n) && n >= 4 && n <= 8 && (b0 + p.fase) % p.compas === 0 && b1 <= p.acord.length, n);
  for (let b = b0; b < b1; b++) { bé(c.id + ': un acord a cada pulsació, i un sol centre', p.acord[b] >= 0 && p.centre[b] === k, b); bé(c.id + ': repetir la volta dona el tros', p.acord[b] === p.acord[b0 + (b - b0) % P], b); }
  // «Què són els números?» diu «és la 4a nota de l'escala»: no pot sortir cap grau alterat ni cap dominant secundària
  for (const a of F) bé(c.id + ': només graus de l\'escala', /^[IiVv]+$/.test(G.nomGrau(a, k)), G.nomGrau(a, k));
  igual(c.id + ': on descansa, sona la tònica', p.acord[p.temps.findIndex(t => t > R[1] - 0.5) - 1], k); bé(c.id + ': el tros per sentir-ho', R[1] - R[0] > 5 && R[1] - R[0] < 10, R);
  bé(c.id + ': les seves dades', c.titol && c.artista && /\.$/.test(c.diu));
  if (c.audio) bé(c.id + ': el seu so', fs.existsSync(path.join(__dirname, '..', c.audio)) && !c.video);
  else bé(c.id + ': el seu vídeo', [null, 'micro', 'dit'].includes(c.quadrat) && /^[\w-]{11}$/.test(c.video.id) && Number.isFinite(c.video.inici) && /^(quan|al) /.test(c.comenca));
  // A.notes canvia els noms de les notes d'una frase: no hi pot haver cap altra paraula que comenci igual
  bé(c.id + ': els noms de les notes, a la frase', !/\b(Do|Re|Mi|Fa|Sol|La|Si)(?=[a-zà-ú])/.test(c.diu) && !/\b(La|Si|Mi|Do) (?!major|menor|a )/.test(c.diu), c.diu);
}
igual('voltes', B.map(c => Q.volta(H.json.peça(c.temps, c.real), ...c.tros)), [8, 32, 8, 16, 8, 8, 12, 16, 16, 32]);

// ── Caselles i acords per triar, amb peces inventades
const peça = (text, k, compas) => { const p = { acord: [], centre: [], matis: [], baix: [], temps: [0], compas: compas || 4, fase: 0 }; for (const x of text.split(' ')) { const [g, n] = x.split(':'), a = G.llegeixComplet(g, k); for (let i = 0; i < +n; i++) { p.acord.push(a.a); p.centre.push(k); p.matis.push(a.matis); p.baix.push(a.baix); p.temps.push(p.temps.length * 0.5); } } return p; };
const cas = (p) => Q.caselles(p, 0, Q.volta(p, 0, p.acord.length)).map(x => [x.b, x.n, x.c, G.nomGrau(x.a, p.centre[0])].join(' '));
igual('un acord de dos compassos són dues caselles', cas(peça('I:8 IV:4 V:4', 0)), ['0 4 0 I', '4 4 1 I', '8 4 2 IV', '12 4 3 V']); igual('un canvi a mig compàs', cas(peça('I:6 V:2 I:6 V:2', 0)), ['0 4 0 I', '4 2 1 I', '6 2 1 V']);
igual('un compàs repetit', cas(peça('i:2 VII:2 i:2 VII:2', 21)), ['0 2 0 i', '2 2 0 VII']); igual('de tres temps', cas(peça('I:3 vi:3 I:3 vi:3', 7, 3)), ['0 3 0 I', '3 3 1 vi']); igual('no es repeteix', Q.volta(peça('I:4 V:4 vi:4 IV:4', 0), 0, 16), 16);
for (let k = 0; k < 24; k++) for (let v = 0; v < 40; v++) {
  const C = Array.from({ length: 1 + atzar(6) }, () => ({ a: atzar(24) })), F = Q.fitxes(C, k), u = new Set(C.map(x => x.a));
  bé('hi ha totes les respostes, cap de repetida i alguna de sobres', [...u].every(a => F.includes(a)) && new Set(F).size === F.length && F.length >= 4 && F.length > u.size, [k, C, F]); bé('per ordre de grau', F.every((a, i) => !i || G.numero(F[i - 1], k) <= G.numero(a, k)), F);
}

// ── Quadrar el vídeo: tocs amb errors de mà de fins a 60 ms, algun de perdut, i un que cau fora
const q = peça('I:4 V:4 vi:4 IV:4 I:4 V:4 vi:4 IV:4', 0); let pitjor = 0;
for (let v = 0; v < 300; v++) {
  const bo = -3 + atzar(9000) / 100, b0 = 4 * atzar(3), U = []; for (let i = 0; i < 5; i++) if (!i || atzar(6)) U.push(bo + q.temps[b0 + 4 * i] + (atzar(121) - 60) / 1000); if (v % 3 === 0 && U.length > 3) U[2] += 0.4; pitjor = Math.max(pitjor, Math.abs(Q.tocs(U, q, b0) - bo));
}
bé('troba on comença la cançó', pitjor < 0.062, pitjor); igual('sense errors, exacte', Q.tocs([10, 12, 14, 16], q, 4), 8);
console.log(mal ? mal + ' errors' : 'Qüestionari: bé (' + B.length + ' cançons, ' + B.filter(c => c.quadrat).length + ' quadrades; quadrant amb el dit, com a molt ' + Math.round(1000 * pitjor) + ' ms d\'error)'); process.exit(mal ? 1 : 0);
