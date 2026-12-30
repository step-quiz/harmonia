// ════════════════════════════════════════════════════════
// js/motor/setimes.js — Les sèptimes: quins acords majors són 7 o maj7, i quins de menors són 7. Només se'n diu una quan és prou segura
//
// La xarxa dels acords només sap si són majors o menors. Aquí es mira si, a més, hi sona la sèptima. En un sol compàs no se sap prou bé, perquè la
// nota també pot ser de la melodia. Per això es mira tota la cançó:
//   · quant sona la nota cada vegada que surt aquell acord, i si hi és sempre o només a estones
//   · quant sona aquella mateixa nota als acords que la tenen i als que no la tenen: així tant és que l'altaveu en faci una de més forta que una altra
//   · el grau de l'acord i els acords del costat: un cinquè que resol porta sèptima més sovint
// Tot plegat ho valoren uns arbres de decisió (taules-setimes.js, que surt de tools/entrenament/setimes.py).
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports, TS = null;
  function taules() { return TS || (TS = node ? require('./taules-setimes.js') : arrel.HARMONIA.taulesSetimes); }

  // Les notes que es miren, en semitons des de la fonamental: les dues sèptimes i, per comparar, la novena, la sexta i la quarta. Als greus (+12), només les sèptimes
  var NOTES = [10, 11, 2, 9, 5, 22, 23], NO = 9;      // NO: no se sap, perquè cap altre acord no té aquella nota

  function mod(a, n) { return ((a % n) + n) % n; }
  function es(acord, n) { var i = mod(n - acord, 12); return i === 0 || i === 7 || i === (acord < 12 ? 4 : 3); }          // la nota n és de la tríada?
  function columna(k, r) { return k < 12 ? (k + r) % 12 : 12 + (k + r) % 12; }                                             // on és, al croma, la nota k des de la fonamental r
  function quantil(v, q) { var i = q * (v.length - 1), a = Math.floor(i); return a + 1 < v.length ? v[a] + (i - a) * (v[a + 1] - v[a]) : v[a]; }
  function mitjana(v) { return v.reduce(function (s, x) { return s + x; }, 0) / v.length; }

  // d: { L, acord, centre, X (croma), lloc (de cada pulsació, el lloc que ocupa al compàs) }
  // Torna, de cada tros (el mateix acord dins d'un compàs), { b0, b1, a (l'acord), x (els trets) }
  function trets(d) {
    var L = d.L, ac = d.acord, N = new Float64Array(L * 24), C = {}, tot = new Float64Array(96), tirades = [], T = [], t, k, h, i, j, s, v;
    for (t = 0; t < L; t++) for (h = 0; h < 24; h += 12) {      // arrel i norma 1 per meitats
      for (s = 0, k = h; k < h + 12; k++) { v = Math.max(0, d.X[t * 24 + k]); N[t * 24 + k] = Math.sqrt(v); s += v; }
      for (s = Math.sqrt(s) + 1e-3, k = h; k < h + 12; k++) N[t * 24 + k] /= s;
    }
    // de cada nota, quant sona quan és de l'acord (0–23) i quan no ho és (24–47), i quantes pulsacions són (48–95)
    for (t = 0; t < L; t++) if (ac[t] >= 0) { (C[ac[t]] = C[ac[t]] || []).push(t); for (k = 0; k < 24; k++) { h = es(ac[t], k) ? k : 24 + k; tot[h] += N[t * 24 + k]; tot[48 + h]++; } }
    Object.keys(C).forEach(function (a) {
      var B = C[a], n = B.length, c = C[a] = { n: n, k: NOTES.map(function (m) { return columna(m, a % 12); }), so: [], q: [] }, sona = function (k) { return B.map(function (t) { return N[t * 24 + k]; }); };
      for (k = 0; k < 12; k++) c.so.push(mitjana(sona((k + +a) % 12)));
      c.m = c.k.map(function (k) { return mitjana(sona(k)); });
      c.dins = c.k.map(function (k) { return tot[48 + k] >= 4 ? tot[k] / tot[48 + k] : -1; });
      c.fora = c.k.map(function (k, i) { var u = tot[72 + k] - n; return u >= 4 ? (tot[24 + k] - n * c.m[i]) / u : -1; });      // sense comptar-hi aquest acord
      [0.2, 0.5, 0.8].forEach(function (p) { [0, 1].forEach(function (i) { c.q.push(quantil(sona(c.k[i]).sort(function (x, y) { return x - y; }), p)); }); });
    });
    function compara(v, w) { return v.map(function (x, i) { return w[i] < 0 ? NO : Math.log((x + 0.05) / (w[i] + 0.05)); }); }
    for (i = 0; i < L; i = j) { for (j = i + 1; j < L && ac[j] === ac[i]; j++); tirades.push([i, j]); }
    tirades.forEach(function (u, z) {
      var a = ac[u[0]], c = C[a]; if (a < 0) return;
      function vei(z) { var b = tirades[z] ? ac[tirades[z][0]] : -1; return b < 0 ? [-1, -1] : [mod(b - a, 12), b < 12 ? 0 : 1]; }
      for (i = u[0]; i < u[1]; i = j) {
        for (j = i + 1; j < u[1] && d.lloc[j] !== 0; j++);
        var S = c.k.map(function (k) { var v = []; for (t = i; t < j; t++) v.push(N[t * 24 + k]); return v; }), e = S.map(mitjana), ce = d.centre[i];
        T.push({ b0: i, b1: j, a: a, x: c.so.concat([mod(a - ce, 12), ce < 12 ? 0 : 1], vei(z + 1), vei(z - 1), [j - i, u[1] - u[0], i - u[0], u[1] - j, c.n / L], compara(e, c.dins), compara(e, c.fora), compara(c.m, c.dins), compara(c.m, c.fora),
          c.q, [Math.min.apply(null, S[0]), Math.min.apply(null, S[1]), Math.max.apply(null, S[0]), Math.max.apply(null, S[1])]) });
      }
    });
    return T;
  }

  // Com de segura és una sèptima: el logaritme de la raó de probabilitats, menys el que es demana per dir-la. Se'n diu una si és més gran que 0
  function arbre(t, x) { while (typeof t !== 'number') t = x[t[0]] <= t[1] ? t[2] : t[3]; return t; }
  function segura(W, x) { return W.arbres.reduce(function (s, t) { return s + arbre(t, x); }, W.base - W.llindar); }

  // Perquè no ballin d'un compàs a l'altre: el que pesa, en cada tros, la mitjana del mateix acord a tota la cançó, i el que es perdona a un tros quan
  // el del costat porta el mateix acord i ja en té. S'encerta igual, i les tirades d'un acord que canvien pel camí passen del 8 al 2 %
  var CANCO = 0.3, VEI = 1;

  // d, com a «trets»; parts: els trossos de la cançó ({ b0, b1, ini, l, to }, de parts.js), si en té. Torna el matís de cada pulsació: '', '7' o 'maj7'
  function ini(t) { return t.ini === undefined ? t.b0 : t.ini; }
  function troba(d, parts) {
    var W = taules(), ac = d.acord, T = trets(d), S = [], Y, R = [], C = {}, b, i;
    for (b = 0; b < d.L; b++) { S.push([-99, -99]); R.push(''); }
    T.forEach(function (t) { var s = t.a < 12 ? [segura(W.major7, t.x), segura(W.maj7, t.x)] : [segura(W.menor7, t.x), -99]; for (b = t.b0; b < t.b1; b++) S[b] = s; });
    // les vegades que surt una part porten els mateixos matisos: es fa la mitjana de les que hi porten el mateix acord
    Y = S.slice();
    (parts || []).forEach(function (p) {
      var I = parts.filter(function (q) { return q.l === p.l; }); if (I.length < 2) return;
      for (b = p.b0; b < p.b1; b++) {
        var J = []; I.forEach(function (q) { var c = ini(q) + b - ini(p); if (c >= q.b0 && c < q.b1 && ac[c] < 12 === ac[b] < 12 && mod(ac[c] - ac[b] + p.to - q.to, 12) === 0) J.push(S[c]); });
        if (J.length > 1) Y[b] = [0, 1].map(function (i) { return mitjana(J.map(function (s) { return s[i]; })); });
      }
    });
    T.forEach(function (t) {
      var c = C[t.a] = C[t.a] || { n: 0, s: [0, 0] }, v = Y.slice(t.b0, t.b1); c.n += v.length;
      t.s = [0, 1].map(function (i) { var m = mitjana(v.map(function (y) { return y[i]; })); c.s[i] += v.length * m; return m; });
    });
    T.forEach(function (t) { var c = C[t.a]; t.s = t.s.map(function (x, i) { return (1 - CANCO) * x + CANCO * c.s[i] / c.n; }); t.m = Math.max(t.s[0], t.s[1]) <= 0 ? 0 : t.s[1] > t.s[0] ? 2 : 1; });
    function hereta(t, u) { if (!t.m && u.m && t.a === u.a && (t.b0 === u.b1 || t.b1 === u.b0) && t.s[u.m - 1] > -VEI) t.m = u.m; }
    for (i = 1; i < T.length; i++) hereta(T[i], T[i - 1]);
    for (i = T.length - 2; i >= 0; i--) hereta(T[i], T[i + 1]);
    T.forEach(function (t) { for (b = t.b0; b < t.b1; b++) R[b] = ['', '7', 'maj7'][t.m]; });
    return R;
  }

  var API = { trets: trets, troba: troba, posaTaules: function (t) { TS = t; } };
  if (node) module.exports = API; else (arrel.HARMONIA = arrel.HARMONIA || {}).setimes = API;
})(typeof self !== 'undefined' ? self : this);
