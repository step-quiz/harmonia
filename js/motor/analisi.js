// ════════════════════════════════════════════════════════
// js/motor/analisi.js — L'anàlisi sencera, sense res del navegador (també s'executa amb Node)
//
//   prepara(mostres, freqüència)      → tot el que surt de l'àudio: croma i pulsació
//   analitza(preparat, opcions)       → el resultat que es pinta i es desa
//   puntua(resultat, real)            → encert d'un resultat contra la resposta de l'usuari
//   empaqueta / desempaqueta          → croma per pulsació en text curt, per al JSON
//   detalla / desdetalla              → tot el que torna «prepara», en uns 250 caràcters per segon: permet repetir l'anàlisi sense l'àudio
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? { senyal: require('./senyal.js'), ritme: require('./ritme.js'), descodifica: require('./descodifica.js'), parts: require('./parts.js'), setimes: require('./setimes.js'), taules: require('./taules.js') } : arrel.HARMONIA;

  // Canvia-la cada vegada que canviï el resultat: el mode learn compara versions
  var VERSIO = '2026-12-29.13';
  var DURADA_MAX = 480, DURADA_MIN = 8;

  function prepara(mostres, freq, avisa) {
    var x = H.senyal.remostreja(mostres.length > DURADA_MAX * freq ? mostres.subarray(0, DURADA_MAX * freq) : mostres, freq, H.senyal.FS), i, s = 0;
    for (i = 0; i < x.length; i++) s += x[i] * x[i];
    if (avisa) avisa(0.25);
    var cr = H.senyal.cromagrama(x); if (avisa) avisa(0.65);
    var at = H.ritme.prepara(x, H.senyal.FS, H.senyal); if (avisa) avisa(0.75);
    return { croma: cr, atacs: at, volum: Math.sqrt(s / Math.max(1, x.length)), durada: x.length / H.senyal.FS };
  }

  function cromaPerPulsacio(p, t) { var L = t.length - 1, X = new Float32Array(L * 24), i; for (i = 0; i < L; i++) H.senyal.mitjana(p.croma, t[i], t[i + 1], X, i * 24); return X; }

  // El tros amb música, en segons. Quan només hi ha el soroll de l'habitació, el croma queda 8 dB o més per sota del de la cançó; dins de la
  // música, en les cinc cançons senceres que es van mirar, no en baixava de 7. Un silenci de menys de cinc segons encara és cançó, i un de menys de mig minut
  // també, si a totes dues bandes hi ha prou música: pot ser un tros de bateria tot sol (vegeu «buits», a descodifica.js)
  function musica(cr) {
    var n = cr.n, w = Math.max(1, Math.round(0.5 / cr.dt)), S = new Float64Array(n + 1), v = [], T = [], i, k, m, a, b, t, forat = 5 / cr.dt, mig = 30 / cr.dt, ini = -1, fi = 0;
    for (i = 0; i < n; i++) { m = 0; for (k = i * 12; k < i * 12 + 12; k++) m = Math.max(m, cr.A[k], cr.G[k]); S[i + 1] = S[i] + m; }
    for (i = 0; i < n; i++) { a = Math.max(0, i - w); b = Math.min(n, i + w + 1); v.push((S[b] - S[a]) / (b - a)); }
    t = 0.42 * v.slice().sort(function (x, y) { return x - y; })[Math.floor(0.9 * n)];
    for (i = 0; i <= n; i++) {
      if (i < n && v[i] >= t) { if (ini < 0) ini = i; fi = i + 1; }
      else if (ini >= 0 && (i === n || i - fi >= forat)) { if ((fi - ini) * cr.dt >= DURADA_MIN) T.push([ini, fi]); ini = -1; }
    }
    if (!T.length) return [0, n * cr.dt];
    for (k = 0, i = 1; i < T.length; i++) if (T[i][1] - T[i][0] > T[k][1] - T[k][0]) k = i;      // el tros més llarg, i els del costat
    for (a = T[k][0], i = k - 1; i >= 0 && a - T[i][1] < mig; i--) a = T[i][0];
    for (b = T[k][1], i = k + 1; i < T.length && T[i][0] - b < mig; i++) b = T[i][1];
    return [a * cr.dt, b * cr.dt];
  }
  // Les pulsacions que hi cauen. tret: quantes se n'han llençat al davant
  function talla(p, t) {
    var m = p.musica || (p.musica = musica(p.croma)), b = t.length - 1, d = (t[b] - t[0]) / b / 2, a = 0;
    while (a < b && t[a] < m[0] - d) a++; while (b > a && t[b] > m[1] + d) b--;
    return b - a < 8 ? { t: t, tret: 0 } : { t: t.slice(a, b + 1), tret: a };
  }

  // Graelles de pulsacions possibles a un tempo. Si és lent, el seguidor pot relliscar cap a contratemps: se segueix la subdivisió
  // i s'agafa una pulsació de cada dues; quina de les dues meitats és la bona ho diuen després els atacs i l'harmonia, o l'usuari.
  function graelles(p, ppm, marques) {
    var t = H.ritme.pulsacions(p.atacs, ppm >= 95 ? ppm : 2 * ppm, marques);
    return (ppm >= 95 ? [t] : [0, 1].map(function (m) { return t.filter(function (v, i) { return i % 2 === m; }); })).map(function (x, m) { var g = talla(p, x); g.meitat = m; return g; });
  }
  // La graella bona, amb el croma i l'encaix amb l'harmonia. Els atacs hi pesen molt: a contratemps són més fluixos (encerta el 94 %; l'harmonia sola, el 67 %)
  function triaGraella(p, G, compassos) {
    G.forEach(function (g) {
      var L = g.t.length - 1; g.encaix = g.punts = -1e9; if (L < 6) return; g.X = cromaPerPulsacio(p, g.t);
      (compassos || [4, 3]).forEach(function (n) { g.encaix = Math.max(g.encaix, H.descodifica.encaix(H.descodifica.descodifica(g.X, L, H.taules, { compassos: [n], confiança: false }), g.t)); });
      g.punts = g.encaix + 12 * Math.log(H.ritme.forca(p.atacs, g.t) + 1e-6);
    });
    return G.reduce(function (a, b) { return b.punts > a.punts ? b : a; });
  }

  // Quin tempo té? Un patró sincopat pot fer creure que la pulsació és 4/3 o 2/3 de la de debò. Per això l'harmonia vota entre els
  // candidats que els atacs admeten: amb la pulsació bona, els acords canvien al primer temps i cap pulsació no n'agafa dos.
  // Entre un tempo i el doble, l'harmonia no en sap prou: dins de la mateixa família d'octaves decideixen els atacs.
  // Retorna el millor tempo de cada família, de la més bona a la més dolenta.
  function triaTempo(p) {
    var C = p.atacs.candidats, max = 0, F = []; C.forEach(function (c) { max = Math.max(max, c.atacs); });
    C.forEach(function (c, i) {
      var f = null; F.forEach(function (g) { var o = Math.log(c.ppm / g[0].ppm) / Math.LN2; if (Math.abs(o - Math.round(o)) < 0.06) f = g; });
      if (f) f.push(c); else { f = [c]; f.punts = -1e9; F.push(f); }
      if (i && c.atacs < 0.4 * max) return;
      c.g = triaGraella(p, graelles(p, c.ppm));
      f.punts = Math.max(f.punts, c.g.encaix - 0.4525 * Math.pow(Math.log(c.ppm / 112) / Math.LN2 / 0.45, 2) + 8 * Math.log(c.atacs / max));
    });
    F.sort(function (a, b) { return b.punts - a.punts; }); F.forEach(function (f) { f.sort(function (a, b) { return b.valor - a.valor; }); });
    return F.map(function (f) { return f[0]; });
  }

  // On cauen els primers temps marcats a mà: la graella i la fase que els tenen més a prop
  function encaixaTocs(G, uns, n) {
    var bo = null; G.forEach(function (g) { for (var k = 0; k < n; k++) { var s = 0; uns.forEach(function (u) { var d = 0.5; for (var j = (n - k) % n; j < g.t.length; j += n) d = Math.min(d, Math.abs(g.t[j] - u)); s += d; }); if (!bo || s < bo.s) bo = { s: s, g: g, fase: k }; } });
    return bo;
  }

  // opcions (el que ha dit l'usuari): compassos ([4] o [3]) · fase (posició al compàs de la pulsació que cau a t0; sense t0, de la primera de la gravació)
  //   ppm (el tempo) i, si és lent, meitat (0 o 1; vegeu «graelles») · uns (instants del primer temps d'uns quants compassos, marcats amb el dit)
  //   factorTempo: d'abans que hi hagués ppm
  function analitza(p, opcions) {
    var op = opcions || {}, o = {}, i, k, g, G, X, L, t, altres = [], marca = op.uns ? H.ritme.compasMarcat(op.uns) : null, ppm = op.ppm, n = (op.compassos || [4])[0];
    if (op.compassos) o.compassos = op.compassos;
    if (marca) {
      ppm = 60 * n / marca.durada; o.compassos = [n]; var M = []; for (i = 0; i <= marca.fins * n; i++) M.push(marca.origen + i * marca.durada / n);
      var tard = H.ritme.retard(p.atacs, M), avança = function (v) { return v - tard; }, e = encaixaTocs(graelles(p, ppm, M.map(avança)), op.uns.map(avança), n); g = e.g; o.fase = e.fase;
    } else if (!ppm && !op.factorTempo) {
      var C = triaTempo(p); ppm = C[0].ppm; g = C[0].g || triaGraella(p, graelles(p, ppm)); altres = C.slice(1, 3).map(function (c) { return Math.round(c.ppm * 10) / 10; });
    } else {
      if (!ppm) ppm = p.atacs.candidats[0].ppm * op.factorTempo;
      G = graelles(p, ppm); g = op.meitat !== undefined && G[op.meitat] ? G[op.meitat] : G.length > 1 ? triaGraella(p, G, op.compassos) : G[0];
    }
    t = g.t; X = g.X || null; L = t.length - 1;
    if (op.fase !== undefined) { k = op.fase + (op.t0 === undefined ? g.tret : -Math.round((op.t0 - t[0]) * L / (t[L] - t[0]))); o.fase = ((k % n) + n) % n; }
    if (!X) X = cromaPerPulsacio(p, t);
    var r = H.descodifica.descodifica(X, L, H.taules, o), C2 = [], baix = [], acords = [], b0 = 0, XB = X;
    // les parts: què es repeteix. Els acords d'una part són els mateixos cada vegada, i el baix i les sèptimes es busquen en la mitjana de totes
    var P = H.descodifica.provaAcords(X, L, H.taules.xarxa, false), lloc = Array.from(r.acord, function (a, i) { return (i + r.fase) % r.compas; });
    // on només hi ha percussió, cap acord (−1). Es torna a descodificar sense aquell so, perquè no digui res del centre ni dels acords del costat, i es torna
    // a callar després d'igualar les parts, que hi podrien posar els acords d'una altra vegada
    var buit = H.descodifica.buits({ L: L, X: X, P: P, lloc: lloc }), calla = function () { buit.forEach(function (b, i) { if (b) { r.acord[i] = -1; r.seguretat[i] = 1; } }); };
    if (buit.indexOf(true) >= 0) { var X0 = Float32Array.from(X); buit.forEach(function (b, i) { if (b) X0.fill(0, i * 24, i * 24 + 24); }); r = H.descodifica.descodifica(X0, L, H.taules, { compassos: [r.compas], fase: r.fase }); calla(); }
    var q = H.parts.troba({ L: L, acord: r.acord, centre: r.centre, seguretat: r.seguretat, X: X, P: P, compas: r.compas, fase: r.fase });
    if (q) { r.acord = q.acord; r.seguretat = q.seguretat; calla(); XB = H.parts.ajunta(q.trossos, X, r.acord); }
    var D = { L: L, acord: r.acord, centre: r.centre, X: XB, lloc: lloc };
    // si un acord és suspès, el matís és aquest («11» ja vol dir que porta sèptima) i el baix, la fonamental
    var sus = H.descodifica.suspesos(D, r.greus, H.taules), matis = H.setimes.troba(D, q && q.trossos).map(function (m, i) { return sus[i] || m; });
    // baix de cada tros (el mateix acord dins d'un compàs) i, a cada pulsació, els acords que hi podrien anar
    for (i = 1; i <= L; i++) if (i === L || r.acord[i] !== r.acord[b0] || (i + r.fase) % r.compas === 0) { var v = H.descodifica.proposaBaix(XB, b0, i, r.acord[b0], H.taules.baix); while (b0 < i) { baix.push(sus[b0] || r.acord[b0] < 0 ? 0 : v); b0++; } }
    for (i = 0; i < L; i++) { var P4 = []; for (k = 0; k < 24; k++) P4.push([k, r.probabilitats.acords[i * 24 + k]]); P4.sort(function (a, b) { return b[1] - a[1]; }); acords.push(P4.slice(0, 5).map(function (q) { return [q[0], Math.round(q[1] * 100) / 100]; })); }
    r.pCentre.forEach(function (v, k) { C2.push([k, v]); }); C2.sort(function (a, b) { return b[1] - a[1]; });
    return {
      versio: VERSIO, durada: p.durada, volum: p.volum, afinacio: p.croma.afinacio, bpm: Math.round(600 * L / (t[L] - t[0])) / 10,
      temps: t.map(function (v) { return Math.round(v * 1000) / 1000; }), compas: r.compas, fase: r.fase,
      centre: Array.from(r.centre), acord: Array.from(r.acord), seguretat: Array.from(r.seguretat, function (v) { return Math.round(v * 100) / 100; }),
      baix: baix, matis: matis, altres: acords, ppm: Math.round(ppm * 100) / 100, meitat: g.meitat, tempos: altres,
      centres: C2.slice(0, 4).map(function (c) { return [c[0], Math.round(c[1] * 100) / 100]; }), dubteCentre: r.dubteCentre, greus: Math.round(r.greus * 100) / 100, croma: empaqueta(X, L),
      parts: q ? { trossos: q.trossos.map(function (s) { return [s.b0, s.b1, s.l, s.to]; }), noms: q.noms, clares: q.clares } : null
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

  // ── El detall: croma de cada frame, amb el nivell de cada meitat, i corba d'atacs ──
  // Per al JSON del mode learn. Quan el tempo surt malament, el croma per pulsació no serveix per saber per què: cal això.
  // Nivells i atacs, en 64 graons: els nivells, d'1 dB; els atacs, de l'arrel quadrada. No se'n pot refer el so.
  function graons(v, max) { return B64[v <= 0 ? 0 : Math.max(0, Math.min(63, Math.round(63 + 20 * Math.log(v / max) / Math.LN10)))]; }
  function detalla(p) {
    var n = p.croma.n, X = new Float32Array(n * 24), mA = new Float64Array(n), mG = new Float64Array(n), M = 1e-12, i, k, s = '', a = '', m = 1e-9;
    for (i = 0; i < n; i++) { for (k = 0; k < 12; k++) { X[i * 24 + k] = p.croma.A[i * 12 + k]; X[i * 24 + 12 + k] = p.croma.G[i * 12 + k]; mA[i] = Math.max(mA[i], X[i * 24 + k]); mG[i] = Math.max(mG[i], X[i * 24 + 12 + k]); } M = Math.max(M, mA[i], mG[i]); }
    for (i = 0; i < n; i++) s += graons(mA[i], M) + graons(mG[i], M);
    for (i = 0; i < p.atacs.v.length; i++) m = Math.max(m, p.atacs.v[i]);
    for (i = 0; i < p.atacs.v.length; i++) a += B64[Math.round(63 * Math.sqrt(Math.max(0, p.atacs.v[i]) / m))];
    return { dt: p.croma.dt, afinacio: p.croma.afinacio, nivell: p.croma.nivell, max: M, nivells: s, croma: empaqueta(X, n), taxa: p.atacs.taxa, forca: m, atacs: a, durada: p.durada, volum: p.volum, candidats: p.atacs.candidats.map(function (c) { return [c.ppm, c.valor, c.atacs].map(function (v) { return Math.round(v * 1000) / 1000; }); }) };
  }
  function desdetalla(d) {
    var q = desempaqueta(d.croma), n = q.L, A = new Float32Array(n * 12), G = new Float32Array(n * 12), i, k, v = new Float64Array(d.atacs.length);
    function to(c) { var x = B64.indexOf(c); return x ? d.max * Math.pow(10, (x - 63) / 20) : 0; }
    for (i = 0; i < n; i++) { var a = to(d.nivells[2 * i]), g = to(d.nivells[2 * i + 1]); for (k = 0; k < 12; k++) { A[i * 12 + k] = a * q.X[i * 24 + k]; G[i * 12 + k] = g * q.X[i * 24 + 12 + k]; } }
    for (i = 0; i < v.length; i++) { k = B64.indexOf(d.atacs[i]) / 63; v[i] = d.forca * k * k; }
    return { croma: { n: n, A: A, G: G, dt: d.dt, afinacio: d.afinacio, nivell: d.nivell }, atacs: { v: v, taxa: d.taxa, durada: d.durada, candidats: d.candidats.map(function (c) { return { ppm: c[0], valor: c[1], atacs: c[2] }; }) }, volum: d.volum, durada: d.durada };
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

  // Una comanda de la pàgina. La fan servir js/worker.js i, si el navegador no deixa obrir un fil, js/taller.js
  //   'analitza' (mostres, freq, opcions) · 'repeteix' (opcions; el mateix àudio) · 'detall' (el de l'últim àudio)
  var ultim = null;
  function aten(m, avisa) {
    if (m.ordre === 'detall') return ultim && detalla(ultim);
    if (m.ordre === 'analitza') ultim = prepara(m.mostres, m.freq, avisa);
    return analitza(ultim, m.opcions);
  }

  var API = { VERSIO: VERSIO, DURADA_MAX: DURADA_MAX, DURADA_MIN: DURADA_MIN, prepara: prepara, analitza: analitza, puntua: puntua, aten: aten, empaqueta: empaqueta, desempaqueta: desempaqueta, detalla: detalla, desdetalla: desdetalla };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else arrel.HARMONIA.analisi = API;
})(typeof self !== 'undefined' ? self : this);
