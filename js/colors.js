// ════════════════════════════════════════════════════════
// js/colors.js — Codi de colors dels graus
//
// El color depèn només del número de grau, igual en major que en menor:
//   repòs       1, 3, 6      blaus           I, iii, vi   ·  i, III, VI
//   moviment    4, 2, 5, 7   càlids          IV, ii, V    ·  iv, ii°, V, VII
// El 2 queda entre el 4 (hi comparteix dues notes) i el 5 (cap on sol anar).
// L'usuari en pot canviar cadascun des de la llegenda, i els pot treure tots.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var CLAU = 'harmonia_colors';
  var INICIALS = { 1: '#b9d2ff', 3: '#b2e6ec', 6: '#d3c7fb', 4: '#ffe28c', 2: '#ffc885', 5: '#ffa892', 7: '#f8b4cc' };

  function llegeix() {
    var e = null; try { e = JSON.parse(localStorage.getItem(CLAU)); } catch (x) { /* sense emmagatzematge */ }
    return { actius: !e || e.actius !== false, c: (e && e.c) || {} };
  }
  function desa(e) { try { localStorage.setItem(CLAU, JSON.stringify(e)); } catch (x) { /* només dura aquesta visita */ } }
  var estat = llegeix();

  // Text fosc o clar, segons la lluminositat del fons
  function tinta(hex) {
    var v = [1, 3, 5].map(function (i) { var c = parseInt(hex.substr(i, 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.3 ? '#1c2333' : '#ffffff';
  }
  function color(n) { return estat.c[n] || INICIALS[n]; }
  function aplica() {
    var s = document.documentElement.style;
    for (var n = 1; n <= 7; n++) { s.setProperty('--g' + n, estat.actius ? color(n) : '#ffffff'); s.setProperty('--t' + n, estat.actius ? tinta(color(n)) : '#1c2333'); }
  }

  // graus: [{ text, numero }] en l'ordre que han de sortir
  function llegenda(el, graus) {
    el.innerHTML = '';
    var fila = document.createElement('div'); fila.className = 'llegenda';
    graus.forEach(function (g) {
      var l = document.createElement('label'); l.className = 'fitxa g' + g.numero; l.textContent = g.text; l.title = 'Canvia el color';
      var i = document.createElement('input'); i.type = 'color'; i.value = color(g.numero); i.disabled = !estat.actius; i.setAttribute('aria-label', 'Color del grau ' + g.text);
      i.addEventListener('input', function () { estat.c[g.numero] = i.value; aplica(); });
      i.addEventListener('change', function () { desa(estat); llegenda(el, graus); });
      l.appendChild(i); fila.appendChild(l);
    });
    el.appendChild(fila);
    var peu = document.createElement('div'); peu.className = 'peu-llegenda';
    peu.innerHTML = '<label class="commuta"><input type="checkbox"' + (estat.actius ? ' checked' : '') + '> Colors</label>' + (estat.actius ? '<span>Toca un grau per canviar-ne el color.</span>' : '') +
      (estat.actius && Object.keys(estat.c).length ? '<button type="button" class="enllac">Torna als colors inicials</button>' : '');
    peu.querySelector('input').addEventListener('change', function () { estat.actius = this.checked; desa(estat); aplica(); llegenda(el, graus); });
    var b = peu.querySelector('button'); if (b) b.addEventListener('click', function () { estat.c = {}; desa(estat); aplica(); llegenda(el, graus); });
    el.appendChild(peu);
  }

  aplica();
  H.colors = { llegenda: llegenda, aplica: aplica, tinta: tinta };
})(window.HARMONIA = window.HARMONIA || {});
