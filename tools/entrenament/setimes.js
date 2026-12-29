// Les sèptimes (js/motor/setimes.js) i els suspesos (descodifica.js) amb les 890 cançons de Billboard, que porten anotats els acords sencers.
// El crida setimes.py, que ajusta els arbres. Sol, diu com va el que es publica (o el d'una altra carpeta):
//   node tools/entrenament/setimes.js avalua /tmp/billboard [/tmp/harmonia-setimes]
//   node tools/entrenament/setimes.js trets /tmp/billboard /tmp/harmonia-setimes 5     # exporta els trets per a setimes.py
// Els trets els calcula el mateix codi que es publica: a trets-0.f32, de les cançons tal com són; a trets-1.f32…, passades per un altaveu inventat
// (cada nota, més forta o més fluixa; una mica de cua de l'acord anterior, i soroll). Una fila per tros: resposta (0 sense sèptima, 1 la menor, 2 la
// major, −1 si la tríada del motor no és bona o no se sap), l'acord, la cançó (g, a cancons.js), les pulsacions que dura i els trets.
// A la carpeta, taules-0.json i taules-1.json són els arbres ajustats sense les cançons de número parell i sense les de número senar.
const fs = require('fs'), path = require('path'), R = '../../js/motor/', D = require(R + 'descodifica.js'), P = require(R + 'parts.js'), S = require(R + 'setimes.js'), { cançons } = require('./cancons.js'), [mode, arrel, dir, altaveus] = process.argv.slice(2);

// «A:min7» → { q: 0–23, s: 0, 1 o 2 }. Si la sèptima només és al baix (La m/Sol), no compta: les dues respostes hi van bé
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function setima(nom) {
  const m = nom.match(/^([A-G])([#b]*):?([a-z]*)(\d*)(?:\((.*?)\))?(?:\/(.*))?$/); if (!m) return null;
  const f = (PC[m[1]] + [...m[2]].reduce((x, c) => x + (c === '#' ? 1 : -1), 0) + 12) % 12, tipus = m[3], n = +m[4] || 0, ext = (m[5] || '').split(','), menor = tipus === 'min';
  if (!['', 'maj', 'min'].includes(tipus) || !menor && [1, 5].includes(n)) return null;
  const s = tipus === 'maj' && n >= 7 || ext.includes('7') ? 2 : n >= 7 || ext.includes('b7') ? 1 : 0; return { q: f + (menor ? 12 : 0), s: s || !/^b?7$/.test(m[6] || '') ? s : -1 };
}
const lab = fs.existsSync(path.join(arrel, 'billboard-2.0.1-lab')) ? path.join(arrel, 'billboard-2.0.1-lab') : arrel;
function anotats(c) {
  const A = fs.readFileSync(path.join(lab, c.s.id, 'full.lab'), 'utf8').split('\n').filter(l => l.trim()).map(l => { const [a, b, n] = l.split('\t'); return [+a, +b, setima(n)]; });
  return c.s.b.map(([t, d, , , , q]) => { let m = 0, x = null; for (const [a, b, z] of A) { const u = Math.min(b, t + d) - Math.max(a, t); if (u > m) { m = u; x = z; } } return { q, s: x && m > d / 2 && x.q === q ? x.s : -1 }; });
}

let llavor = 1; function atzar() { llavor = (llavor + 0x6D2B79F5) | 0; let t = Math.imul(llavor ^ llavor >>> 15, 1 | llavor); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function normal() { return Math.sqrt(-2 * Math.log(1 - atzar())) * Math.cos(2 * Math.PI * atzar()); }
function altaveu(X, L) {
  const g = Array.from({ length: 24 }, (_, k) => Math.exp(normal() * (k < 12 ? 0.3 : 0.7))), cua = 0.3 * atzar(), Y = new Float32Array(L * 24); let m = 0;
  for (let i = 0; i < L * 24; i++) { Y[i] = X[i] * g[i % 24] + (i >= 24 ? cua * X[i - 24] * g[i % 24] : 0); m += Y[i] / (L * 24); }
  const s = 0.15 * atzar() * m; for (let i = 0; i < L * 24; i++) Y[i] += s * Math.max(0, 1 + 0.3 * normal()); return Y;
}
// Tot el que demana setimes.js: els acords com els deixa el motor i el so de cada part, fent la mitjana de les vegades que surt
function prepara(c) { const q = P.troba(Object.assign({ compassos: c.B }, c.d)), acord = q ? q.acord : c.d.acord; return { parts: q && q.trossos, d: { L: c.L, acord, centre: c.d.centre, X: q ? P.ajunta(q.trossos, c.d.X, acord) : c.d.X, lloc: c.s.b.map(b => b[2]) } }; }

if (mode === 'trets') {
  const F = Array.from({ length: 1 + (+altaveus || 0) }, () => []); let w = 0;
  for (const c of cançons(arrel)) {
    const { d } = prepara(c), V = anotats(c); F.forEach((f, k) => {
      for (const t of S.trets(k ? Object.assign({}, d, { X: altaveu(d.X, d.L) }) : d)) {
        const v = V.slice(t.b0, t.b1), z = [0, 0, 0]; let bones = 0; v.forEach(x => { if (x.q === t.a) { bones++; if (x.s >= 0) z[x.s]++; } });
        const m = Math.max(...z); w = t.x.length + 4; f.push(2 * bones > t.b1 - t.b0 && m ? z.indexOf(m) : -1, t.a, c.g, t.b1 - t.b0, ...t.x);
      }
    });
  }
  fs.mkdirSync(dir, { recursive: true }); F.forEach((f, k) => fs.writeFileSync(path.join(dir, 'trets-' + k + '.f32'), Buffer.from(Float32Array.from(f).buffer))); console.log(JSON.stringify({ files: F[0].length / w, columnes: w, copies: F.length }));
} else {
  const NOM = ['7', 'maj7', 'm7', 'suspès'], quins = [['tal com són', 0], ['per un altaveu inventat', 1]], Z = quins.map(() => NOM.map(() => ({ dit: 0, be: 0, hi: 0 }))), mal = quins.map(() => []);
  for (const c of cançons(arrel)) {
    if (dir) S.posaTaules(JSON.parse(fs.readFileSync(path.join(dir, 'taules-' + c.g % 2 + '.json')))); const { d, parts } = prepara(c), V = anotats(c);
    quins.forEach(([, k], j) => {
      const e = k ? Object.assign({}, d, { X: altaveu(d.X, d.L) }) : d, U = D.suspesos(e, 1, c.T), M = S.troba(e, parts).map((m, i) => U[i] ? '' : m); let n = 0;
      c.s.b.forEach((b, i) => { const z = Z[j][3], hi = b[6] >= 24; if (hi) z.hi++; if (U[i] && b[6] >= 0) { z.dit++; if (hi && b[6] - 24 === d.acord[i]) z.be++; } });
      V.forEach((v, i) => { if (v.s < 0 || v.q !== d.acord[i]) return; const h = M[i] === '' ? 0 : M[i] === '7' ? 1 : 2, q = s => v.q >= 12 ? 2 : s - 1; if (h) { Z[j][q(h)].dit++; if (h === v.s) Z[j][q(h)].be++; else n++; } if (v.s) Z[j][q(v.s)].hi++; }); mal[j].push(n / d.L);
    });
  }
  const pc = (a, b) => (100 * a / Math.max(1, b)).toFixed(0).padStart(3) + ' %', suma = (z, k) => z.reduce((s, x) => s + x[k], 0);
  quins.forEach(([nom], j) => {
    console.log(nom + ': de les que diu, són bones; i de les que hi ha, en troba'); Z[j].forEach((z, k) => console.log('  ' + NOM[k].padEnd(9) + pc(z.be, z.dit) + pc(z.be, z.hi)));
    const s7 = Z[j].slice(0, 3); console.log('  sèptimes ' + pc(suma(s7, 'be'), suma(s7, 'dit')) + pc(suma(s7, 'be'), suma(s7, 'hi')) + '   cançons amb més d\'un 5 % del temps mal dit: ' + pc(mal[j].filter(x => x > 0.05).length, mal[j].length));
  });
}
