// ════════════════════════════════════════════════════════
// js/colors.js — Codi de colors dels graus
//
// El color depèn només del número de grau, igual en major que en menor:
//   repòs       1, 3, 6      I, iii, vi   ·  i, III, VI
//   moviment    4, 2, 5, 7   IV, ii, V    ·  iv, ii°, V, VII
// El 2 queda entre el 4 (hi comparteix dues notes) i el 5 (cap on sol anar).
// Totes les paletes fetes respecten l'agrupació: blaus per al repòs, càlids per al moviment. «Contrast» és per a qui no
// distingeix bé els colors: simulada amb deuteranopia i protanopia, els set es diferencien, perquè dins de cada grup
// canvia la claredat.
// L'usuari en tria una al full «Com ho vols veure», o se'n fa una de pròpia.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var CLAU = 'harmonia_colors',
    ORDRE = [1, 3, 6, 4, 2, 5, 7];
  var PALETES = [
    [
      'suau',
      'Suau',
      { 1: '#b9d2ff', 3: '#b2e6ec', 6: '#d3c7fb', 4: '#ffe28c', 2: '#ffc885', 5: '#ffa892', 7: '#f8b4cc' }
    ],
    [
      'viva',
      'Viva',
      { 1: '#7fb0ff', 3: '#6fd3dd', 6: '#b79bf7', 4: '#ffd147', 2: '#ffa94a', 5: '#ff7d66', 7: '#f283ad' }
    ],
    [
      'contrast',
      'Contrast',
      { 1: '#8db9f5', 3: '#d6e9fb', 6: '#456db8', 4: '#ffe680', 2: '#e3b23c', 5: '#ad5a12', 7: '#6f360f' }
    ],
    [
      'cap',
      'Sense color',
      { 1: '#ffffff', 3: '#ffffff', 6: '#ffffff', 4: '#ffffff', 2: '#ffffff', 5: '#ffffff', 7: '#ffffff' }
    ]
  ];
  function feta(id) {
    return PALETES.filter(function (p) {
      return p[0] === id;
    })[0];
  }

  // Desat: { paleta, c: { grau: hex } }; c és la paleta pròpia. Fins al 2026-12-29 era { actius, c }, amb un color
  // canviat o més
  function llegeix() {
    var e = null;
    try {
      e = JSON.parse(localStorage.getItem(CLAU));
    } catch (x) {
      /* sense emmagatzematge */
    }
    e = e || {};
    var c = e.c && Object.keys(e.c).length ? Object.assign({}, PALETES[0][2], e.c) : null,
      id = e.paleta || (e.actius === false ? 'cap' : c ? 'propia' : 'suau');
    return { paleta: (id === 'propia' && c) || feta(id) ? id : 'suau', c: c };
  }
  function desa() {
    try {
      localStorage.setItem(CLAU, JSON.stringify(estat));
    } catch (x) {
      /* només dura aquesta visita */
    }
  }
  var estat = llegeix();

  // Text fosc o clar: el que contrasta més amb el fons
  function tinta(hex) {
    var v = [1, 3, 5].map(function (i) {
      var c = parseInt(hex.substr(i, 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.215 ? '#1c2333' : '#ffffff';
  }
  function colors() {
    return estat.paleta === 'propia' ? estat.c : feta(estat.paleta)[2];
  }
  function aplica() {
    var s = document.documentElement.style,
      c = colors();
    for (var n = 1; n <= 7; n++) {
      s.setProperty('--g' + n, c[n]);
      s.setProperty('--t' + n, tinta(c[n]));
    }
  }

  // La tria de paleta, dins del full d'ajustos. k: el centre de la cançó, per dir els graus com surten a la graella
  function tria(el, k) {
    el.innerHTML = '';
    var fila = document.createElement('div'),
      L = PALETES.concat(estat.c ? [['propia', 'La teva', estat.c]] : []);
    fila.className = 'paletes';
    el.appendChild(fila);
    function posa(id) {
      estat.paleta = id;
      desa();
      aplica();
      tria(el, k);
      var b = el.querySelector('.paletes [aria-pressed=true]');
      if (b) b.focus({ preventScroll: true });
    }
    L.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', p[0] === estat.paleta);
      b.innerHTML =
        '<i>' +
        ORDRE.map(function (n) {
          return '<u style="background:' + p[2][n] + '"></u>';
        }).join('') +
        '</i><span>' +
        p[1] +
        '</span>';
      b.addEventListener('click', function () {
        posa(p[0]);
      });
      fila.appendChild(b);
    });
    var peu = document.createElement('div');
    peu.className = 'paleta-propia';
    el.appendChild(peu);
    function enllac(text, fes) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'enllac';
      b.textContent = text;
      b.addEventListener('click', fes);
      peu.appendChild(b);
    }
    if (estat.paleta !== 'propia') {
      if (!estat.c)
        enllac('Fes-ne una de teva', function () {
          estat.c = Object.assign({}, estat.paleta === 'cap' ? PALETES[0][2] : colors());
          posa('propia');
        });
      return;
    }
    var graus =
        k < 12
          ? { 1: 'I', 3: 'iii', 6: 'vi', 4: 'IV', 2: 'ii', 5: 'V', 7: 'vii°' }
          : { 1: 'i', 3: 'III', 6: 'VI', 4: 'iv', 2: 'ii°', 5: 'V', 7: 'VII' },
      z = document.createElement('div');
    z.className = 'llegenda';
    peu.appendChild(z);
    ORDRE.forEach(function (n) {
      var l = document.createElement('label'),
        i = document.createElement('input');
      l.className = 'fitxa g' + n;
      l.textContent = graus[n];
      i.type = 'color';
      i.value = estat.c[n];
      i.setAttribute('aria-label', 'Color del grau ' + graus[n]);
      i.addEventListener('input', function () {
        estat.c[n] = i.value;
        aplica();
      });
      i.addEventListener('change', function () {
        desa();
        tria(el, k);
      });
      l.appendChild(i);
      z.appendChild(l);
    });
    var t = document.createElement('p');
    t.className = 'ajuda';
    t.textContent = 'Toca un grau per canviar-ne el color.';
    peu.appendChild(t);
    enllac('Esborra-la', function () {
      estat.c = null;
      posa('suau');
    });
  }

  aplica();
  H.colors = { tria: tria, aplica: aplica, tinta: tinta };
})((window.HARMONIA = window.HARMONIA || {}));
