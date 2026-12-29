// Les 890 cançons de Billboard tal com les veu el motor, amb el que hi ha anotat. El fan servir parts.js i setimes.js.
// Fa servir /tmp/harmonia-meitat i /tmp/harmonia-altra (entrena.py --meitat i --altra): la xarxa dels acords no havia vist cap de les cançons.
const fs = require('fs'), path = require('path'), R = '../../js/motor/', D = require(R + 'descodifica.js');
const NOM = { intro: 0, 'pre-intro': 0, verse: 1, 'pre-verse': 1, 'verse one': 1, 'verse two': 1, 'verse three': 1, 'verse four': 1, 'verse five': 1, chorus: 2, refrain: 2, 'chorus a': 2, 'chorus b': 2, 'pre-chorus': 3, prechorus: 3, 'pre chorus': 3, 'pre-chorus two': 3, bridge: 4, solo: 5, interlude: 5, instrumental: 5, 'instrumental break': 5, trans: 5, transition: 5, outro: 6, coda: 6, fadeout: 6, ending: 6 };
// Les parts anotades: { t, lletra (sense primes), nom (índex de NOMS, o −1) }
function anotades(arrel, id) {
  const sal = fs.existsSync(path.join(arrel, 'billboard-2.0-salami_chords')) ? path.join(arrel, 'billboard-2.0-salami_chords') : arrel;
  const S = []; for (const l0 of fs.readFileSync(path.join(sal, id, 'salami_chords.txt'), 'utf8').split('\n')) {
    const m = l0.trim().match(/^([\d.e-]+)\s+(.*)$/); if (!m || l0[0] === '#') continue; if (['silence', 'end', 'Z'].includes(m[2])) { S.push({ t: +m[1], lletra: null, nom: -1 }); continue; }
    const c = m[2].split('|')[0].split(',').map(x => x.trim()), ll = c.find(x => /^[A-Z]'*$/.test(x)), nom = c.find(x => /^[a-z][a-z -]*$/.test(x)); if (ll || nom) S.push({ t: +m[1], lletra: ll ? ll.replace(/'/g, '') : null, nom: nom in NOM ? NOM[nom] : -1 });
  } return S;
}
// Cada cançó, com la veu el motor: acords i centre seus, amb les pulsacions i els compassos anotats. volta(q): si es vol la cançó número q
// { q, g, s (la cançó), L, B (compassos, amb la part anotada), S (parts anotades), T (les taules que no l'havien vista), d (el que demana js/motor/parts.js) }
// g: el número de la cançó sense comptar les repetides. Billboard en té 742 de diferents en 890 números, i les dues còpies d'una cançó han d'anar a la
// mateixa meitat: si no, uns arbres que l'han vista s'avaluen amb ella mateixa (les sèptimes semblaven encertar-se un 80 % quan era un 74 %)
function* cançons(arrel, volta) {
  let num = 0; const G = {}; for (const h of ['/tmp/harmonia-meitat', '/tmp/harmonia-altra']) {
    const T = JSON.parse(fs.readFileSync(h + '/taules.json')), M = JSON.parse(fs.readFileSync(h + '/cancons.json')), b = fs.readFileSync(h + '/croma.f32'), Y = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
    for (const s of M) {
      const q = num++, nom = (s.titol + '|' + s.artista).toLowerCase(), g = nom in G ? G[nom] : G[nom] = Object.keys(G).length; if (volta && !volta(q)) continue; const L = s.b.length, X = Y.slice(s.off * 24, (s.off + L) * 24), f = path.join('/tmp/harmonia-parts', 'motor-' + s.id + '.json'); let z;
      if (fs.existsSync(f)) z = JSON.parse(fs.readFileSync(f)); else { const r = D.descodifica(X, L, T, { confiança: false }); z = { acord: Array.from(r.acord), centre: Array.from(r.centre) }; fs.mkdirSync('/tmp/harmonia-parts', { recursive: true }); fs.writeFileSync(f, JSON.stringify(z)); }
      const B = []; for (let i = 0; i < L;) { let j = i + 1; while (j < L && s.b[j][2] !== 0) j++; B.push({ b0: i, n: j - i, p: 0 }); i = j; }
      const S = anotades(arrel, s.id); let k = -1; for (const c of B) { while (k + 1 < S.length && S[k + 1].t <= s.b[c.b0][0] + 0.05) k++; c.part = k; c.lletra = k < 0 ? null : S[k].lletra; c.nom = k < 0 ? -1 : S[k].nom; }
      yield { q, g, s, L, B, S, T, d: { L, X, P: D.provaAcords(X, L, T.xarxa, false), acord: z.acord, centre: z.centre, seguretat: null } };
    }
  }
}
module.exports = { cançons };
