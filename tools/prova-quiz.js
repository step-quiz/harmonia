// El qüestionari dins del navegador, de cap a peus, amb un YouTube de mentida: les tres preguntes amb errors i encerts, què sona i quan, l'eina de quadrar, un vídeo que no es
// deixa engegar sense el dit, i que a cada mida de pantalla el vídeo es vegi sencer i res no surti. node tools/prova-quiz.js [carpeta per a les captures]
// (cal Playwright i Chrome, com a captura.js). El que no pot dir és si el YouTube de debò va junt amb els acords en un mòbil i en un iPad.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), root = path.resolve(__dirname, '..'), D = process.argv[2], B = require('../js/banc.js').banc, J = require('../js/motor/json.js'), G = require('../js/motor/graus.js');
let pw; for (const m of [process.env.PLAYWRIGHT, 'playwright', '/opt/npm-tools/node_modules/playwright'].filter(Boolean)) { try { pw = require(m); break; } catch (e) { /* el següent */ } }
if (!pw) { console.error('Falta Playwright'); process.exit(1); }
const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => fs.existsSync(f)), errors = []; let fets = 0; if (D) fs.mkdirSync(D, { recursive: true });
function be(que, si, mes) { assert.ok(si, que + (mes === undefined ? '' : ': ' + JSON.stringify(mes))); fets++; }

// Diu el segon quatre cops per segon, amb x.retard ms de retard (60). x.bloqueja: no arrenca fins que el toca el dit (com a l'iPad), i aleshores al segon 0 · x.falla: no es deixa incrustar
function youtube(x) {
  const y = window.__yt = { salts: [], acords: [] }; Object.defineProperty(window, 'claude', { value: {}, writable: false });
  window.YT = { Player: function (d, o) {
    let s0 = 0, t0 = 0, sona = false, lliure = !x.bloqueja, llegit = 0; const jo = this, diu = (n, ms) => setTimeout(() => o.events.onStateChange({ data: n }), ms); y.ara = () => sona ? s0 + (performance.now() - t0) / 1000 : s0;
    setInterval(() => { const v = y.ara(); setTimeout(() => { llegit = v; }, x.retard || 60); }, 250); d.className = 'fals'; d.style.background = '#445'; d.addEventListener('click', () => { if (sona) return jo.pauseVideo(); if (!lliure) s0 = 0; lliure = true; jo.playVideo(); });
    jo.seekTo = (s) => { y.salts.push(s); s0 = s; t0 = performance.now(); }; jo.playVideo = () => { if (!lliure) return void setTimeout(() => { o.events.onStateChange({ data: -1 }); o.events.onAutoplayBlocked({}); }, 60); if (!sona) { sona = true; t0 = performance.now(); } diu(3, 40); diu(1, 120); }; jo.pauseVideo = () => { s0 = y.ara(); sona = false; diu(2, 30); }; jo.getCurrentTime = () => llegit; jo.destroy = () => {}; y.sona = () => sona;
    setTimeout(() => x.falla ? o.events.onError({ data: 101 }) : o.events.onReady(), 30);
  } };
  // De cada so que es programa: el segon del vídeo on caurà, i si dura prou per ser un acord
  const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (q) { y.acords.push([y.ara() + q - this.context.currentTime + (this.context.outputLatency || this.context.baseLatency || 0), this.buffer.duration]); return f.apply(this, arguments); };
}

async function run() {
  const url = 'http://127.0.0.1/', b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const nova = async (op) => {
    const C = await b.newContext({ viewport: op.mida || { width: 390, height: 664 }, hasTouch: true, reducedMotion: 'reduce' }), p = await C.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', (e) => { errors.push(e.message); console.log('PAGE ERROR', e.stack); });
    await p.route('**/*', (r) => { const u = new URL(r.request().url()), f = path.resolve(root, '.' + (u.pathname === '/' ? '/index.html' : u.pathname)); if (u.origin !== url.slice(0, -1)) return r.abort(); return f.startsWith(root + path.sep) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); });
    await p.addInitScript(youtube, op); if (op.desat) await p.addInitScript((x) => { if (!localStorage.harmonia_quiz) localStorage.harmonia_quiz = JSON.stringify(x); }, op.desat);
    await p.goto(url + (op.on || '')); await p.locator('.cançó').first().waitFor(); return p;
  };
  const text = (p, s) => p.locator(s).first().innerText(), gros = (p) => p.locator('.carta .gros'), caselles = (p) => p.$$eval('.casella', (L) => L.map((x) => (x.classList.contains('triada') ? '*' : '') + (x.querySelector('b') || { textContent: '' }).textContent + (x.classList.contains('dubte') ? '?' : '')).join(' '));
  const fitxa = async (p, g) => { for (const f of await p.$$('.fitxa')) if (await f.$eval('b', (x) => x.textContent) === g) return f.click(); throw new Error('no hi ha ' + g); }, obre = async (p, c) => { await p.locator('.cançó', { hasText: c.titol }).click(); await p.locator('.quiz').waitFor(); await p.waitForTimeout(200); };
  try {
    // ── The Lazy Song: I V | IV, tres vegades
    const c = B.find((x) => x.id === 'lazy-song'), P = J.peça(c.temps, c.real), V = (n) => c.video.inici + P.temps[n]; let p = await nova({});
    be('a l\'inici només hi ha les quadrades', await p.locator('.cançó').count() === B.filter((x) => x.quadrat).length); await obre(p, c); be('no es pot respondre sense triar cap tecla', await gros(p).isDisabled());
    await p.click('[data-n="4"]'); await gros(p).click(); be('un error al centre', /^Encara no\./.test(await text(p, '.carta p'))); await p.waitForTimeout(400); be('i torna a sonar, fins on descansa', await p.evaluate(() => __yt.sona()));
    await p.click('[data-n="11"]'); await gros(p).click(); be('el centre', /^Sí, és Si\. Major o menor\?$/.test(await text(p, '.carta h2')), await text(p, '.carta h2'));
    await p.locator('.opcions button').nth(1).click(); await gros(p).click(); be('un error al mode: es diu quin és', await text(p, '.carta h2') === 'És Si major'); await gros(p).click(); await p.waitForTimeout(700); be('comença al tros', Math.abs(await p.evaluate(() => __yt.salts.at(-1)) - V(c.tros[0])) < 0.01);
    be('les caselles, buides, i la primera triada', await caselles(p) === '*  ', await caselles(p)); be('no es pot comprovar', await gros(p).isDisabled()); await p.evaluate(() => { __yt.acords = []; });
    await fitxa(p, 'I'); be('l\'acord va a la casella triada', await caselles(p) === '*I  '); await p.waitForTimeout(1900); be('i quan la cançó l\'ha passada, la tria va a la següent', /^I \*/.test(await caselles(p)), await caselles(p));
    // Els acords que hi ha, i només aquests, sonen on toca de la cançó
    const A = (await p.evaluate(() => __yt.acords)).filter((x) => x[1] > 0.3).map((x) => x[0] - c.video.inici), on = A.map((t) => { let m = 0; P.temps.forEach((x, i) => { if (Math.abs(x - t) < Math.abs(P.temps[m] - t)) m = i; }); return [m, P.temps[m] - t]; }).filter((x) => x[0] >= c.tros[0]);
    be('sona on toca', on.length > 0 && on.slice(1).every((x) => Math.abs(x[1]) < 0.09 && (x[0] - c.tros[0]) % 8 === 0), on);
    await p.locator('.casella').nth(1).click(); await fitxa(p, 'IV'); await p.locator('.casella').nth(2).click(); await fitxa(p, 'V'); be('plenes', !await gros(p).isDisabled()); await gros(p).click();
    be('es veu quins no hi són', await caselles(p) === 'I *IV? V?', await caselles(p)); be('i es pot continuar provant', /^Encara no\./.test(await text(p, '.carta p')) && await p.locator('.petits button').count() === 2); await p.locator('.casella').first().click(); be('els que hi són ja no es toquen', await caselles(p) === 'I *IV? V?');
    const s = await p.evaluate(() => __yt.salts.length); await p.click('[data-q=acords]'); await p.waitForTimeout(200); be('amb els acords o sense, i la cançó no s\'atura', await p.evaluate(() => __yt.salts.length) === s && await p.getAttribute('[data-q=acords]', 'aria-pressed') === 'false'); await p.click('[data-q=acords]');
    await fitxa(p, 'V'); await p.locator('.casella').nth(2).click(); await fitxa(p, 'IV'); await gros(p).click(); be('resolta', await text(p, '.carta h2') === 'Ja la tens' && await caselles(p) === 'I V IV', await caselles(p)); if (D) await p.screenshot({ path: D + '/resolta.png' });
    await p.locator('.petits button').first().click(); await p.locator('.escenari').waitFor(); await p.locator('.canço .toca').click(); await p.waitForTimeout(900); be('la cançó sencera', await p.evaluate(() => __yt.sona())); await p.locator('.linia.ara .compas').nth(1).click(); await p.waitForTimeout(200); be('només per escoltar', await p.locator('.targeta').count() === 0); await p.click('[data-q=torna]'); await p.locator('.quiz').waitFor(); await p.click('[data-q=torna]'); await p.waitForTimeout(200);
    be('a l\'inici, amb els colors', await p.locator('.cançó').first().locator('.tira .g1').count() === 1 && await p.locator('.canço').count() === 0); await p.reload(); await p.locator('.cançó').first().waitFor(); be('i es recorda', await p.locator('.tira .g1').count() === 1);
    // ── El vídeo, que a l'iPad l'ha d'engegar el dit, i arrenca en un altre lloc
    p = await nova({ bloqueja: true }); await obre(p, c); await p.click('.quiz .toca'); await p.waitForTimeout(400); be('es demana el dit', /Prem el botó/.test(await text(p, '.video-canço p'))); await p.click('.fals'); await p.waitForTimeout(1800); const ara = await p.evaluate(() => __yt.ara()); be('i torna al tros', ara >= V(c.tros[0]) - 0.1 && ara < V(c.tros[1]), ara);
    p = await nova({}); await obre(p, c); await p.click('.fals'); await p.waitForTimeout(700); be('engegat des del vídeo, també va al tros', Math.abs(await p.evaluate(() => __yt.salts.at(-1)) - V(c.tros[0])) < 0.01 && await p.getAttribute('.quiz .toca', 'aria-label') === 'Atura'); await p.click('.fals'); await p.waitForTimeout(300); be('i aturat', await p.getAttribute('.quiz .toca', 'aria-label') === 'Escolta');
    p = await nova({ falla: true }); await obre(p, c); be('no s\'obre', /no s'ha pogut obrir/.test(await text(p, '.carta h2')) && await p.locator('.video-canço').count() === 0); await p.click('[data-q=torna]'); await p.waitForTimeout(200); be('i es pot tornar', await p.locator('.canço').count() === 0);
    // ── Quadrar: la cançó comença 3,4 s endins del vídeo, i es toca al primer temps de cinc compassos
    const u = B.find((x) => x.id === 'dock-of-the-bay'), U = J.peça(u.temps, u.real); p = await nova({ on: '?quadra=1', retard: 150 }); await obre(p, u); await p.click('.quiz .toca'); if (D) await p.screenshot({ path: D + '/quadra.png' });
    const T = [0, 1, 2, 3, 4].map((i) => 3.4 + U.temps[u.tros[0] + i * U.compas] + [0.02, -0.04, 0.05, 0, -0.02][i]), tocs = (L) => p.evaluate((L) => new Promise((si) => { let i = 0; const r = setInterval(() => { if (__yt.ara() < L[i]) return; document.querySelector('.tocs').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); if (++i === L.length) { clearInterval(r); si(); } }, 4); }), L);
    await tocs(T.slice(0, 2)); be('compta els tocs', / 2 tocs\.$/.test(await text(p, '.carta p'))); await p.click('.quiz .toca'); await p.waitForTimeout(200); const n0 = await p.evaluate(() => __yt.salts.length); await p.click('.fals'); await p.waitForTimeout(400); be('engegat des del vídeo, segueix des d\'on era i amb els tocs', await p.evaluate(() => __yt.salts.length) === n0 && / 2 tocs\.$/.test(await text(p, '.carta p'))); await p.click('.fals'); await p.waitForTimeout(200);
    await p.click('.quiz .toca'); await p.waitForTimeout(300); be('amb ▶ torna a començar, sense els tocs d\'abans', /cantar\.$/.test(await text(p, '.carta p')), await text(p, '.carta p')); await p.click('[data-q=mes]'); be('dins de l\'eina, el menú no porta al qüestionari', await p.locator('.fila-menu').count() === 1); await p.click('.full [data-q=tanca]'); await tocs(T); be('i els d\'ara es compten tots', / 5 tocs\.$/.test(await text(p, '.carta p')), await text(p, '.carta p'));
    await gros(p).click(); await p.waitForTimeout(700); be('després, amb el clic', await text(p, '.carta h2') === 'El clic va amb la cançó?');
    // El rellotge va 150 ms tard, però els clics cauen on toca: el que va tard en un toc també hi va en un clic (QUADRA.md, 7)
    await p.evaluate(() => { __yt.acords = []; }); await p.waitForTimeout(3000); const K = (await p.evaluate(() => __yt.acords)).filter((x) => x[1] < 0.2).map((x) => Math.min(...U.temps.map((t) => Math.abs(x[0] - 3.4 - t)))); be('el retard del rellotge no compta', K.length > 3 && Math.max(...K) < 0.02, K); await p.locator('.opcions button').nth(1).click(); await gros(p).click(); await p.waitForTimeout(300); const ini = await p.evaluate(() => JSON.parse(localStorage.harmonia_quiz).inici['dock-of-the-bay']); be('el segon que ha trobat, amb el retard del rellotge i una mica després', Math.abs(ini - 3.28) < 0.02, ini);
    await p.goto(url); await p.locator('.cançó').first().waitFor(); be('i la cançó ja surt a l\'inici d\'aquest aparell', await p.locator('.cançó', { hasText: u.titol }).count() === 1);
    // ── Totes les mides, amb la cançó de més caselles i un error, que és quan hi ha més coses
    const g = B.find((x) => x.id === 'elefants');
    for (const [w, h] of [[412, 790], [390, 664], [360, 600], [844, 390], [1180, 745], [820, 1100], [1440, 900]]) {
      p = await nova({ mida: { width: w, height: h }, desat: { fetes: {}, inici: { elefants: 0.5 } } }); await obre(p, g);
      const mira = async (que) => {
        if (D) await p.screenshot({ path: `${D}/${w}-${que}.png` });
        const m = await p.evaluate(() => { const v = document.querySelector('.video-canço .video').getBoundingClientRect(), t = [[0.02, 0.02], [0.98, 0.02], [0.02, 0.98], [0.98, 0.98], [0.5, 0.5]].every((z) => { const e = document.elementFromPoint(v.left + z[0] * v.width, v.top + z[1] * v.height); return e && e.closest('.video-canço'); }), q = document.querySelector('.carta .gros').getBoundingClientRect(), f = document.querySelector('.full'); return { ample: document.documentElement.scrollWidth - innerWidth, video: [v.width, v.height], sencer: t, boto: !!f || q.bottom <= innerHeight + document.querySelector('.dins-quiz').scrollHeight - document.querySelector('.dins-quiz').clientHeight }; });
        be(`${w}×${h}, ${que}`, m.ample <= 0 && m.video[0] >= 200 && m.video[1] >= 200 && m.sencer && m.boto, m);
      };
      await p.click('[data-n="0"]'); await gros(p).click(); await mira('centre'); await p.click('[data-n="1"]'); await gros(p).click(); await p.locator('.opcions button').first().click(); await mira('mode'); await gros(p).click();
      for (let i = 0; i < 8; i++) { await p.locator('.casella').nth(i).click(); await p.locator('.fitxa').nth(i % 3).click(); } await gros(p).click(); await mira('acords'); await p.locator('.petits button').last().click(); await mira('numeros'); await p.click('.full [data-q=tanca]'); await p.locator('.petits button').first().click(); await mira('fet'); await p.click('[data-q=mes]'); await mira('menu'); await p.context().close();
    }
    assert.deepEqual(errors, []); console.log('Qüestionari, al navegador: ' + fets + ' comprovacions, bé');
  } finally { await b.close(); }
}
run().catch((e) => { console.error(e); process.exit(1); });
