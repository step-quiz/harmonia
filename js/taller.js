// ════════════════════════════════════════════════════════
// js/taller.js — Les peces que comparteixen ?solution=1 i ?learn=1:
// d'on surt l'àudio, l'anàlisi en un fil a part, el reproductor, el full per corregir un compàs i els ajustos del compàs
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus, A = H.ajustos, Y = H.youtube;

  function crea(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function net(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Una fila d'una llista de cançons: obrir i esborrar (amb un segon toc)
  function fila(nom, sota, obre, esborra) {
    var li = crea('<li><button type="button" class="nom">' + net(nom) + '<small>' + net(sota) + '</small></button><button type="button" class="enllac">Esborra</button></li>'), e = li.querySelector('.enllac');
    li.querySelector('.nom').addEventListener('click', obre); e.addEventListener('click', function () { if (e.textContent !== 'Esborra') return esborra(); e.textContent = 'Segur?'; setTimeout(function () { e.textContent = 'Esborra'; }, 3000); }); return li;
  }
  function hiEs(que) { return (' ' + (document.documentElement.getAttribute('data-sense') || '') + ' ').indexOf(' ' + que + ' ') < 0; }

  // ── Fil d'anàlisi ────────────────────────────────────────
  // Si el navegador no deixa obrir el fil, l'anàlisi es fa a la mateixa pàgina: s'encalla uns segons, però funciona.
  // Quan fa 10 s que no té feina, el fil es tanca: és l'única manera segura de tornar la memòria al mòbil.
  var fil = null, viu = false, sense = false, pendents = {}, num = 0, son = null;
  function motorAqui() { return ['ritme', 'descodifica', 'taules', 'taules-parts', 'parts', 'taules-setimes', 'setimes', 'analisi'].reduce(function (cua, n) { return cua.then(function () { return new Promise(function (si, no) { if (H[n.replace(/-p/, 'P').replace(/-s/, 'S')]) return si(); var s = document.createElement('script'); s.src = 'js/motor/' + n + '.js'; s.onload = si; s.onerror = no; document.head.appendChild(s); }); }); }, Promise.resolve()); }
  function aqui(p) { motorAqui().then(function () { setTimeout(function () { try { p.si(H.analisi.aten(p.m, p.progres)); } catch (e) { p.no(e); } }, 30); }).catch(p.no); }
  function tanca() { clearTimeout(son); if (fil) fil.terminate(); fil = null; viu = false; }
  function rendeix() { sense = true; tanca(); for (var k in pendents) aqui(pendents[k]); pendents = {}; }
  function demana(m, progres) {
    return new Promise(function (si, no) {
      var p = { si: si, no: no, progres: progres, m: m }; if (sense) return aqui(p);
      m.id = ++num; pendents[m.id] = p; clearTimeout(son);
      try {
        if (!fil) {
          var f = fil = new Worker('js/worker.js'); setTimeout(function () { if (fil === f && !viu && !sense) rendeix(); }, 6000);
          fil.onmessage = function (e) { var d = e.data, q = pendents[d.id]; viu = true; if (!q) return; if (d.progres !== undefined) { if (q.progres) q.progres(d.progres); return; } delete pendents[d.id]; clearTimeout(son); if (!Object.keys(pendents).length) son = setTimeout(tanca, 10000); if (d.error) q.no(new Error(d.error)); else q.si(d.resultat); };
          fil.onerror = function () { if (!viu) return rendeix(); tanca(); for (var k in pendents) pendents[k].no(new Error('fil')); pendents = {}; };
        }
        if (m.mostres) { var y = m.mostres.slice(); fil.postMessage(Object.assign({}, m, { mostres: y }), [y.buffer]); } else fil.postMessage(m);
      } catch (e) { rendeix(); }
    });
  }
  // El detall de l'últim àudio analitzat, per al JSON del mode learn (motor/analisi.js, «detalla»)
  function detall() { return demana({ ordre: 'detall' }); }
  // trigat: els segons que ha durat l'anàlisi en aquest aparell, per al JSON
  function analitza(g, opcions, progres) { var t = performance.now(); return demana({ ordre: 'analitza', mostres: g.mostres, freq: g.freq, opcions: opcions }, progres).then(function (r) { r.trigat = Math.round((performance.now() - t) / 100) / 10; return r; }); }
  function repeteix(opcions) { return demana({ ordre: 'repeteix', opcions: opcions }); }
  // Escriu a el com va l'anàlisi. Una cançó sencera pot trigar mig minut en un mòbil
  function progres(el) { el.innerHTML = '<p class="ajuda" role="status">Analitzant…</p>'; var p = el.firstChild; return function (x) { p.textContent = 'Analitzant… ' + Math.round(100 * x) + ' %'; }; }
  // El baix que se sent de b0 a b1 si l'acord és a: 0, 3 o 5. Quan l'usuari canvia un acord, el baix es torna a proposar i no es perd
  var cromaVell = null, X = null;
  function baix(p, r, b0, b1, a) {
    if (!r || !r.croma || a < 0 || a > 23 || !H.analisi || !H.descodifica || r.acord.length !== p.acord.length || r.temps[0] !== p.temps[0]) return 0;
    if (cromaVell !== r.croma) { cromaVell = r.croma; X = H.analisi.desempaqueta(r.croma).X; }
    return H.descodifica.proposaBaix(X, b0, b1, a, H.taules.baix);
  }

  // ── D'on surt l'àudio ────────────────────────────────────
  // op: { max, bo (segons recomanats), te(gravacio), text }
  function font(el, op) {
    el.innerHTML = '';
    var s = crea('<section class="font"><div class="tria"><button type="button" class="gros" data-q="micro">Grava amb el micròfon</button><button type="button" data-q="youtube">Escolta un vídeo de YouTube</button><label class="boto">Tria un fitxer d\'àudio<input type="file" accept="audio/*,.m4a,.mp3,.wav,.aac,.ogg,.mp4"></label></div><div class="feina"></div></section>');
    el.appendChild(s); if (!hiEs('youtube')) s.querySelector('[data-q=youtube]').hidden = true; var feina = s.querySelector('.feina'), tria = s.querySelector('.tria'), viu = null;
    function avis(t) { feina.innerHTML = '<p class="avis" role="alert">' + t + '</p>'; tria.hidden = false; }
    function errorMicro(e) { avis(e && e.message === 'sense-micro' ? 'Aquest navegador no pot fer servir el micròfon. Prova-ho amb Chrome o amb Safari, o tria un fitxer.' : 'No s\'ha pogut obrir el micròfon. Dona-li permís a la configuració del navegador i torna-ho a provar.'); }
    function lliura(g) {
      var n = g.mostres.length / g.freq, max = 0; for (var i = 0; i < g.mostres.length; i++) if (Math.abs(g.mostres[i]) > max) max = Math.abs(g.mostres[i]);
      if (n < 8) return avis('La gravació només dura ' + Math.round(n) + ' s. En calen 10 com a mínim, i amb ' + op.bo + ' va millor.');
      if (max < 0.004) return avis('Gairebé no se sent res. Acosta el mòbil a l\'altaveu, o apuja el volum, i torna-ho a provar.');
      feina.innerHTML = g.retallat ? '<p class="ajuda">' + (g.tros ? 'La cançó' : 'El fitxer') + ' dura ' + Y.rellotge(g.durada) + '. El web només n\'analitza els primers ' + op.max / 60 + ' minuts.</p>' : ''; tria.hidden = false; op.te(g);
    }
    // El que arriba del micròfon, d'un vídeo o d'un fitxer. Si hi ha més d'una cançó, es pregunta quina s'analitza
    function arriba(g) {
      var T = g.cançons ? null : g.origen === 'fitxer' ? [] : H.so.cançons([g.mostres], g.freq), m = g.mostres;
      if (T && T.length > 1) g.cançons = T.map(function (t) { return { t0: t[0], t1: t[1], y: m.subarray(Math.round(t[0] * g.freq), Math.round(t[1] * g.freq)) }; });
      if (g.cançons) quina(g); else lliura(g);
    }
    // La llista de cançons d'una gravació. Quan se'n tria una, queda plegada a sobre del resultat, per si després se'n vol una altra
    function quina(g) {
      var L = g.cançons, z = crea('<div class="quina"><p><strong>' + (g.origen === 'fitxer' ? 'En aquest fitxer' : 'En aquesta gravació') + ' hi ha ' + L.length + ' cançons.</strong> Quina vols analitzar?</p><ul class="llista"></ul><button type="button" class="enllac" data-q="una">És una sola cançó: analitza-la sencera</button></div>'), au = new Audio(), sona = -1, url = null;
      function mostres(y) { return y instanceof Int16Array ? H.so.decimals(y) : y; }
      function calla() { au.pause(); sona = -1; if (url) URL.revokeObjectURL(url); url = null; z.querySelectorAll('[data-q=sent]').forEach(function (b) { b.textContent = 'Escolta-la'; }); }
      function te(x, y, t0) { calla(); lliura(Object.assign({ mostres: y, freq: g.freq, origen: g.origen, nom: g.nom, ajustos: Object.assign({}, g.ajustos, { espectre: H.so.espectre(y) }), video: g.video ? Object.assign({}, g.video, { inici: Math.round(100 * (g.video.inici + t0)) / 100 }) : undefined }, x)); }
      L.forEach(function (c, i) {
        var li = crea('<li><button type="button" class="nom">Cançó ' + (i + 1) + '<small>de ' + Y.rellotge(c.t0) + ' a ' + Y.rellotge(c.t1) + '</small></button><button type="button" class="enllac" data-q="sent">Escolta-la</button></li>'), b = li.querySelector('[data-q=sent]');
        li.querySelector('.nom').addEventListener('click', function () {
          te({ tros: true, nom: g.nom && g.nom + ', cançó ' + (i + 1), retallat: c.t1 - c.t0 > op.max + 1, durada: c.t1 - c.t0 }, mostres(c.y), c.t0);
          var p = crea('<p class="ajuda">Has triat la cançó ' + (i + 1) + ' de ' + L.length + '. <button type="button" class="enllac">Tria\'n una altra</button></p>'); p.querySelector('button').addEventListener('click', function () { feina.innerHTML = ''; feina.appendChild(z); }); feina.insertBefore(p, feina.firstChild);
        });
        // Vint segons del començament, per saber quina és
        b.addEventListener('click', function () { var ja = sona === i; calla(); if (ja) return; sona = i; b.textContent = 'Atura-la'; url = URL.createObjectURL(H.so.wav(mostres(c.y.subarray(0, 20 * g.freq)), g.freq)); au.src = url; au.play().catch(calla); });
        z.querySelector('ul').appendChild(li);
      });
      au.addEventListener('ended', calla);
      z.querySelector('[data-q=una]').addEventListener('click', function () {
        var n = 0, m = op.max * g.freq, y, p = 0; if (g.mostres) y = g.mostres; else { L.forEach(function (c) { n += c.y.length; }); y = new Float32Array(Math.min(n, m)); L.forEach(function (c) { if (p < y.length) y.set(H.so.decimals(c.y.subarray(0, y.length - p)), p); p += c.y.length; }); }
        te({ retallat: g.durada > op.max + 1, durada: g.durada }, y, 0);
      });
      feina.innerHTML = ''; tria.hidden = false; feina.appendChild(z);
    }
    // Panell de gravació: temps, volum i botons. comença: { quan(ja, ajuda), mostra(segons), para(), fi(gravacio), cancela() }
    function panell(comença) {
      var p = crea('<div class="grava"><div class="temps" role="timer">0:00</div><div class="volum"><span></span></div><p class="ajuda"></p><div class="fila"><button type="button" class="gros" data-q="fi" disabled>Atura i analitza</button><button type="button" class="enllac" data-q="no">Cancel·la</button></div></div>');
      feina.appendChild(p); tria.hidden = true;
      var t = p.querySelector('.temps'), v = p.querySelector('.volum span'), a = p.querySelector('.ajuda'), fi = p.querySelector('[data-q=fi]'), rel = null, m = null;
      a.textContent = 'Obrint el micròfon…';
      function atura(be) {
        clearInterval(rel); if (!m) return; var x = m; m = null; viu = null;
        if (!be) { x.tanca(); if (comença.cancela) comença.cancela(); p.remove(); tria.hidden = false; return; }
        if (comença.para) comença.para(); a.textContent = 'Preparant la gravació…'; p.querySelector('.fila').remove();
        x.atura().then(function (g) { p.remove(); comença.fi(g); }, function () { avis('No s\'ha pogut llegir la gravació. Torna-ho a provar, o tria un fitxer.'); });
      }
      fi.addEventListener('click', function () { atura(true); }); p.querySelector('[data-q=no]').addEventListener('click', function () { if (m) return atura(false); if (comença.cancela) comença.cancela(); p.remove(); tria.hidden = false; });
      H.so.micro(function (x) { v.style.width = Math.round(100 * Math.sqrt(x)) + '%'; }).then(function (x) {
        if (!p.isConnected) return x.tanca();
        m = viu = x; x.tallat = function () { atura(x.segons() > 0); }; comença.quan(function () {
          x.comença(); fi.disabled = false;
          rel = setInterval(function () { var n = x.segons(); t.textContent = Y.rellotge(n); a.textContent = n < op.bo ? 'Continua gravant, com a mínim, fins a ' + Y.rellotge(op.bo) + '.' : 'Pots aturar quan vulguis. Si graves fins al final, veuràs totes les parts de la cançó.'; if (comença.mostra) comença.mostra(n); if (n >= op.max) atura(true); }, 200);
        }, a);
      }).catch(function (e) { p.remove(); errorMicro(e); });
    }

    s.querySelector('[data-q=micro]').addEventListener('click', function () { feina.innerHTML = ''; panell({ quan: function (ja) { ja(); }, fi: function (g) { g.origen = 'micro'; arriba(g); } }); });
    s.querySelector('input[type=file]').addEventListener('change', function () {
      var f = this.files[0]; this.value = ''; if (!f) return; feina.innerHTML = '<p class="ajuda" role="status">Llegint el fitxer…</p>';
      H.so.fitxer(f, op.max).then(function (g) { g.origen = 'fitxer'; g.nom = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(); arriba(g); }).catch(function () { avis('Aquest fitxer no es pot llegir. Prova-ho amb un MP3, un M4A o un WAV.'); });
    });
    s.querySelector('[data-q=youtube]').addEventListener('click', function () {
      feina.innerHTML = ''; var f = crea('<form class="yt"><label>Enllaç del vídeo<input name="url" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=…" required></label><label>Comença a<input name="inici" class="curt" placeholder="0:45"></label><button type="submit" class="gros">Carrega el vídeo</button></form>');
      feina.appendChild(f); if (op.video) { f.url.value = op.video.url || ''; f.inici.value = op.video.inici ? Y.rellotge(op.video.inici) : ''; } f.url.focus();
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = Y.llegeix(f.url.value); if (!v) return avis('Aquest enllaç no és d\'un vídeo de YouTube.');
        var ini = f.inici.value ? Y.segons(f.inici.value) : v.inici, url = f.url.value.trim(), caixa = crea('<div><div class="video"></div><p class="ajuda">El web farà sonar el vídeo i l\'escoltarà amb el micròfon. Posa el volum a la meitat: massa fort, el so es distorsiona. No facis servir auriculars.</p><button type="button" class="gros" data-q="ja" disabled>Escolta\'l i analitza\'l</button></div>');
        feina.innerHTML = ''; feina.appendChild(caixa); var ja = caixa.querySelector('[data-q=ja]'), enTocar = null;
        Y.posa(caixa.querySelector('.video'), v.id, ini, function (que, codi) {
          if (que === 'toca' && enTocar) { var c = enTocar; enTocar = null; c(); }
          if (que === 'final' && viu && viu.tallat) viu.tallat();                    // s'ha acabat la cançó
          if (que === 'error') { if (viu) viu.tanca(); avis(codi === 101 || codi === 150 ? 'Aquest vídeo no es deixa incrustar. Prova\'n un altre de la mateixa cançó.' : 'YouTube no ha pogut obrir aquest vídeo.'); }
        }).then(function (vid) {
          ja.disabled = false;
          ja.addEventListener('click', function () {
            ja.hidden = true; var mides = [];
            panell({
              quan: function (comença, ajuda) { enTocar = comença; vid.toca(ini); setTimeout(function () { if (enTocar) ajuda.textContent = 'Prem el botó de reproducció del vídeo.'; }, 1800); },
              // El rellotge del vídeo arriba amb retard: la mesura bona és de les més grans
              mostra: function (n) { mides.push(vid.temps() - n); }, cancela: function () { vid.atura(); ja.hidden = false; }, para: function () { vid.atura(); },
              fi: function (g) { vid.treu(); mides.sort(function (a, b) { return a - b; }); g.origen = 'youtube'; g.video = { url: url, id: v.id, inici: Math.round(100 * (mides.length ? mides[Math.floor(mides.length * 0.9)] : ini)) / 100 }; arriba(g); }
            });
          });
        }).catch(function () { avis('No s\'ha pogut connectar amb YouTube.'); });
      });
    });
    return { obre: function (q) { s.querySelector('[data-q=' + q + ']').click(); } };
  }

  // ── Reproductor ──────────────────────────────────────────
  // op: { gravacio, peça(), graella(), sona: les fonts que es poden encendre ('canço', 'acords', 'pols'), enceses: les que ho estan d'entrada,
  //       rang(segon) → [segon, segon] de la part que hi sona, per repetir-la · video: el de js/video.js, si és ell qui posa la cançó }
  // La mescla sencera es refà només quan cal sentir-la. Amb un vídeo, qui mana és el seu rellotge: el cursor, els acords i la pulsació el segueixen.
  function reproductor(el, op) {
    var FONTS = { 'canço': 'Cançó', acords: 'Acords', pols: 'Pulsació' }, I = H.ajustos.icona, V = op.video || null;
    var d = crea('<div class="reproductor"><button type="button" class="rodo" aria-label="Escolta">▶</button><div class="fonts" role="group" aria-label="Què vols sentir">' + op.sona.map(function (f) { return '<button type="button" class="icona" data-f="' + f + '" aria-pressed="' + (op.enceses.indexOf(f) >= 0) + '">' + I(f) + FONTS[f] + '</button>'; }).join('') + '</div><button type="button" class="icona" data-q="repeteix" aria-pressed="false" aria-label="Repeteix la part que sona">' + I('repeteix') + 'Repeteix</button><span class="hora">0:00</span></div>');
    el.appendChild(d); var au = new Audio(), b = d.querySelector('button'), rep = d.querySelector('[data-q=repeteix]'), hora = d.querySelector('.hora'), url = null, feta = null, zero = 0, lloc = 0, fi = Infinity, seguit = null, espera = 0, bucle = false, R = null; au.preload = 'auto';
    // perVideo: el que sona ara surt del vídeo · pista: hi ha acords o pulsació per sentir-hi a sobre · darrer: un acord que sona sol després del tros
    var perVideo = false, pista = false, darrer, corre = false, avanç = 0, mirat = 0;
    function font(f) { return d.querySelector('[data-f=' + f + ']'); }
    function mena() { return op.sona.filter(function (f) { return font(f) && font(f).getAttribute('aria-pressed') === 'true'; }).join(' '); }
    function ambVideo(que) { return !!V && V.hiEs() && que.indexOf('canço') >= 0; }
    function sona() { return perVideo ? V.sona() : !au.paused; }
    function posa(blob, z) { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); au.src = url; zero = z; }
    function sencera() { if (feta !== mena()) { posa(H.so.munta(op.gravacio, op.peça(), mena()), 0); feta = mena(); au.currentTime = lloc; } fi = Infinity; }
    function boto(si) { b.textContent = si ? '❚❚' : '▶'; b.setAttribute('aria-label', si ? 'Atura' : 'Escolta'); }
    // La part que es repeteix és la que sonava en encendre el botó, o la que s'ha tocat després
    function torna() { if (!bucle || !feta || perVideo) return; if (!R) R = op.rang(au.currentTime); if (au.currentTime >= R[1] - 0.02) au.currentTime = R[0]; }
    function bat() { if (perVideo) return; torna(); var t = zero + au.currentTime, g = op.graella(); if (feta) lloc = au.currentTime; if (g) g.posa(t < fi ? t : null); hora.textContent = Y.rellotge(Math.min(t, fi)); if (!au.paused) requestAnimationFrame(bat); }
    function altaveu() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* només Safari */ } }
    function engega() { altaveu(); perVideo = false; au.play().catch(function () { /* cal un toc */ }); }

    // ── Amb el vídeo
    // El que ha de sonar a sobre: tot de seguida o, d'un tros, només aquell tros
    function sobre(que, t0, t1) {
      var q = que.replace('canço', '').replace(/ i /g, ' ').trim(), k = t1 === undefined ? 'v ' + q : null; pista = !!q; if (!q) { au.pause(); feta = null; return; }
      if (!k || feta !== k) { au.pause(); posa(H.so.munta(op.gravacio, op.peça(), q, t0, t1), t1 === undefined ? 0 : t0); feta = k; }
    }
    // Safari només deixa sonar un àudio més tard, tot sol, si ja ha començat una vegada dins d'un toc
    function prepara() { if (!pista || !au.paused) return; var p = au.play(); au.pause(); if (p) p.catch(function () { /* s'ha aturat de seguida */ }); }
    function engegaVideo(que, t0, t1) { altaveu(); perVideo = true; au.pause(); sobre(que, t0, t1); prepara(); fi = t1 === undefined ? Infinity : t1; V.toca(t0); boto(true); if (!corre) { corre = true; segueixVideo(); } }
    function segueixVideo() {
      if (!perVideo || !V.sona()) { corre = false; if (perVideo) { au.pause(); boto(false); } return; }
      var t = V.quan(), g = op.graella(); requestAnimationFrame(segueixVideo); if (t === null) return au.pause();      // acaba de saltar, o espera dades
      if (t >= fi - 0.03) { var x = darrer, s = seguit; darrer = undefined; seguit = null; calla(); if (g) g.posa(null); if (x === undefined) { if (s) espera = setTimeout(s, 350); return; } seguit = s; posa(H.so.munta(op.gravacio, op.peça(), 'canço', t, t + 0.05, x), t); fi = t; feta = null; return engega(); }
      if (fi === Infinity) { if (bucle) { if (!R) R = op.rang(t); if (t >= R[1] - 0.02) { au.pause(); return V.toca(R[0]); } } lloc = Math.max(0, t); }
      if (g) g.posa(t); hora.textContent = Y.rellotge(t); if (!pista || t < zero) return;
      // Engegar i saltar costa uns instants, que varien segons l'aparell: es mesura el retard que ha quedat i el salt següent ja el descompta
      var n = performance.now(), e = zero + au.currentTime - t;
      if (au.paused) { if (t - zero < au.duration) { au.currentTime = t - zero + avanç; mirat = n; au.play().catch(function () { pista = false; }); } }
      else if (n - mirat > 600) { mirat = n; if (Math.abs(e) > 0.04) { avanç = Math.max(0, Math.min(0.4, avanç - e)); au.currentTime = t - zero + avanç; } }
    }
    // El vídeo també es pot engegar i aturar des dels seus botons
    if (V) V.canvi = function (si) { if (si && !perVideo) { au.pause(); font('canço').setAttribute('aria-pressed', 'true'); perVideo = true; fi = Infinity; R = null; sobre(mena()); } if (!perVideo) return; boto(V.sona()); if (si && !corre) { corre = true; segueixVideo(); } if (!si && !V.sona()) au.pause(); };

    // ── El que en fan servir els altres
    function toca() { if (ambVideo(mena())) engegaVideo(mena(), lloc); else { if (perVideo) feta = null; sencera(); engega(); } }
    function calla() { if (V) V.atura(); au.pause(); if (perVideo) { perVideo = false; fi = Infinity; boto(false); } }
    au.addEventListener('play', function () { if (perVideo) return; boto(true); requestAnimationFrame(bat); });
    au.addEventListener('pause', function () { if (!perVideo) boto(false); });
    au.addEventListener('timeupdate', torna);                        // amb la pantalla apagada, bat no corre
    au.addEventListener('ended', function () { if (perVideo) return; if (bucle && feta && R) { au.currentTime = R[0]; return engega(); } if (feta) { lloc = 0; au.currentTime = 0; } var g = op.graella(), s = seguit; if (g) g.posa(null); seguit = null; if (s) espera = setTimeout(s, 350); });
    function oblida() { clearTimeout(espera); seguit = null; darrer = undefined; }       // el que havia de sonar després ja no toca
    b.addEventListener('click', function () { oblida(); if (sona()) return calla(); if (!feta) R = null; toca(); });
    d.querySelector('.fonts').addEventListener('click', function (e) {
      var x = e.target.closest('button'), sonava = sona(), f; if (!x) return; f = x.getAttribute('data-f'); var v = x.getAttribute('aria-pressed') !== 'true'; if (!v && mena() === f) return;   // sempre n'hi ha d'haver una
      if (V && f === 'canço' && sonava) { lloc = jo.ara(); calla(); }
      x.setAttribute('aria-pressed', v); if (!sonava) return; if (perVideo && f !== 'canço') { sobre(mena()); fi = Infinity; prepara(); } else toca();
    });
    rep.addEventListener('click', function () { bucle = !bucle; R = bucle ? op.rang(feta && !perVideo ? au.currentTime : lloc) : null; rep.setAttribute('aria-pressed', bucle); });
    var jo = {
      refes: function () { oblida(); var sonava = sona() && (perVideo ? fi === Infinity : feta); feta = null; R = null; if (!sonava) return; if (perVideo) { sobre(mena()); prepara(); } else toca(); },
      // Un tros curt, barrejat a l'instant: no espera la mescla sencera. final: un acord que sona sol després del tros · despres(): quan s'acaba, si res no l'atura
      tros: function (t0, t1, que, final, despres) {
        oblida(); seguit = despres || null; que = que || mena(); t0 = Math.max(0, t0); lloc = t0; if (ambVideo(que)) { darrer = final; return engegaVideo(que, t0, t1); }
        if (V) V.atura(); posa(H.so.munta(op.gravacio, op.peça(), que, t0, t1, final), t0); fi = t1; feta = null; engega();
      },
      // Es posa a l'instant t, sense començar a sonar
      situa: function (t) { oblida(); calla(); lloc = t; R = null; if (feta && !perVideo) au.currentTime = t; else hora.textContent = Y.rellotge(t); },
      desDe: function (t) { oblida(); lloc = t; R = null; if (!ambVideo(mena()) && !perVideo && feta === mena()) au.currentTime = t; else if (!perVideo) feta = null; toca(); },
      // Una part: si s'ha de repetir, des del començament i dins de la mescla sencera
      part: function (t0, t1) { if (bucle) jo.desDe(t0); else jo.tros(t0, t1); },
      ara: function () { if (perVideo) { var t = V.quan(); return t === null ? lloc : Math.max(0, t); } return feta || !au.paused ? zero + au.currentTime : lloc; }, sona: sona, atura: function () { oblida(); calla(); }, el: d,
      // El vídeo no s'ha pogut obrir: queden els acords
      senseVideo: function () { var x = font('canço'); perVideo = false; boto(false); if (x) x.remove(); if (!mena()) font('acords').setAttribute('aria-pressed', 'true'); },
      treu: function () { oblida(); calla(); if (V) V.treu(); if (url) URL.revokeObjectURL(url); d.remove(); }
    };
    return jo;
  }

  // Mentre sona, acompanya el compàs només si la graella ja es veu, o si es veia el compàs d'abans (el que ve pot ser en una altra part, lluny): no treu la
  // vista d'on es treballa
  // Si hi ha el vídeo, que s'està quiet a dalt de tot, no es pot tapar ni ha de tapar els acords
  function sostre() { var v = document.querySelector('.video-canço'); return v && !v.hidden ? v.offsetHeight : 0; }
  var seguit = null;
  function acompanya(e) {
    var h0 = sostre(), g = e.parentNode.getBoundingClientRect(), f = document.querySelector('.full'), alt = innerHeight - (f ? f.offsetHeight : 90), r = e.getBoundingClientRect(), a = seguit && seguit.isConnected && seguit.getBoundingClientRect(); seguit = e;
    if ((g.top < alt * 0.85 && g.bottom > 60 + h0 || a && a.bottom > h0 && a.top < alt) && (r.top < 20 + h0 || r.bottom > alt)) scrollTo({ top: scrollY + r.top - Math.max(16 + h0, alt * 0.35 - (f ? r.height / 2 : 0)) });
  }

  // ── Fulls: la part de baix de la pantalla ────────────────
  function obreFull(html, num) {
    var vell = document.querySelector('.full'); if (vell) vell.tanca();
    var d = crea(html); document.body.appendChild(d);
    function tecla(e) { if (e.key === 'Escape') d.tanca(); }
    d.tanca = function () { d.remove(); document.removeEventListener('keydown', tecla); if (d.enTancar) d.enTancar(); }; document.addEventListener('keydown', tecla);
    d.mostra = function (n) {                                       // que el compàs es vegi per sobre del full
      var c = document.querySelector('.compas[data-num="' + n + '"]'); if (!c) return; var y = c.getBoundingClientRect(), h = innerHeight - d.offsetHeight, h0 = sostre();
      if (y.top < 10 + h0 || y.bottom > h) scrollTo({ top: scrollY + y.top - Math.max(16 + h0, (h0 + h - y.height) / 2) });
    };
    return d;
  }
  var MATISOS = ['7', 'maj7', 'sus4', '11', 'add9'];
  function fitxa(a, k, matis, baix) { var n = A.noms(a, k, undefined, matis, baix); return crea('<button type="button" class="fitxa g' + (a < 0 ? 0 : G.numero(a, k)) + '"><b>' + n.gran + '</b><small>' + (n.petit || 'cap acord') + '</small></button>'); }

  // Corregir o matisar un compàs. op: { peça, compas, canvia(b0, b1), escolta(t0, t1), baix(b0, b1, acord) }
  function full(op) {
    var p = op.peça, c = op.compas, k = p.centre[c.b0], n = c.b1 - c.b0, tria = [], i; for (i = 0; i < n; i++) tria.push(true);
    var d = obreFull('<div class="full" role="dialog" aria-label="Corregeix el compàs"><div class="cap"><strong>' + (c.num ? 'Compàs ' + c.num : 'Abans del compàs 1') + '</strong><button type="button" class="enllac" data-q="escolta">Escolta\'l</button><button type="button" class="enllac" data-q="tanca">Fet</button></div><div class="temps-tria" role="group" aria-label="Temps que canvien"></div><div class="paleta"></div>' +
      '<div class="matisos" role="group" aria-label="Matisos"></div><form class="fila"><input class="curt" aria-label="Un altre acord" placeholder="V7/ii, ' + A.acord(18, 7, '7') + '…" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="submit">Posa\'l</button></form><label class="centre-aqui">A partir d\'aquest compàs, el centre és <select></select></label></div>');
    var tt = d.querySelector('.temps-tria'), pal = d.querySelector('.paleta'), mat = d.querySelector('.matisos'), sel = d.querySelector('select');
    function primer() { return c.b0 + tria.indexOf(true); }
    // Als temps triats o, si es diu un acord, només als que el porten: en un compàs amb dos acords, el matís i el baix són del que es veu marcat
    function cada(f, a) { for (var i = 0; i < n; i++) if (tria[i] && (a === undefined || p.acord[c.b0 + i] === a)) { f(c.b0 + i); if (p.seguretat) p.seguretat[c.b0 + i] = 1; } op.canvia(c.b0, c.b1); pinta(); }
    function sona() { var b = primer(); H.so.toca(p.acord[b], p.matis[b], p.baix[b]); }
    // Posa l'acord a als temps triats. Si ja sonava en algun temps del compàs, en conserva el baix; si no, el que hi sent el motor
    function posaAcord(a) {
      var z = 0, i, j; for (i = c.b0; i < c.b1; i++) if (p.acord[i] === a && p.baix[i]) z = p.baix[i];
      if (!z) { i = primer(); j = i; while (j < c.b1 && tria[j - c.b0]) j++; z = op.baix ? op.baix(i, j, a) : 0; }
      cada(function (b) { p.acord[b] = a; p.matis[b] = ''; p.baix[b] = z; }); sona();
    }
    function pinta() {
      var b = primer(), a0 = p.acord[b]; tt.innerHTML = '<span>Temps</span>'; pal.innerHTML = ''; mat.innerHTML = '';
      tria.forEach(function (v, i) { var x = crea('<button type="button" aria-pressed="' + v + '">' + ((c.b0 + i + p.fase) % p.compas + 1) + '</button>'); x.addEventListener('click', function () { tria[i] = !tria[i]; if (tria.indexOf(true) < 0) tria[i] = true; pinta(); }); tt.appendChild(x); });
      var Q = G.paleta(k); if (a0 >= 0 && Q.indexOf(a0) < 0) Q.push(a0); Q.push(-1);
      Q.forEach(function (a) { var x = fitxa(a, k); if (a === a0) x.classList.add('triada'); x.addEventListener('click', function () { posaAcord(a); }); pal.appendChild(x); });
      if (a0 >= 0) {
        MATISOS.forEach(function (m) { var v = p.matis[b] === m, x = crea('<button type="button" aria-pressed="' + v + '">' + m + '</button>'); x.addEventListener('click', function () { cada(function (b) { p.matis[b] = v ? '' : m; }, a0); sona(); }); mat.appendChild(x); });
        [3, 5].forEach(function (z) { var v = p.baix[b] === z, x = crea('<button type="button" aria-pressed="' + v + '">baix ' + A.acord(a0, k, '', z).split('/')[1] + '</button>'); x.addEventListener('click', function () { cada(function (b) { p.baix[b] = v ? 0 : z; }, a0); sona(); }); mat.appendChild(x); });
      }
    }
    for (i = 0; i < 24; i++) sel.appendChild(new Option(A.centre(i), i, false, i === k));
    sel.addEventListener('change', function () { var vell = p.centre[c.b0], nou = +sel.value; for (var b = c.b0; b < p.centre.length && p.centre[b] === vell; b++) p.centre[b] = nou; k = nou; op.canvia(c.b0, c.b0); pinta(); });
    d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); }); d.querySelector('[data-q=escolta]').addEventListener('click', function () { op.escolta(p.temps[c.b0], p.temps[c.b1]); });
    d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var i = this.querySelector('input'), r = G.llegeixComplet(i.value, k); if (!r) { i.setCustomValidity('No entenc aquest acord.'); i.reportValidity(); i.addEventListener('input', function () { i.setCustomValidity(''); }, { once: true }); return; } cada(function (b) { p.acord[b] = r.a; p.matis[b] = r.matis; p.baix[b] = r.baix; }); i.value = ''; sona(); });
    pinta(); d.mostra(c.num); return d;
  }

  // ── Revisió dels dubtes, un per un ───────────────────────
  // Un dubte és un tros (el mateix acord dins d'un compàs) amb poca seguretat. Els que sonen igual es pregunten una sola vegada.
  // amaga(b), opcional: els que comencen a la pulsació b no s'han de preguntar
  function dubtes(p, r, amaga) {
    var T = [], cr = r.croma, B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    function vec(t) { var v = new Float64Array(24), s = 0, m = 0, i, b; for (b = t.b0; b < t.b1; b++) for (i = 0; i < 12; i++) { var x = B.indexOf(cr[b * 12 + i]); v[2 * i] += x >> 3; v[2 * i + 1] += x & 7; } for (i = 0; i < 24; i++) m += v[i] / 24; for (i = 0; i < 24; i++) { v[i] -= m; s += v[i] * v[i]; } s = Math.sqrt(s) || 1; for (i = 0; i < 24; i++) v[i] /= s; return v; }
    var U = [];
    H.graella.compassos(p).forEach(function (c) { H.graella.trossos(p, c).forEach(function (t) { if (!H.graella.dubtos(p, t) || amaga && amaga(t.b0)) return; var u = U[U.length - 1]; if (u && u.b1 === t.b0 && u.a === t.a) { u.b1 = t.b1; u.c1 = c; } else { t.c = c; U.push(t); } }); });
    // Sonen igual si s'assemblen i, a més, la nota més forta del baix és la mateixa: amb la mateixa veu i un altre baix, l'acord és un altre
    U.forEach(function (t) { t.v = vec(t); t.greu = 12; for (var q = 13; q < 24; q++) if (t.v[q] > t.v[t.greu]) t.greu = q;
      for (var i = 0; i < T.length; i++) { var u = T[i][0], s = 0; if (u.a !== t.a || u.greu !== t.greu || u.b1 - u.b0 !== t.b1 - t.b0 || p.centre[u.b0] !== p.centre[t.b0]) continue; for (var j = 0; j < 24; j++) s += u.v[j] * t.v[j]; if (s > 0.8) { T[i].push(t); return; } }
      T.push([t]); });
    return T;
  }
  // Alternatives d'un tros: la proposta, les tres més probables i, si la cançó els fa servir, els acords que tenen de fonamental la nota del baix
  function opcions(p, r, t) { var v = {}; for (var b = t.b0; b < t.b1; b++) (r.altres && r.altres[b] || []).forEach(function (q) { v[q[0]] = (v[q[0]] || 0) + q[1]; }); var L = [t.a].concat(Object.keys(v).map(Number).filter(function (a) { return a !== t.a; }).sort(function (a, b) { return v[b] - v[a]; }).slice(0, 3)); if (r.greus >= 0.5) [t.greu - 12, t.greu].forEach(function (a) { if (L.indexOf(a) < 0 && p.acord.indexOf(a) >= 0) L.push(a); }); return L; }

  // op: { peça, resultat, grups, canvia(b0, b1), escolta(t0, t1, mena), corregeix(compas), baix(b0, b1, acord), acaba() }
  function revisa(op) {
    var p = op.peça, G0 = op.grups, i = 0;
    function mostra() {
      if (i >= G0.length) { var v = document.querySelector('.full'); if (v) v.tanca(); return op.acaba(); }
      var g = G0[i], t = g[0], c = t.c, k = p.centre[t.b0], n = p.compas, sencer = t.b1 - t.b0 === c.b1 - c.b0, triat = p.acord[t.b0], altres = g.slice(1).map(function (u) { return u.c.num; }).filter(function (x, j, L) { return L.indexOf(x) === j && x !== c.num; });
      var d = obreFull('<div class="full" role="dialog" aria-label="Revisa els dubtes"><div class="cap"><strong>' + (t.c1 ? 'Compassos ' + c.num + ' i ' + t.c1.num : 'Compàs ' + (c.num || 1) + (sencer ? '' : ', temps ' + ((t.b0 + p.fase) % n + 1) + (t.b1 - t.b0 > 1 ? '–' + ((t.b1 - 1 + p.fase) % n + 1) : ''))) + '</strong>' + (G0.length > 1 ? '<span class="ajuda">Dubte ' + (i + 1) + ' de ' + G0.length + '</span>' : '') + '<button type="button" class="enllac" data-q="tanca">Tanca</button></div><p>Quin acord hi sents?' + (op.resultat.greus >= 0.5 ? ' La nota més forta del baix és ' + A.acord(t.greu - 12, k) + '.' : '') + '</p><div class="paleta"></div>' +
        (altres.length ? '<p class="ajuda">' + (altres.length === 1 ? 'El compàs ' + altres[0] + ' sona igual' : 'Els compassos ' + altres.slice(0, -1).join(', ') + ' i ' + altres[altres.length - 1] + ' sonen igual') + ': la teva resposta també hi valdrà.</p>' : '') + '<div class="fila"><button type="button" class="gros" data-q="be">' + (i < G0.length - 1 ? 'Confirma i segueix' : 'Confirma') + '</button><button type="button" data-q="torna">Torna-ho a sentir</button><button type="button" class="enllac" data-q="altre">És un altre acord</button></div></div>');
      var pal = d.querySelector('.paleta'), a0 = p.temps[Math.max(0, c.b0 - n)], a1 = p.temps[t.b1];
      opcions(p, op.resultat, t).forEach(function (a) { var x = a === triat ? fitxa(a, k, p.matis[t.b0], p.baix[t.b0]) : fitxa(a, k); if (a === triat) x.classList.add('triada'); x.addEventListener('click', function () { triat = a; pal.querySelectorAll('.fitxa').forEach(function (y) { y.classList.toggle('triada', y === x); }); posa(false); op.escolta(p.temps[t.b0], a1, 'canço i acords'); }); pal.appendChild(x); });
      function posa(ferm) { g.forEach(function (u) { var z = p.acord[u.b0] === triat ? 0 : op.baix(u.b0, u.b1, triat); for (var b = u.b0; b < u.b1; b++) { if (p.acord[b] !== triat) { p.acord[b] = triat; p.matis[b] = ''; p.baix[b] = z; } if (ferm) p.seguretat[b] = 1; } }); op.canvia(t.b0, t.b1); d.mostra(c.num); }
      d.querySelector('[data-q=be]').addEventListener('click', function () { posa(true); i++; mostra(); }); d.querySelector('[data-q=torna]').addEventListener('click', function () { op.escolta(a0, a1, 'canço'); });
      d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); op.acaba(); }); d.querySelector('[data-q=altre]').addEventListener('click', function () { d.tanca(); var f = op.corregeix(c); f.enTancar = function () { g.forEach(function (u, j) { if (j && !p.seguretat.slice(u.b0, u.b1).some(function (x) { return x === 1; })) for (var b = 0; b < u.b1 - u.b0; b++) { p.acord[u.b0 + b] = p.acord[t.b0 + b]; p.matis[u.b0 + b] = p.matis[t.b0 + b]; p.baix[u.b0 + b] = p.baix[t.b0 + b]; p.seguretat[u.b0 + b] = 1; } }); for (var b = t.b0; b < t.b1; b++) p.seguretat[b] = 1; op.canvia(t.b0, t.b1); i++; mostra(); }; });
      d.mostra(c.num); op.escolta(a0, a1, 'canço');
    }
    mostra();
  }

  // ── Ajustos del compàs ───────────────────────────────────
  // ppm: el tempo d'ara · tempos: els altres que el motor va considerar · fes(que): 'marca' | 'abans' | 'despres' | 'mig' | 'compas' | un tempo nou (número)
  function ajustos(compas, ppm, tempos, fes) {
    function prop(a, b) { return Math.abs(Math.log(a / b)) < 0.05; }
    var T = [], d = crea('<div class="ajustos"><p class="ajuda">Si no quadren, marca\'ls tu o canvia el que calgui:</p><div><button type="button" data-q="marca">Marca els compassos amb el dit</button></div><div class="tempo"><span>El tempo és</span></div><div><span>El compàs comença</span><button type="button" data-q="abans">un temps abans</button><button type="button" data-q="despres">un temps després</button>' + (compas === 4 ? '<button type="button" data-q="mig">mig compàs després</button>' : '') + '</div><div><span>El compàs és de</span><button type="button" data-q="compas">' + (compas === 4 ? 3 : 4) + ' temps</button></div></div>'), z = d.querySelector('.tempo');
    if (ppm / 2 >= 40) T.push([ppm / 2, 'la meitat (' + Math.round(ppm / 2) + ')']); if (ppm * 2 <= 220) T.push([ppm * 2, 'el doble (' + Math.round(ppm * 2) + ')']);
    (tempos || []).forEach(function (t) { if (!prop(t, ppm) && !T.some(function (x) { return prop(x[0], t); })) T.push([t, String(Math.round(t))]); });
    T.slice(0, 4).forEach(function (t) { var b = crea('<button type="button">' + t[1] + '</button>'); b.addEventListener('click', function () { fes(t[0]); }); z.appendChild(b); });
    d.addEventListener('click', function (e) { var q = e.target.getAttribute && e.target.getAttribute('data-q'); if (q) fes(q); }); return d;
  }

  H.taller = { baix: baix, motorAqui: motorAqui, crea: crea, obreFull: obreFull, net: net, fila: fila, hiEs: hiEs, font: font, analitza: analitza, progres: progres, detall: detall, repeteix: repeteix, reproductor: reproductor, acompanya: acompanya, full: full, dubtes: dubtes, revisa: revisa, ajustos: ajustos };
})(window.HARMONIA = window.HARMONIA || {});
