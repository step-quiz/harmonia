// ════════════════════════════════════════════════════════
// js/motor/senyal.js — De l'àudio al cromagrama
//
//   mescla + remostreig a 11.025 Hz
//   → espectre (finestra de 4.096 mostres, salt de 1.024)
//   → escala logarítmica: 3 bandes per semitò, de MIDI 21 a 104
//   → afinació (es corregeix fins a mig semitò)
//   → color: es desfà el que hi posa l'altaveu, que surt de la mateixa gravació
//   → blanqueig: a cada banda se li resta la mitjana de l'octava i es divideix per la desviació
//   → notes: mínims quadrats no negatius amb un diccionari de notes i harmònics
//   → croma d'aguts i de greus (12 + 12)
//
// L'esquema és el del «NNLS chroma» de Mauch i Dixon (ISMIR 2010), escrit de nou. Els pesos de
// taules.js s'han entrenat amb cromes d'aquesta mena: si canvia el croma, cal tornar-los a entrenar.
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';

  var FS = 11025, N = 4096, SALT = 1024;
  var MIDI0 = 21, NOTES = 84, BPS = 3, BANDES = NOTES * BPS;   // la banda b és la nota MIDI0 + (b − 1)/3

  // ── Remostreig: interpolació amb sinc i finestra ─────────
  function remostreja(x, fsEnt, fsSor) {
    if (fsEnt === fsSor) return Float32Array.from(x);
    var r = fsEnt / fsSor, tall = Math.min(1, 1 / r) * 0.94, Z = 10, W = Math.ceil(Z / tall),
      nS = Math.floor(x.length / r), y = new Float32Array(nS), RES = 512, i, k;
    // taula del nucli: h(d) per a d ∈ [0, W], amb RES punts per mostra d'entrada
    var h = new Float32Array(W * RES + 2);
    for (i = 0; i < h.length; i++) {
      var d = i / RES, a = Math.PI * d * tall, c = Math.cos(Math.PI * Math.min(1, d / W) / 2);
      h[i] = tall * (a < 1e-9 ? 1 : Math.sin(a) / a) * c * c;
    }
    for (i = 0; i < nS; i++) {
      var t = i * r, k0 = Math.max(0, Math.ceil(t - W)), k1 = Math.min(x.length - 1, Math.floor(t + W)), s = 0;
      for (k = k0; k <= k1; k++) { var u = Math.abs(t - k) * RES; s += x[k] * h[(u + 0.5) | 0]; }
      y[i] = s;
    }
    return y;
  }

  // ── FFT de senyal real de mida n (potència de 2) ─────────
  function creaFFT(n) {
    var m = n >> 1, bits = Math.round(Math.log(m) / Math.LN2), rev = new Uint32Array(m), i, j,
      c = new Float64Array(m), s = new Float64Array(m), re = new Float64Array(m), im = new Float64Array(m);
    for (i = 0; i < m; i++) { var r = 0; for (j = 0; j < bits; j++) if (i & (1 << j)) r |= 1 << (bits - 1 - j); rev[i] = r; }
    for (i = 0; i < m; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = -Math.sin(2 * Math.PI * i / n); }
    // Escriu a mag[0..kMax) el mòdul de l'espectre de x[p .. p+n) multiplicat per la finestra w
    return function (x, p, w, mag, kMax) {
      var i, L = x.length;
      for (i = 0; i < m; i++) {
        var q = rev[i], a = p + 2 * i;
        re[q] = a >= 0 && a < L ? x[a] * w[2 * i] : 0;
        im[q] = a + 1 >= 0 && a + 1 < L ? x[a + 1] * w[2 * i + 1] : 0;
      }
      for (var mida = 2; mida <= m; mida <<= 1) {
        var mig = mida >> 1, pas = n / mida;
        for (var b = 0; b < m; b += mida) for (var k = 0, t = 0; k < mig; k++, t += pas) {
          var u = b + k, v = u + mig, tr = re[v] * c[t] - im[v] * s[t], ti = re[v] * s[t] + im[v] * c[t];
          re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
        }
      }
      for (i = 0; i < kMax; i++) {
        var z = (m - i) % m, ii = i % m, er = (re[ii] + re[z]) / 2, ei = (im[ii] - im[z]) / 2,
          or = (im[ii] + im[z]) / 2, oi = (re[z] - re[ii]) / 2, X = er + or * c[ii] - oi * s[ii], Y = ei + or * s[ii] + oi * c[ii];
        mag[i] = Math.sqrt(X * X + Y * Y);
      }
    };
  }
  function hann(n) { var w = new Float64Array(n); for (var i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / n); return w; }

  // ── Escala logarítmica ───────────────────────────────────
  // Per a cada banda, quins punts de l'espectre hi van i amb quin pes. to: afinació en semitons
  function mapa(to) {
    var M = [], b, k;
    for (b = 0; b < BANDES; b++) {
      var f = 440 * Math.pow(2, (MIDI0 + (b - 1) / BPS + to - 69) / 12), ample = Math.max(f * (Math.pow(2, 1 / (12 * BPS)) - 1), 1.0 * FS / N),
        k0 = Math.max(1, Math.ceil((f - ample) * N / FS)), k1 = Math.min(N / 2 - 1, Math.floor((f + ample) * N / FS)), P = [], s = 0;
      for (k = k0; k <= k1; k++) { var p = 0.5 + 0.5 * Math.cos(Math.PI * (k * FS / N - f) / ample); P.push(p); s += p; }
      M.push({ k0: k0, p: P.map(function (x) { return x / (s || 1); }) });
    }
    return M;
  }
  function aBandes(mag, desde, M, y) {
    for (var b = 0; b < BANDES; b++) { var m = M[b], s = 0; for (var i = 0; i < m.p.length; i++) s += mag[desde + m.k0 + i] * m.p[i]; y[b] = s; }
  }

  // ── El color de la gravació ──────────────────────────────
  // Un altaveu petit fa més fortes unes notes i se'n menja d'altres. El de David ressona a Si2 (12 dB), i cada cop de bombo hi sona com un Si: un Re m
  // semblava un Re. Es corregeix a cegues, sense saber quin altaveu és. El nivell mitjà de cada banda (en dB) és una tendència suau, més les notes de la
  // cançó, que es repeteixen a cada octava, més el color. Torna el guany de cada banda per desfer-lo. En un disc gairebé no canvia res.
  // Amb la resposta de l'altaveu mesurada de debò no s'hi guanya més
  var TENDENCIA = 18, COLOR = 3, DETALL = 1, PES_DETALL = 0.7, MES_FLUIX = -14, MES_FORT = 6;       // amplades en semitons, i límits en dB
  function suavitza(L, semitons) {
    var w = semitons * BPS, R = new Float64Array(BANDES), b, i, s, t, p;
    for (b = 0; b < BANDES; b++) { s = t = 0; for (i = Math.max(-w, -b); i <= w && b + i < BANDES; i++) { p = 0.5 + 0.5 * Math.cos(Math.PI * i / (w + 1)); s += p * L[b + i]; t += p; } R[b] = s / t; }
    return R;
  }
  function color(Y, n, terra) {
    var L = new Float64Array(BANDES), D = new Float64Array(BANDES), N = new Float64Array(12 * BPS), Q = new Float64Array(12 * BPS), G = new Float64Array(BANDES), b, f, o = 12 * BPS;
    function banda(midi) { return (midi - MIDI0) * BPS + 1; }
    for (b = 0; b < BANDES; b++) { for (f = 0; f < n; f++) L[b] += Math.log(Y[f * BANDES + b] + terra); L[b] *= 20 / Math.LN10 / n; }
    var T = suavitza(L, TENDENCIA), S = suavitza(L, COLOR);
    for (b = 0; b < BANDES; b++) { D[b] = L[b] - S[b]; if (b >= banda(52) && b <= banda(88)) { N[b % o] += D[b]; Q[b % o]++; } }
    for (b = 0; b < BANDES; b++) D[b] -= N[b % o] / Q[b % o];                    // el que queda si se'n treu el que es repeteix a cada octava
    D = suavitza(D, DETALL);
    for (b = 0; b < BANDES; b++) G[b] = Math.pow(10, Math.max(MES_FLUIX, Math.min(MES_FORT, T[b] - S[b] - (b > banda(34) && b < banda(92) ? PES_DETALL * D[b] : 0))) / 20);
    return G;
  }

  // Resta la mitjana i divideix per la desviació de les bandes veïnes (±mitja octava)
  var MIG = 18, PES = (function () { var w = []; for (var i = -MIG; i <= MIG; i++) w.push(0.54 + 0.46 * Math.cos(Math.PI * i / MIG)); return w; })();
  function blanqueja(y, z, terra) {
    for (var b = 0; b < BANDES; b++) {
      var s = 0, s2 = 0, w = 0, i, p;
      for (i = Math.max(-MIG, -b); i <= MIG && b + i < BANDES; i++) { p = PES[i + MIG]; w += p; s += p * y[b + i]; s2 += p * y[b + i] * y[b + i]; }
      s /= w; var d = Math.sqrt(Math.max(0, s2 / w - s * s)); z[b] = y[b] > s ? (y[b] - s) / (d + terra) : 0;
    }
  }

  // ── Diccionari de notes i mínims quadrats no negatius ────
  var DIC = null;
  function diccionari() {
    if (DIC) return DIC;
    var E = [], n, h, i, j, s = 0.7, G = new Float64Array(NOTES * NOTES);
    for (n = 0; n < NOTES; n++) {
      var e = new Float64Array(BANDES);
      for (h = 1; h <= 20; h++) {
        var c = n * BPS + 1 + 12 * BPS * Math.log(h) / Math.LN2, a = Math.pow(s, h - 1);
        for (i = Math.max(0, Math.floor(c) - 1); i <= Math.min(BANDES - 1, Math.floor(c) + 2); i++) { var d = Math.abs(i - c); if (d < 1.5) e[i] += a * (0.5 + 0.5 * Math.cos(Math.PI * d / 1.5)); }
      }
      E.push(e);
    }
    for (i = 0; i < NOTES; i++) for (j = 0; j < NOTES; j++) { var x = 0; for (n = 0; n < BANDES; n++) x += E[i][n] * E[j][n]; G[i * NOTES + j] = x; }
    return (DIC = { E: E, G: G });
  }
  // Descens per coordenades. a: solució (entra amb la del frame anterior)
  function nnls(z, a, passades) {
    var D = diccionari(), G = D.G, q = new Float64Array(NOTES), r = new Float64Array(NOTES), i, j, k;
    for (i = 0; i < NOTES; i++) { var s = 0, e = D.E[i]; for (k = 0; k < BANDES; k++) s += e[k] * z[k]; q[i] = s; }
    for (i = 0; i < NOTES; i++) { s = -q[i]; for (j = 0; j < NOTES; j++) if (a[j]) s += G[i * NOTES + j] * a[j]; r[i] = s; }   // gradient
    for (var p = 0; p < passades; p++) {
      var canvi = 0;
      for (i = 0; i < NOTES; i++) {
        var v = Math.max(0, a[i] - r[i] / G[i * NOTES + i]), d = v - a[i];
        if (d === 0) continue; a[i] = v; if (Math.abs(d) > canvi) canvi = Math.abs(d);
        for (j = 0; j < NOTES; j++) r[j] += d * G[i * NOTES + j];
      }
      if (canvi < 1e-3) break;
    }
  }

  // Pesos de cada nota al croma d'aguts i al de greus (campanes suaus)
  var PA = [], PG = [];
  for (var nn = 0; nn < NOTES; nn++) {
    PA.push(Math.pow(Math.sin(Math.PI * (nn + 0.5) / NOTES), 2));
    PG.push(nn < 40 ? Math.pow(Math.sin(Math.PI * (nn + 0.5) / 40), 2) : 0);
  }

  // x: senyal mono a FS. Torna { n, A, G (n×12, Do = 0), dt, t0, afinacio (centèsimes) }
  function cromagrama(x, opcions) {
    var op = opcions || {}, fft = creaFFT(N), w = hann(N), kMax = Math.min(N / 2, Math.ceil(4900 * N / FS)), n = Math.max(1, Math.floor(x.length / SALT)),
      mag = new Float32Array(n * kMax), tmp = new Float32Array(kMax), f, b, k, i, y = new Float64Array(BANDES), z = new Float64Array(BANDES);
    for (f = 0; f < n; f++) { fft(x, f * SALT - (N >> 1), w, tmp, kMax); mag.set(tmp, f * kMax); }   // el frame f és centrat a f·SALT
    // terra de soroll: una fracció del nivell típic de la gravació
    var M = mapa(0), nivells = [], Y = new Float32Array(n * BANDES);
    for (f = 0; f < n; f++) { aBandes(mag, f * kMax, M, y); Y.set(y, f * BANDES); var s = 0; for (b = 0; b < BANDES; b++) s += y[b]; nivells.push(s / BANDES); }
    var ordenats = nivells.slice().sort(function (p, q) { return p - q; }), mitja = ordenats[Math.floor(n / 2)] || 1e-9, terra = (op.terra === undefined ? 0.05 : op.terra) * mitja + 1e-9;
    // afinació: fase del patró de període 3 bandes, entre 110 Hz i 2 kHz
    var cx = 0, cy = 0;
    for (f = 0; f < n; f++) for (b = 24 * BPS; b < 75 * BPS; b++) {
      var v = Y[f * BANDES + b], a = v > Y[f * BANDES + b - 1] && v >= Y[f * BANDES + b + 1] ? v : 0;     // només els pics
      if (a) { cx += a * Math.cos(2 * Math.PI * (b - 1) / BPS); cy += a * Math.sin(2 * Math.PI * (b - 1) / BPS); }
    }
    var to = op.afinacio !== undefined ? op.afinacio : Math.atan2(cy, cx) / (2 * Math.PI);
    M = mapa(to); var C = op.color === false ? null : color(Y, n, terra);
    var A = new Float32Array(n * 12), G = new Float32Array(n * 12), nota = new Float64Array(NOTES);
    for (f = 0; f < n; f++) {
      aBandes(mag, f * kMax, M, y); if (C) for (b = 0; b < BANDES; b++) y[b] *= C[b]; blanqueja(y, z, terra);
      nnls(z, nota, 12);
      for (i = 0; i < NOTES; i++) if (nota[i] > 0) { k = (MIDI0 + i) % 12; A[f * 12 + k] += nota[i] * PA[i]; G[f * 12 + k] += nota[i] * PG[i]; }
    }
    return { n: n, A: A, G: G, dt: SALT / FS, afinacio: Math.round(to * 100), nivell: mitja };
  }

  // Mitjana del croma entre dos instants → 24 valors
  function mitjana(cr, t0, t1, sor, pos) {
    var a = Math.max(0, Math.min(cr.n - 1, Math.ceil(t0 / cr.dt))), b = Math.min(cr.n, Math.max(a + 1, Math.floor(t1 / cr.dt) + 1)), f, k;
    for (k = 0; k < 24; k++) sor[pos + k] = 0;
    for (f = a; f < b; f++) for (k = 0; k < 12; k++) { sor[pos + k] += cr.A[f * 12 + k] / (b - a); sor[pos + 12 + k] += cr.G[f * 12 + k] / (b - a); }
  }

  // Part de les mostres (0–1) que són al màxim o gairebé: els pics retallats per un micròfon saturat. En un so net no arriba a l'1 per mil.
  // S'ha de mirar en el so tal com arriba: remostrejat o comprimit, el retall ja no és pla
  function saturat(x) { var m = 0, n = 0, i; for (i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); for (i = 0; i < x.length; i++) if (Math.abs(x[i]) >= 0.98 * m) n++; return x.length && m ? n / x.length : 0; }

  var API = { FS: FS, saturat: saturat, remostreja: remostreja, creaFFT: creaFFT, hann: hann, cromagrama: cromagrama, mitjana: mitjana };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else (arrel.HARMONIA = arrel.HARMONIA || {}).senyal = API;
})(typeof self !== 'undefined' ? self : this);
