// Compara versions del motor cançó per cançó, amb les 890 de Billboard i sense que cap xarxa les hagi vist. Diu l'encert de cada versió i la diferència
// amb la primera, amb el seu error estàndard: el que és més petit que dues vegades l'error pot ser casualitat.
//   node tools/entrenament/compara.js VELLA/ NOVA/ [MÉS/ …] [--segons 60] [--una-de 4]
//   node tools/entrenament/compara.js VELLA/=/tmp/harmonia17- NOVA/     si les xarxes de la vella no són les de la nova: on són les seves meitats
// VELLA/, NOVA/: carpetes amb el repositori (per a una d'antiga: git worktree add /tmp/vella COMMIT). --segons 0: cançons senceres, que és el que sol gravar
// David; tarda molt més. --una-de 4: només una cançó de cada quatre. Abans: entrena.py i entorn.py, amb --meitat i amb --altra. Fa servir tots els processadors
// Les pulsacions i els compassos són els anotats: només es prova el descodificador. Amb el tempo del motor, avalua-rwc.js
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'), a = process.argv.slice(2), op = (k, d) => a.includes(k) ? +a[a.indexOf(k) + 1] : d, seg = op('--segons', 60), una = op('--una-de', 1), V = a.filter((x, i) => !x.startsWith('--') && !(a[i - 1] || '').startsWith('--'));
const atzar = l => () => (l = (l * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, m = v => v.reduce((s, x) => s + x, 0) / v.length, DURADES = ['1', '2', '3', '4', '5 o més'];
if (process.env.PART) {
  const [p, de] = process.env.PART.split('/').map(Number), D = V.map(v => require(path.resolve(v.split('=')[0], 'js/motor/descodifica.js'))), R = []; let q = 0;
  for (const meitat of ['meitat', 'altra']) {
    const h = '/tmp/harmonia-' + meitat, TT = V.map(v => JSON.parse(fs.readFileSync((v.split('=')[1] || '/tmp/harmonia-') + meitat + '/taules.json'))), M = JSON.parse(fs.readFileSync(h + '/cancons.json')), buf = fs.readFileSync(h + '/croma.f32'), X = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
    for (const s of M) {
      const n = q++; if (n % una || Math.floor(n / una) % de !== p) continue; const b = s.b, r = atzar(7919 * (parseInt(s.id) + 1)), fi = b[b.length - 1][0]; let i0 = 0, i1 = b.length;
      if (seg) { const t0 = b[0][0] + 8 + r() * Math.max(0, fi - b[0][0] - seg - 16); i0 = Math.max(0, b.findIndex(x => x[0] >= t0)); i1 = i0; while (i1 < b.length && b[i1][0] < b[i0][0] + seg) i1++; } const L = i1 - i0; if (L < 6) continue;
      const dur = new Array(b.length); for (let i = 0; i < b.length;) { let j = i + 1; while (j < b.length && b[j][5] === b[i][5]) j++; dur.fill(Math.min(5, j - i) - 1, i, j); i = j; }
      R.push(D.map((d, j) => { const z = d.descodifica(X.subarray((s.off + i0) * 24, (s.off + i1) * 24), L, TT[j], { confiança: false }), o = { a: 0, c: 0, w: 0, wa: 0, be: [0, 0, 0, 0, 0], n: [0, 0, 0, 0, 0] }; for (let i = 0; i < L; i++) { const y = b[i0 + i]; o.w += y[1]; if (z.centre[i] % 12 === y[4]) o.c += y[1]; if (y[5] < 24) { const k = dur[i0 + i], ok = z.acord[i] === y[5]; o.wa += y[1]; o.n[k]++; if (ok) { o.a += y[1]; o.be[k]++; } } } return o; }));
    }
  }
  process.stdout.write(JSON.stringify(R));
} else {
  if (V.length < 2) { console.log('Ús: node tools/entrenament/compara.js VELLA/ NOVA/ [--segons 60] [--una-de 4]'); process.exit(1); }
  const N = os.cpus().length; Promise.all(Array.from({ length: N }, (_, i) => new Promise((si, no) => { const f = spawn(process.execPath, [__filename, ...a], { env: Object.assign({}, process.env, { PART: i + '/' + N }), stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; f.stdout.on('data', d => { s += d; }); f.on('close', c => c ? no(new Error('una part ha fallat')) : si(JSON.parse(s))); }))).then(P => {
    const R = [].concat(...P).filter(r => r[0].wa > 0); console.log(`${R.length} ${seg ? 'trossos de ' + seg + ' s' : 'cançons senceres'}. Encert dels acords i diferència ± error · centre · encert segons les pulsacions que dura l'acord: ${DURADES.join(', ')}`);
    V.forEach((v, j) => { const A = R.map(r => 100 * r[j].a / r[j].wa), C = R.map(r => 100 * r[j].c / r[j].w), dif = (X, f) => { const d = X.map((x, i) => x - f(R[i][0])), q = m(d); return `${q >= 0 ? '+' : ''}${q.toFixed(2)} ± ${Math.sqrt(m(d.map(x => (x - q) ** 2)) / d.length).toFixed(2)}`; };
      console.log(`${path.basename(path.resolve(v.split('=')[0])).slice(0, 20).padEnd(21)}${m(A).toFixed(2)} %  ${j ? dif(A, o => 100 * o.a / o.wa) : ''.padEnd(12)}  ·  ${m(C).toFixed(2)} %  ${j ? dif(C, o => 100 * o.c / o.w) : ''.padEnd(12)}  ·  ${DURADES.map((_, k) => (100 * R.reduce((s, r) => s + r[j].be[k], 0) / R.reduce((s, r) => s + r[j].n[k], 0)).toFixed(1)).join('  ')}`); });
  }, e => { console.error(e.message); process.exit(1); });
}
