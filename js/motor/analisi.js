// ════════════════════════════════════════════════════════
// js/motor/analisi.js — L'anàlisi sencera, sense res del navegador (també s'executa amb Node)
//
//   prepara(mostres, freqüència)      → tot el que surt de l'àudio: croma i pulsació
//   analitza(preparat, opcions)       → el resultat que es pinta i es desa
//   corba(mostres, freqüència, real)  → encert amb retalls de 10, 15, 20, 30, 45 i 60 s
//   puntua(resultat, real)            → encert d'un resultat contra la resposta de l'usuari
//   empaqueta / desempaqueta          → croma per pulsació en text curt, per al JSON
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? { senyal: require('./senyal.js'), ritme: require('./ritme.js'), descodifica: require('./descodifica.js'), taules: require('./taules.js') } : arrel.HARMONIA;

  // Canvia-la cada vegada que canviï el resultat: el mode learn compara versions
  var VERSIO = '2026-12-27.4';
  var DURADA_MAX = 120, DURADA_MIN = 8;

  function prepara(mostres, freq, avisa) {
    var x = H.senyal.remostreja(mostres.length > DURADA_MAX * freq ? mostres.subarray(0, DURADA_MAX * freq) : mostres, freq, H.senyal.FS), i, s = 0;
    for (i = 0; i < x.length; i++) s += x[i] * x[i];
    if (avisa) avisa(0.25);
    var cr = H.senyal.cromagrama(x); if (avisa) avisa(0.75);
    return { x: x, croma: cr, volum: Math.sqrt(s / Math.max(1, x.length)), durada: x.length / H.senyal.FS };
  }

  // opcions: factorTempo (2, 0.5), compassos ([4], [3]), fase (posició al compàs de la primera pulsació)
  function analitza(p, opcions) {
    var op = opcions || {}, P = H.ritme.pulsacions(p.x, H.senyal.FS, H.senyal, { factor: op.factorTempo }), t = P.t, L = t.length - 1, X = new Float32Array(L * 24), i;
    for (i = 0; i < L; i++) H.senyal.mitjana(p.croma, t[i], t[i + 1], X, i * 24);
    var o = {}; if (op.compassos) o.compassos = op.compassos; if (op.fase !== undefined) o.fase = op.fase;
    var r = H.descodifica.descodifica(X, L, H.taules, o), C = [];
    // baix de cada tros (el mateix acord dins d'un compàs) i, a cada pulsació, els acords que hi podrien anar
    var baix = [], altres = [], b0 = 0, k;
    for (i = 1; i <= L; i++) if (i === L || r.acord[i] !== r.acord[b0] || (i + r.fase) % r.compas === 0) { var v = H.descodifica.proposaBaix(X, b0, i, r.acord[b0], H.taules.baix); while (b0 < i) { baix.push(v); b0++; } }
    for (i = 0; i < L; i++) { var P4 = []; for (k = 0; k < 24; k++) P4.push([k, r.probabilitats.acords[i * 24 + k]]); P4.sort(function (a, b) { return b[1] - a[1]; }); altres.push(P4.slice(0, 5).map(function (q) { return [q[0], Math.round(q[1] * 100) / 100]; })); }
    r.pCentre.forEach(function (v, k) { C.push([k, v]); }); C.sort(function (a, b) { return b[1] - a[1]; });
    return {
      versio: VERSIO, durada: p.durada, volum: p.volum, afinacio: p.croma.afinacio, bpm: Math.round(600 * L / (t[L] - t[0])) / 10,
      temps: t.map(function (v) { return Math.round(v * 1000) / 1000; }), compas: r.compas, fase: r.fase,
      centre: Array.from(r.centre), acord: Array.from(r.acord), seguretat: Array.from(r.seguretat, function (v) { return Math.round(v * 100) / 100; }),
      baix: baix, altres: altres,
      centres: C.slice(0, 4).map(function (c) { return [c[0], Math.round(c[1] * 100) / 100]; }), greus: Math.round(r.greus * 100) / 100, croma: empaqueta(X, L)
    };
  }

  // ── Croma en text: 24 valors de 3 bits per pulsació (12 aguts, 12 greus) = 12 caràcters ──
  // Es desa l'arrel quadrada, relativa al màxim de cada meitat. Amb 3 bits l'encert no baixa (provat).
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function empaqueta(X, L) {
    var s = '', t, h, k, m, q = new Array(24);
    for (t = 0; t < L; t++) {
      for (h = 0; h < 2; h++) { m = 1e-9; for (k = 0; k < 12; k++) m = Math.max(m, X[t * 24 + h * 12 + k]); for (k = 0; k < 12; k++) q[h * 12 + k] = Math.round(7 * Math.sqrt(Math.max(0, X[t * 24 + h * 12 + k]) / m)); }
      for (k = 0; k < 24; k += 2) s += B64[q[k] * 8 + q[k + 1]];
    }
    return s;
  }
  function desempaqueta(s) {
    var L = Math.floor(s.length / 12), X = new Float32Array(L * 24), i, v;
    for (i = 0; i < L * 12; i++) { v = B64.indexOf(s[i]); X[2 * i] = Math.pow((v >> 3) / 7, 2); X[2 * i + 1] = Math.pow((v & 7) / 7, 2); }
    return { X: X, L: L };
  }

  // ── Encert ───────────────────────────────────────────────
  // real: { temps: [t0…tL], acord: [L], centre: [L] }. Es mira cada 50 ms, entre t0 i t1 del real; desfas: segon del real on comença el resultat.
  // Els trossos sense acord o amb un acord que el motor no coneix (disminuïts) no compten per als acords.
  function puntua(r, real, desfas) {
    var d = desfas || 0, i = 0, j = 0, t, n = 0, a = 0, c = 0, g = 0, w = 0, f = 0, fi = Math.min(r.temps[r.temps.length - 1] + d, real.temps[real.temps.length - 1]);
    for (t = Math.max(real.temps[0], r.temps[0] + d) + 0.025; t < fi; t += 0.05) {
      while (j < real.acord.length - 1 && real.temps[j + 1] <= t) j++;
      while (i < r.acord.length - 1 && r.temps[i + 1] + d <= t) i++;
      var k = r.centre[i] === real.centre[j]; w++; if (k) c++;
      if (real.acord[j] >= 0 && real.acord[j] < 24) { n++; if (r.acord[i] === real.acord[j]) { a++; if (k) g++; } if (r.acord[i] % 12 === real.acord[j] % 12) f++; }
    }
    function p(x, y) { return y ? Math.round(1000 * x / y) / 10 : null; }
    return { acords: p(a, n), fonamentals: p(f, n), centre: p(c, w), graus: p(g, n) };
  }

  // Encert segons la durada: per a cada durada, fins a quatre retalls repartits per la gravació (el primer, des de l'inici)
  function corba(mostres, freq, real, avisa) {
    var dur = mostres.length / freq, D = [10, 15, 20, 30, 45, 60, 90].filter(function (d) { return d <= dur + 0.5; }), R = [];
    D.forEach(function (d, i) {
      var n = Math.min(4, 1 + Math.floor((dur - d) / Math.max(5, d / 2))), s = { segons: d, retalls: n, acords: 0, centre: 0, graus: 0, inici: null }, bons = 0;
      for (var k = 0; k < n; k++) {
        var t0 = n === 1 ? 0 : k * (dur - d) / (n - 1), y = mostres.subarray(Math.round(t0 * freq), Math.round((t0 + d) * freq)), z = puntua(analitza(prepara(y, freq)), real, t0);
        if (z.acords === null) continue;
        bons++; s.acords += z.acords; s.centre += z.centre; s.graus += z.graus; if (k === 0) s.inici = z;
      }
      if (!bons) return;
      ['acords', 'centre', 'graus'].forEach(function (c) { s[c] = Math.round(10 * s[c] / bons) / 10; }); R.push(s);
      if (avisa) avisa((i + 1) / D.length);
    });
    return R;
  }

  // Una comanda de la pàgina. La fan servir js/worker.js i, si el navegador no deixa obrir un fil, js/taller.js
  //   'analitza' (mostres, freq, opcions) · 'repeteix' (opcions; el mateix àudio) · 'corba' (mostres, freq, real)
  var ultim = null;
  function aten(m, avisa) {
    if (m.ordre === 'corba') return corba(m.mostres, m.freq, m.real, avisa);
    if (m.ordre === 'analitza') ultim = prepara(m.mostres, m.freq, avisa);
    return analitza(ultim, m.opcions);
  }

  var API = { VERSIO: VERSIO, DURADA_MAX: DURADA_MAX, DURADA_MIN: DURADA_MIN, prepara: prepara, analitza: analitza, puntua: puntua, corba: corba, aten: aten, empaqueta: empaqueta, desempaqueta: desempaqueta };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else arrel.HARMONIA.analisi = API;
})(typeof self !== 'undefined' ? self : this);
