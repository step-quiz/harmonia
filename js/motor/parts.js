// ════════════════════════════════════════════════════════
// js/motor/parts.js — Les parts de la cançó: on comença cada una, quines es repeteixen i com es podrien dir
//
// Entra el que ja ha trobat el motor (compassos, acords i croma de cada pulsació). Dos trossos són la mateixa part si porten els mateixos
// acords al mateix lloc, encara que la lletra o el to siguin uns altres.
//   semblances   per a cada parella de compassos, si són el mateix lloc de la mateixa part (logaritme de la versemblança)
//   talls        per a cada compàs, si hi comença una part (arbres de decisió)
//   busca        la partició més versemblant: cada tros és una part nova o una altra vegada d'una que ja ha sortit
//   parteix      setze compassos amb les dues meitats diferents són estrofa i tornada, que sempre van juntes
//   bateja       intro, estrofa, tornada…, pel lloc, la llargada i les vegades que surt. És una endevinalla: se'n pot canviar el nom
//   iguala       els acords de cada part, els mateixos cada vegada, si el so no diu ben clar que no
// Els números que surten de les dades són a taules-parts.js (tools/entrenament/parts.js).
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports, TP = node ? require('./taules-parts.js') : null;
  function taules() { return TP || (TP = arrel.HARMONIA.taulesParts); }

  // Que dos compassos siguin el mateix lloc de la mateixa part, segons els acords iguals, la semblança de les probabilitats dels acords, la del
  // croma d'aguts i la del de greus, i una constant (regressió logística)
  var PARELLA = [0.72, 0.48, 1.79, 1.73, -1.72];
  // Que un bloc de 16 compassos siguin dues parts de 8 (tretsMeitats, i una constant)
  var MEITATS = [-0.96, 0.85, -0.24, 0.52, -1.39];
  // Pesos de la cerca, ajustats a l'atzar amb 89 cançons. Al voltant d'aquests valors el resultat gairebé no canvia
  var PES = {
    gamma: 0.64,        // pes de les semblances
    delta: 1.24,        // pes dels talls
    llarg: 0.67,        // pes de la llargada habitual de les parts
    nova: -2.5,         // preu d'una part nova
    vella: -0.76,       // preu d'una altra vegada d'una part
    curta: -2.7,        // una vegada més curta que les altres (al final de la cançó no es paga)
    allarga: -0.78,     // una vegada més llarga…
    extra: -0.5,        // … i per cada compàs de més
    altreTo: 0.2,       // preu, a cada compàs, de comparar-lo en un altre to
    maxim: 24, feix: 50
  };
  // Cada quantes parts anotades de cent n'hi ha una de 1, 2, 3… compassos (890 cançons de Billboard)
  var LLARGADES = [0, 1, 3.9, 1, 12, 1.7, 3.5, 1.9, 31.6, 4.5, 3.5, 1.3, 6.9, 0.9, 1.7, 1, 15.2, 1.2, 1.4, 0.5, 1.4, 0.3, 0.4, 0.2, 1.2];
  var NOMS = ['Intro', 'Estrofa', 'Tornada', 'Pretornada', 'Pont', 'Instrumental', 'Final'];

  function mod(a, n) { return ((a % n) + n) % n; }
  function puja(a, g) { return a < 0 ? a : Math.floor(a / 12) * 12 + mod(a % 12 + g, 12); }
  function norma(x, o, n) { var s = 0, i; for (i = 0; i < n; i++) s += x[o + i] * x[o + i]; s = Math.sqrt(s) + 1e-6; for (i = 0; i < n; i++) x[o + i] /= s; }

  // Els compassos: { b0, n, p } (primera pulsació, quantes en té i quin lloc del compàs ocupa la primera). Un tros de menys de mig compàs a una
  // punta no hi compta
  function compassos(L, n, fase) {
    var B = [], b = 0; if (fase) { b = Math.min(L, n - fase); if (2 * b >= n) B.push({ b0: 0, n: b, p: fase }); }
    for (; b < L; b += n) if (b + n <= L || 2 * (L - b) >= n) B.push({ b0: b, n: Math.min(n, L - b), p: 0 });
    return B;
  }

  // d: { L, acord, centre, X (croma), P (log de la probabilitat de cada acord) }. Torna { S, to }: N×N, i quants semitons cal pujar i per trobar-hi j
  function semblances(d, B) {
    var L = d.L, N = B.length, F = new Float32Array(L * 24), Q = new Float32Array(L * 24), mu = new Float64Array(24), S = new Float32Array(N * N), to = new Int8Array(N * N), t, k, i, j, v, g, a, b;
    for (i = 0; i < L * 24; i++) { F[i] = Math.sqrt(Math.max(0, d.X[i])); Q[i] = Math.exp(0.5 * d.P[i]); }
    for (t = 0; t < L; t++) { norma(F, t * 24, 12); norma(F, t * 24 + 12, 12); norma(Q, t * 24, 24); for (k = 0; k < 24; k++) mu[k] += F[t * 24 + k] / L; }
    for (t = 0; t < L; t++) { for (k = 0; k < 24; k++) F[t * 24 + k] -= mu[k]; norma(F, t * 24, 12); norma(F, t * 24 + 12, 12); }
    function parell(A, C, g) {
      var n = 0, f = [0, 0, 0, 0], p, u, v, k, w;
      for (p = Math.max(A.p, C.p); p < Math.min(A.p + A.n, C.p + C.n); p++) {
        u = A.b0 + p - A.p; v = C.b0 + p - C.p; n++; if (d.acord[u] >= 0 && puja(d.acord[u], g) === d.acord[v]) f[0]++; u *= 24; v *= 24;
        for (k = 0; k < 12; k++) { w = (k + g) % 12; f[1] += Q[u + k] * Q[v + w] + Q[u + 12 + k] * Q[v + 12 + w]; f[2] += F[u + k] * F[v + w]; f[3] += F[u + 12 + k] * F[v + 12 + w]; }
      }
      return f.map(function (x) { return n ? x / n : 0; });
    }
    function punts(f) { return f.reduce(function (s, x, k) { return s + PARELLA[k] * x; }, PARELLA[4]); }
    for (i = 0; i < N; i++) for (j = i; j < N; j++) {
      v = punts(parell(B[i], B[j], 0)); g = 0; a = d.centre[B[i].b0 + (B[i].n >> 1)]; b = d.centre[B[j].b0 + (B[j].n >> 1)];
      if (a !== b && a < 12 === b < 12) { k = mod(b - a + 5, 12) - 5; if (Math.abs(k) <= 3) { t = punts(parell(B[i], B[j], mod(k, 12))) - PES.altreTo; if (t > v) { v = t; g = k; } } }
      S[i * N + j] = S[j * N + i] = v; to[i * N + j] = g; to[j * N + i] = -g;
    }
    return { S: S, to: to, N: N };
  }

  // Mitjana de la semblança entre els n compassos que comencen a a i els que comencen a b
  function diagonal(S, N, a, b, n) { var s = 0, m = 0; for (var k = 0; k < n; k++) if (a + k >= 0 && b + k >= 0 && a + k < N && b + k < N) { s += S[(a + k) * N + b + k]; m++; } return m ? s / m : 0; }
  function blocs(S, N, a0, a1, b0, b1) { var s = 0, m = 0; for (var a = Math.max(0, a0); a < Math.min(N, a1); a++) for (var b = Math.max(0, b0); b < Math.min(N, b1); b++) if (a !== b) { s += S[a * N + b]; m++; } return m ? s / m : 0; }
  // El grau, en deu classes: I, i, IV, V, v, VI, II, III, ♭VII i altres (menys en el I i el V, tant és major com menor)
  function classe(a, t) { var g = mod(a % 12 - t, 12), m = a >= 12; return a < 0 ? 9 : g === 0 ? (m ? 1 : 0) : g === 5 ? 2 : g === 7 ? (m ? 4 : 3) : g === 8 || g === 9 ? 5 : g === 2 ? 6 : g === 3 || g === 4 ? 7 : g === 10 ? 8 : 9; }

  // On es repeteixen els 2, 4 o 8 compassos que comencen aquí, i els que s'acaben aquí. De cada grup, com s'assembla al lloc de la cançó que més s'hi
  // assembla (v) i quant més que el compàs de l'altra banda del tall (v − e): si aquest també hi casa, la repetició ja venia d'abans i aquí no hi
  // comença res. En un bucle hi casen molts llocs, i el triat no diu res: per això també hi ha el millor lloc comptant-hi aquell compàs (x, v − x)
  function tretsRepeticions(S, N) {
    var M = N + 1, C = new Float64Array(M * M), T = [], i, j;
    for (i = N - 1; i >= 0; i--) for (j = N - 1; j >= 0; j--) C[i * M + j] = S[i * N + j] + C[(i + 1) * M + j + 1];      // sumes en diagonal
    function casa(a, n, vora) {
      var u = a + vora, v = -9, bv = -1, ev = 0, x = -9, bx = -1, abans = -3, despres = -3, s = 0, m = 0, j, w, y, e, z;
      for (j = 0; j + n <= N; j++) if (Math.abs(a - j) >= n) {
        y = (C[a * M + j] - C[(a + n) * M + j + n]) / n; w = j + vora; e = u >= 0 && u < N && w >= 0 && w < N ? S[u * N + w] : -3; z = (n * y + e) / (n + 1); s += y; m++;
        if (j < a) abans = Math.max(abans, y); else despres = Math.max(despres, y); if (y > v) { v = y; bv = j; ev = e; } if (z > x) { x = z; bx = j; }
      }
      return m ? [v, v - ev, x, v - x, abans, despres, Math.abs(bv - a) % 4, Math.abs(bx - a) % 4, s / m] : [0, 0, 0, 0, 0, 0, 0, 0, 0];
    }
    for (i = 0; i < N; i++) {
      var t = [N, Math.min(i, 20), Math.min(N - i, 20), i % 2, i % 4, i % 8, (N - i) % 4, i ? S[(i - 1) * N + i] : 0];
      [2, 4, 8].forEach(function (w) { var n = Math.min(w, N - i), m = Math.min(w, i); t = t.concat(casa(i, n, -1), m ? casa(i - m, m, m) : [0, 0, 0, 0, 0, 0, 0, 0, 0]); });
      T.push(t);
    }
    return T;
  }

  // Trets de cada compàs per dir si hi comença una part: com s'assembla el que hi ha abans amb el que hi ha després (tornar a començar el mateix
  // bucle no és el mateix que canviar-lo), si a partir d'aquí es repeteix un altre lloc que abans no s'hi assemblava, els graus del voltant (83
  // trets), i els de tretsRepeticions (62)
  function tretsTalls(d, B, S) {
    var N = B.length, T = [], R = tretsRepeticions(S, N), i, j, p, f, g, com, fin, x, D = function (a, b, n) { return diagonal(S, N, a, b, n); };
    var ac = B.map(function (b) { return [d.acord[b.b0], d.acord[b.b0 + b.n - 1], d.centre[b.b0 + (b.n >> 1)] % 12]; });
    for (i = 0; i < N; i++) {
      com = fin = 0; for (j = 0; j < N; j++) if (Math.abs(j - i) >= 4) { f = D(i, j, 4); g = D(i - 4, j - 4, 4); com = Math.max(com, f - g); fin = Math.max(fin, g - f); }
      var t = ac[i][2], z = i ? ac[i - 1][1] : -1;
      x = [D(i - 4, i, 4), D(i - 8, i, 8), D(i - 8, i - 4, 4), D(i, i + 4, 4), D(i - 2, i, 2), D(i, i + 2, 2), com, fin, ac[i][0] % 12 === t ? 1 : 0, z >= 0 && z % 12 === (t + 7) % 12 ? 1 : 0, z >= 0 && z % 12 === t ? 1 : 0, i && ac[i][0] === z ? 1 : 0,
        0.5 * (blocs(S, N, i - 4, i, i - 4, i) + blocs(S, N, i, i + 4, i, i + 4)) - blocs(S, N, i - 4, i, i, i + 4)];
      for (p = -3; p <= 3; p++) { j = i + p; f = j < 0 || j >= N ? 9 : classe(ac[j][p < 0 ? 1 : 0], t); for (g = 0; g < 10; g++) x.push(g === f ? 1 : 0); }
      T.push(x.concat(R[i]));
    }
    return T;
  }
  function arbre(t, x) { while (typeof t !== 'number') t = x[t[0]] <= t[1] ? t[2] : t[3]; return t; }
  // Logaritme de quantes vegades és més probable que hi hagi un tall que si no se sabés res
  function talls(d, B, S) {
    var W = taules().talls, N = B.length;
    return tretsTalls(d, B, S).map(function (x, i) { return i < 2 || i > N - 2 ? 0 : W.arbres.reduce(function (s, t) { return s + arbre(t, x); }, W.base) - W.previ; });
  }

  // Cerca en feix: hipotesis[i] són les millors maneres de partir els i primers compassos. Una hipòtesi: { v (punts), s (trossos { i, n, l }), K (lletres) }
  function busca(N, S, T, pes) {
    var p = pes || PES, M = N + 1, C = new Float64Array(M * M), H = [], i, j, k, l, n, u, lp = [0];
    for (i = 1; i <= N; i++) for (j = 1; j <= N; j++) C[i * M + j] = C[(i - 1) * M + j - 1] + p.gamma * S[(i - 1) * N + j - 1];        // sumes en diagonal
    for (n = 1; n <= p.maxim; n++) lp.push(p.llarg * Math.log((LLARGADES[n] || 0.05) / 100));
    for (i = 0; i <= N; i++) H.push([]); H[0].push({ v: 0, s: [], K: 0 });
    function millors(a, b) { return b.v - a.v; }
    function completa(h) { return h.x ? { v: h.v, s: h.s.concat([h.x]), K: h.K } : h; }
    for (i = 0; i < N; i++) {
      H[i].sort(millors); H[i].slice(0, p.feix).map(completa).forEach(function (h) {
        var I = [], mx = [], f = h.v + (i ? p.delta * T[i] : 0); for (l = 0; l < h.K; l++) { I.push([]); mx.push(0); } h.s.forEach(function (q) { I[q.l].push(q); mx[q.l] = Math.max(mx[q.l], q.n); });
        for (n = 1; n <= p.maxim && i + n <= N; n++) {
          var fi = i + n === N, b = f + (fi && n < 8 ? 0.5 : 1) * lp[n], D = H[i + n]; D.push({ v: b + p.nova, s: h.s, K: h.K + 1, x: { i: i, n: n, l: h.K } });
          for (l = 0; l < h.K; l++) {
            var g = 0, ig = false; for (u = 0; u < I[l].length; u++) { var q = I[l][u]; k = Math.min(n, q.n); g += C[(i + k) * M + q.i + k] - C[i * M + q.i]; if (q.n === n) ig = true; }
            g /= I[l].length; if (g > 0) D.push({ v: b + p.vella + g + (ig ? 0 : n > mx[l] ? p.allarga + p.extra * (n - mx[l]) : fi ? 0 : p.curta), s: h.s, K: h.K, x: { i: i, n: n, l: l } });
          }
        }
      });
      H[i] = null; for (j = i + 1; j <= N; j++) if (H[j].length > 5 * p.feix) { H[j].sort(millors); H[j].length = p.feix; }
    }
    return H[N].sort(millors).slice(0, 2).map(completa);
  }

  // Els trets per partir en dos un bloc de 16 o més: la segona meitat s'assembla a la primera? comença amb la tònica? hi ha un V just abans? i cada meitat, es repeteix cada quatre?
  function tretsMeitats(d, B, S, i) {
    var N = B.length, a = d.acord[B[i + 8].b0], z = d.acord[B[i + 7].b0 + B[i + 7].n - 1], t = d.centre[B[i + 8].b0] % 12;
    return [diagonal(S, N, i, i + 8, 8), a % 12 === t ? 1 : 0, z % 12 === (t + 7) % 12 ? 1 : 0, (diagonal(S, N, i, i + 4, 4) + diagonal(S, N, i + 8, i + 12, 4)) / 2];
  }
  function parteix(Q, d, B, S) {
    var K = 0, z = {}, n = {}, nova = {}, R = []; Q.forEach(function (q) { K = Math.max(K, q.l + 1); });
    Q.forEach(function (q) { if (q.n < 16) return; n[q.l] = (n[q.l] || 0) + 1; z[q.l] = (z[q.l] || 0) + tretsMeitats(d, B, S, q.i).reduce(function (s, x, k) { return s + MEITATS[k] * x; }, MEITATS[4]); });
    Object.keys(z).forEach(function (l) { if (z[l] / n[l] > -0.5) nova[l] = K++; });
    Q.forEach(function (q) { if (nova[q.l] === undefined || q.n <= 8) R.push(q); else R.push({ i: q.i, n: 8, l: q.l }, { i: q.i + 8, n: q.n - 8, l: nova[q.l] }); });
    return R;
  }
  // Un o dos compassos solts a una punta no són cap part: van amb la del costat
  function puntes(Q) {
    Q = Q.map(function (q) { return { i: q.i, n: q.n, l: q.l }; });
    while (Q.length > 1 && Q[Q.length - 1].n <= 2) { var u = Q.pop(); Q[Q.length - 1].n += u.n; }
    while (Q.length > 1 && Q[0].n <= 2) { u = Q.shift(); Q[0].i = u.i; Q[0].n += u.n; Q[0].cap = (Q[0].cap || 0) + u.n; }
    return Q;
  }

  // ── Noms ─────────────────────────────────────────────────
  // Trets de cada lletra: la mitjana dels de cada vegada que surt (on és, si és la primera o l'última de totes, quant dura, quines té al costat…)
  function tretsNoms(Q, N, comencaI) {
    var V = {}, O = [], mx = 0, R = {}; Q.forEach(function (q, i) { if (!V[q.l]) { V[q.l] = []; O.push(q.l); } V[q.l].push(i); mx = Math.max(mx, V[q.l].length); });
    Q.forEach(function (q, i) {
      var I = V[q.l], k = I.length, a = Q[I[0]], z = Q[I[k - 1]], tot = I.reduce(function (s, j) { return s + Q[j].n; }, 0) / N, abans = i ? V[Q[i - 1].l] : null;
      R[q.l] = R[q.l] || []; [i === 0, i === 1, i === Q.length - 1, k === 1, k === 2, k / mx, k === mx, O.indexOf(q.l) / Math.max(1, O.length - 1), a.i / N, (z.i + z.n) / N, q.i / N, q.n === 4, q.n === 8, q.n >= 12, q.n <= 3, tot, k > 2,
        i > 0 && Q[i - 1].l === q.l, i < Q.length - 1 && Q[i + 1].l === q.l, comencaI(q), abans && abans.length > 1 && abans[0] < I[0], O.length / 8, k / 6].forEach(function (x, j) { R[q.l][j] = (R[q.l][j] || 0) + Number(x) / k; });
    });
    return R;
  }
  // Un nom per a cada lletra. Els noms no es repeteixen: la segona vegada porten una lletra al darrere, i costa més
  function bateja(Q, d, B) {
    var W = taules().noms, F = tretsNoms(Q, B.length, function (q) { return d.acord[B[q.i].b0] % 12 === d.centre[B[q.i].b0] % 12; }), n = {}, R = [], vist = {}, primera = Q[0].l, ultima = Q[Q.length - 1].l;
    Q.forEach(function (q) { n[q.l] = (n[q.l] || 0) + q.n; });
    Object.keys(F).map(Number).sort(function (a, b) { return n[b] - n[a]; }).forEach(function (l) {
      var z = W.map(function (w, k) { return F[l].reduce(function (s, x, j) { return s + w[j] * x; }, w[F[l].length]) - (vist[k] ? 1.5 : 0) - (k === 0 && l !== primera || k === 6 && (l !== ultima || l === primera) ? 99 : 0); }), k = z.indexOf(Math.max.apply(null, z));
      vist[k] = (vist[k] || 0) + 1; R[l] = NOMS[k] + (vist[k] > 1 ? ' ' + 'ABCDEFGHIJKLMNOP'.charAt(vist[k] - 1) : '');
    });
    return R;
  }

  // ── Acords ───────────────────────────────────────────────
  // Cada pulsació d'una part porta l'acord que hi ha sortit més vegades, si el so d'aquella vegada no s'estima més el seu. S'encerta igual que compàs
  // a compàs, a Billboard (82,2 %) i a les gravacions de David (87,7 %). Fer-los ben iguals (MOLT en comptes de 0) hi perd un punt.
  // Una diferència és clara si el so la prefereix de MOLT (logaritme de la versemblança): només d'aquestes se'n parla a la pàgina
  var MOLT = 5;
  // On comença de debò un tros, per comparar-lo amb les altres vegades de la part. El primer pot dur al davant una anacrusi o un parell de compassos solts
  // (puntes), o faltar-li el començament del primer compàs: llavors ini no és b0, i pot ser negatiu
  function ini(t) { return t.ini === undefined ? t.b0 : t.ini; }
  function iguala(T, d) {
    var ac = Array.from(d.acord), sg = d.seguretat ? Array.from(d.seguretat) : null, V = {}, clares = [];
    function prova(b, a) { return a < 0 ? -7 : Math.max(-7, d.P[b * 24 + a]); }
    T.forEach(function (t) { (V[t.l] = V[t.l] || []).push(t); });
    Object.keys(V).forEach(function (l) {
      var I = V[l], m = 0, m0 = 0, j, c = {}; if (I.length < 2) return; I.forEach(function (t) { m = Math.max(m, t.b1 - ini(t)); m0 = Math.min(m0, t.b0 - ini(t)); });
      for (j = m0; j < m; j++) {
        var W = {}, J = I.filter(function (t) { return ini(t) + j >= t.b0 && ini(t) + j < t.b1; }), bo = null;
        J.forEach(function (t) { var b = ini(t) + j, a = puja(d.acord[b], -t.to), w = W[a] = W[a] || { a: a, n: 0, v: 0, s: 0 }; w.n++; if (sg) w.s += d.seguretat[b]; });
        Object.keys(W).forEach(function (a) { var w = W[a]; J.forEach(function (t) { w.v += prova(ini(t) + j, puja(w.a, t.to)); }); if (!bo || w.n > bo.n || w.n === bo.n && w.v > bo.v) bo = w; });
        if (bo) c[j] = { a: bo.a, s: bo.s / bo.n };
      }
      I.forEach(function (t) {
        for (var o = ini(t), j = t.b0 - o, L = t.b1 - o; j < L;) {
          var a = d.acord[o + j], e = j, v = 0; if (a === puja(c[j].a, t.to)) { if (sg) sg[o + j] = c[j].s; j++; continue; }
          while (e < L && d.acord[o + e] === a && a !== puja(c[e].a, t.to)) { v += prova(o + e, a) - prova(o + e, puja(c[e].a, t.to)); e++; }
          if (v > MOLT) clares.push([o + j, o + e]);
          for (; j < e; j++) if (v <= 0) { ac[o + j] = puja(c[j].a, t.to); if (sg) sg[o + j] = c[j].s; }
        }
      });
    });
    return { acord: ac, seguretat: sg, clares: clares };
  }

  // El croma de cada pulsació, fent la mitjana de totes les vegades que surt la part i porta el mateix acord (portades al mateix to)
  function ajunta(T, X, acord) {
    var Y = Float32Array.from(X);
    T.forEach(function (t) {
      var I = T.filter(function (s) { return s.l === t.l; }); if (I.length < 2) return;
      for (var b = t.b0; b < t.b1; b++) {
        var J = I.filter(function (s) { var c = ini(s) + b - ini(t); return c >= s.b0 && c < s.b1 && puja(acord[c], t.to - s.to) === acord[b]; });
        for (var k = 0; k < 12; k++) { var u = 0, v = 0; J.forEach(function (s) { var c = 24 * (ini(s) + b - ini(t)), w = mod(k + s.to - t.to, 12); u += X[c + w]; v += X[c + 12 + w]; }); Y[b * 24 + k] = u / J.length; Y[b * 24 + 12 + k] = v / J.length; }
      }
    });
    return Y;
  }

  // L'intro que només torna al final és el final: una altra part, amb un altre nom
  function separaFinal(Q) {
    var a = Q[0].l, K = 0, k = Q.length; Q.forEach(function (q) { K = Math.max(K, q.l + 1); }); while (k > 1 && Q[k - 1].l === a) k--;
    if (Q.length > 4 && Q[0].n <= 8 && !Q.slice(1, k).some(function (q) { return q.l === a; })) for (; k < Q.length; k++) Q[k].l = K;
    return Q;
  }

  // d: { L, acord, centre, seguretat, X, P, compas, fase } (o compassos, si ja se saben). Torna null si és massa curta, o { trossos: [{ b0, b1 (pulsacions), l (lletra: 0, 1…), to (semitons
  // respecte de la primera vegada) }], noms: [de cada lletra], clares: [[b0, b1]…] (on una vegada és clarament diferent de les altres), acord, seguretat }
  function troba(d) {
    var B = d.compassos || compassos(d.L, d.compas, d.fase), N = B.length; if (N < 8) return null;
    var z = semblances(d, B), Q = separaFinal(puntes(parteix(busca(N, z.S, talls(d, B, z.S))[0].s, d, B, z.S))), nou = {}, k = 0, primera = {};
    Q.forEach(function (q) { if (nou[q.l] === undefined) nou[q.l] = k++; q.l = nou[q.l]; });
    var noms = bateja(Q, d, B), T = Q.map(function (q, i) {
      var c = q.cap || 0, a = primera[q.l] = primera[q.l] || q, v = {}, to = 0, n = 0, j, x;
      if (a !== q) for (j = 0; j < Math.min(q.n - c, a.n - (a.cap || 0)); j++) { x = z.to[(a.i + (a.cap || 0) + j) * N + q.i + c + j]; v[x] = (v[x] || 0) + 1; if (v[x] > n) { n = v[x]; to = x; } }
      return { b0: i ? B[q.i].b0 : 0, b1: i < Q.length - 1 ? B[Q[i + 1].i].b0 : d.L, ini: B[q.i + c].b0 - B[q.i + c].p, l: q.l, to: to };
    });
    var a = iguala(T, d); return { trossos: T, noms: noms, clares: a.clares, acord: a.acord, seguretat: a.seguretat };
  }

  var API = { NOMS: NOMS, PES: PES, troba: troba, compassos: compassos, semblances: semblances, tretsTalls: tretsTalls, talls: talls, busca: busca, tretsMeitats: tretsMeitats, parteix: parteix, puntes: puntes, separaFinal: separaFinal, tretsNoms: tretsNoms, bateja: bateja, ini: ini, iguala: iguala, ajunta: ajunta, puja: puja, posaTaules: function (t) { TP = t; } };
  if (node) module.exports = API; else (arrel.HARMONIA = arrel.HARMONIA || {}).parts = API;
})(typeof self !== 'undefined' ? self : this);
