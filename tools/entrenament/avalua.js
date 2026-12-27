// Encert del descodificador amb la meitat de cançons que no s'ha fet servir per entrenar.
//   node tools/entrenament/avalua.js /tmp/harmonia-meitat [segons…]
// acords: % del temps amb l'acord exacte (major o menor) · centre: % del temps amb la tònica bona · graus: totes dues coses
const fs = require('fs'), path = require('path'), D = require('../../js/motor/descodifica.js');
const dir = process.argv[2], T = JSON.parse(fs.readFileSync(path.join(dir, 'taules.json'))), M = JSON.parse(fs.readFileSync(path.join(dir, 'cancons.json'))), buf = fs.readFileSync(path.join(dir, 'croma.f32')), X = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
const atzar = l => () => (l = (l * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (const seg of (process.argv.slice(3).length ? process.argv.slice(3) : ['10', '15', '20', '30', '45', '60', '90']).map(Number)) {
  let n = 0, A = 0, C = 0, G = 0;
  for (const s of M) {
    const r = atzar(7919 * (parseInt(s.id) + 1)), b = s.b, fi = b[b.length - 1][0], t0 = b[0][0] + 8 + r() * Math.max(0, fi - b[0][0] - seg - 16);
    const i0 = Math.max(0, b.findIndex(x => x[0] >= t0)); let i1 = i0; while (i1 < b.length && b[i1][0] < b[i0][0] + seg) i1++;
    if (i1 - i0 < 6) continue;
    const L = i1 - i0, z = D.descodifica(X.subarray((s.off + i0) * 24, (s.off + i1) * 24), L, T, { confiança: false }); let a = 0, c = 0, g = 0, w = 0, wa = 0;
    for (let i = 0; i < L; i++) { const y = b[i0 + i], k = z.centre[i] % 12 === y[4]; w += y[1]; if (k) c += y[1]; if (y[5] < 24) { wa += y[1]; if (z.acord[i] === y[5]) { a += y[1]; if (k) g += y[1]; } } }
    if (!wa) continue; n++; A += a / wa; C += c / w; G += g / wa;
  }
  const p = x => (100 * x / n).toFixed(1); console.log(`${String(seg).padStart(3)} s  ${n} cançons  acords ${p(A)}  centre ${p(C)}  graus ${p(G)}`);
}
