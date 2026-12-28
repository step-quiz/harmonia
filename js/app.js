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
    P.innerHTML = '<h1>Quina harmonia té aquesta cançó?</h1><p>Grava la cançó sencera i el web et proposarà el centre tonal, les parts que té (estrofa, tornada, pont…) i els acords de cada una. Si només en vols uns acords, amb 45 segons n\'hi ha prou. Ho podràs corregir tot.</p><div id="font"></div><div id="resultat"></div><div id="llista"></div>';
    var res = document.getElementById('resultat'), lli = document.getElementById('llista'), ed = null;
    T.font(document.getElementById('font'), { max: 480, bo: 45, te: function (g) {
      if (ed) ed.treu(); ed = null;
      T.analitza(g, {}, T.progres(res)).then(function (r) { obre({ id: Date.now().toString(36), titol: '', quan: new Date().toISOString(), resultat: r }, g); desa(actual); }).catch(function () { res.innerHTML = '<p class="avis" role="alert">L\'anàlisi ha fallat. Torna-ho a provar amb una altra gravació.</p>'; });
    } });
    var actual = null;
    function desa(c) { var L = M.llista(CLAU).filter(function (x) { return x.id !== c.id; }); L.unshift({ id: c.id, titol: c.titol, quan: c.quan, peça: c.peça, revisio: c.revisio }); M.desaLlista(CLAU, L.slice(0, 60)); pintaLlista(); }
    function nom(c) { var d = new Date(c.quan); return c.titol || 'Cançó del ' + d.getDate() + '/' + (d.getMonth() + 1) + ', ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    function pintaLlista() {
      var L = M.llista(CLAU); lli.innerHTML = L.length ? '<h2>Les teves cançons</h2><ul class="llista"></ul><p class="ajuda">Es desen en aquest navegador i enlloc més.</p>' : '';
      L.forEach(function (c) { lli.querySelector('ul').appendChild(T.fila(nom(c), G.nomCentre(E.centrePrincipal(c.peça)), function () { obre(c, null); }, function () { if (ed && actual.id === c.id) { ed.treu(); ed = null; } M.desaLlista(CLAU, M.llista(CLAU).filter(function (x) { return x.id !== c.id; })); pintaLlista(); })); });
    }
    function obre(c, g) {
      if (ed) ed.treu(); actual = c;
      ed = E.obre(res, c, { gravacio: g, desa: desa, extra: function (el) { el.innerHTML = '<label class="titol">Títol<input value="' + T.net(c.titol) + '" placeholder="' + T.net(nom(c)) + '"></label>'; el.querySelector('input').addEventListener('input', function () { c.titol = this.value; desa(c); }); } });
      if (g && g.video && !c.titol) H.youtube.dades(g.video.id).then(function (d) { if (!d || c.titol) return; c.titol = d.titol + (d.artista ? ', ' + d.artista : ''); var x = actual === c && res.querySelector('.titol input'); if (x) x.value = c.titol; desa(c); });
    }
    pintaLlista();
  }

  H.app = { principal: P, rotul: rotul };
  if (fixat === 'learn' || q.get('learn') === '1') { ['js/motor/json.js', 'js/motor/analisi.js', 'js/learn.js'].reduce(function (a, u) { return a.then(function () { return new Promise(function (si) { var s = document.createElement('script'); s.src = u; s.onload = si; document.body.appendChild(s); }); }); }, Promise.resolve()).then(function () { H.learn(); }); }
  else if (fixat === 'solution' || q.get('solution') === '1') solucio();
  else portada();
})(window.HARMONIA);
