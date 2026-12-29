// Ajusta PES_DUBTE (js/motor/descodifica.js): la probabilitat que un tros sigui un error, amb cançons que la xarxa no ha vist.
//   python3 tools/entrenament/entrena.py /tmp/billboard --meitat && node tools/entrenament/dubtes.js /tmp/harmonia-meitat
// Escriu els pesos per enganxar-los i, amb validació creuada per cançons, quants errors es troben segons quants trossos es marquen.
const fs = require('fs'), path = require('path'), D = require('../../js/motor/descodifica.js');
const dir = process.argv[2], T = JSON.parse(fs.readFileSync(path.join(dir, 'taules.json'))), M = JSON.parse(fs.readFileSync(path.join(dir, 'cancons.json'))), buf = fs.readFileSync(path.join(dir, 'croma.f32')), X = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
const SEG = 60, files = [], atzar = l => () => (l = (l * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
M.forEach((s, j) => {
  const r = atzar(7919 * (parseInt(s.id) + 1)), b = s.b, fi = b[b.length - 1][0], t0 = b[0][0] + 8 + r() * Math.max(0, fi - b[0][0] - SEG - 16), i0 = Math.max(0, b.findIndex(x => x[0] >= t0));
  let i1 = i0; while (i1 < b.length && b[i1][0] < b[i0][0] + SEG) i1++;
  const L = i1 - i0; if (L < 16) return;
  const Y = X.subarray((s.off + i0) * 24, (s.off + i1) * 24), z = D.descodifica(Y, L, T, { triaCentre: false }), g = D.fiabilitatGreus(Y, L, T), A = D.barreja(D.provaAcords(Y, L, T.xarxa, false), g, () => D.provaAcords(Y, L, T.xarxa, true));
  D.dubta(Y, L, A, z.probabilitats.acords, z.acord, z.centre, z.compas, z.fase, (b0, b1, tr) => {
    let n = 0, e = 0; for (let i = b0; i < b1; i++) { const q = b[i0 + i][5]; if (q < 24) { n++; if (q !== z.acord[i]) e++; } }
    if (n) files.push([j, e / n >= 0.5 ? 1 : 0, ...tr, 1]);
  });
});
const K = files[0].length - 2, sig = s => 1 / (1 + Math.exp(-s));
function ajusta(F) {          // regressió logística amb Newton; regularització suau
  let w = new Array(K).fill(0);
  for (let it = 0; it < 12; it++) {
    const g = new Array(K).fill(0), H = Array.from({ length: K }, () => new Array(K).fill(0));
    for (const f of F) { let s = 0; for (let i = 0; i < K; i++) s += w[i] * f[i + 2]; const p = sig(s), q = p * (1 - p); for (let i = 0; i < K; i++) { g[i] += (p - f[1]) * f[i + 2]; for (let k = 0; k <= i; k++) H[i][k] += q * f[i + 2] * f[k + 2]; } }
    for (let i = 0; i < K; i++) { const l = i < K - 1 ? 2e-3 * F.length : 1e-6; g[i] += l * w[i]; H[i][i] += l; for (let k = 0; k < i; k++) H[k][i] = H[i][k]; }
    for (let i = 0; i < K; i++) for (let k = i + 1; k < K; k++) { const c = H[k][i] / H[i][i]; for (let j = i; j < K; j++) H[k][j] -= c * H[i][j]; g[k] -= c * g[i]; }
    for (let i = K - 1; i >= 0; i--) { for (let k = i + 1; k < K; k++) g[i] -= H[i][k] * g[k]; g[i] /= H[i][i]; w[i] -= g[i]; }
  }
  return w;
}
const p = new Float64Array(files.length); for (let c = 0; c < 5; c++) { const w = ajusta(files.filter(f => f[0] % 5 !== c)); files.forEach((f, i) => { if (f[0] % 5 === c) { let s = 0; for (let k = 0; k < K; k++) s += w[k] * f[k + 2]; p[i] = sig(s); } }); }
const E = files.reduce((a, f) => a + f[1], 0); console.log(`${files.length} trossos, ${(100 * E / files.length).toFixed(1)} % d'errors`);
for (const th of [0.3, 0.35, 0.4, 0.45, 0.5]) { let m = 0, e = 0; files.forEach((f, i) => { if (p[i] > th) { m++; e += f[1]; } }); console.log(`P(error) > ${th}: marca el ${(100 * m / files.length).toFixed(1)} %, encerta el ${(100 * e / m).toFixed(0)} % i troba el ${(100 * e / E).toFixed(0)} % dels errors`); }
console.log('var PES_DUBTE = [' + ajusta(files).map(x => +x.toFixed(3)).join(', ') + '];');
