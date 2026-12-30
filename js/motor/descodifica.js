// ════════════════════════════════════════════════════════
// js/motor/descodifica.js — De cromes per pulsació a centre tonal i acords
//
// Un sol Viterbi amb estats (centre, acord): 24 centres × 24 acords.
//   centre = tònica + 12·(menor)        acord = fonamental + 12·(menor)
// La puntuació d'un camí és la suma de
//   · com encaixa cada croma amb l'acord (dues xarxes entrenades: TAULES.xarxa i, amb el que sona al voltant, TAULES.entorn)
//   · com encaixa cada croma amb el centre (TAULES.centre); aquí hi ha la sensible
//   · la probabilitat del grau i del canvi de grau dins del centre (TAULES.graus)
//   · la probabilitat que l'acord canviï en aquella pulsació
//   · un cost fix per canviar de centre (modulació)
// Es fa en dues passades. A la primera només hi ha la primera xarxa, i el canvi depèn del temps del compàs: es proven tots els compassos (3 o 4) i on comencen,
// i guanya el camí millor. A la segona, amb els compassos posats, la xarxa de l'entorn dona els acords i diu on canvien.
// Al final, cada tros rep la probabilitat de ser un error (vegeu «dubta»): d'aquí surten els dubtes que es pregunten.
// El centre també: vegeu «dubtaCentre».
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';

  var PER_DEFECTE = {
    alfa: 1.3,          // pes de la prova acústica de l'acord
    kappa: 0.14,        // pes de la prova acústica del centre
    pesTrans: 0.85,     // pes de les transicions de graus
    modula: 18,         // cost (−log) de canviar de centre
    canvi4: [0.62, 0.04, 0.2, 0.06],
    canvi3: [0.62, 0.05, 0.05],
    compassos: [4, 3],
    tau: 0.2,           // suavitza les probabilitats que es mostren (no canvia el resultat)
    pesInici: 2,        // pes del primer acord: si es grava des del principi d'una part, sol ser la tònica
    sensible: 4,        // premi, en menor, de cada V → i: l'acord major del cinquè grau porta la sensible
    cost3: 4,           // penalització d'entrada del compàs de 3
    repeteix: 1,        // pes de les repeticions (0 = no se'n fa cas)
    llindar: 0.45,      // semblança mínima perquè dos llocs comptin com a repetició
    guany: 0.6,         // 0: fa la mitjana de les repeticions; 1: en suma tota la prova
    diagonal: 4         // pulsacions que es miren a cada banda per comparar dos llocs
  };

  function log(x) { return Math.log(x < 1e-12 ? 1e-12 : x); }
  function ENTORN() { return typeof module !== 'undefined' && module.exports ? require('./entorn.js') : arrel.HARMONIA.entorn; }

  // Normalitza un croma de 12: arrel (redueix el pes dels pics) i norma 1
  function normalitza(v, desde, sor, posicio) {
    var s = 0, i, x;
    for (i = 0; i < 12; i++) { x = v[desde + i]; x = x > 0 ? Math.sqrt(x) : 0; sor[posicio + i] = x; s += x * x; }
    s = Math.sqrt(s) + 1e-3;
    for (i = 0; i < 12; i++) sor[posicio + i] /= s;
  }

  // La mitjana de la cançó sencera, sense les pulsacions callades: cada una, portada al mateix volum
  function context(X, T) {
    var M = new Float64Array(24), R = new Float32Array(24), t, k, s, n = 0;
    for (t = 0; t < T; t++) { s = 0; for (k = 0; k < 12; k++) s += X[t * 24 + k]; if (s < 1e-6) continue; n++; for (k = 0; k < 24; k++) M[k] += X[t * 24 + k] / s; }
    for (k = 0; k < 24; k++) M[k] /= n || 1;
    normalitza(M, 0, R, 0); normalitza(M, 12, R, 12); return R;
  }

  // log P(acord | croma) per a cada pulsació. X: T×24 (12 aguts, 12 greus), Do = 0.
  // La mateixa xarxa mira el croma des de cada una de les 12 fonamentals: 48 entrades (la pulsació i la mitjana de la cançó), N.b.length neurones i 3
  // sortides (major, menor, suspès). Aprèn el que un model lineal no pot dir: «si el baix diu La♭, no et creguis la nota que canta la veu».
  // El context diu quines notes hi són sempre (i no se les creu) i quines fa servir la cançó (i decideix la tercera quan no es veu clara), però empeny cap
  // al to els acords que en surten, com un V/ii. Per això es mira dues vegades, amb context i sense, i el context només pesa PES_CONTEXT.
  // Un suspès és una altra manera de fer l'acord major de la mateixa fonamental: Sol sus4 i Fa/Sol van allà on aniria Sol. Hi pesa PES_SUSPES (logaritme):
  // amb 0 troba més suspesos i espatlla més tríades. sus (T×12), si es dona, s'omple amb quant més probable és el suspès que el major (logaritme)
  var PES_SUSPES = -0.5, PES_CONTEXT = 0.25;
  function provaAcords(X, T, N, senseGreus, sus) {
    var amb = passada(X, T, N, senseGreus, context(X, T), sus), altre = sus && new Float64Array(T * 12), sol = passada(X, T, N, senseGreus, null, altre), w = PES_CONTEXT, t, k, z;
    for (t = 0; t < T; t++) {
      z = 0; for (k = 0; k < 24; k++) z += Math.exp(amb[t * 24 + k] = w * amb[t * 24 + k] + (1 - w) * sol[t * 24 + k]);
      z = Math.log(z); for (k = 0; k < 24; k++) amb[t * 24 + k] -= z;
      if (sus) for (k = 0; k < 12; k++) sus[t * 12 + k] = w * sus[t * 12 + k] + (1 - w) * altre[t * 12 + k];
    }
    return amb;
  }
  // M: la mitjana de la cançó, o null
  function passada(X, T, N, senseGreus, M, sus) {
    var F = new Float32Array(24), L = new Float64Array(T * 24), h = N.b.length, S = new Float64Array(h), B = [], t, r, f, i, x, w, m, z, k, a, b, c;
    function gira(f, r) { return f < 12 ? (f + r) % 12 : 12 + (f + r) % 12; }
    // el que hi posa el context és igual a totes les pulsacions
    for (r = 0; r < 12; r++) { B.push(Float64Array.from(N.b)); if (M) for (f = 0; f < (senseGreus ? 12 : 24); f++) for (x = M[gira(f, r)], w = N.w[24 + f], i = 0; i < h; i++) B[r][i] += x * w[i]; }
    for (t = 0; t < T; t++) {
      normalitza(X, t * 24, F, 0); normalitza(X, t * 24 + 12, F, 12);
      if (senseGreus) for (f = 12; f < 24; f++) F[f] = 0;
      m = -1e9;
      for (r = 0; r < 12; r++) {
        S.set(B[r]);
        for (f = 0; f < 24; f++) { x = F[gira(f, r)]; if (x) { w = N.w[f]; for (i = 0; i < h; i++) S[i] += x * w[i]; } }
        a = N.c[0]; b = N.c[1]; c = N.c[2]; for (i = 0; i < h; i++) if (S[i] > 0) { a += S[i] * N.v[i][0]; b += S[i] * N.v[i][1]; c += S[i] * N.v[i][2]; }
        if (sus) sus[t * 12 + r] = c - a;
        c += PES_SUSPES; z = Math.max(a, c); a = z + Math.log(Math.exp(a - z) + Math.exp(c - z));
        L[t * 24 + r] = a; L[t * 24 + 12 + r] = b; m = Math.max(m, a, b);
      }
      z = 0; for (k = 0; k < 24; k++) z += Math.exp(L[t * 24 + k] - m);
      z = m + Math.log(z);
      for (k = 0; k < 24; k++) L[t * 24 + k] -= z;
    }
    return L;
  }

  // Mescla de les dues proves (log): g = 1 només la completa, g = 0 només la que no mira els greus
  function barreja(A, g, sense) {
    if (g >= 1) return A;
    var B = sense(), i; for (i = 0; i < A.length; i++) A[i] = g * A[i] + (1 - g) * B[i];
    return A;
  }
  // Els greus són de fiar si la seva nota més forta sol ser la fonamental o la quinta de l'acord que diuen els aguts
  function fiabilitatGreus(X, T, taules) {
    var B = provaAcords(X, T, taules.xarxa, true), t, k, n = 0, be = 0;
    for (t = 0; t < T; t++) {
      var a = 0, g = 0, m = -1e9; for (k = 0; k < 24; k++) if (B[t * 24 + k] > m) { m = B[t * 24 + k]; a = k % 12; }
      if (m < -1) continue;                      // els aguts dubten: no serveix de referència
      m = 0; for (k = 0; k < 12; k++) if (X[t * 24 + 12 + k] > m) { m = X[t * 24 + 12 + k]; g = k; }
      if (m <= 0) { n++; continue; }
      n++; if (g === a) be += 1; else if (g === (a + 7) % 12) be += 0.5;
    }
    var p = n ? be / n : 0;                      // a l'atzar surt 0,125
    return Math.max(0, Math.min(1, (p - 0.15) / 0.15));
  }

  // Prova del centre: el mateix model lineal, sobre el croma mitjà d'una finestra de pulsacions
  function provaCentres(X, T, W, finestra) {
    var K = new Float64Array(T * 24), F = new Float32Array(T * 24), M = new Float64Array(24), t, u, r, q, f, k, s, m, z;
    for (t = 0; t < T; t++) { normalitza(X, t * 24, F, t * 24); normalitza(X, t * 24 + 12, F, t * 24 + 12); }
    for (t = 0; t < T; t++) {
      M.fill(0); var a = Math.max(0, t - finestra), b = Math.min(T, t + finestra + 1);
      for (u = a; u < b; u++) for (k = 0; k < 24; k++) M[k] += F[u * 24 + k];
      for (k = 0; k < 24; k++) M[k] /= (b - a);
      m = -1e9;
      for (q = 0; q < 2; q++) for (r = 0; r < 12; r++) {
        s = W[q][24];
        for (f = 0; f < 12; f++) { k = (f + r) % 12; s += W[q][f] * M[k] + W[q][12 + f] * M[12 + k]; }
        K[t * 24 + q * 12 + r] = s; if (s > m) m = s;
      }
      z = 0; for (k = 0; k < 24; k++) z += Math.exp(K[t * 24 + k] - m);
      z = m + Math.log(z);
      for (k = 0; k < 24; k++) K[t * 24 + k] -= z;
    }
    return K;
  }

  // Tot el que se sap de cada pulsació, abans de la gramàtica: la xarxa d'aquí (A), que la mira gairebé sola, i la de entorn.js, que en mira el voltant i els
  // llocs semblants. A parts iguals: la segona encerta més, però on hi ha un acord curt es refia massa del que sona al costat. g: fiabilitat dels greus.
  // A «.canvi», el que diu la segona de si l'acord canvia a cada pulsació (logit)
  var PES_ENTORN = 0.5;
  function provaTot(A, X, T, taules, g, bar) {
    var E = ENTORN().prova(X, T, taules.entorn, false, bar), B = g < 1 ? ENTORN().prova(X, T, taules.entorn, true, bar) : E;
    var L = A.map(function (v, i) { return (1 - PES_ENTORN) * v + PES_ENTORN * (g * E[i] + (1 - g) * B[i]); });
    L.canvi = E.canvi.map(function (v, t) { return g * v + (1 - g) * B.canvi[t]; }); return L;
  }
  // Probabilitat que l'acord canviï a la pulsació t: la que diu la xarxa, si ja ha parlat, o la de sempre en aquell temps del compàs
  function pCanvi(p, t, n, fase) { return p.canvi ? Math.min(0.99, Math.max(0.001, 1 / (1 + Math.exp(-p.canvi[t])))) : (n === 3 ? p.canvi3 : p.canvi4)[(t + fase) % n]; }

  // El pop repeteix el bucle: dos llocs que s'assemblen durant unes quantes pulsacions
  // seguides es presten la prova acústica. La veu canvia de vegada en vegada; l'acord, no.
  function plega(X, L, T, p) {
    var F = new Float32Array(T * 24), mu = new Float64Array(24), t, s, j, k, x, n, d = p.diagonal;
    for (t = 0; t < T; t++) { normalitza(X, t * 24, F, t * 24); normalitza(X, t * 24 + 12, F, t * 24 + 12); }
    for (t = 0, n = 0; t < T; t++) { for (x = 0, k = 0; k < 24; k++) x += F[t * 24 + k]; if (x > 0) n++; }                       // sense les pulsacions callades
    for (t = 0; t < T; t++) for (k = 0; k < 24; k++) mu[k] += F[t * 24 + k] / (n || 1);
    for (t = 0; t < T; t++) { x = 0; for (k = 0; k < 24; k++) { F[t * 24 + k] -= mu[k]; x += F[t * 24 + k] * F[t * 24 + k]; } x = Math.sqrt(x) + 1e-6; for (k = 0; k < 24; k++) F[t * 24 + k] /= x; }
    var C = new Float32Array(T * T), D = new Float32Array(T * T);
    for (t = 0; t < T; t++) for (s = t; s < T; s++) { x = 0; for (k = 0; k < 24; k++) x += F[t * 24 + k] * F[s * 24 + k]; C[t * T + s] = C[s * T + t] = x; }
    for (t = 0; t < T; t++) for (s = 0; s < T; s++) { x = 0; n = 0; for (j = -d; j <= d; j++) if (t + j >= 0 && t + j < T && s + j >= 0 && s + j < T) { x += C[(t + j) * T + s + j]; n++; } D[t * T + s] = x / n; }
    var R = new Float64Array(T * 24);
    for (t = 0; t < T; t++) {
      var w = 1; for (k = 0; k < 24; k++) R[t * 24 + k] = L[t * 24 + k];
      for (s = 0; s < T; s++) {
        if (Math.abs(s - t) <= d) continue;
        x = (D[t * T + s] - p.llindar) / (1 - p.llindar); if (x <= 0) continue;
        x *= p.repeteix; w += x; for (k = 0; k < 24; k++) R[t * 24 + k] += x * L[s * 24 + k];
      }
      x = Math.pow(w, p.guany) / w; for (k = 0; k < 24; k++) R[t * 24 + k] *= x;
    }
    return R;
  }

  // Taules en acords absoluts per a cada centre: ini[k*24+c], tr[k*576 + a*24 + c]
  function preparaTaules(graus, sensible) {
    var ini = new Float64Array(24 * 24), tr = new Float64Array(24 * 576), primer = new Float64Array(24 * 24), k, a, c, m, t;
    for (k = 0; k < 24; k++) {
      m = k < 12 ? 0 : 1; t = k % 12;
      var rel = function (x) { return (x % 12 - t + 12) % 12 + (x < 12 ? 0 : 12); };
      for (c = 0; c < 24; c++) { ini[k * 24 + c] = graus.ini[m][rel(c)]; primer[k * 24 + c] = graus.primer[m][rel(c)] - graus.ini[m][rel(c)]; }
      for (a = 0; a < 24; a++) for (c = 0; c < 24; c++) tr[k * 576 + a * 24 + c] = graus.tr[m][rel(a)][rel(c)] + (m === 1 && rel(a) === 7 && rel(c) === 12 ? sensible : 0);
    }
    return { ini: ini, tr: tr, primer: primer };
  }

  function viterbi(L, K, T, TA, p, n, fase) {
    var S = 576, prev = new Float64Array(S), cur = new Float64Array(S),
      back = new Int16Array(T * S), t, k, c, a, best, arg, x, base, lp, lq, km = new Float64Array(24), ka = new Int16Array(24);
    // Pulsació on s'espera el primer acord de la part: la primera, o el compàs següent si es comença amb els temps 3 o 4
    var tI = fase <= 1 ? 0 : n - fase;
    for (k = 0; k < 24; k++) for (c = 0; c < 24; c++)
      prev[k * 24 + c] = TA.ini[k * 24 + c] + p.alfa * L[c] + p.kappa * K[k] + (tI === 0 ? p.pesInici * TA.primer[k * 24 + c] : 0);
    for (t = 1; t < T; t++) {
      var pp = pCanvi(p, t, n, fase); lp = log(pp); lq = log(1 - pp);
      // millor acord de cada centre, per a les modulacions
      var m1 = -1e18, k1 = -1, m2 = -1e18, k2 = -1;
      for (k = 0; k < 24; k++) {
        best = -1e18; arg = 0;
        for (c = 0; c < 24; c++) if (prev[k * 24 + c] > best) { best = prev[k * 24 + c]; arg = k * 24 + c; }
        km[k] = best; ka[k] = arg;
        if (best > m1) { m2 = m1; k2 = k1; m1 = best; k1 = k; } else if (best > m2) { m2 = best; k2 = k; }
      }
      for (k = 0; k < 24; k++) {
        base = k * 24;
        var mk = (k === k1 ? m2 : m1), mi = (k === k1 ? k2 : k1);
        for (c = 0; c < 24; c++) {
          best = prev[base + c] + lq; arg = base + c;
          for (a = 0; a < 24; a++) {
            if (a === c) continue;
            x = prev[base + a] + p.pesTrans * TA.tr[k * 576 + a * 24 + c] + lp;
            if (x > best) { best = x; arg = base + a; }
          }
          x = mk - p.modula + TA.ini[base + c] + lp;
          if (x > best) { best = x; arg = ka[mi]; }
          cur[base + c] = best + p.alfa * L[t * 24 + c] + p.kappa * K[t * 24 + k] + (t === tI ? p.pesInici * TA.primer[base + c] : 0);
          back[t * S + base + c] = arg;
        }
      }
      x = prev; prev = cur; cur = x;
    }
    best = -1e18; arg = 0; var perCentre = new Float64Array(24).fill(-1e18);
    for (k = 0; k < S; k++) { x = prev[k]; if (x > best) { best = x; arg = k; } c = Math.floor(k / 24); if (x > perCentre[c]) perCentre[c] = x; }
    return { punts: best, back: back, fi: arg, n: n, fase: fase, perCentre: perCentre };
  }

  // Endavant–enrere amb la mateixa graella: probabilitat de cada acord i de cada centre a cada pulsació.
  // tau suavitza la confiança (la prova de pulsacions veïnes no és independent).
  function probabilitats(L, K, T, TA, p, n, fase) {
    var S = 576, tau = p.tau, F = new Float64Array(T * S), B = new Float64Array(T * S), t, k, c, a, z, x, m,
      tI = fase <= 1 ? 0 : n - fase, E = new Float64Array(T * S), eT = new Float64Array(24 * 576), eI = new Float64Array(S), mod = Math.exp(-p.modula);
    for (k = 0; k < eT.length; k++) eT[k] = Math.exp(p.pesTrans * TA.tr[k]);
    for (k = 0; k < S; k++) eI[k] = Math.exp(TA.ini[k]);
    for (t = 0; t < T; t++) {
      m = -1e18; for (k = 0; k < 24; k++) for (c = 0; c < 24; c++) { x = tau * (p.alfa * L[t * 24 + c] + p.kappa * K[t * 24 + k]) + (t === tI ? p.pesInici * TA.primer[k * 24 + c] : 0); E[t * S + k * 24 + c] = x; if (x > m) m = x; }
      for (k = 0; k < S; k++) E[t * S + k] = Math.exp(E[t * S + k] - m);
    }
    function norma(A, o) { z = 0; for (k = 0; k < S; k++) z += A[o + k]; for (k = 0; k < S; k++) A[o + k] /= z || 1; }
    for (k = 0; k < S; k++) F[k] = eI[k] * E[k]; norma(F, 0);
    for (t = 1; t < T; t++) {
      var q = pCanvi(p, t, n, fase), o = (t - 1) * S, tot = 0; for (k = 0; k < S; k++) tot += F[o + k];
      for (k = 0; k < 24; k++) for (c = 0; c < 24; c++) {
        x = 0; for (a = 0; a < 24; a++) if (a !== c) x += F[o + k * 24 + a] * eT[k * 576 + a * 24 + c];
        F[t * S + k * 24 + c] = (F[o + k * 24 + c] * (1 - q) + q * (x + tot * mod * eI[k * 24 + c])) * E[t * S + k * 24 + c];
      }
      norma(F, t * S);
    }
    for (k = 0; k < S; k++) B[(T - 1) * S + k] = 1;
    for (t = T - 2; t >= 0; t--) {
      q = pCanvi(p, t + 1, n, fase); o = (t + 1) * S; var G = new Float64Array(S), sm = 0;
      for (k = 0; k < S; k++) { G[k] = B[o + k] * E[o + k]; sm += G[k] * eI[k]; }
      for (k = 0; k < 24; k++) for (c = 0; c < 24; c++) {
        x = 0; for (a = 0; a < 24; a++) if (a !== c) x += eT[k * 576 + c * 24 + a] * G[k * 24 + a];
        B[t * S + k * 24 + c] = G[k * 24 + c] * (1 - q) + q * (x + mod * sm);
      }
      norma(B, t * S);
    }
    var pA = new Float32Array(T * 24), pC = new Float32Array(T * 24);
    for (t = 0; t < T; t++) {
      z = 0; for (k = 0; k < S; k++) { x = F[t * S + k] * B[t * S + k]; z += x; pA[t * 24 + k % 24] += x; pC[t * 24 + Math.floor(k / 24)] += x; }
      for (k = 0; k < 24; k++) { pA[t * 24 + k] /= z || 1; pC[t * 24 + k] /= z || 1; }
    }
    return { acords: pA, centres: pC };
  }

  function descodifica(X, T, taules, opcions) {
    var p = {}, i; for (i in PER_DEFECTE) p[i] = PER_DEFECTE[i]; for (i in opcions || {}) p[i] = opcions[i];
    // Amb un altaveu petit els greus no hi són i els pesos que hi compten fallen: hi ha un segon joc de pesos.
    var g = p.greus === undefined ? fiabilitatGreus(X, T, taules) : p.greus,
      A = barreja(provaAcords(X, T, taules.xarxa, false), g, function () { return provaAcords(X, T, taules.xarxa, true); }), L = A, sola,
      K = barreja(provaCentres(X, T, taules.centre, p.finestra || 8), g, function () { return provaCentres(X, T, taules.centreSG, p.finestra || 8); });
    if (p.repeteix > 0) L = plega(X, L, T, p);
    var TA = preparaTaules(taules.graus, p.sensible), millor = null, tots = [];
    (p.compassos).forEach(function (n) {
      for (var f = 0; f < n; f++) {
        if (p.fase !== undefined && f !== p.fase) continue;
        var r = viterbi(L, K, T, TA, p, n, f); if (n === 3) r.punts -= p.cost3;
        tots.push([n, f, r.punts]);
        if (!millor || r.punts > millor.punts) millor = r;
      }
    });
    // Segona passada. La primera ha dit quin compàs és i on comença; ara la xarxa que escolta l'entorn ja sap a quin temps cau cada pulsació, i diu també on
    // canvia l'acord. punts1: la nota de la primera, per comparar-la amb la dels altres compassos
    var punts1 = millor.punts; sola = provaTot(A, X, T, taules, g, { n: millor.n, fase: millor.fase }); p.canvi = sola.canvi;
    L = p.repeteix > 0 ? plega(X, sola, T, p) : sola; millor = viterbi(L, K, T, TA, p, millor.n, millor.fase);
    var centre = new Int16Array(T), acord = new Int16Array(T), s = millor.fi;
    for (var t = T - 1; t >= 0; t--) { centre[t] = Math.floor(s / 24); acord[t] = s % 24; if (t) s = millor.back[t * 576 + s]; }
    var pr = p.confiança === false ? null : probabilitats(L, K, T, TA, p, millor.n, millor.fase), seg = new Float32Array(T), pCentre = new Float64Array(24);
    var dc = null;
    if (pr) {
      for (t = 0; t < T; t++) for (i = 0; i < 24; i++) pCentre[i] += pr.centres[t * 24 + i] / T;
      dubta(X, T, sola, pr.acords, acord, centre, millor.n, millor.fase, function (b0, b1, tr, d) { for (t = b0; t < b1; t++) seg[t] = 1 - d; });
      // la nota de cada centre si no es deixa modular: la fa servir «dubtaCentre»
      // Amb dos acords per compàs, començar-lo mig compàs més tard sona gairebé igual: si la nota és semblant, també es mira així
      var rival = -1; if (millor.n === 4) tots.forEach(function (h) { if (h[0] === 4 && h[1] === (millor.fase + 2) % 4 && punts1 - h[2] < 10) rival = h[1]; });
      var un = {}; for (i in p) un[i] = p[i]; un.modula = 1e9;
      dc = dubtaCentre(viterbi(L, K, T, TA, un, millor.n, millor.fase).perCentre, pCentre, centre, acord, T, millor.n, millor.fase, rival, p.triaCentre !== false);
      if (dc.canvia) for (t = 0; t < T; t++) if (centre[t] === dc.canvia[0]) centre[t] = dc.canvia[1];
    }
    return { centre: centre, acord: acord, prova: sola, seguretat: seg, pCentre: dc ? dc.p : pCentre, dubteCentre: dc ? dc.altres : [], tretsCentre: dc && dc.trets, probabilitats: pr, compas: millor.n, fase: millor.fase, punts: millor.punts, greus: g, hipotesis: tots };
  }

  // ── Per triar la graella de pulsacions i el compàs (analisi.js, «puntuaGraella») ──
  // La prova dels acords a cada instant, sense cap graella: la xarxa mira cada frame del croma fent la mitjana amb els dos del costat. En torna la suma
  // acumulada en el temps, i així la prova d'un acord entre dos instants és una resta. cr: el croma de senyal.js
  function provaSeguida(cr, taules) {
    var n = cr.n, X = new Float32Array(n * 24), Q = new Float64Array((n + 1) * 24), f, g, k, a, b;
    for (f = 0; f < n; f++) { a = Math.max(0, f - 1); b = Math.min(n - 1, f + 1); for (g = a; g <= b; g++) for (k = 0; k < 12; k++) { X[f * 24 + k] += cr.A[g * 12 + k] / (b - a + 1); X[f * 24 + 12 + k] += cr.G[g * 12 + k] / (b - a + 1); } }
    var L = barreja(provaAcords(X, n, taules.xarxa, false), fiabilitatGreus(X, n, taules), function () { return provaAcords(X, n, taules.xarxa, true); });
    for (f = 0; f < n; f++) for (k = 0; k < 24; k++) Q[(f + 1) * 24 + k] = Q[f * 24 + k] + L[f * 24 + k] * cr.dt;
    return { Q: Q, n: n, dt: cr.dt };
  }

  // Probabilitat que l'acord canviï a cada temps del compàs: logística en x = log2(segons que dura el compàs) − 1. Comptada a les 890 cançons de Billboard:
  // si el compàs dura 2 s, a 4 temps, 66, 3, 18 i 4 %; a 3 temps, 57, 1 i 6 %. Amb compassos més llargs, més
  var CANVIS = { 4: [[0.65, 0.6], [-3.66, 0.67], [-1.52, 0.92], [-3.14, 0.7]], 3: [[0.27, 0.13], [-4.28, 1.6], [-2.68, 1.45]] }, PES_PROVA = 2.6;
  // Com s'avé l'harmonia amb una graella (t: instants de les pulsacions) i un compàs de n temps: un Viterbi dels 24 acords, sense centre, que només pot
  // canviar d'acord a les pulsacions. La prova ve de cada instant, i no del croma mitjà de cada pulsació: si no, una graella lenta, que agafa dos acords
  // en una pulsació, en treu un croma prou net i sembla bona. Torna { prova, canvis (tots dos, per segon), fase }
  function encaix(q, t, n) {
    var T = t.length - 1, dur = t[T] - t[0], x = Math.log(n * dur / T) / Math.LN2 - 1, E = new Float64Array(T * 24), ant = new Float64Array(24), ara = new Float64Array(24), lp = [], lq = [], bo = null, i, k, f, m, z, u, c;
    for (i = 0; i <= T; i++) { u = Math.max(0, Math.min(q.n - 1e-6, t[i] / q.dt + 0.5)); z = Math.floor(u); u -= z; for (k = 0; k < 24; k++) { ant[k] = ara[k]; ara[k] = q.Q[z * 24 + k] * (1 - u) + q.Q[z * 24 + 24 + k] * u; if (i) E[(i - 1) * 24 + k] = ara[k] - ant[k]; } }
    for (k = 0; k < n; k++) { z = Math.min(0.97, Math.max(0.002, 1 / (1 + Math.exp(-CANVIS[n][k][0] - CANVIS[n][k][1] * x)))); lp.push(Math.log(z / 23)); lq.push(Math.log(1 - z)); }
    for (f = 0; f < n; f++) {
      var v = new Float64Array(24), w = new Float64Array(24), back = new Int8Array(T * 24), prova = 0, canvis = 0;
      for (i = 0; i < T; i++) {
        for (m = 0, k = 1; k < 24; k++) if (v[k] > v[m]) m = k;                                           // d'on ve qui canvia d'acord: del millor
        z = (i + f) % n; for (k = 0; k < 24; k++) { c = i ? v[m] + lp[z] : 0; u = i ? v[k] + lq[z] : 0; back[i * 24 + k] = c > u ? m : k; w[k] = Math.max(c, u) + PES_PROVA * E[i * 24 + k]; }
        c = v; v = w; w = c;
      }
      for (m = 0, k = 1; k < 24; k++) if (v[k] > v[m]) m = k;
      if (bo && v[m] <= bo.punts) continue; bo = { punts: v[m], fase: f };
      for (i = T - 1; i >= 0; i--) { prova += E[i * 24 + m]; k = back[i * 24 + m]; if (i) canvis += k === m ? lq[(i + f) % n] : lp[(i + f) % n]; m = k; }
      bo.prova = prova / dur; bo.canvis = canvis / dur;
    }
    return bo;
  }

  // Probabilitat que un tros (el mateix acord dins d'un compàs) sigui un error. Regressió logística sobre 10 trets, ajustada amb cançons
  // que la xarxa no havia vist (tools/entrenament/dubtes.js). Troba força més errors que la probabilitat del Viterbi sola, que es refia
  // massa de la gramàtica: allà on la veu i el baix es contradiuen, posa el I i n'està segura.
  var PES_DUBTE = [-0.265, -0.627, 0.114, -0.278, -0.271, 0.014, 0.207, 0.387, 0.061, -0.059, -0.066];
  function dubta(X, T, L, P, acord, centre, n, fase, fes) {
    var B = new Float64Array(12), A = new Float64Array(24), b0 = 0, i, b, k, m, m2, p, d, e, x, a, tr, s;
    function talla(v) { return Math.max(-5, Math.min(5, v)); }
    for (i = 1; i <= T; i++) {
      if (i < T && acord[i] === acord[b0] && (i + fase) % n) continue;
      a = acord[b0]; d = i - b0; B.fill(0); A.fill(0); p = 0;
      for (b = b0; b < i; b++) { p += P[b * 24 + a] / d; for (k = 0; k < 24; k++) A[k] += L[b * 24 + k] / d; x = 1e-6; for (k = 0; k < 12; k++) x = Math.max(x, X[b * 24 + 12 + k]); for (k = 0; k < 12; k++) B[k] += X[b * 24 + 12 + k] / x / d; }
      e = 0; for (k = 1; k < 12; k++) if (B[k] > B[e]) e = k;                      // la nota més forta dels greus
      m = m2 = -99; for (k = 0; k < 24; k++) if (k !== a) { m = Math.max(m, A[k]); if (k % 12 === e) m2 = Math.max(m2, A[k]); }
      x = B[e] || 1;
      tr = [Math.log((p + 0.02) / (1.02 - p)), talla(A[a] - m), talla(A[a] - m2), B[a % 12] / x, B[(a + (a < 12 ? 4 : 3)) % 12] / x, B[(a + 7) % 12] / x,
        a % 12 === centre[b0] % 12 ? 1 : 0, Math.min(d, 8) / 4, (b0 + fase) % n ? 1 : 0, e === a % 12 ? 1 : 0];
      s = PES_DUBTE[10]; for (k = 0; k < 10; k++) s += PES_DUBTE[k] * tr[k];
      fes(b0, i, tr, 1 / (1 + Math.exp(-s))); b0 = i;
    }
  }

  // Probabilitat que el centre sigui cada un dels 24. Logit condicional ajustat amb cançons que la xarxa no havia vist
  // (tools/entrenament/centre.js). La del Viterbi sola enganya: quan deia 0,99, l'encertava 9 vegades de cada 10; quan deia 0,95, 7.
  // Trets de cada candidat: 4 del Viterbi, 2 de mode i quina part del temps sona cada grau (9 si és major i 9 si és menor:
  // I ii iii IV V vi ♭VII iv altres, i III iv IV v V VI VII altres).
  var PES_CENTRE = [0.0081, 0.1198, 0.2473, 0.6932, -0.3027, 0.1299, 3.1649, 2.8612, 3.7826, 0.7288, 0.5036, 1.0185, -1.4188, 2.7406, 0.1255, 6.3256, 0.3703, 1.301, 0.1516, -1.3156, -0.3713, -0.4608, -1.9484, -0.4207];
  var LLINDAR_CENTRE = 0.65;
  var GRAUS_MAJOR = { 0: 0, 14: 1, 16: 2, 5: 3, 7: 4, 21: 5, 10: 6, 17: 7 }, GRAUS_MENOR = { 12: 0, 3: 1, 17: 2, 5: 3, 19: 4, 7: 5, 8: 6, 10: 7 };
  function dubtaCentre(perCentre, P, centre, acord, T, n, fase, rival, tria) {
    var d = new Float64Array(24), h = new Float64Array(24), p = new Float64Array(24), tr = [], t, k, a, j, x, m = -1e18, z = 0, e = 0, rT = Math.sqrt(T), altres = [], s = 0;
    for (t = 0; t < T; t++) { d[acord[t]] += 1 / T; h[centre[t]] += 1 / T; }
    for (k = 0; k < 24; k++) { if (perCentre[k] > m) m = perCentre[k]; if (h[k] > h[e]) e = k; }
    for (k = 0; k < 24; k++) {
      var menor = k >= 12, v = [perCentre[k] - m, (perCentre[k] - m) / rT, Math.log(P[k] + 0.003), h[k], menor ? 1 : 0, menor ? rT / 10 : 0]; for (j = 0; j < 18; j++) v.push(0);
      for (a = 0; a < 24; a++) { j = (menor ? GRAUS_MENOR : GRAUS_MAJOR)[(a % 12 - k % 12 + 12) % 12 + (a < 12 ? 0 : 12)]; v[(menor ? 15 : 6) + (j === undefined ? 8 : j)] += d[a]; }
      x = 0; for (j = 0; j < v.length; j++) x += v[j] * (PES_CENTRE[j] || 0); p[k] = x; tr.push(v);
    }
    m = Math.max.apply(null, p); for (k = 0; k < 24; k++) z += p[k] = Math.exp(p[k] - m); for (k = 0; k < 24; k++) p[k] /= z;
    // Dues maneres de dubtar: la probabilitat és baixa, o bé el centre és major i les frases comencen pel vi o pel V (comencaPer).
    // La segona és el bucle La m–Fa–Do–Sol (Do major o La menor?) i el Sol–Fa–Do (Do major o Sol major?): el corpus, que és
    // del 1958 al 1991, en té pocs, i la probabilitat sola no els veu. Quan hi són, el motor només encerta cap a la meitat.
    a = comencaPer(e, acord, T, n, fase); if (a < 0 && rival >= 0) a = comencaPer(e, acord, T, n, rival); if (a >= 0) altres.push(a);
    // El centre del camí, el canvia el més probable, si no surt enlloc més de la cançó: si hi surt, és una modulació i es deixa com està
    var canvia = null; j = p.indexOf(Math.max.apply(null, p)); if (tria && j !== e && !h[j]) { canvia = [e, j]; altres = a >= 0 ? [e] : []; e = j; }
    if (p[e] < LLINDAR_CENTRE) { s = -1; for (k = 0; k < 24; k++) if (k !== e && (s < 0 || p[k] > p[s])) s = k; if (altres.indexOf(s) < 0) altres.push(s); }
    return { p: p, altres: altres, trets: tr, canvia: canvia };
  }
  // Per quin acord comencen els grups de 4 compassos (des del primer compàs sencer) d'un centre major e, si això fa dubtar; si no, −1.
  //   el vi, si comença la meitat o més dels grups i cap no comença pel I
  //   el V, si comença la meitat o més dels grups i gairebé mai no va al I (el V que hi resol és un V de debò)
  function comencaPer(e, acord, T, n, fase) {
    var C = new Int16Array(24), g = 0, vi = (e + 9) % 12 + 12, V = (e + 7) % 12, t, surt = 0, resol = 0; if (e >= 12) return -1;
    for (t = (n - fase) % n; t < T; t += 4 * n) { C[acord[t]]++; g++; }
    for (t = 1; t < T; t++) if (acord[t - 1] === V && acord[t] !== V) { surt++; if (acord[t] === e) resol++; }
    if (g < 2) return -1;
    return 2 * C[vi] >= g && !C[e] ? vi : 2 * C[V] >= g && 4 * resol <= surt ? V : -1;
  }

  // Nota del baix d'un acord que sona de b0 a b1: 0 (la fonamental), 3 o 5. El llindar és baix a posta: troba 6 inversions de cada 10
  // i n'encerta 3 de cada 4 de les que proposa; qui revisa la proposta treu abans la que sobra que no pas troba la que falta
  var LLINDAR_BAIX = 0.3;
  function proposaBaix(X, b0, b1, acord, W) {
    var M = new Float32Array(24), F = new Float32Array(24), t, k, r = acord % 12, menor = acord >= 12, q = [0, 0, 0], c, m;
    for (t = b0; t < b1; t++) for (k = 0; k < 12; k++) { M[k] += X[t * 24 + (k + r) % 12] / (b1 - b0); M[12 + k] += X[t * 24 + 12 + (k + r) % 12] / (b1 - b0); }
    normalitza(M, 0, F, 0); normalitza(M, 12, F, 12);
    for (c = 0; c < 3; c++) { for (k = 0; k < 24; k++) q[c] += (W[c][k] + (menor ? W[c][24 + k] : 0)) * F[k]; q[c] += W[c][48] + (menor ? W[c][49] : 0); }
    m = Math.max(q[0], q[1], q[2]); var z = Math.exp(q[0] - m) + Math.exp(q[1] - m) + Math.exp(q[2] - m);
    return Math.exp(Math.max(q[1], q[2]) - m) / z < LLINDAR_BAIX ? 0 : q[1] > q[2] ? 3 : 5;
  }

  // Quins acords majors són suspesos. d: { L, acord, X (croma, fent la mitjana de les vegades que surt cada part), lloc (de cada pulsació, el que ocupa al
  // compàs) } · greus: 0–1, si són de fiar
  // Es mira a cada tros (el mateix acord dins d'un compàs) si la xarxa hi troba el suspès prou probable. Un compàs només es parteix per la meitat
  // quan les dues són ben diferents (La sus4 – La). Torna, de cada pulsació, '', 'sus4' o '11': Fa/Sol i Re m7/Sol són Sol11, i es coneixen perquè hi
  // sona la sèptima, de mitjana a tota la cançó. A Billboard, el 57 % dels que diu hi estan anotats, i en troba el 29 %
  var LLINDAR_SUSPES = -1, MEITATS_SUSPES = 3.5, SETIMA_SUSPES = 0.28;
  function suspesos(d, greus, taules) {
    var T = d.L, ac = d.acord, S = new Float64Array(T * 12), Z = new Float64Array(T * 12), F = new Float32Array(12), N = {}, R = [], b0 = 0, i;
    provaAcords(d.X, T, taules.xarxa, false, S); S = barreja(S, greus, function () { provaAcords(d.X, T, taules.xarxa, true, Z); return Z; });
    function prova(a, b) { for (var s = 0, t = a; t < b; t++) s += S[t * 12 + ac[a]]; return s / (b - a); }
    for (i = 1; i <= T; i++) {
      if (i < T && ac[i] === ac[b0] && d.lloc[i]) continue;
      var a = ac[b0], m = b0 + 2, major = a >= 0 && a < 12, n = N[a] = N[a] || { n: 0, s: 0 };
      (major && i - b0 === 4 && Math.abs(prova(b0, m) - prova(m, i)) > MEITATS_SUSPES ? [[b0, m], [m, i]] : [[b0, i]]).forEach(function (v) {
        var sus = major && prova(v[0], v[1]) > LLINDAR_SUSPES; for (var t = v[0]; t < v[1]; t++) { R.push(sus ? 'sus4' : ''); if (sus) { normalitza(d.X, t * 24, F, 0); n.n++; n.s += F[(a + 10) % 12]; } }
      });
      b0 = i;
    }
    return R.map(function (m, t) { var n = N[ac[t]]; return m && n.s / n.n > SETIMA_SUSPES ? '11' : m; });
  }

  // On no hi ha cap acord: trossos de només percussió. d: { L, X, P (de provaAcords), lloc }. Torna, de cada pulsació, si és d'un d'aquests trossos.
  // Trets de cada compàs: com de fortes són les notes dels aguts i dels greus (dB respecte de la cançó), com de repartida queda la probabilitat dels acords
  // (entropia) i com s'assemblen les pulsacions seguides. Una regressió logística diu com de probable és, i un tros només s'obre o es tanca si val la pena.
  // Es diu poques vegades i segur: a Billboard, 3 de cada 4 segons que diu no porten acord, i troba 4 de cada 10 trossos de vuit compassos o més. El rap,
  // que deixa la xarxa igual d'indecisa, hi cauria si no es demanés que els aguts baixin (AGUTS_BUIT). Ajust: tools/entrenament/buits.js
  var PES_BUIT = [-0.082, -0.378, 2.97, 4.468, -12.47], CANVI_BUIT = 4, AGUTS_BUIT = -5;
  function tretsBuits(d) {
    var L = d.L, F = new Float32Array(L * 24), M = [new Float64Array(L), new Float64Array(L)], R = [], t, k, z, b0 = 0;
    for (t = 0; t < L; t++) for (z = 0; z < 2; z++) { normalitza(d.X, t * 24 + 12 * z, F, t * 24 + 12 * z); for (k = 0; k < 12; k++) M[z][t] = Math.max(M[z][t], d.X[t * 24 + 12 * z + k]); }
    var ref = M.map(function (m) { return Array.from(m).sort(function (a, b) { return a - b; })[Math.floor(0.8 * (L - 1))] + 1e-9; });
    function nivell(z, a, b) { for (var s = 0, t = a; t < b; t++) s += M[z][t]; return Math.max(z ? -12 : -20, 20 * Math.log(s / (b - a) / ref[z] + 1e-9) / Math.LN10); }
    for (t = 1; t <= L; t++) {
      if (t < L && d.lloc[t]) continue;
      var h = 0, s = 0, n = t - b0, u; for (k = 0; k < 24; k++) { z = 0; for (u = b0; u < t; u++) z += Math.exp(d.P[u * 24 + k]) / n; h -= z * Math.log(z + 1e-9); }
      for (u = b0 * 24; u < (t - 1) * 24; u++) s += F[u] * F[u + 24] / 2;
      R.push({ b0: b0, b1: t, x: [nivell(0, b0, t), nivell(1, b0, t), h, n > 1 ? s / (n - 1) : 1] }); b0 = t;
    }
    return R;
  }
  function buits(d, W) {
    var T = tretsBuits(d), w = W || PES_BUIT, a = 0, b = -CANVI_BUIT, D = [], R = new Array(d.L).fill(false), i, j, k, s, x, y;
    T.forEach(function (t) {           // Viterbi de dos estats: amb acord (a) i sense (b)
      x = Math.max(a, b - CANVI_BUIT); y = Math.max(b, a - CANVI_BUIT); D.push([b - CANVI_BUIT > a, b >= a - CANVI_BUIT]); a = x; b = y + w[4]; for (k = 0; k < 4; k++) b += w[k] * t.x[k];
    });
    for (s = b - CANVI_BUIT > a, i = T.length - 1; i >= 0; i--) { T[i].buit = s; s = D[i][s ? 1 : 0]; }
    for (i = 0; i < T.length; i = j) {
      for (j = i + 1; j < T.length && T[j].buit === T[i].buit; j++);
      for (s = 0, k = i; k < j; k++) s += T[k].x[0] / (j - i);
      if (T[i].buit && s < AGUTS_BUIT) for (k = T[i].b0; k < T[j - 1].b1; k++) R[k] = true;
    }
    return R;
  }

  var API = { suspesos: suspesos, tretsBuits: tretsBuits, buits: buits, provaSeguida: provaSeguida, encaix: encaix, dubta: dubta, comencaPer: comencaPer, LLINDAR_CENTRE: LLINDAR_CENTRE, fiabilitatGreus: fiabilitatGreus, barreja: barreja, provaTot: provaTot, proposaBaix: proposaBaix, descodifica: descodifica, provaAcords: provaAcords, normalitza: normalitza, PER_DEFECTE: PER_DEFECTE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else (arrel.HARMONIA = arrel.HARMONIA || {}).descodifica = API;
})(typeof self !== 'undefined' ? self : this);
