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
  var G = H.graus, T = H.taller, M = H.magatzem, E = H.editor, CLAU = 'harmonia_solucions', q = new URLSearchParams(location.search), fixat = document.documentElement.getAttribute('data-mode');
  var P = document.getElementById('principal'), rotul = document.getElementById('mode');

  function portada() {
    P.innerHTML = '<h1>Descobreix l\'harmonia de les cançons que escoltes</h1><p>Encara no hi ha cap cançó per descobrir. Mentrestant, pots analitzar una cançó teva.</p><p><a class="boto gros" href="?solution=1">Analitza una cançó</a></p>';
  }

  // ── ?solution=1 ──────────────────────────────────────────
  function solucio() {
    P.innerHTML = '<h1>Quina harmonia té aquesta cançó?</h1><p>Grava\'n uns 45 segons, des que comença una estrofa o una tornada. Amb un fitxer pots estudiar fins a sis minuts. Veuràs les parts que es repeteixen i podràs corregir els acords de cada passada.</p><div id="font"></div><div id="resultat"></div><div id="llista"></div>';
    var res = document.getElementById('resultat'), lli = document.getElementById('llista'), ed = null;
    T.font(document.getElementById('font'), { max: 90, bo: 45, te: function (g) {
      if (ed) ed.treu(); ed = null; res.innerHTML = '<p class="ajuda" role="status">Analitzant…</p>';
      T.analitza(g, {}).then(function (r) { obre({ id: Date.now().toString(36), titol: '', quan: new Date().toISOString(), resultat: r, retallat: !!g.retallat }, g); desa(actual); }).catch(function () { res.innerHTML = '<p class="avis" role="alert">L\'anàlisi ha fallat. Torna-ho a provar amb una altra gravació.</p>'; });
    } });
    var actual = null;
    function desa(c) { var L = M.llista(CLAU).filter(function (x) { return x.id !== c.id; }); L.unshift({ id: c.id, titol: c.titol, quan: c.quan, peça: c.peça, revisio: c.revisio, forma: c.forma, retallat: c.retallat }); M.desaLlista(CLAU, L.slice(0, 60)); pintaLlista(); }
    function nom(c) { var d = new Date(c.quan); return c.titol || 'Cançó del ' + d.getDate() + '/' + (d.getMonth() + 1) + ', ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    function pintaLlista() {
      var L = M.llista(CLAU); lli.innerHTML = L.length ? '<h2>Les teves cançons</h2><ul class="llista"></ul><p class="ajuda">Es desen en aquest navegador i enlloc més.</p>' : '';
      L.forEach(function (c) { lli.querySelector('ul').appendChild(T.fila(nom(c), G.nomCentre(E.centrePrincipal(c.peça)), function () { obre(c, null); }, function () { if (ed && actual.id === c.id) { ed.treu(); ed = null; } M.desaLlista(CLAU, M.llista(CLAU).filter(function (x) { return x.id !== c.id; })); pintaLlista(); })); });
    }
    function obre(c, g) {
      if (ed) ed.treu(); actual = c;
      ed = E.obre(res, c, { gravacio: g, desa: desa, extra: function (el) { el.innerHTML = '<label class="titol">Títol<input value="' + T.net(c.titol) + '" placeholder="' + T.net(nom(c)) + '"></label>'; el.querySelector('input').addEventListener('input', function () { c.titol = this.value; desa(c); }); } });
    }
    pintaLlista();
  }

  H.app = { principal: P, rotul: rotul };
  // Only the two editors need the form classifier. A failed download leaves a usable chart.
  if (fixat === 'learn' || fixat === 'solution' || q.get('learn') === '1' || q.get('solution') === '1') {
    H.formaCarregada = new Promise(function (done) {
      var tag = document.createElement('script');
      tag.onload = tag.onerror = function () { done(); };
      tag.src = 'js/forma/model.js';
      document.head.appendChild(tag);
    });
  }
  if (fixat === 'learn' || q.get('learn') === '1') { ['js/motor/json.js', 'js/motor/analisi.js', 'js/learn.js'].reduce(function (a, u) { return a.then(function () { return new Promise(function (si) { var s = document.createElement('script'); s.src = u; s.onload = si; document.body.appendChild(s); }); }); }, Promise.resolve()).then(function () { H.learn(); }); }
  else if (fixat === 'solution' || q.get('solution') === '1') solucio();
  else portada();
})(window.HARMONIA);
