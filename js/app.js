// ════════════════════════════════════════════════════════
// js/app.js — Els tres modes
//
//   (sense paràmetre)   quiz amb les cançons del banc. Encara no hi és: ara la portada ho diu i porta a ?solution=1
//   ?solution=1         el web proposa l'harmonia d'una gravació i l'usuari la corregeix; tot queda en aquest navegador
//   ?learn=1            David resol cançons i copia el JSON (js/learn.js, que només es demana en aquest mode)
//
// Una pàgina pot fixar el mode sense adreça amb <html data-mode="learn">, i treure el que on es publiqui no pot
// funcionar amb data-sense="youtube baixa" (així es fa la còpia de prova que es publica com a artifact).
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus, T = H.taller, M = H.magatzem, CLAU = 'harmonia_solucions', q = new URLSearchParams(location.search), fixat = document.documentElement.getAttribute('data-mode');
  var P = document.getElementById('principal'), rotul = document.getElementById('mode');

  function portada() {
    P.innerHTML = '<h1>Descobreix l\'harmonia de les cançons que escoltes</h1><p>Encara no hi ha cap cançó per descobrir. Mentrestant, pots analitzar una cançó teva.</p><p><a class="boto gros" href="?solution=1">Analitza una cançó</a></p>';
  }

  function peçaDe(r) { return { temps: r.temps.slice(), acord: r.acord.slice(), centre: r.centre.slice(), seguretat: r.seguretat.slice(), compas: r.compas, fase: r.fase }; }
  function centrePrincipal(p) { var v = {}, m = p.centre[0]; p.centre.forEach(function (k) { v[k] = (v[k] || 0) + 1; if (v[k] > v[m]) m = k; }); return m; }

  // ── ?solution=1 ──────────────────────────────────────────
  function solucio() {
    rotul.textContent = '';
    P.innerHTML = '<h1>Quina harmonia té aquesta cançó?</h1><p>Grava\'n uns 45 segons, des que comença una estrofa o una tornada. El web et proposarà el centre tonal i el grau de cada compàs, i tu ho podràs corregir.</p><div id="font"></div><div id="resultat"></div><div id="llista"></div>';
    var font = document.getElementById('font'), res = document.getElementById('resultat'), lli = document.getElementById('llista'), so = null;
    T.font(font, { max: 90, bo: 45, te: function (g) {
      res.innerHTML = '<p class="ajuda" role="status">Analitzant…</p>'; if (so) { so.treu(); so = null; }
      T.analitza(g, {}).then(function (r) { obre({ id: Date.now().toString(36), titol: '', quan: new Date().toISOString(), bpm: r.bpm, peça: peçaDe(r) }, g); }).catch(function () { res.innerHTML = '<p class="avis" role="alert">L\'anàlisi ha fallat. Torna-ho a provar amb una altra gravació.</p>'; });
    } });

    function desa(c) { var L = M.llista(CLAU).filter(function (x) { return x.id !== c.id; }); L.unshift({ id: c.id, titol: c.titol, quan: c.quan, bpm: c.bpm, peça: c.peça }); M.desaLlista(CLAU, L.slice(0, 60)); pintaLlista(); }
    function nom(c) { var d = new Date(c.quan); return c.titol || 'Cançó del ' + d.getDate() + '/' + (d.getMonth() + 1) + ', ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    function pintaLlista() {
      var L = M.llista(CLAU); lli.innerHTML = L.length ? '<h2>Les teves cançons</h2><ul class="llista"></ul><p class="ajuda">Es desen en aquest navegador i enlloc més.</p>' : '';
      L.forEach(function (c) {
        var li = T.crea('<li><button type="button" class="nom">' + T.net(nom(c)) + '<small>' + G.nomCentre(centrePrincipal(c.peça)) + '</small></button><button type="button" class="enllac">Esborra</button></li>');
        li.querySelector('.nom').addEventListener('click', function () { obre(c, null); });
        var e = li.querySelector('.enllac'); e.addEventListener('click', function () { if (e.textContent === 'Esborra') { e.textContent = 'Segur?'; setTimeout(function () { e.textContent = 'Esborra'; }, 3000); } else { M.desaLlista(CLAU, M.llista(CLAU).filter(function (x) { return x.id !== c.id; })); pintaLlista(); } });
        lli.querySelector('ul').appendChild(li);
      });
    }

    function obre(c, g) {
      var p = c.peça, gr = null; if (so) { so.treu(); so = null; }
      res.innerHTML = '<section class="resultat"><label class="centre">Centre tonal<select></select></label><div class="lle"></div><div class="gra"></div><p class="ajuda">Toca un compàs per corregir-lo.' + (p.seguretat ? ' Els que porten un interrogant són dubtosos: comprova\'ls d\'oïda.' : '') + '</p><div class="aju"></div><label class="titol">Títol<input value="' + T.net(c.titol) + '" placeholder="' + T.net(nom(c)) + '"></label></section>';
      var sel = res.querySelector('select'), i; for (i = 0; i < 24; i++) sel.appendChild(new Option(G.nomCentre(i), i));
      function pinta() {
        var k = centrePrincipal(p); sel.value = k; H.colors.llegenda(res.querySelector('.lle'), H.graella.grausDe(p));
        gr = H.graella.pinta(res.querySelector('.gra'), p, { toca: function (co) { T.full({ peça: p, compas: co, canvia: canvia, escolta: function (a, b) { so.tros(a, b, g ? 'tot' : 'acords'); } }); }, segueix: T.acompanya });
        var a = res.querySelector('.aju'), obert = a.firstChild && a.firstChild.open; a.innerHTML = ''; if (g) T.ajustos(a, p.compas, ajusta, obert);
      }
      function canvia() { pinta(); so.refes(); desa(c); }
      function ajusta(que) {
        if (que === 'abans' || que === 'despres') { p.fase = (p.fase + (que === 'abans' ? 1 : p.compas - 1)) % p.compas; return canvia(); }
        c.op = c.op || {}; if (que === 'compas') c.op.compassos = [p.compas === 4 ? 3 : 4]; else c.op.factorTempo = (c.op.factorTempo || 1) * (que === 'doble' ? 2 : 0.5);
        T.analitza(g, c.op).then(function (r) { p = c.peça = peçaDe(r); c.bpm = r.bpm; canvia(); });
      }
      sel.addEventListener('change', function () { var k0 = centrePrincipal(p), k = +sel.value; p.centre = p.centre.map(function (x) { return x === k0 ? k : x; }); canvia(); });
      res.querySelector('.titol input').addEventListener('input', function () { c.titol = this.value; desa(c); });
      var mut = { mostres: new Float32Array(Math.ceil(p.temps[p.temps.length - 1] * H.so.FREQ)), freq: H.so.FREQ };
      so = T.reproductor(res.firstChild, { gravacio: g || mut, peça: function () { return p; }, graella: function () { return gr; }, menes: g ? [['tot', 'La cançó i els acords'], ['canço', 'Només la cançó'], ['acords', 'Només els acords']] : [['acords', 'Els acords']] });
      pinta(); if (g) desa(c);
      res.scrollIntoView({ block: 'start' });
    }
    pintaLlista();
  }

  H.app = { peçaDe: peçaDe, centrePrincipal: centrePrincipal, principal: P, rotul: rotul };
  if (fixat === 'learn' || q.get('learn') === '1') { ['js/motor/json.js', 'js/motor/analisi.js', 'js/learn.js'].reduce(function (a, u) { return a.then(function () { return new Promise(function (si) { var s = document.createElement('script'); s.src = u; s.onload = si; document.body.appendChild(s); }); }); }, Promise.resolve()).then(function () { H.learn(); }); }
  else if (fixat === 'solution' || q.get('solution') === '1') solucio();
  else portada();
})(window.HARMONIA);
