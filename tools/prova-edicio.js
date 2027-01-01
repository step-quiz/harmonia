// Les correccions, dins del navegador i als dos modes: «Només aquí», aplicar-ho a un altre compàs, confirmar-ho, «Ara no», «Cancel·la», desfer, tornar a obrir la cançó,
// i que res no surti de la pantalla. node tools/prova-edicio.js    (cal Playwright i Chrome, com a captura.js)
// La cançó és inventada damunt de les pulsacions d'«Abril» (tests/peca-revisio.js), i el so, un silenci: no depèn del motor
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), root = path.resolve(__dirname, '..'), r = require('../tests/peca-revisio')();
let pw; for (const m of [process.env.PLAYWRIGHT, 'playwright', '/opt/npm-tools/node_modules/playwright'].filter(Boolean)) { try { pw = require(m); break; } catch (e) { /* el següent */ } }
if (!pw) { console.error('Falta Playwright'); process.exit(1); }
const { chromium } = pw, chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => fs.existsSync(f)), N = r.seguretat.filter((x) => x < 0.6).length;
const errors = [];
async function run() {
  const url = 'http://127.0.0.1/';
  const b = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce'
    });
    // Tot es resol al disc. No fa falta cap servidor.
    await p.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== url.slice(0, -1)) return route.abort();
      const file = path.resolve(root, '.' + (u.pathname === '/' ? '/index.html' : u.pathname));
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('PAGE ERROR', e.stack);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text());
    });
    const btn = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }),
      click = async (name) => btn(name).click();
    const ui = (s) => p.locator(s),
      menu = () => ui('[data-q=mes]').click(),
      more = async () => {
        if (await ui('.targeta').getByText('És un altre acord').count()) await click('És un altre acord');
        await ui('.targeta').getByText('Més opcions').click();
      };
    const choice = () => ui('.targeta .fitxa[aria-pressed=false]').first().click(),
      select = async (name) => {
        await menu();
        await click('Tria un dubte');
        await click(name);
      };

    async function setup(mode) {
      await p.goto(url + '?' + mode + '=1');
      await p.evaluate(
        async ({ r, mode }) => {
          const H = window.HARMONIA;
          const c = {
            id: 'pro-abril',
            titol: 'Abril',
            estat: 'esborrany',
            so: true,
            quan: new Date().toISOString(),
            revisio: { ...H.editor.revisioNova(), centre: 'confirmat', compassos: 'confirmat' },
            peça: H.editor.proposta(r)
          };
          const g = { mostres: new Float32Array(11025 * 180), freq: 11025 };
          g.mostres[0] = 0.1;
          await H.magatzem.desaAudio(c.id, g);
          await H.magatzem.desaResultat(c.id, r);
          if (mode === 'learn') c.resultat = r;
          const L = H.magatzem.llista(mode);
          await L.carrega();
          await L.desa(c);
          history.replaceState(null, '');
        },
        { r, mode }
      );
      await p.reload();
      await ui('#llista .nom').click();
      await ui('.canço').waitFor();
      await p.evaluate(async (mode) => {
        const H = window.HARMONIA;
        await H.taller.motorAqui();
        // Cada vegada que la cançó s'escriu a la base
        window.calls = 0;
        const f = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (x) {
          if (this.name === 'cançons') window.calls++;
          return f.call(this, x);
        };
        window.desada = async () => {
          const L = H.magatzem.llista(mode);
          await L.carrega();
          return L.copia('pro-abril');
        };
      }, mode);
    }
    const state = async () =>
      p.evaluate(async () => {
        const { peça: q, revisio: v } = await window.desada();
        return { calls: window.calls, q, v };
      });
    const same = async () => {
      const { q, v, calls } = await state();
      assert.equal(calls, 0);
      assert.deepEqual(q.acord, r.acord);
      assert.equal(v.revisats, 0);
    };
    const undo = async () => {
      await menu();
      await click("Desfés l'últim canvi");
      const { q, v } = await state();
      assert.equal(v.acords.accions.length, 0);
      assert.equal(v.pendents, N);
      for (let k of ['acord', 'matis', 'baix', 'seguretat', 'centre']) assert.deepEqual(q[k], r[k]);
    };
    const first = 'Compàs 11 · temps 4',
      next = 'Compàs 43 · temps 4';
    const check = async (copied = [], resolved = [42]) => {
      let { q, v } = await state();
      const changed = q.acord.flatMap((a, i) => (a === r.acord[i] ? [] : [i]));
      assert.deepEqual(changed, copied);
      assert.deepEqual(q.seguretat, r.seguretat);
      assert.equal(v.revisats, 1);
      assert.equal(v.pendents, N - resolved.length);
      assert.deepEqual(v.acords.accions[0].confirmats, resolved);
    };
    for (const mode of ['solution', 'learn']) {
      await setup(mode);
      await menu();
      await click(/^Mira els dubtes/);
      await ui('.targeta h2').getByText(first).waitFor();

      await click('Continua');
      await check();
      assert.equal(await ui('.targeta h2').textContent(), 'Compàs 15 · temps 3–4');
      await click('Ara no');
      await menu();
      await click('Tria un dubte');
      assert.equal(await btn(next).count(), 1);
      assert.equal(await btn('Compàs 47 · temps 3–4').count(), 1);
      await click('Fet');
      await undo();
      await setup(mode);
      await select(first);
      await choice();
      await same();
      await click('Aplica també al 43');
      await more();
      await same();
      await click('Cancel·la');
      await same();
      await select(first);
      await choice();
      await click('Aplica també al 43');
      await click('Continua');
      await check([42, 170]);
      await select(next);
      await menu();
      await click("Desfés l'últim canvi");
      await select(first);
      await choice();
      await click('Aplica també al 43');
      await click('Aplica i confirma tots dos');
      await more();
      assert.equal(await btn('Aplica i confirma tots dos').getAttribute('aria-pressed'), 'true');
      const count = (await state()).calls;
      await click('Fet');
      assert.equal((await state()).calls, count + 1);
      await check([42, 170], [42, 170]);
      await undo();
      console.log(mode, 'propagació, confirmació, cancel·lació i desfer correctes');
      await setup(mode);
      await select(first);
      await choice();
      await click('Continua');
      await check([42]);
      await undo();
      await select(first);
      await click('Confirma també al 43');
      await click('Continua');
      await check([], [42, 170]);
      await undo();
      await setup(mode);
      await select('Compàs 47 · temps 3–4');
      await more();
      await ui('.temps-tria').getByRole('button', { name: '3', exact: true }).click();
      await click('Fet');
      await check([], [186]);
      await p.reload();
      await ui('.canço').waitFor();
      await select('Compàs 47 · temps 3');
      await click('Ara no');
      await select(first);
      await click('Continua');
      const s = await p.evaluate(async (m) => {
        const L = window.HARMONIA.magatzem.llista(m);
        await L.carrega();
        return L.copia('pro-abril').revisio;
      }, mode);
      assert.equal(s.revisats, 2);
      assert.equal(s.resolts, 2);
      assert.equal(s.pendents, N - 2);
      console.log(mode, '47.3 pendent i reobertura correctes');
      await setup(mode);
      await select(first);
      await choice();
      await more();
      await p.keyboard.press('Escape');
      await same();
      await select(first);
      await more();
      await ui('.matisos button').first().click();
      await click('Fet');
      const changed = await state();
      assert.equal(changed.v.pendents, N);
      assert.equal(changed.v.revisats, 0);
      assert.deepEqual(changed.v.acords.accions[0].canvis, { matis: [42] });
      await undo();
      await menu();
      await click(/^Mira els dubtes/);
      await ui('.escoltes summary').click();
      await ui('.escoltes').getByRole('button', { name: next }).click();
      await click('Continua');
      await check();
      await click('Ara no');
      await undo();
      console.log(mode, 'escolta separada, cancel·lació i matís correctes');
      await setup(mode);
      await ui('.escenari .compas[data-num="11"] .tros')
        .last()
        .evaluate((x) => x.click());
      await choice();
      await same();
      await click('Aplica també al 43');
      await click('Continua');
      await check([42, 170]);
      await undo();
      await setup(mode);
      await select(first);
      await choice();
      await more();
      await p.evaluate(() => history.back());
      await ui('.full').waitFor({ state: 'detached' });
      await same();
      console.log(mode, 'edició manual i enrere correctes');
      if (mode === 'solution') {
        for (const [width, height] of [
          [320, 568],
          [844, 390],
          [768, 954],
          [390, 844]
        ]) {
          await p.setViewportSize({ width, height });
          await select(first);
          await choice();
          await click('Aplica també al 43');
          const overflow = async (sel) =>
            assert.equal(await ui(sel).evaluate((d) => d.scrollWidth > d.clientWidth + 1), false, sel + ' ' + width);
          await overflow('.targeta');
          await more();
          await overflow('.full');
          await click('Cancel·la');
          await same();
        }
      }
      await setup(mode);
      await menu();
      await click(/^Mira els dubtes/);
      let n = 0;
      while (!/No queda cap dubte/.test(await ui('.targeta').textContent())) { await click('Continua'); n++; }
      const end = await state();
      assert.deepEqual([end.calls, end.v.revisats, end.v.resolts, end.v.pendents], [n, n, N, 0]);
      assert.deepEqual(end.q.seguretat, r.seguretat);
      assert.deepEqual(end.q.acord, r.acord);
      assert.match(await ui('.targeta').textContent(), /No queda cap dubte/);
      console.log(mode, n + ' decisions, ' + N + ' temps, cap oblit');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
