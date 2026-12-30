// ════════════════════════════════════════════════════════
// js/motor/entorn.js — La xarxa que escolta l'entorn de cada pulsació
//
// La xarxa de descodifica.js mira cada pulsació gairebé sola. Aquesta mira també les 15 de davant i les 15 de darrere, i els altres llocs de la cançó que sonen
// igual: sap que enmig de quatre compassos de Fa no hi sol haver una pulsació de La m, i que aquest compàs, les altres vegades, era un Si♭.
//
//   prova(X, T, N, senseGreus, bar) → log P(tríada), T × 24, i a «.canvi» el logit que l'acord canviï a cada pulsació. X: croma per pulsació (12 aguts, 12
//   greus), com a descodifica.js · N: els pesos (TAULES.entorn) · bar: { n, fase }, el compàs i la posició que hi té la primera pulsació, si ja se sap
//
// Mira la cançó des de cada una de les 12 fonamentals. Entrades de cada pulsació, 102: el seu croma (24), la mitjana de la cançó (24), la dels llocs semblants
// (24), el fons d'aquests llocs (24: el que hi sona gairebé sempre, i per tant l'acompanyament i no pas la veu), quants n'hi ha, a quin temps del compàs cau (4) i
// si el compàs és de 3. Una capa plana, quatre convolucions de 3 amb forats de 1, 2, 4 i 8 pulsacions que se sumen al que ja hi havia, i 3 sortides: major, menor
// i suspès. El canvi surt de la mitjana i del màxim de les 12 mirades. L'entrena tools/entrenament/entorn.py
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';

  // Els mateixos valors que a l'entrenament (entorn.py). FONS: el valor que passen, a cada nota, dues terceres parts dels llocs semblants (la resta, 0,35)
  var LLINDAR = 0.45, DIAGONAL = 4, FONS = 0.35, PES_SUSPES = -0.5, E = 102;
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  // Els pesos venen en text, 12 bits cadascun. S'obren un sol cop. Els de cada convolució, separats: els de la pulsació d'abans, els d'ara i els de després
  function obre(N) {
    if (N.obert) return N.obert;
    function llegeix(nom) { var e = N.w[nom][0], s = N.w[nom][1], R = new Float32Array(s.length / 2), i; for (i = 0; i < R.length; i++) R[i] = e * (B64.indexOf(s[2 * i]) * 64 + B64.indexOf(s[2 * i + 1]) - 2048) / 2047; return R; }
    var h = N.h, capes = N.K.map(function (d, l) {
      var c = llegeix('c.' + l + '.weight'), W = [0, 1, 2].map(function (k) { var R = new Float32Array(h * h), i; for (i = 0; i < h * h; i++) R[i] = c[3 * i + k]; return R; });
      return { d: d, W: W, b: llegeix('c.' + l + '.bias'), M: llegeix('m.' + l + '.weight'), mb: llegeix('m.' + l + '.bias') };
    });
    return (N.obert = { h: h, A: llegeix('a.weight'), b: llegeix('a.bias'), capes: capes, O: llegeix('o.weight'), ob: llegeix('o.bias'), U: llegeix('u.weight'), ub: llegeix('u.bias'), V: llegeix('v.weight'), vb: llegeix('v.bias')[0], marge: Math.max.apply(null, N.K) });
  }

  // Arrel i norma 1 de cada meitat (aguts i greus). v: pas valors per pulsació → R: n per pulsació, a partir de la columna off
  function norma(v, T, pas, R, n, off) {
    for (var t = 0; t < T; t++) for (var h = 0; h < 24; h += 12) {
      var s = 0, k, x; for (k = 0; k < 12; k++) { x = v[t * pas + h + k]; if (x > 0) s += x; }
      s = Math.sqrt(s) + 1e-3; for (k = 0; k < 12; k++) { x = v[t * pas + h + k]; R[t * n + off + h + k] = x > 0 ? Math.sqrt(x) / s : 0; }
    }
  }

  // De cada pulsació i dels llocs que s'hi assemblen durant ±DIAGONAL pulsacions (com «plega», però amb el croma): la mitjana (24), el fons (24) i log2 de quants són
  function semblants(Z, T) {
    var F = new Float32Array(T * 24), mu = new Float64Array(24), C = new Float32Array(T * T), R = new Float32Array(T * 49), Q = new Int32Array(T), P = new Float32Array(T), V = new Float64Array(T), O, t, s, i, j, k, x, n, q, w;
    norma(Z, T, 24, F, 24, 0); for (t = 0; t < T; t++) for (k = 0; k < 24; k++) mu[k] += F[t * 24 + k] / T;
    for (t = 0; t < T; t++) { x = 0; for (k = 0; k < 24; k++) { F[t * 24 + k] -= mu[k]; x += F[t * 24 + k] * F[t * 24 + k]; } x = Math.sqrt(x) + 1e-6; for (k = 0; k < 24; k++) F[t * 24 + k] /= x; }
    for (t = 0; t < T; t++) for (s = t; s < T; s++) { x = 0; for (k = 0; k < 24; k++) x += F[t * 24 + k] * F[s * 24 + k]; C[t * T + s] = C[s * T + t] = x; }
    for (t = 0; t < T; t++) {
      w = 1; q = 1; Q[0] = t; P[0] = 1; for (k = 0; k < 24; k++) R[t * 49 + k] = Z[t * 24 + k];
      for (s = 0; s < T; s++) {
        if (Math.abs(s - t) <= DIAGONAL) continue;
        for (x = 0, n = 0, j = -DIAGONAL; j <= DIAGONAL; j++) if (t + j >= 0 && t + j < T && s + j >= 0 && s + j < T) { x += C[(t + j) * T + s + j]; n++; }
        x = (x / n - LLINDAR) / (1 - LLINDAR); if (x <= 0) continue; w += x; Q[q] = s; P[q++] = x; for (k = 0; k < 24; k++) R[t * 49 + k] += x * Z[s * 24 + k];
      }
      for (k = 0; k < 24; k++) R[t * 49 + k] /= w; R[t * 49 + 48] = Math.log(w) / Math.LN2 / 3;
      // el fons: a cada nota, els llocs de menys a més fort, fins que en pesen una part FONS. V: el valor i, a les 12 xifres de baix, quin lloc és
      for (k = 0, O = V.subarray(0, q); k < 24; k++) {
        if (q < 3) { R[t * 49 + 24 + k] = R[t * 49 + k]; continue; }
        for (i = 0; i < q; i++) O[i] = Math.round(Z[Q[i] * 24 + k] * 16777216) * 4096 + i;
        O.sort(); for (i = 0, x = P[O[0] % 4096]; i < q - 1 && x < FONS * w; x += P[O[++i] % 4096]); R[t * 49 + 24 + k] = Z[Q[O[i] % 4096] * 24 + k];
      }
    }
    return R;
  }

  // Una convolució: mira cada pulsació i les que són a c.d de distància, i se suma al que ja hi havia. y porta m files de zeros a cada punta.
  // En una funció a part, amb les seves variables: dins de «passa», el navegador la fa tres vegades més a poc a poc
  function convolucio(c, y, T, h, m) {
    var W0 = c.W[0], W1 = c.W[1], W2 = c.W[2], M = c.M, b = c.b, mb = c.mb, z = new Float32Array(y.length), u = new Float32Array(h), t, i, j, q, s, a0, a1, a2;
    for (t = m; t < T + m; t++) {
      a1 = t * h; a0 = a1 - c.d * h; a2 = a1 + c.d * h;
      for (i = 0, q = 0; i < h; i++) { s = b[i]; for (j = 0; j < h; j++, q++) s += W0[q] * y[a0 + j] + W1[q] * y[a1 + j] + W2[q] * y[a2 + j]; u[i] = s > 0 ? s : 0; }
      for (i = 0, q = 0; i < h; i++) { s = mb[i]; for (j = 0; j < h; j++, q++) s += M[q] * u[j]; z[a1 + i] = y[a1 + i] + s; }
    }
    return z;
  }

  // log P de les 36 classes, i el canvi. F: T × E. greus: si es miren els greus
  function passa(P, F, T, greus) {
    var h = P.h, m = P.marge, Q = new Float64Array(T * 36), fix = new Float32Array(h), mitjanes = new Float32Array(T * h), maxims = new Float32Array(T * h).fill(-1e9), y, r, t, i, j, k, q, s, x, g;
    for (r = 0; r < 12; r++) {
      // capa plana. La mitjana de la cançó és la mateixa a totes les pulsacions: se suma un sol cop
      for (i = 0; i < h; i++) { s = P.b[i]; for (k = 0; k < 12; k++) { s += P.A[i * E + 24 + k] * F[24 + (k + r) % 12]; if (greus) s += P.A[i * E + 36 + k] * F[36 + (k + r) % 12]; } fix[i] = s; }
      y = new Float32Array((T + 2 * m) * h);
      for (t = 0; t < T; t++) for (i = 0, g = t * E; i < h; i++) {
        s = fix[i]; q = i * E; for (k = 96; k < E; k++) s += P.A[q + k] * F[g + k];
        for (k = 0; k < 12; k++) { x = g + (k + r) % 12; s += P.A[q + k] * F[x] + P.A[q + 48 + k] * F[x + 48] + P.A[q + 72 + k] * F[x + 72]; if (greus) s += P.A[q + 12 + k] * F[x + 12] + P.A[q + 60 + k] * F[x + 60] + P.A[q + 84 + k] * F[x + 84]; }
        if (s > 0) y[(t + m) * h + i] = s;
      }
      for (j = 0; j < P.capes.length; j++) y = convolucio(P.capes[j], y, T, h, m);
      for (t = 0; t < T; t++) for (i = 0; i < h; i++) { x = y[(t + m) * h + i]; q = t * h + i; mitjanes[q] += x / 12; if (x > maxims[q]) maxims[q] = x; }
      for (t = 0; t < T; t++) for (k = 0; k < 3; k++) { s = P.ob[k]; for (i = 0; i < h; i++) s += P.O[k * h + i] * y[(t + m) * h + i]; Q[t * 36 + k * 12 + r] = s; }
    }
    for (t = 0; t < T; t++) { x = -Infinity; s = 0; for (k = 0; k < 36; k++) x = Math.max(x, Q[t * 36 + k]); for (k = 0; k < 36; k++) s += Math.exp(Q[t * 36 + k] - x); s = Math.log(s) + x; for (k = 0; k < 36; k++) Q[t * 36 + k] -= s; }
    Q.canvi = new Float64Array(T);
    for (t = 0; t < T; t++) { g = P.vb; for (j = 0; j < P.ub.length; j++) { s = P.ub[j]; q = 2 * j * h; for (i = 0; i < h; i++) s += P.U[q + i] * mitjanes[t * h + i] + P.U[q + h + i] * maxims[t * h + i]; if (s > 0) g += P.V[j] * s; } Q.canvi[t] = g; }
    return Q;
  }

  function prova(X, T, N, senseGreus, bar) {
    var P = obre(N), F = new Float32Array(T * E), Z = new Float32Array(T * 24), M = new Float64Array(24), R = new Float64Array(T * 24), t, k, s, n = 0;
    for (t = 0; t < T; t++) { s = 1e-6; for (k = 0; k < 12; k++) s += X[t * 24 + k]; if (s > 2e-6) n++; for (k = 0; k < 24; k++) { Z[t * 24 + k] = X[t * 24 + k] / s; M[k] += Z[t * 24 + k]; } }
    norma(Z, T, 24, F, E, 0); for (k = 0; k < 24; k++) M[k] /= n || 1; norma(M, 1, 24, F, E, 24);              // la mitjana només cal a la primera fila
    var S = semblants(Z, T); norma(S, T, 49, F, E, 48); norma(S.subarray(24), T, 49, F, E, 72); for (t = 0; t < T; t++) { F[t * E + 96] = S[t * 49 + 48]; if (bar) { F[t * E + 97 + (t + bar.fase) % bar.n] = 1; F[t * E + 101] = bar.n === 3 ? 1 : 0; } }
    // Un suspès és una altra manera de fer l'acord major de la mateixa fonamental, com a descodifica.js
    var Q = passa(P, F, T, !senseGreus); function v(t, k) { return Math.exp(Q[t * 36 + k]); }
    for (t = 0; t < T; t++) { for (s = 0, k = 0; k < 24; k++) s += R[t * 24 + k] = v(t, k) + (k < 12 ? Math.exp(PES_SUSPES) * v(t, 24 + k) : 0); for (k = 0; k < 24; k++) R[t * 24 + k] = Math.log(R[t * 24 + k] / s + 1e-9); }
    R.canvi = Q.canvi; return R;
  }

  var API = { prova: prova };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else (arrel.HARMONIA = arrel.HARMONIA || {}).entorn = API;
})(typeof self !== 'undefined' ? self : this);
