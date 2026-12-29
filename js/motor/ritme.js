// ════════════════════════════════════════════════════════
// js/motor/ritme.js — Pulsació
//
//   energia per bandes → corba d'atacs (86 valors per segon)
//   → períodes candidats per autocorrelació (prepara)
//   → per a un tempo donat, programació dinàmica: la seqüència de pulsacions que millor cau sobre els atacs
//     sense apartar-se del període (pulsacions; Ellis, 2007)
// Quin candidat és el bo, i si el compàs és de 3 o de 4, ho decideixen després l'harmonia i els atacs («puntuaGraella», a analisi.js); quin temps és el primer,
// l'harmonia (descodifica.js).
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

  // Períodes (en frames) amb la millor autocorrelació, ordenats: [període, suport dels atacs × preferència pels tempos habituals, suport sol]
  function periodes(O, taxa) {
    var n = O.length, Lmin = Math.floor(taxa * 60 / 200), Lmax = Math.ceil(taxa * 60 / 45), A = new Float64Array(4 * Lmax + 2), L, i, s;
    // corba suavitzada: tolera pulsacions una mica irregulars
    var S = new Float64Array(n); for (i = 0; i < n; i++) S[i] = 0.25 * (O[i - 1] || 0) + 0.5 * O[i] + 0.25 * (O[i + 1] || 0);
    for (L = 1; L < A.length && L < n; L++) { s = 0; for (i = L; i < n; i++) s += S[i] * S[i - L]; A[L] = s / (n - L); }
    function a(x) { var j = Math.floor(x), u = x - j; return j + 1 < A.length ? A[j] * (1 - u) + A[j + 1] * u : 0; }
    var C = [];
    for (var x = Lmin; x <= Lmax; x += 0.1) {
      var bpm = 60 * taxa / x, pr = Math.exp(-0.5 * Math.pow(Math.log(bpm / 105) / Math.LN2 / 0.65, 2));
      var v = a(x) + 0.7 * a(2 * x) + 0.4 * a(3 * x) + 0.6 * a(4 * x); C.push([x, v * pr, v]);
    }
    var pics = C.filter(function (c, j) { return j > 0 && j < C.length - 1 && c[1] > C[j - 1][1] && c[1] >= C[j + 1][1]; }).sort(function (p, q) { return q[1] - p[1]; });
    return pics.length ? pics : [[taxa * 0.55, 0, 0]];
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

  // El que no depèn del tempo: la corba d'atacs i fins a cinc tempos que hi encaixen, del millor al pitjor
  function prepara(x, FS, senyal) {
    var at = corbaAtacs(x, FS, senyal);
    return { v: at.v, taxa: at.taxa, durada: x.length / FS, candidats: periodes(at.v, at.taxa).slice(0, 5).map(function (q) { return { ppm: 60 * at.taxa / q[0], valor: q[1], atacs: q[2] }; }) };
  }

  // Instants de les pulsacions, en segons, a un tempo donat. marques (opcional): on n'hi ha segur, perquè les ha marcades l'usuari
  function pulsacions(at, ppm, marques) {
    var O = at.v, n = O.length, P = 60 * at.taxa / ppm, S = new Float64Array(n), i, j;
    for (i = 0; i < n; i++) S[i] = 0.25 * (O[i - 1] || 0) + 0.5 * O[i] + 0.25 * (O[i + 1] || 0);
    (marques || []).forEach(function (m) { var c = m * at.taxa, s = 0.06 * at.taxa; for (j = Math.max(0, Math.floor(c - 3 * s)); j < Math.min(n, c + 3 * s); j++) S[j] += 2 * Math.exp(-0.5 * Math.pow((j - c) / s, 2)); });
    var t = segueix(S, P, 400).map(function (f) { return f / at.taxa; }), p = P / at.taxa;
    // completa fins als extrems amb el període local
    if (t.length > 4) { var d = []; for (i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]); d.sort(function (u, v) { return u - v; }); p = d[d.length >> 1]; }
    while (t.length && t[0] > p * 0.75) t.unshift(t[0] - p);
    while (t.length && at.durada - t[t.length - 1] > p * 0.75) t.push(t[t.length - 1] + p);
    if (t.length && t[0] < 0) t[0] = 0;
    return t;
  }

  // Força mitjana dels atacs on cauen unes pulsacions (el màxim a ±35 ms)
  function forca(at, t) { var s = 0; t.forEach(function (v) { var c = Math.round(v * at.taxa), m = 0; for (var j = -3; j <= 3; j++) m = Math.max(m, at.v[c + j] || 0); s += m / t.length; }); return s; }

  // Els temps del compàs no sonen tots igual, i sempre de la mateixa manera: el bombo a l'1, la caixa al 2 i al 4… Posa tots els compassos l'un damunt de
  // l'altre (b: els primers temps) i diu quant es nota el dibuix: les dues primeres ones de la mitjana (Fourier), respecte del nivell mitjà. Amb un compàs
  // que no és el de la cançó, els cops forts cauen cada vegada en un altre lloc i s'esborren
  function accents(at, b) {
    var M = 96, D = new Float64Array(M), i, j, k, x, y, d, s = 1e-9, r = 0;
    for (j = 0; j + 1 < b.length; j++) { d = b[j + 1] - b[j]; for (i = Math.max(0, Math.ceil(b[j] * at.taxa)); i < Math.min(at.v.length, b[j + 1] * at.taxa); i++) D[Math.floor((i / at.taxa - b[j]) / d * M) % M] += at.v[i] / d; }
    for (i = 0; i < M; i++) s += D[i];
    for (k = 1; k <= 2; k++) { for (x = y = 0, i = 0; i < M; i++) { x += D[i] * Math.cos(2 * Math.PI * k * i / M); y += D[i] * Math.sin(2 * Math.PI * k * i / M); } r += Math.sqrt(x * x + y * y) / s; }
    return r;
  }

  // Del primer temps d'uns quants compassos, marcats a mà, a la durada del compàs i un origen. Se'n pot haver saltat algun
  function compasMarcat(uns) {
    var t = uns.slice().sort(function (a, b) { return a - b; }), d = [], i, k = [0], n, sk = 0, st = 0, skk = 0, skt = 0;
    if (t.length < 3) return null;
    for (i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]); d.sort(function (a, b) { return a - b; }); var m = d[Math.floor((d.length - 1) / 2)];
    for (i = 1; i < t.length; i++) k.push(k[i - 1] + Math.max(1, Math.round((t[i] - t[i - 1]) / m)));
    n = t.length; for (i = 0; i < n; i++) { sk += k[i]; st += t[i]; skk += k[i] * k[i]; skt += k[i] * t[i]; }
    var pas = (n * skt - sk * st) / (n * skk - sk * sk); return { durada: pas, origen: (st - pas * sk) / n, fins: k[n - 1] };
  }

  // Qui marca amb el dit va una mica tard, i l'altaveu del mòbil també: quants segons cal avançar les marques perquè caiguin sobre atacs
  function retard(at, marques) {
    var millor = 0, m = -1; for (var d = -0.1; d <= 0.251; d += 0.01) { var v = forca(at, marques.map(function (x) { return x - d; })) * Math.exp(-0.5 * Math.pow((d - 0.05) / 0.12, 2)); if (v > m) { m = v; millor = d; } }
    return millor;
  }

  var API = { prepara: prepara, periodes: periodes, pulsacions: pulsacions, forca: forca, accents: accents, retard: retard, compasMarcat: compasMarcat };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else (arrel.HARMONIA = arrel.HARMONIA || {}).ritme = API;
})(typeof self !== 'undefined' ? self : this);
