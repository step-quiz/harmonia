// Encert del motor amb les 100 cançons de RWC Popular: acords, i si les pulsacions cauen on toca. Cal el fitxer de David (corpus/README.md, «RWC Popular»)
//   git clone --depth 1 https://github.com/rwc-music/rwc-annotations /tmp/rwc-annotations
//   node tools/avalua-rwc.js rwc100.json.gz /tmp/rwc-annotations [--amb CLON]… [--cançons] [--baix] [--examen]
//   --amb: una altra versió, per comparar-les de costat (un «git worktree» d'un commit vell) · --cançons: cada una de les de desenvolupament
//   --baix: a més, l'encert segons la nota del baix de l'acord anotat (fonamental, tercera, quinta, una altra), només amb les de desenvolupament
//   --examen: també les senars, que només es miren quan una versió està acabada, i només la mitjana
// No en deseu res al repositori, cançó per cançó: la llicència de les anotacions és CC BY-NC
const fs = require('fs'), path = require('path'), zlib = require('zlib'), a = process.argv.slice(2), val = a.filter((x, i) => !x.startsWith('--') && a[i - 1] !== '--amb'), examen = a.includes('--examen');
const F = JSON.parse(zlib.gunzipSync(fs.readFileSync(val[0]))), AN = path.join(val[1], '01_annotations_preprocessed'), repos = a.filter((x, i) => a[i - 1] === '--amb').concat(path.join(__dirname, '..')), M = repos.map(r => require(path.resolve(r, 'js/motor/analisi.js')));
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, VISTES = [9, 11, 33, 55, 61, 91, 97], SENSE_COMPAS = 34;      // vistes abans de fer l'examen · compassos de 5 i de 6
function acord(s) { const m = s.match(/^([A-G])([#b]*):?([^/]*)/); if (!m) return -1; let r = PC[m[1]]; for (const c of m[2]) r += c === '#' ? 13 : 11; return !m[3] || /^(maj|7|9|11|13|6)/.test(m[3]) ? r % 12 : /^min/.test(m[3]) ? r % 12 + 12 : -1; }
const baix = s => { const b = (s.split('/')[1] || '').trim(); return !b ? 0 : b === '3' || b === 'b3' ? 1 : b === '5' ? 2 : 3; }, BAIXOS = ['fonamental', 'tercera', 'quinta', 'una altra'];
const llegeix = (d, id) => fs.readFileSync(path.join(AN, d, 'RWC-P', id + '.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(';')), prop = (x, y) => Math.abs(Math.log(x / y)) < 0.045;
const G = { 'desenvolupament': [], 'examen': [] };
for (const id of Object.keys(F)) {
  const num = +id.slice(-3), senar = num % 2; if (senar && (!examen || VISTES.includes(num))) continue;
  const C = llegeix('chords', id).map(([x, y, n]) => [+x, +y, acord(n), baix(n)]), B = llegeix('beats', id).map(x => x.map(Number)), d = B.slice(1).map((x, i) => x[0] - B[i][0]).sort((x, y) => x - y), ppm = 60 / d[d.length >> 1];
  const fila = M.map(E => {
    const r = E.analitza(E.desdetalla(F[id])), T = 60 / r.bpm, t = r.temps, fi = Math.min(120, t[t.length - 1]); let n = 0, ok = 0, i = 0, j = 0; const nb = [0, 0, 0, 0], be = [0, 0, 0, 0];
    for (let u = Math.max(0, t[0]) + 0.025; u < fi; u += 0.05) { while (i < r.acord.length - 1 && t[i + 1] <= u) i++; while (j < C.length - 1 && C[j][1] <= u) j++; if (u < C[j][0] || u >= C[j][1] || C[j][2] < 0) continue; n++; nb[C[j][3]]++; if (r.acord[i] === C[j][2]) { ok++; be[C[j][3]]++; } }
    // al seu lloc: set de cada deu primers temps anotats tenen una pulsació a tocar
    const P = B.filter(x => x[1] === 1 && x[0] > t[0] && x[0] < fi).map(x => x[0]), lloc = P.filter(x => t.some(y => Math.abs(x - y) < Math.max(0.07, 0.17 * T))).length >= 0.7 * P.length;
    return { nb, be, acords: 100 * ok / n, tempo: r.compas === 4 && [0.5, 1, 2].some(k => prop(r.bpm, k * ppm)), exacte: prop(r.bpm, ppm), lloc, diu: `${r.bpm}/${r.compas}` };
  });
  G[senar ? 'examen' : 'desenvolupament'].push({ num, fila }); if (!senar && a.includes('--cançons')) console.log(`${id}  de debò ${ppm.toFixed(1).padStart(5)}   ` + fila.map(x => `${x.acords.toFixed(1)} %  ${x.diu}${x.tempo && x.lloc ? '' : ' (malament)'}`.padEnd(32)).join(''));
}
for (const g in G) if (G[g].length) M.forEach((E, k) => { const Q = G[g].map(x => x.fila[k]), R = G[g].filter(x => x.num !== SENSE_COMPAS).map(x => x.fila[k]), q = c => R.filter(x => x[c]).length; console.log(`${g} (${Q.length} cançons), ${E.VERSIO}: acords ${(Q.reduce((s, x) => s + x.acords, 0) / Q.length).toFixed(1)} %; tempo i compàs bons, a ${q('tempo')} de ${R.length}, i les pulsacions al seu lloc, a ${q('lloc')}; el tempo exacte, a ${q('exacte')}`); });
if (a.includes('--baix')) M.forEach((E, k) => { const S = (c, z) => G.desenvolupament.reduce((s, x) => s + x.fila[k][c][z], 0); console.log(`desenvolupament, ${E.VERSIO}, segons el baix de l'acord: ` + BAIXOS.map((x, z) => `${x} ${(100 * S('be', z) / S('nb', z)).toFixed(1)} %`).join(' · ')); });
