// ════════════════════════════════════════════════════════
// js/motor/graus.js — Teoria: noms de notes i d'acords, graus, lectura del que escriu l'usuari
//
// Codis de tot el projecte
//   acord:  0–11 major, 12–23 menor, 24–35 disminuït (fonamental = codi % 12, Do = 0); −1 = cap acord
//   centre: 0–11 major, 12–23 menor
// El motor només en detecta de majors i de menors; les sèptimes i els suspesos van a part, al matís (setimes.js i descodifica.js). Els disminuïts només hi entren si els escriu l'usuari.
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';

  var LLETRES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], PC = [0, 2, 4, 5, 7, 9, 11], ANGLES = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  var ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  // Lletra i alteració de cada tònica: [lletra, alteració]
  var TONIQUES = [
    [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]],   // majors
    [[0, 0], [0, 1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0]]      // menors
  ];
  // Número de grau i alteració segons la distància en semitons a la tònica. En menor, III, VI i VII són
  // els de l'escala natural i no porten bemoll: i – VI – III – VII.
  var GRAU = [
    [[1, 0], [2, -1], [2, 0], [3, -1], [3, 0], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0], [7, -1], [7, 0]],
    [[1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, 0], [6, 1], [7, 0], [7, 1]]
  ];

  function alt(n) { return n === 0 ? '' : n > 0 ? '♯'.repeat(n) : '♭'.repeat(-n); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function tonica(centre) { return TONIQUES[centre < 12 ? 0 : 1][centre % 12]; }
  function nomCentre(centre) { var t = tonica(centre); return LLETRES[t[0]] + alt(t[1]) + (centre < 12 ? ' major' : ' menor'); }
  function grau(acord, centre) { return GRAU[centre < 12 ? 0 : 1][mod(acord - centre, 12)]; }

  // Lletra i alteració de la fonamental, escrita com toca dins del centre: el IV de La♭ major és Re♭, no Do♯
  function lletra(acord, centre) {
    var g = grau(acord, centre), t = tonica(centre), l = (t[0] + g[0] - 1) % 7, a = mod(acord % 12 - PC[l] + 6, 12) - 6;
    return Math.abs(a) > 1 ? TONIQUES[0][acord % 12] : [l, a];                         // evita dobles alteracions
  }
  // Nom de l'acord. matis: «7», «maj7», «sus4»… · baix: 0 (la fonamental), 3, 5 o 7 → Do/Mi, Do/Sol, Do7/Si♭
  function nomAcord(acord, centre, matis, baix) {
    if (acord < 0) return '—';
    var x = lletra(acord, centre), nom = LLETRES[x[0]] + alt(x[1]) + (acord < 12 ? '' : acord < 24 ? ' m' : '°') + (/^[a-z]/i.test(matis || '') ? ' ' : '') + (matis || '');   // La m7, Do sus4
    if (!baix) return nom;
    var l = (x[0] + baix - 1) % 7; return nom + '/' + LLETRES[l] + alt(mod(acord % 12 + interval(acord, baix, matis) - PC[l] + 6, 12) - 6);
  }
  function interval(acord, baix, matis) { return baix === 3 ? (acord < 12 ? 4 : 3) : baix === 5 ? (acord < 24 ? 7 : 6) : baix === 7 ? (/maj/.test(matis || '') ? 11 : 10) : 0; }

  // Grau en xifres romanes. seguent: l'acord que ve després (per escriure V/V, V/vi… quan resol on toca)
  function nomGrau(acord, centre, seguent) {
    if (acord < 0) return '—';
    if (acord < 12 && seguent !== undefined && seguent >= 0 && seguent % 12 === mod(acord + 5, 12)) {
      var d = mod(acord - centre, 12), diat = centre < 12 ? [0, 5, 7] : [3, 8, 10, 7];
      if (diat.indexOf(d) < 0) return 'V/' + nomGrau(seguent, centre);
    }
    var g = grau(acord, centre), r = ROMANS[g[0] - 1];
    return alt(g[1]) + (acord < 12 ? r : r.toLowerCase()) + (acord >= 24 ? '°' : '');
  }
  // Número de grau (1–7) que dona el color. Un V/x és un cinquè: porta el color del V
  function numero(acord, centre, seguent) {
    if (acord < 0) return 0;
    return nomGrau(acord, centre, seguent).indexOf('V/') === 0 ? 5 : grau(acord, centre)[0];
  }

  // Acords que es proposen a la paleta, del més habitual al menys
  function paleta(centre) {
    var r = centre % 12, f = centre < 12
      ? [[0, 0], [2, 1], [4, 1], [5, 0], [7, 0], [9, 1], [2, 0], [4, 0], [9, 0], [5, 1], [10, 0], [8, 0], [3, 0], [7, 1]]
      : [[0, 1], [3, 0], [5, 1], [7, 1], [7, 0], [8, 0], [10, 0], [2, 2], [5, 0], [0, 0], [1, 0], [2, 0]];
    return f.map(function (x) { return (r + x[0]) % 12 + 12 * x[1]; });
  }

  // ── Lectura ──────────────────────────────────────────────
  function llegeixAlt(s) { var n = 0; for (var i = 0; i < s.length; i++) n += s[i] === '♯' || s[i] === '#' ? 1 : -1; return n; }

  // Un acord escrit com a grau (I, vi, bVII, V7, V7/vi, vii°, I/3) o amb el nom (Do, La m, Fa#m7, Am, C#, Do/Mi).
  // Torna { a: codi, matis: «7», baix: 0 | 3 | 5 | 7 }, o null si no s'entén
  function llegeixComplet(text, centre) {
    var s = String(text).trim().replace(/\s+/g, '').replace(/º/g, '°').replace(/^([b♭#♯]*[ivIV]+)o$/, '$1°'), m, baix = 0, a;
    if (!s) return null;
    if (/^(—|-|N|NC|N\.C\.)$/i.test(s)) return { a: -1, matis: '', baix: 0 };
    m = /^(.+)\/([357])$/.exec(s); if (m) { s = m[1]; baix = +m[2]; }
    m = /^([b♭#♯]*)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(°|dim)?([0-9a-zA-Z♭♯#+]*)?(?:\/(.+))?$/.exec(s);
    if (m) {
      var n = ROMANS.indexOf(m[2].toUpperCase()), menor = m[2] === m[2].toLowerCase(), base, taula = GRAU[centre < 12 ? 0 : 1], matis = m[4] || '';
      if (m[5]) {                                                      // V/x: cinquè del grau x
        var x = llegeixComplet(m[5], centre); if (!x || x.a < 0) return null;
        a = llegeixComplet(m[1] + m[2] + (m[3] || ''), x.a % 12 + (x.a < 12 ? 0 : 12)); return a && { a: a.a, matis: matis, baix: baix };
      }
      for (var d = 0; d < 12; d++) if (taula[d][0] === n + 1 && taula[d][1] === 0) base = d;
      base += llegeixAlt(m[1]);
      if (centre >= 12 && m[1] && llegeixAlt(m[1]) < 0 && [2, 5, 6].indexOf(n) >= 0) base += 1;   // «♭VI» en menor vol dir el VI natural
      if (centre >= 12 && n === 6 && m[3]) base = 11 + llegeixAlt(m[1]);                          // vii° en menor és sobre la sensible
      return { a: mod(centre + base, 12) + (m[3] ? 24 : menor ? 12 : 0), matis: matis, baix: baix };
    }
    m = /^(Sol|Do|Re|Mi|Fa|La|Si|[A-G])([#♯b♭]*)(m(?!aj)|min|-|°|dim)?([0-9a-zA-Z♭♯#+]*)?(?:\/(Sol|Do|Re|Mi|Fa|La|Si|[A-G])([#♯b♭]*))?$/i.exec(s);
    if (!m) return null;
    a = mod(PC[numLletra(m[1])] + llegeixAlt(m[2] || ''), 12) + (!m[3] ? 0 : m[3] === '°' || m[3] === 'dim' ? 24 : 12);
    if (m[5]) {
      var i = mod(PC[numLletra(m[5])] + llegeixAlt(m[6] || '') - a, 12); baix = i === 3 || i === 4 ? 3 : i === 6 || i === 7 ? 5 : i === 10 || i === 11 ? 7 : 0;
      // la dominant del soul: Si♭/Do i Sol m7/Do són maneres d'escriure Do11
      if (a < 12 && i === 2 || a >= 12 && a < 24 && i === 5) return { a: mod(a + i, 12), matis: '11', baix: 0 };
      if (!baix && i) return null;
    }
    return { a: a, matis: m[4] || '', baix: baix };
  }
  function numLletra(t) { return t.length === 1 ? ANGLES[t.toUpperCase()] : LLETRES.map(function (z) { return z.toLowerCase(); }).indexOf(t.toLowerCase()); }
  function llegeixAcord(text, centre) { var r = llegeixComplet(text, centre); return r && r.a; }
  // Grau amb el matís al seu lloc i el baix al final: V7, V7/vi, I/3
  function ambMatis(nom, matis, baix) { var i = nom.indexOf('/'); return (i < 0 ? nom + (matis || '') : nom.slice(0, i) + (matis || '') + nom.slice(i)) + (baix ? '/' + baix : ''); }

  // Una progressió: «I V vi IV» (un compàs per acord) o «I | V | vi | IV V» (la barra separa compassos).
  // «%» repeteix el compàs anterior. Torna { compassos: [[{ a, matis, baix }…]…] } o { error: text que no s'entén }
  function llegeixProgressio(text, centre) {
    var s = String(text).replace(/[–—,;\n]+/g, ' ').replace(/\b(Do|Re|Mi|Fa|Sol|La|Si)([#♯b♭]*)\s+m\b/gi, '$1$2m'), barres = s.indexOf('|') >= 0,
      trossos = barres ? s.split('|').map(function (x) { return x.trim(); }) : s.trim().split(/\s+/), C = [], i;
    if (barres) { if (!trossos[0]) trossos.shift(); if (trossos.length && !trossos[trossos.length - 1]) trossos.pop(); }
    for (i = 0; i < trossos.length; i++) {
      if (!trossos[i]) continue;
      if (trossos[i] === '%') { if (!C.length) return { error: '%' }; C.push(C[C.length - 1].slice()); continue; }
      var A = [], w = trossos[i].split(/\s+/);
      for (var j = 0; j < w.length; j++) { var a = llegeixComplet(w[j], centre); if (a === null) return { error: w[j] }; A.push(a); }
      C.push(A);
    }
    return { compassos: C };
  }
  // «Do major», «La m», «F# minor», «Bb»
  function llegeixCentre(text) {
    var a = llegeixAcord(String(text).replace(/\s*(major|maj|M)\s*$/, '').replace(/\s*(menor|minor|min)\s*$/i, 'm'), 0);
    return a === null || a < 0 || a > 23 ? null : a;
  }

  var API = { nomCentre: nomCentre, nomAcord: nomAcord, nomGrau: nomGrau, numero: numero, grau: grau, paleta: paleta, llegeixAcord: llegeixAcord, llegeixComplet: llegeixComplet, ambMatis: ambMatis, interval: interval, llegeixProgressio: llegeixProgressio, llegeixCentre: llegeixCentre };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else (arrel.HARMONIA = arrel.HARMONIA || {}).graus = API;
})(typeof self !== 'undefined' ? self : this);
