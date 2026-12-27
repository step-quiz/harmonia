// ════════════════════════════════════════════════════════
// js/taller.js — Les peces que comparteixen ?solution=1 i ?learn=1:
// d'on surt l'àudio, l'anàlisi en un fil a part, el reproductor, el full per corregir un compàs i els ajustos del compàs
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus, Y = H.youtube;

  function crea(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function net(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function hiEs(que) { return (' ' + (document.documentElement.getAttribute('data-sense') || '') + ' ').indexOf(' ' + que + ' ') < 0; }

  // ── Fil d'anàlisi ────────────────────────────────────────
  // Si el navegador no deixa obrir el fil, l'anàlisi es fa a la mateixa pàgina: s'encalla uns segons, però funciona.
  var fil = null, viu = false, sense = false, pendents = {}, num = 0;
  function motorAqui() { return ['ritme', 'descodifica', 'taules', 'analisi'].reduce(function (cua, n) { return cua.then(function () { return new Promise(function (si, no) { if (H[n]) return si(); var s = document.createElement('script'); s.src = 'js/motor/' + n + '.js'; s.onload = si; s.onerror = no; document.head.appendChild(s); }); }); }, Promise.resolve()); }
  function aqui(p) { motorAqui().then(function () { setTimeout(function () { try { p.si(H.analisi.aten(p.m, p.progres)); } catch (e) { p.no(e); } }, 30); }).catch(p.no); }
  function rendeix() { sense = true; fil = null; for (var k in pendents) aqui(pendents[k]); pendents = {}; }
  function demana(m, progres) {
    return new Promise(function (si, no) {
      var p = { si: si, no: no, progres: progres, m: m }; if (sense) return aqui(p);
      m.id = ++num; pendents[m.id] = p;
      try {
        if (!fil) {
          fil = new Worker('js/worker.js'); setTimeout(function () { if (!viu && !sense) rendeix(); }, 6000);
          fil.onmessage = function (e) { var d = e.data, q = pendents[d.id]; viu = true; if (!q) return; if (d.progres !== undefined) { if (q.progres) q.progres(d.progres); return; } delete pendents[d.id]; if (d.error) q.no(new Error(d.error)); else q.si(d.resultat); };
          fil.onerror = function () { if (!viu) return rendeix(); for (var k in pendents) pendents[k].no(new Error('fil')); pendents = {}; fil = null; };
        }
        fil.postMessage(m);
      } catch (e) { rendeix(); }
    });
  }
  function analitza(g, opcions, progres) { return demana({ ordre: 'analitza', mostres: g.mostres, freq: g.freq, opcions: opcions }, progres); }
  function repeteix(opcions) { return demana({ ordre: 'repeteix', opcions: opcions }); }
  function corba(g, real, progres) { return demana({ ordre: 'corba', mostres: g.mostres, freq: g.freq, real: real }, progres); }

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
      feina.innerHTML = ''; tria.hidden = false; op.te(g);
    }
    // Panell de gravació: temps, volum i botons
    function panell(comença) {
      var p = crea('<div class="grava"><div class="temps" role="timer">0:00</div><div class="volum"><span></span></div><p class="ajuda"></p><div class="fila"><button type="button" class="gros" data-q="fi" disabled>Atura i analitza</button><button type="button" class="enllac" data-q="no">Cancel·la</button></div></div>');
      feina.appendChild(p); tria.hidden = true;
      var t = p.querySelector('.temps'), v = p.querySelector('.volum span'), a = p.querySelector('.ajuda'), fi = p.querySelector('[data-q=fi]'), rel = null, m = null;
      a.textContent = 'Obrint el micròfon…';
      function atura(be) { clearInterval(rel); if (!m) return; var x = m; m = null; viu = null; if (be) { var g = x.atura(); p.remove(); comença.fi(g); } else { x.tanca(); if (comença.cancela) comença.cancela(); p.remove(); tria.hidden = false; } }
      fi.addEventListener('click', function () { atura(true); }); p.querySelector('[data-q=no]').addEventListener('click', function () { if (m) atura(false); else { p.remove(); tria.hidden = false; } });
      H.so.micro(function (x) { v.style.width = Math.round(100 * Math.sqrt(x)) + '%'; }).then(function (x) {
        if (!p.isConnected) return x.tanca();
        m = viu = x; comença.quan(function () {
          x.comença(); fi.disabled = false;
          rel = setInterval(function () { var n = x.segons(); t.textContent = Y.rellotge(n); a.textContent = n < op.bo ? 'Continua gravant fins a ' + Y.rellotge(op.bo) + ', si pots.' : 'Ja n\'hi ha prou. Pots aturar quan vulguis.'; if (comença.mostra) comença.mostra(n); if (n >= op.max) atura(true); }, 200);
        }, a);
      }).catch(function (e) { p.remove(); errorMicro(e); });
    }

    s.querySelector('[data-q=micro]').addEventListener('click', function () { feina.innerHTML = ''; panell({ quan: function (ja) { ja(); }, fi: function (g) { g.origen = 'micro'; lliura(g); } }); });
    s.querySelector('input[type=file]').addEventListener('change', function () {
      var f = this.files[0]; this.value = ''; if (!f) return; feina.innerHTML = '<p class="ajuda">Llegint el fitxer…</p>';
      H.so.fitxer(f, op.max).then(function (g) { g.origen = 'fitxer'; lliura(g); }).catch(function () { avis('Aquest fitxer no es pot llegir. Prova-ho amb un MP3, un M4A o un WAV.'); });
    });
    s.querySelector('[data-q=youtube]').addEventListener('click', function () {
      feina.innerHTML = ''; var f = crea('<form class="yt"><label>Enllaç del vídeo<input name="url" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=…" required></label><label>Comença a<input name="inici" class="curt" placeholder="0:45"></label><button type="submit" class="gros">Carrega el vídeo</button></form>');
      feina.appendChild(f); if (op.video) { f.url.value = op.video.url || ''; f.inici.value = op.video.inici ? Y.rellotge(op.video.inici) : ''; } f.url.focus();
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = Y.llegeix(f.url.value); if (!v) return avis('Aquest enllaç no és d\'un vídeo de YouTube.');
        var ini = f.inici.value ? Y.segons(f.inici.value) : v.inici, url = f.url.value.trim(), caixa = crea('<div><div class="video"></div><p class="ajuda">El web farà sonar el vídeo i l\'escoltarà amb el micròfon. Apuja el volum, i no facis servir auriculars.</p><button type="button" class="gros" data-q="ja" disabled>Escolta\'l i analitza\'l</button></div>');
        feina.innerHTML = ''; feina.appendChild(caixa); var ja = caixa.querySelector('[data-q=ja]'), enTocar = null;
        Y.posa(caixa.querySelector('.video'), v.id, ini, function (que, codi) {
          if (que === 'toca' && enTocar) { var c = enTocar; enTocar = null; c(); }
          if (que === 'error') { if (viu) viu.tanca(); avis(codi === 101 || codi === 150 ? 'Aquest vídeo no es deixa incrustar. Prova\'n un altre de la mateixa cançó.' : 'YouTube no ha pogut obrir aquest vídeo.'); }
        }).then(function (vid) {
          ja.disabled = false;
          ja.addEventListener('click', function () {
            ja.hidden = true; var mides = [];
            panell({
              quan: function (comença, ajuda) { enTocar = comença; vid.toca(ini); setTimeout(function () { if (enTocar) ajuda.textContent = 'Prem el botó de reproducció del vídeo.'; }, 1800); },
              // El rellotge del vídeo arriba amb retard: la mesura bona és de les més grans
              mostra: function (n) { mides.push(vid.temps() - n); }, cancela: function () { vid.atura(); ja.hidden = false; },
              fi: function (g) { vid.atura(); mides.sort(function (a, b) { return a - b; }); g.origen = 'youtube'; g.video = { url: url, id: v.id, inici: Math.round(100 * (mides.length ? mides[Math.floor(mides.length * 0.9)] : ini)) / 100 }; lliura(g); }
            });
          });
        }).catch(function () { avis('No s\'ha pogut connectar amb YouTube.'); });
      });
    });
    return { obre: function (q) { s.querySelector('[data-q=' + q + ']').click(); } };
  }

  // ── Reproductor ──────────────────────────────────────────
  // op: { gravacio, peça(), graella(), menes: [[clau, text]…] }
  function reproductor(el, op) {
    var d = crea('<div class="reproductor"><button type="button" class="rodo" aria-label="Escolta">▶</button><select aria-label="Què vols sentir">' + op.menes.map(function (m) { return '<option value="' + m[0] + '">' + m[1] + '</option>'; }).join('') + '</select><span class="hora">0:00</span></div>');
    el.appendChild(d); var au = new Audio(), b = d.querySelector('button'), sel = d.querySelector('select'), hora = d.querySelector('.hora'), fets = {}, fi = null, volta = false; au.preload = 'auto';
    function font(m) { if (!fets[m]) fets[m] = URL.createObjectURL(H.so.munta(op.gravacio, op.peça(), m)); return fets[m]; }
    function prepara() { var u = font(sel.value); if (au.src !== u) { var t = au.currentTime || 0; au.src = u; if (t) au.currentTime = t; } }
    function bat() { var t = au.currentTime; if (fi !== null && t >= fi) { if (volta === false) { au.pause(); fi = null; } } var g = op.graella(); if (g) g.posa(t); hora.textContent = Y.rellotge(t); if (!au.paused) requestAnimationFrame(bat); }
    function toca() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* només Safari */ } prepara(); au.play().catch(function () { /* cal un toc */ }); }
    au.addEventListener('play', function () { b.textContent = '❚❚'; b.setAttribute('aria-label', 'Atura'); requestAnimationFrame(bat); });
    au.addEventListener('pause', function () { b.textContent = '▶'; b.setAttribute('aria-label', 'Escolta'); });
    au.addEventListener('ended', function () { au.currentTime = 0; var g = op.graella(); if (g) g.posa(null); });
    b.addEventListener('click', function () { fi = null; if (au.paused) toca(); else au.pause(); });
    sel.addEventListener('change', function () { var sona = !au.paused; prepara(); if (sona) toca(); });
    return {
      refes: function () { var t = au.currentTime, sona = !au.paused; for (var k in fets) URL.revokeObjectURL(fets[k]); fets = {}; if (au.src) { au.src = font(sel.value); au.currentTime = t; if (sona) toca(); } },
      tros: function (t0, t1, mena) { if (mena) sel.value = mena; prepara(); fi = t1; au.currentTime = t0; toca(); },
      tria: function (m) { sel.value = m; }, atura: function () { au.pause(); }, el: d,
      treu: function () { au.pause(); for (var k in fets) URL.revokeObjectURL(fets[k]); d.remove(); }
    };
  }

  // Mentre sona, acompanya el compàs només si la graella ja es veu: no treu la vista d'on es treballa
  function acompanya(e) { var g = e.parentNode.getBoundingClientRect(); if (g.top < innerHeight * 0.75 && g.bottom > 60) { var r = e.getBoundingClientRect(); if (r.top < 20 || r.bottom > innerHeight - 90) scrollTo({ top: scrollY + r.top - innerHeight * 0.35 }); } }

  // ── Full per corregir un compàs ──────────────────────────
  // op: { peça, compas, canvia(), escolta(t0, t1) }
  function full(op) {
    var p = op.peça, c = op.compas, k = p.centre[c.b0], n = c.b1 - c.b0, tria = [], i; for (i = 0; i < n; i++) tria.push(true);
    var vell = document.querySelector('.full'); if (vell) vell.remove();
    var d = crea('<div class="full" role="dialog" aria-label="Corregeix el compàs"><div class="cap"><strong>' + (c.num ? 'Compàs ' + c.num : 'Abans del compàs 1') + '</strong><button type="button" class="enllac" data-q="escolta">Escolta\'l</button><button type="button" class="enllac" data-q="tanca">Tanca</button></div><div class="temps-tria" role="group" aria-label="Temps que canvien"></div><div class="paleta"></div><form class="fila"><input class="curt" aria-label="Un altre acord" placeholder="V/ii, Fa♯ m…"><button type="submit">Posa\'l</button></form><label class="centre-aqui">A partir d\'aquest compàs, el centre és <select></select></label></div>');
    document.body.appendChild(d);
    function tanca() { d.remove(); document.removeEventListener('keydown', tecla); } function tecla(e) { if (e.key === 'Escape') tanca(); }
    document.addEventListener('keydown', tecla);
    var tt = d.querySelector('.temps-tria'), pal = d.querySelector('.paleta'), sel = d.querySelector('select');
    function pintaTemps() { tt.innerHTML = '<span>Temps</span>'; for (var i = 0; i < n; i++) (function (i) { var b = crea('<button type="button" aria-pressed="' + tria[i] + '">' + ((c.b0 + i + p.fase) % p.compas + 1) + '</button>'); b.addEventListener('click', function () { tria[i] = !tria[i]; if (tria.indexOf(true) < 0) tria[i] = true; pintaTemps(); }); tt.appendChild(b); })(i); }
    function posa(a) { var tots = tria.indexOf(false) < 0; for (var i = 0; i < n; i++) if (tria[i]) { p.acord[c.b0 + i] = a; if (p.seguretat) p.seguretat[c.b0 + i] = 1; } H.so.toca(a); op.canvia(); if (tots) tanca(); }
    function pintaPaleta() { pal.innerHTML = ''; var A = G.paleta(k); for (var i = 0; i < n; i++) if (A.indexOf(p.acord[c.b0 + i]) < 0 && p.acord[c.b0 + i] >= 0) A.push(p.acord[c.b0 + i]); A.forEach(function (a) { var b = crea('<button type="button" class="fitxa g' + G.numero(a, k) + '"><b>' + G.nomGrau(a, k) + '</b><small>' + G.nomAcord(a, k) + '</small></button>'); if (p.acord[c.b0] === a) b.classList.add('triada'); b.addEventListener('click', function () { posa(a); }); pal.appendChild(b); }); var b = crea('<button type="button" class="fitxa g0"><b>—</b><small>cap acord</small></button>'); b.addEventListener('click', function () { posa(-1); }); pal.appendChild(b); }
    for (i = 0; i < 24; i++) sel.appendChild(new Option(G.nomCentre(i), i, false, i === k));
    sel.addEventListener('change', function () { var vell = p.centre[c.b0], nou = +sel.value; for (var b = c.b0; b < p.centre.length && p.centre[b] === vell; b++) p.centre[b] = nou; k = nou; pintaPaleta(); op.canvia(); });
    d.querySelector('[data-q=tanca]').addEventListener('click', tanca); d.querySelector('[data-q=escolta]').addEventListener('click', function () { op.escolta(p.temps[c.b0], p.temps[c.b1]); });
    d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var i = this.querySelector('input'), a = G.llegeixAcord(i.value, k); if (a === null) { i.setCustomValidity('No entenc aquest acord.'); i.reportValidity(); i.addEventListener('input', function () { i.setCustomValidity(''); }, { once: true }); } else posa(a); });
    pintaTemps(); pintaPaleta();
    // que el compàs que es corregeix es vegi per sobre del full
    var caixa = document.querySelector('.compas[data-num="' + c.num + '"]'); if (caixa) { var y = caixa.getBoundingClientRect(); if (y.top < 10 || y.bottom > innerHeight - d.offsetHeight) scrollTo({ top: scrollY + y.top - Math.max(16, (innerHeight - d.offsetHeight - y.height) / 2) }); }
    return { tanca: tanca };
  }

  // ── Ajustos del compàs ───────────────────────────────────
  // fes(que): 'abans' | 'despres' | 'doble' | 'meitat' | 'compas'
  function ajustos(el, compas, fes, obert) {
    var d = crea('<details class="ajustos"' + (obert ? ' open' : '') + '><summary>Els compassos no quadren?</summary><div><span>El compàs comença un temps</span><button type="button" data-q="abans">abans</button><button type="button" data-q="despres">després</button></div><div><span>El tempo és</span><button type="button" data-q="doble">el doble</button><button type="button" data-q="meitat">la meitat</button></div><div><span>El compàs és de</span><button type="button" data-q="compas">' + (compas === 4 ? 3 : 4) + ' temps</button></div></details>');
    d.addEventListener('click', function (e) { var q = e.target.getAttribute && e.target.getAttribute('data-q'); if (q) fes(q); }); el.appendChild(d); return d;
  }

  H.taller = { crea: crea, net: net, hiEs: hiEs, font: font, analitza: analitza, repeteix: repeteix, corba: corba, reproductor: reproductor, acompanya: acompanya, full: full, ajustos: ajustos };
})(window.HARMONIA = window.HARMONIA || {});
