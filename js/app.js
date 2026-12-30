// ════════════════════════════════════════════════════════
// js/app.js — Els tres modes
//
//   (sense paràmetre)   el qüestionari, amb les cançons del banc (js/quiz.js); amb ?quadra=1, l'eina per quadrar-ne els vídeos
//   ?solution=1         el web proposa l'harmonia d'una gravació i l'usuari la corregeix; tot queda en aquest navegador
//   ?learn=1            David resol cançons i copia el JSON (js/learn.js)
// El que només fa servir un mode es demana quan hi cal, i no surt a index.html.
//
// Una pàgina pot fixar el mode sense adreça amb <html data-mode="learn">, i treure el que on es publiqui no pot
// funcionar amb data-sense="youtube baixa" (així es fa la còpia de prova que es publica com a artifact).
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos, T = H.taller, M = H.magatzem, E = H.editor, CLAU = 'harmonia_solucions', GRAVACIONS = 10, q = new URLSearchParams(location.search), fixat = document.documentElement.getAttribute('data-mode');
  var P = document.getElementById('principal'), rotul = document.getElementById('mode');

  // Un darrere l'altre
  function carrega(L) { return L.reduce(function (a, u) { return a.then(function () { return new Promise(function (si, no) { var s = document.createElement('script'); s.src = u; s.onload = si; s.onerror = no; document.body.appendChild(s); }); }); }, Promise.resolve()); }
  function noHaArribat() { P.innerHTML = '<p class="avis" role="alert">La pàgina no ha arribat sencera. Mira si tens connexió i torna-la a carregar.</p>'; }

  // ── ?solution=1 ──────────────────────────────────────────
  function solucio() {
    P.innerHTML = '<h1>Quina harmonia té aquesta cançó?</h1><p>Grava-la sencera i en veuràs els acords a mesura que sona. Si només en vols un tros, amb 45 segons n\'hi ha prou.</p><div id="font"></div><div id="resultat"></div><div id="llista"></div>';
    var res = document.getElementById('resultat'), lli = document.getElementById('llista'), ed = null, actual = null, viva = null, torn = 0;
    // viva: l'última cançó analitzada i la seva gravació, que es conserva mentre la pàgina és oberta
    T.font(document.getElementById('font'), { max: 480, bo: 45, te: function (g) {
      if (ed) ed.treu(); ed = null; torn++;
      T.analitza(g, {}, T.progres(res)).then(function (r) { var c = { id: Date.now().toString(36), titol: g.nom || '', quan: new Date().toISOString(), video: g.video || null, resultat: r }; viva = { c: c, g: g }; obre(c, g); desa(c); guarda(c, g); }).catch(function () { res.innerHTML = '<p class="avis" role="alert">L\'anàlisi ha fallat. Torna-ho a provar amb una altra gravació.</p>'; });
    } });
    function llista() { return M.llista(CLAU); }
    // El resultat del motor va a part: ocupa massa per al localStorage, i només canvia si es refà l'anàlisi
    function desa(c) {
      var L = llista().filter(function (x) { return x.id !== c.id; }); L.unshift({ id: c.id, titol: c.titol, quan: c.quan, peça: c.peça, revisio: c.revisio, op: c.op, primer: c.primer, video: c.video, so: c.so });
      L.slice(60).forEach(function (x) { oblida(x.id); }); M.desaLlista(CLAU, L.slice(0, 60)); pintaLlista(); if (c.resultat && c.desat !== c.resultat) { c.desat = c.resultat; M.desaResultat(c.id, c.resultat).catch(function () { /* només es podrà veure i corregir */ }); }
    }
    // La gravació, tret de les que surten de YouTube: aquelles se senten des del vídeo (js/video.js). Se'n conserven les 10 últimes
    function guarda(c, g) {
      if (c.video) return; M.desaAudio(c.id, g).then(function () {
        c.so = true; desa(c); var L = llista(); L.filter(function (x) { return x.so; }).sort(function (a, b) { return a.quan < b.quan ? 1 : -1; }).slice(GRAVACIONS).forEach(function (x) { x.so = false; M.esborraAudio(x.id).catch(function () { /* ja no hi era */ }); }); M.desaLlista(CLAU, L);
      }).catch(function () { /* sense espai, o en una finestra privada: es podrà sentir fins que es tanqui la pàgina */ });
    }
    function oblida(id) { [M.esborraAudio, M.esborraResultat].forEach(function (f) { f(id).catch(function () { /* no hi era */ }); }); }
    // Tornar a obrir una cançó de la llista
    function reobre(c) {
      if (viva && viva.c.id === c.id) return obre(viva.c, viva.g); var t = ++torn;
      Promise.all([c.so ? M.llegeixAudio(c.id) : null, M.llegeixResultat(c.id)]).catch(function () { return []; }).then(function (x) { if (t !== torn) return; if (x[1]) c.resultat = c.desat = x[1]; obre(c, x[1] && x[0] || null); });
    }
    function nom(c) { var d = new Date(c.quan); return c.titol || 'Cançó del ' + d.getDate() + '/' + (d.getMonth() + 1) + ', ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    function pintaLlista() {
      var L = llista(); lli.innerHTML = L.length ? '<h2>Les teves cançons</h2><ul class="llista"></ul><p class="ajuda">Es desen en aquest navegador i enlloc més. De les ' + GRAVACIONS + ' últimes que has gravat o que has tret d\'un fitxer, també se\'n desa el so. Les de YouTube se senten des del vídeo.</p>' : '';
      L.forEach(function (c) { lli.querySelector('ul').appendChild(T.fila(nom(c), A.centre(E.centrePrincipal(c.peça)), function () { reobre(c); }, function () { if (ed && actual.id === c.id) { ed.treu(); ed = null; } if (viva && viva.c.id === c.id) viva = null; oblida(c.id); M.desaLlista(CLAU, llista().filter(function (x) { return x.id !== c.id; })); pintaLlista(); })); });
    }
    function obre(c, g) {
      if (ed) ed.treu(); actual = c; res.innerHTML = '';
      ed = E.obre(res, c, { gravacio: g, video: c.video, desa: desa, titol: function () { return c.titol; }, buit: nom(Object.assign({}, c, { titol: '' })), escriuTitol: function (t) { c.titol = t; desa(c); }, tanca: function () { ed = null; } });
      if (g && c.video && !c.titol) H.youtube.dades(c.video.id).then(function (d) { if (!d || c.titol) return; c.titol = d.titol + (d.artista ? ', ' + d.artista : ''); if (actual === c && ed) ed.titol(); desa(c); });
    }
    pintaLlista(); document.addEventListener('ajustos', pintaLlista);
    // S'ha tornat a carregar la pàgina amb una cançó oberta: es torna a obrir
    var h = history.state && history.state.harmonia, x = h && llista().filter(function (c) { return c.id === h; })[0]; if (x) reobre(x); else if (h) history.replaceState(null, '');
  }

  H.app = { principal: P, rotul: rotul };
  if (fixat === 'learn' || q.get('learn') === '1') carrega(['js/motor/json.js', 'js/motor/analisi.js', 'js/learn.js']).then(function () { H.learn(); }, noHaArribat);
  else if (fixat === 'solution' || q.get('solution') === '1') solucio();
  else carrega(['js/motor/json.js', 'js/banc.js', 'js/quiz.js']).then(function () { H.quiz.portada(P, q.get('quadra') === '1'); }, noHaArribat);
})(window.HARMONIA);
