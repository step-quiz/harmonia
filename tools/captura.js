// Obre la pàgina a mida de mòbil amb una cançó, en desa captures i diu si hi ha errors o si alguna cosa surt de la pantalla. Per treballar la interfície.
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
  await p.goto(`http://127.0.0.1:${port}/?${mode}=1`); await p.waitForTimeout(400); await foto('1-inici');
  await p.setInputFiles('input[type=file]', audio); await p.waitForSelector('.linia-dades button', { timeout: 180000 }); await p.waitForTimeout(500); await foto('2-proposta'); await foto('3-tot', { fullPage: true });
  const mapa = await p.$$eval('.mapa button', B => B.map(x => x.textContent).join(' ')).catch(() => ''), dades = await p.$eval('.linia-dades', d => d.innerText.replace(/\n+/g, ' ')); console.log(dades + (mapa ? '\nmapa: ' + mapa : ''));
  const obre = async (sel, nom) => { const e = await p.$(sel); if (!e) return; await e.scrollIntoViewIfNeeded(); await e.click(); await p.waitForTimeout(400); await foto(nom); while (await p.$('.full [data-q=tanca]')) { await p.click('.full [data-q=tanca]'); await p.waitForTimeout(150); } };
  await obre('.gra .compas:not(:has(.dubte))', '4-un-compas'); await obre('.nom-part', '5-una-part'); await obre('.gra .compas:has(.dubte)', '6-un-dubte'); await obre('.obre-ajustos', '7-ajustos'); await obre('.repas button', '8-repassa');
  await p.click('.al-piano'); await p.waitForTimeout(700); await foto('9-al-piano');
  console.log('surt de la pantalla: ' + await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) + ' px\nerrors: ' + (errors.filter(e => !/ERR_|Failed to load/.test(e)).join(' | ') || 'cap') + '\n' + fetes.join('\n')); await b.close(); servidor.close();
})().catch(e => { console.error(e); process.exit(1); });
