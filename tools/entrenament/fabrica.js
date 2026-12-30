// El croma de les cançons de fabrica.py i de fabrica2.py, amb el nostre senyal.js: node tools/entrenament/fabrica.js CARPETA [/tmp/harmonia-fabricades2]
// Mentre treballen, o després: les va agafant i esborrant de CARPETA/so, i escriu a /tmp/harmonia-fabricades (o on li diguis) croma.f32 (T × 24) i
// cancons.json, com les de les meitats de Billboard.
// nota: quina part de les pulsacions encerta el motor publicat. entorn.py deixa fora les que no arriben a la meitat: els acords escrits no quadren amb les notes
const fs = require('fs'), path = require('path'), S = require('../../js/motor/senyal.js'), D = require('../../js/motor/descodifica.js'), T = Object.assign({}, require('../../js/motor/taules.js'), { entorn: require('../../js/motor/taules-entorn.js') });
const O = path.join(path.resolve(process.argv[2] || '.'), 'so'), R = process.argv[3] || '/tmp/harmonia-fabricades', QUANTES = 909, M = [], dorm = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); fs.mkdirSync(R, { recursive: true });
function desa() { fs.writeFileSync(R + '/cancons.json', JSON.stringify(M)); }
const fd = fs.openSync(R + '/croma.f32', 'w'); let off = 0, quiet = 0;
while (M.length < QUANTES && quiet < 180) {                                  // si en tres minuts no en surt cap més, s'acaba
  const J = fs.existsSync(O) ? fs.readdirSync(O).filter(f => f.endsWith('.json')).sort() : []; if (!J.length) { quiet++; dorm(1000); continue; } quiet = 0;
  for (const f of J) {
    const j = JSON.parse(fs.readFileSync(path.join(O, f))), so = path.join(O, f.replace('.json', '.f32')), b = fs.readFileSync(so), c = S.cromagrama(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))), L = j.b.length, X = new Float32Array(L * 24);
    for (let i = 0; i < L; i++) S.mitjana(c, Math.max(0, j.b[i][0]), Math.max(0.05, i + 1 < L ? j.b[i + 1][0] : j.fi), X, i * 24);
    const z = D.descodifica(X, L, T, { confiança: false }); let ok = 0, n = 0; j.b.forEach((q, i) => { if (q[5] < 24) { n++; if (z.acord[i] === q[5]) ok++; } });
    M.push({ id: j.id, off, nota: Math.round(1000 * ok / Math.max(1, n)) / 1000, b: j.b }); off += L; fs.writeSync(fd, Buffer.from(X.buffer)); fs.unlinkSync(so); fs.unlinkSync(path.join(O, f)); if (M.length % 40 === 0) desa();
  }
}
desa(); console.log(`${M.length} cançons, ${off} pulsacions. El motor n'encerta de mitjana el ${(100 * M.reduce((s, m) => s + m.nota, 0) / Math.max(1, M.length)).toFixed(1)} %; ${M.filter(m => m.nota < 0.5).length} no arriben a la meitat`);
