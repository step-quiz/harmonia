// Fa la còpia de prova que es publica com a artifact privat: el mateix codi, amb el mode fixat (un artifact no rep
// «?learn=1») i sense el que aquell visor no permet (incrustar YouTube i baixar fitxers).
//   node tools/copia-prova.js CARPETA [learn|solution]
// Cal declarar-hi la capacitat «microphone». A l'app de Claude el micròfon no funciona: només al navegador.
const fs = require('fs'), path = require('path'), arrel = path.join(__dirname, '..'), dst = process.argv[2], mode = process.argv[3] || 'learn';
if (!dst) { console.log('Falta la carpeta'); process.exit(1); }
fs.mkdirSync(dst, { recursive: true }); for (const f of ['js', 'style.css', 'favicon.svg']) fs.cpSync(path.join(arrel, f), path.join(dst, f), { recursive: true });
const text = 'Harmonia, mode ' + mode + '. Es tria o es grava un fragment d\'una cançó i la pàgina en troba el centre tonal, els compassos i els acords, en una graella de quatre compassos per fila amb un color per a cada grau. Qui la fa servir confirma la proposta, la corregeix o la matisa.';
let s = fs.readFileSync(path.join(arrel, 'index.html'), 'utf8');
for (const [a, b] of [['<html lang="ca">', '<html lang="ca" data-mode="' + mode + '" data-sense="youtube baixa">'], ['<title>Harmonia</title>', '<title>Harmonia: mode ' + mode + '</title>\n  <meta name="claude:search" content="' + text + '">'], ['href="./"', 'href="#"']]) { if (!s.includes(a)) throw new Error('No trobo ' + a); s = s.replace(a, b); }
fs.writeFileSync(path.join(dst, 'index.html'), s); console.log('Feta a ' + dst);
