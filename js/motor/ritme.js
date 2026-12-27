// ════════════════════════════════════════════════════════
// js/motor/ritme.js — Pulsació
//
//   energia per bandes → corba d'atacs (86 valors per segon)
//   → període per autocorrelació, amb preferència pels tempos habituals
//   → programació dinàmica: la seqüència de pulsacions que millor cau sobre els atacs
//     sense apartar-se del període (Ellis, 2007)
// Quin temps és el primer del compàs ho decideix després descodifica.js, amb l'harmonia.
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';
  var N = 1024, SALT = 128, BANDES = 36;

  function corbaAtacs(x, FS, senyal) {
    var n = Math.max(4, Math.floor(x.length / SALT)), fft = senyal.creaFFT(N), w = senyal.hann(N), kMax = N / 2, mag = new Float32Array(kMax),
      lim = [], b, f, k, ant = new Float64Array(BANDES), ant2 = new Float64Array(BANDES), y = new Float64Array(BANDES), O = new Float64Array(n), max = 1e-9, E = new Float32Array(n * BANDES);
    for (b = 0; b <= BANDES; b++) lim.push(40 * Math.pow(5000 / 40, b / BANDES) * N / FS);
    for (f = 0; f < n; f++) {
      fft(x, f * SALT - (N >> 1), w, mag, kMax);
      for (b = 0; b < BANDES; b++) {
        var a = lim[b], c = Math.max(lim[b + 1], a + 1), s = 0;
        for (k = Math.floor(a); k < Math.min(kMax, Math.ceil(c)); k++) s += mag[k] * Math.max(0, Math.min(k + 1, c) - Math.max(k, a));
        E[f * BANDES + b] = s / (c - a); if (E[f * BANDES + b] > max) max = E[f * BANDES + b];
      }
    }
    // compressió relativa al nivell de cada banda: que un baix fort no tapi la caixa
    var niv = new Float64Array(BANDES); for (f = 0; f < n; f++) for (b = 0; b < BANDES; b++) niv[b] += E[f * BANDES + b] / n;
    for (f = 0; f < n; f++) {
      for (b = 0; b < BANDES; b++) y[b] = Math.log(1 + 3 * E[f * BANDES + b] / (niv[b] + 1e-3 * max));
      if (f > 1) { var o = 0; for (b = 0; b < BANDES; b++) { var d = y[b] - Math.min(ant[b], ant2[b] > ant[b] ? ant[b] : ant2[b] + 0.5 * (ant[b] - ant2[b])); if (d > 0) o += d; } O[f] = o / BANDES; }
      for (b = 0; b < BANDES; b++) { ant2[b] = ant[b]; ant[b] = y[b]; }
    }
    // resta la mitjana local (±0,4 s) i normalitza
    var P = new Float64Array(n + 1), r = Math.round(0.4 * FS / SALT), R = new Float64Array(n), s2 = 0;
    for (f = 0; f < n; f++) P[f + 1] = P[f] + O[f];
    for (f = 0; f < n; f++) { var i0 = Math.max(0, f - r), i1 = Math.min(n, f + r + 1); R[f] = Math.max(0, O[f] - (P[i1] - P[i0]) / (i1 - i0)); s2 += R[f] * R[f]; }
    s2 = Math.sqrt(s2 / n) + 1e-9;
    for (f = 0; f < n; f++) R[f] /= s2;
    return { v: R, taxa: FS / SALT };
  }

  // Període (en frames) amb la millor autocorrelació; retorna una llista ordenada de candidats
  function periodes(O, taxa) {
    var n = O.length, Lmin = Math.floor(taxa * 60 / 200), Lmax = Math.ceil(taxa * 60 / 45), A = new Float64Array(4 * Lmax + 2), L, i, s;
    // corba suavitzada: tolera pulsacions una mica irregulars
    var S = new Float64Array(n); for (i = 0; i < n; i++) S[i] = 0.25 * (O[i - 1] || 0) + 0.5 * O[i] + 0.25 * (O[i + 1] || 0);
    for (L = 1; L < A.length && L < n; L++) { s = 0; for (i = L; i < n; i++) s += S[i] * S[i - L]; A[L] = s / (n - L); }
    function a(x) { var j = Math.floor(x), u = x - j; return j + 1 < A.length ? A[j] * (1 - u) + A[j + 1] * u : 0; }
    var C = [];
    for (var x = Lmin; x <= Lmax; x += 0.1) {
      var bpm = 60 * taxa / x, pr = Math.exp(-0.5 * Math.pow(Math.log(bpm / 105) / Math.LN2 / 0.65, 2));
      C.push([x, (a(x) + 0.7 * a(2 * x) + 0.4 * a(3 * x) + 0.6 * a(4 * x)) * pr]);
    }
    var pics = C.filter(function (c, j) { return j > 0 && j < C.length - 1 && c[1] > C[j - 1][1] && c[1] >= C[j + 1][1]; }).sort(function (p, q) { return q[1] - p[1]; });
    return pics.length ? pics : [[taxa * 0.55, 0]];
  }

  function segueix(O, P, estret) {
    var n = O.length, C = new Float64Array(n), B = new Int32Array(n), i, j, a = Math.round(P / 2), b = Math.round(2 * P), cost = new Float64Array(b + 1);
    for (j = a; j <= b; j++) cost[j] = -estret * Math.pow(Math.log(j / P), 2);
    for (i = 0; i < n; i++) {
      var best = -1e18, arg = -1;
      for (j = a; j <= b && i - j >= 0; j++) { var s = C[i - j] + cost[j]; if (s > best) { best = s; arg = i - j; } }
      if (arg >= 0 && best > 0) { C[i] = O[i] + best; B[i] = arg; } else { C[i] = O[i]; B[i] = -1; }
    }
    var fi = n - 1, m = -1e18; for (i = Math.max(0, n - Math.round(P)); i < n; i++) if (C[i] > m) { m = C[i]; fi = i; }
    var R = []; for (i = fi; i >= 0; i = B[i]) R.push(i);
    return R.reverse();
  }

  // Pulsacions en segons. opcions.factor: 2 o 0.5 per corregir el tempo a mà
  function pulsacions(x, FS, senyal, opcions) {
    var op = opcions || {}, at = corbaAtacs(x, FS, senyal), O = at.v, c = periodes(O, at.taxa), P = c[0][0];
    if (op.factor) P /= op.factor;
    var S = new Float64Array(O.length); for (var i = 0; i < S.length; i++) S[i] = 0.25 * (O[i - 1] || 0) + 0.5 * O[i] + 0.25 * (O[i + 1] || 0);
    var B = segueix(S, P, op.estret || 400);
    // completa fins als extrems amb el període local
    var t = B.map(function (f) { return f / at.taxa; }), p = P / at.taxa, dur = x.length / FS;
    if (t.length > 4) { var d = []; for (i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]); d.sort(function (u, v) { return u - v; }); p = d[d.length >> 1]; }
    while (t.length && t[0] > p * 0.75) t.unshift(t[0] - p);
    while (t.length && dur - t[t.length - 1] > p * 0.75) t.push(t[t.length - 1] + p);
    if (t.length && t[0] < 0) t[0] = 0;
    return { t: t, bpm: 60 / p, candidats: c.slice(0, 4).map(function (q) { return [Math.round(600 * at.taxa / q[0]) / 10, q[1]]; }) };
  }

  var API = { pulsacions: pulsacions, corbaAtacs: corbaAtacs };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else (arrel.HARMONIA = arrel.HARMONIA || {}).ritme = API;
})(typeof self !== 'undefined' ? self : this);
