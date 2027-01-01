// Obre la pàgina a mida de mòbil amb una cançó, la fa sonar i hi obre tot el que es pot obrir. Desa captures, i diu si hi ha errors o si alguna cosa surt de
// la pantalla. Per treballar la interfície. Triga cosa d'un minut, perquè les preguntes surten a mesura que la cançó sona.
//   node tools/captura.js [--audio cançó.mp3] [--amplada 390] [--alt 844] [--mode solution|learn] [--a /tmp/captures]
// Sense --audio fa servir una cançó inventada (tests/sintetitza.js: estrofa, tornada, estrofa, tornada). Necessita Playwright i Chrome, que no són al
// repositori: npm i -g playwright, o el camí de la carpeta a PLAYWRIGHT; el navegador, a CHROME (per defecte, /usr/bin/google-chrome si hi és)
const fs = require('fs'), path = require('path'), http = require('http'), ARREL = path.join(__dirname, '..'), a = process.argv.slice(2), val = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d;
const amplada = +val('--amplada', 390), alt = +val('--alt', 844), mode = val('--mode', 'solution'), sor = val('--a', '/tmp/captures'), port = 8000 + process.pid % 1000;
function playwright() { for (const p of [process.env.PLAYWRIGHT, 'playwright', '/opt/npm-tools/node_modules/playwright'].filter(Boolean)) try { return require(p); } catch (e) { /* el següent */ } console.log('No trobo Playwright.'); process.exit(1); }
function inventada() {
  const { canço } = require('../tests/sintetitza.js'), c = canço({ graus: [['Do major', 'I V vi IV', 8], ['Do major', 'IV V iii vi', 8], ['Do major', 'I V vi IV', 8], ['Do major', 'IV V iii vi', 8]], bpm: 112, segons: 70 }), n = c.mostres.length, b = Buffer.alloc(44 + 2 * n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(c.freq, 24); b.writeUInt32LE(2 * c.freq, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40);
  let m = 0; for (const x of c.mostres) m = Math.max(m, Math.abs(x)); c.mostres.forEach((x, i) => b.writeInt16LE(Math.round(30000 * x / m), 44 + 2 * i)); const f = path.join(sor, 'inventada.wav'); fs.writeFileSync(f, b); return f;
}
const MENA = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const servidor = http.createServer((q, r) => { const f = path.join(ARREL, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ARREL) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MENA[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  fs.mkdirSync(sor, { recursive: true }); const audio = val('--audio') || inventada(), { chromium } = playwright(), exe = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)), errors = [], fetes = [];
  await new Promise(f => servidor.listen(port, '127.0.0.1', f)); const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: amplada, height: alt }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ca' }), p = await c.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const foto = async (nom, op) => { const f = path.join(sor, nom + '.png'); await p.screenshot(Object.assign({ path: f }, op)); fetes.push(f); };
  await p.addInitScript(() => { Object.defineProperty(window, 'claude', { value: {}, writable: false }); });      // com al visor de claude.ai, per si mai s'hi publica
  const text = sel => p.$eval(sel, d => d.innerText.replace(/\s*\n+\s*/g, ' · ')).catch(() => '(no hi és)'), pausa = ms => p.waitForTimeout(ms), tanca = async () => { while (await p.$('.full [data-q=tanca]')) { await p.click('.full [data-q=tanca]'); await pausa(400); } };
  await p.goto(`http://127.0.0.1:${port}/?${mode}=1`); await pausa(400); await foto('01-inici'); await p.setInputFiles('input[type=file]', audio); await p.waitForSelector('.quina, .canço', { timeout: 180000 });
  if (await p.$('.quina')) { await foto('02-quina'); console.log(await text('.quina')); await p.click('.quina .nom'); await p.waitForSelector('.canço', { timeout: 180000 }); }
  await pausa(800); await foto('03-obertura'); console.log('obertura: ' + await text('.obertura') + ' (' + await text('.titol-canço') + ')');
  await p.click('.canço .toca'); await pausa(5000); await foto('04-sona'); console.log('sona: ' + await p.evaluate(() => { const c = document.querySelector('.compas.sona'); return c ? c.getAttribute('aria-label') + ', a ' + Math.round(c.getBoundingClientRect().top) + ' px de dalt' : 'res'; }));
  // Les preguntes que surtin durant el primer mig minut
  for (let i = 1, fi = Date.now() + 30000; i < 4 && Date.now() < fi; i++) { const x = await p.waitForSelector('.pindola', { timeout: Math.max(1, fi - Date.now()) }).catch(() => null); if (!x) break; await pausa(400); await foto('05-pindola-' + i); await p.click('.pindola'); await pausa(1200); await foto('06-targeta-' + i); console.log('pregunta: ' + await text('.targeta')); await p.click('.targeta .gros'); await pausa(900); }
  await p.click('[data-q=mes]'); await pausa(500); await foto('07-mes-opcions'); await tanca();
  await p.click('[data-q=tota]'); await pausa(500); await foto('08-tota'); console.log('tota la cançó: ' + (await p.$$eval('.nom-part', L => L.map(x => x.textContent).join(' ')) || await text('.diu-volta'))); if (await p.$('[data-q=edita]')) { await p.click('[data-q=edita]'); await pausa(500); await foto('09-una-part'); } await tanca();
  await p.click('.linia.ara .compas'); await pausa(900); await foto('10-un-compas'); await p.click('.targeta .text'); await pausa(500); await foto('11-tot-el-compas'); await tanca();
  const r = await (await p.$('.on')).boundingBox(); await p.mouse.click(r.x + r.width * 0.99, r.y + r.height / 2); if (await p.getAttribute('.canço .toca', 'aria-label') !== 'Atura') await p.click('.canço .toca'); await p.waitForSelector('.targeta', { timeout: 20000 }).catch(() => errors.push('no arriba al final')); await pausa(400); await foto('12-final'); console.log('final: ' + await text('.targeta'));
  await p.click('[data-q=mes]'); await pausa(400); await p.getByText('Al piano', { exact: true }).click(); await pausa(800); await foto('13-al-piano');
  const fora = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), mal = errors.filter(e => !/ERR_|Failed to load/.test(e)); if (fora > 0 || mal.length) process.exitCode = 1;
  console.log('surt de la pantalla: ' + fora + ' px\nerrors: ' + (mal.join(' | ') || 'cap') + '\n' + fetes.join('\n')); await b.close(); servidor.close();
})().catch(e => { console.error(e); process.exit(1); });
