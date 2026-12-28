// Les parts de la cançó (js/motor/parts.js) amb les 890 cançons de Billboard, que porten anotades les parts: lletra, nom i compassos.
// El crida parts.py, que ajusta els pesos. Sol, diu com va el que es publica (o el d'una altra carpeta):
//   node tools/entrenament/parts.js avalua /tmp/billboard [/tmp/harmonia-parts]
//   node tools/entrenament/parts.js talls|noms /tmp/billboard /tmp/harmonia-parts     # exporta els trets per a parts.py
// Fa servir /tmp/harmonia-meitat i /tmp/harmonia-altra (entrena.py --meitat i --altra): la xarxa dels acords no havia vist cap de les cançons.
// A la carpeta, taules-0.json i taules-1.json són els pesos ajustats sense les cançons de número parell i sense les de número senar.
const fs = require('fs'), path = require('path'), R = '../../js/motor/', D = require(R + 'descodifica.js'), P = require(R + 'parts.js'), [mode, arrel, dir] = process.argv.slice(2);
const SAL = fs.existsSync(path.join(arrel, 'billboard-2.0-salami_chords')) ? path.join(arrel, 'billboard-2.0-salami_chords') : arrel;
const NOM = { intro: 0, 'pre-intro': 0, verse: 1, 'pre-verse': 1, 'verse one': 1, 'verse two': 1, 'verse three': 1, 'verse four': 1, 'verse five': 1, chorus: 2, refrain: 2, 'chorus a': 2, 'chorus b': 2, 'pre-chorus': 3, prechorus: 3, 'pre chorus': 3, 'pre-chorus two': 3, bridge: 4, solo: 5, interlude: 5, instrumental: 5, 'instrumental break': 5, trans: 5, transition: 5, outro: 6, coda: 6, fadeout: 6, ending: 6 };
// Les parts anotades: { t, lletra (sense primes), nom (índex de NOMS, o −1) }
function anotades(id) {
  const S = []; for (const l0 of fs.readFileSync(path.join(SAL, id, 'salami_chords.txt'), 'utf8').split('\n')) {
    const m = l0.trim().match(/^([\d.e-]+)\s+(.*)$/); if (!m || l0[0] === '#') continue; if (['silence', 'end', 'Z'].includes(m[2])) { S.push({ t: +m[1], lletra: null, nom: -1 }); continue; }
    const c = m[2].split('|')[0].split(',').map(x => x.trim()), ll = c.find(x => /^[A-Z]'*$/.test(x)), nom = c.find(x => /^[a-z][a-z -]*$/.test(x)); if (ll || nom) S.push({ t: +m[1], lletra: ll ? ll.replace(/'/g, '') : null, nom: nom in NOM ? NOM[nom] : -1 });
  } return S;
}
// Cada cançó, com la veu el motor: acords i centre seus, amb les pulsacions i els compassos anotats
function* cançons(volta) {
  let num = 0; for (const h of ['/tmp/harmonia-meitat', '/tmp/harmonia-altra']) {
    const T = JSON.parse(fs.readFileSync(h + '/taules.json')), M = JSON.parse(fs.readFileSync(h + '/cancons.json')), b = fs.readFileSync(h + '/croma.f32'), Y = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
    for (const s of M) {
      const q = num++; if (volta && !volta(q)) continue; const L = s.b.length, X = Y.slice(s.off * 24, (s.off + L) * 24), f = path.join('/tmp/harmonia-parts', 'motor-' + s.id + '.json'); let z;
      if (fs.existsSync(f)) z = JSON.parse(fs.readFileSync(f)); else { const r = D.descodifica(X, L, T, { confiança: false }); z = { acord: Array.from(r.acord), centre: Array.from(r.centre) }; fs.mkdirSync('/tmp/harmonia-parts', { recursive: true }); fs.writeFileSync(f, JSON.stringify(z)); }
      const B = []; for (let i = 0; i < L;) { let j = i + 1; while (j < L && s.b[j][2] !== 0) j++; B.push({ b0: i, n: j - i, p: 0 }); i = j; }
      const S = anotades(s.id); let k = -1; for (const c of B) { while (k + 1 < S.length && S[k + 1].t <= s.b[c.b0][0] + 0.05) k++; c.part = k; c.lletra = k < 0 ? null : S[k].lletra; c.nom = k < 0 ? -1 : S[k].nom; }
      yield { q, s, L, B, S, d: { L, X, P: D.provaAcords(X, L, T.xarxa, false), acord: z.acord, centre: z.centre, seguretat: null } };
    }
  }
}
const taules = v => dir ? JSON.parse(fs.readFileSync(path.join(dir, 'taules-' + v + '.json'))) : require(R + 'taules-parts.js');
function trossos(c) { const z = P.semblances(c.d, c.B), h = P.busca(c.B.length, z.S, P.talls(c.d, c.B, z.S)); return { z, Q: P.separaFinal(P.puntes(P.parteix(h[0].s, c.d, c.B, z.S))) }; }

// El nom d'una part: el que li donen més compassos. Un solo damunt dels acords de l'estrofa és una altra vegada de l'estrofa
function nomBo(c, Q) {
  const W = {}, R = {}; Q.forEach(q => { for (let k = 0; k < q.n; k++) { const m = c.B[q.i + k].nom; if (m >= 0) { const w = W[q.l] = W[q.l] || {}; w[m] = (w[m] || 0) + 1; } } });
  for (const l in W) { const w = W[l], K = Object.keys(w), n = K.reduce((x, k) => x + w[k], 0); if (K.length > 1) delete w[5]; R[l] = { nom: +Object.keys(w).sort((x, y) => w[y] - w[x])[0], n }; } return R;
}

if (mode === 'talls') {
  const o = []; let w = 0; for (const c of cançons()) { const z = P.semblances(c.d, c.B); P.tretsTalls(c.d, c.B, z.S).forEach((x, i) => { if (i < 2 || i > c.B.length - 2 || !c.B[i].lletra && !c.B[i - 1].lletra) return; w = x.length + 2; o.push(c.B[i].part !== c.B[i - 1].part ? 1 : 0, c.q, ...x); }); }
  fs.writeFileSync(path.join(dir, 'talls.f32'), Buffer.from(Float32Array.from(o).buffer)); console.log(JSON.stringify({ files: o.length / w, columnes: w }));
} else if (mode === 'noms') {
  // Per a cada part trobada (totes les vegades alhora), la mitjana dels trets de cada vegada; el nom bo és el que li donen més compassos (vegeu nomBo)
  const o = []; let w = 0; for (const c of cançons()) {
    P.posaTaules(taules(c.q % 2)); const { Q } = trossos(c), F = P.tretsNoms(Q, c.B.length, q => c.d.acord[c.B[q.i].b0] % 12 === c.d.centre[c.B[q.i].b0] % 12), bo = nomBo(c, Q);
    for (const l in F) { if (!bo[l]) continue; w = F[l].length + 3; o.push(bo[l].nom, c.q, bo[l].n, ...F[l]); }
  } fs.writeFileSync(path.join(dir, 'noms.f32'), Buffer.from(Float32Array.from(o).buffer)); console.log(JSON.stringify({ files: o.length / w, columnes: w }));
} else {
  const A = {}, suma = (k, v) => { A[k] = (A[k] || 0) + v; }, med = x => x.slice().sort((a, b) => a - b)[x.length >> 1], N0 = [], N1 = []; let n = 0;
  for (const c of cançons(dir ? null : q => q % 4 === 1)) {
    P.posaTaules(taules(c.q % 2)); const { z, Q } = trossos(c), N = c.B.length, e = new Array(N).fill(-1); Q.forEach(q => { for (let k = 0; k < q.n; k++) e[q.i + k] = q.l; }); n++;
    const vist = [], T = [], V = []; for (let i = 1; i < N; i++) if (c.B[i].part !== c.B[i - 1].part) T.push(i); for (const q of Q) if (q.i) V.push(q.i);
    const f = tol => { let ok = 0; const us = new Set(); for (const a of V) { const m = T.filter(x => !us.has(x) && Math.abs(x - a) <= tol).sort((x, y) => Math.abs(x - a) - Math.abs(y - a))[0]; if (m !== undefined) { ok++; us.add(m); } } return ok ? 2 * ok / (V.length + T.length) : 0; }; suma('talls exactes', f(0)); suma('talls ±1 compàs', f(1));
    let a = 0, b = 0, g = 0; for (let i = 0; i < N; i++) if (c.B[i].lletra) for (let j = i + 1; j < N; j++) if (c.B[j].lletra) { const u = c.B[i].lletra === c.B[j].lletra, v = e[i] === e[j]; a += u && v; b += v; g += u; } suma('parelles de compassos', a ? 2 * a / (b + g) : 0);
    const mx = {}; for (const q of Q) mx[q.l] = Math.max(mx[q.l] || 0, q.n); N0.push(N); N1.push(Object.values(mx).reduce((x, y) => x + y, 0));
    // els acords, amb cada part igualada, contra els anotats; i els noms, contra els de les parts anotades
    const W = Q.map((q, i) => { const p = Q.find(x => x.l === q.l), v = {}; if (p !== q) for (let j = 0; j < Math.min(q.n, p.n); j++) { const x = z.to[(p.i + j) * N + q.i + j]; v[x] = (v[x] || 0) + 1; } return { b0: c.B[q.i].b0, b1: c.B[q.i + q.n - 1].b0 + c.B[q.i + q.n - 1].n, l: q.l, to: +(Object.keys(v).sort((x, y) => v[y] - v[x])[0] || 0) }; }), ig = P.iguala(W, c.d).acord;
    let t = 0, x = 0, y = 0; c.s.b.forEach((r, i) => { if (r[5] > 23) return; t++; x += c.d.acord[i] === r[5]; y += ig[i] === r[5]; }); suma('acords, compàs a compàs', t ? x / t : 0); suma('acords, cada part igual', t ? y / t : 0);
    if (taules(0).noms) { const noms = P.bateja(Q, c.d, c.B), bo = nomBo(c, Q); let u = 0, v = 0; for (const l in bo) { u += bo[l].n; if (noms[l].indexOf(P.NOMS[bo[l].nom]) === 0) v += bo[l].n; } suma('noms, pel temps', u ? v / u : 0); }
  }
  console.log(n + ' cançons'); for (const k in A) console.log(k.padEnd(26) + (100 * A[k] / n).toFixed(1).padStart(6) + ' %'); console.log('compassos per aprendre: de ' + med(N0) + ' a ' + med(N1) + ' (medianes)');
}
