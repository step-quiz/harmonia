// ════════════════════════════════════════════════════════
// js/motor/json.js — El JSON del mode learn: escriure'l i tornar-lo a llegir
//
// Peça = { temps: [L+1], acord: [L], centre: [L], compas, fase } (vegeu js/graella.js). En el JSON:
//   temps    { t0, d } — t0 en segons i les durades de cada pulsació en mil·lisegons, separades per espais
//   graus    «I:4 V7/3:2 vi:4 IVadd9:4» — grau, matís, baix (/3, /5, /7) i quantes pulsacions dura; «—» vol dir que no hi ha acord
//   centres  [[pulsació, «La menor»], …] — on comença cada centre
//   revisio  què n'ha fet l'usuari de la proposta: centre i compassos, «confirmat», «canviat» o «acceptat» (l'ha desada sense mirar-s'ho);
//            dubtes, quants n'hi havia; revisats, quants n'ha mirat un per un; tocada, si ha canviat algun acord; parts, si ha canviat les parts;
//            comparades, quantes diferències entre dues vegades d'una part ha comprovat d'oïda
//   parts    les parts de la cançó, per ordre: [lletra (fins al 2026-12-29, i encara a «motor», un nom), primera pulsació, l'última més una, semitons que ha pujat respecte de la primera vegada (si no és 0), pulsació on comença de debò (si no és la primera: js/estructura.js)].
//            El mateix nom vol dir la mateixa part. Null si la gravació és massa curta. Des del 2026-12-28.10
//   motor.graus   el mateix, com ho va dir el motor. Porta sèptimes des del 2026-12-29.11, i sus4 i 11 des del 2026-12-29.12
//   motor.trigat  segons que ha durat l'anàlisi en aquell aparell
//   motor.primer  el compàs i el centre de la primera proposta, si després s'ha tornat a fer amb un altre compàs o tempo
//   ajustos  el que ha dit l'usuari dels compassos (opcions d'analitza, a analisi.js): ppm, compassos, fase, uns…; null si res
//   croma    el que ha sentit el motor, 12 caràcters per pulsació (analisi.js, empaqueta)
//   detall   el mateix abans de triar el tempo, i la corba d'atacs (analisi.js, detalla): permet refer tota l'anàlisi sense l'àudio
//   so       com ha arribat el so. saturat: part de les mostres retallades (0–1) · eco, soroll, guany: processaments del mòbil (false: desactivats) ·
//            gravadora: la manera de gravar (js/so.js) · microfon: el que s'ha fet servir; microfons: tots els que hi havia · perdut: mil·lisegons
//            que hi ha de menys, segons el rellotge · espectre: el nivell de 24 terços d'octava, de 50 Hz a 10 kHz, en dB per sota del més fort.
//            D'un fitxer, només l'espectre. Fins al 2026-12-28, només saturat, eco, soroll, guany i freq
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports, G = node ? require('./graus.js') : arrel.HARMONIA.graus;
  var FORMAT = 'harmonia-learn/1';

  function seguent(p, b) { for (var i = b; i < p.acord.length; i++) if (p.acord[i] !== p.acord[b]) return p.acord[i]; return undefined; }
  function escriuGraus(p) {
    var R = [], b, ant = null;
    for (b = 0; b < p.acord.length; b++) {
      var m = p.matis && p.matis[b] || '', x = p.baix && p.baix[b] || 0, c = [p.acord[b], p.centre[b], m, x].join();
      if (c === ant) R[R.length - 1][1]++; else R.push([G.ambMatis(G.nomGrau(p.acord[b], p.centre[b], seguent(p, b)), m, x), 1]); ant = c;
    }
    return R.map(function (x) { return x[0] + ':' + x[1]; }).join(' ');
  }
  function escriuCentres(p) { var R = []; p.centre.forEach(function (k, b) { if (b === 0 || k !== p.centre[b - 1]) R.push([b, G.nomCentre(k)]); }); return R; }
  function llegeixGraus(text, centres, L) {
    var acord = [], centre = [], matis = [], baix = [], j = 0, b;
    for (b = 0; b < L; b++) { while (j < centres.length - 1 && centres[j + 1][0] <= b) j++; centre.push(G.llegeixCentre(centres[j][1])); }
    text.split(' ').forEach(function (x) { var i = x.lastIndexOf(':'), n = +x.slice(i + 1), a = G.llegeixComplet(x.slice(0, i), centre[acord.length]); while (n--) { acord.push(a.a); matis.push(a.matis); baix.push(a.baix); } });
    return { acord: acord, centre: centre, matis: matis, baix: baix };
  }
  function escriuTemps(t) { var d = [], a = Math.round(t[0] * 1000), i; for (i = 1; i < t.length; i++) { var b = Math.round(t[i] * 1000); d.push(b - a); a = b; } return { t0: Math.round(t[0] * 1000) / 1000, d: d.join(' ') }; }
  function llegeixTemps(o) { var a = Math.round(o.t0 * 1000), R = [a / 1000]; o.d.split(' ').forEach(function (x) { a += +x; R.push(a / 1000); }); return R; }

  function escriuParts(p) { return p.parts ? p.parts.trossos.map(function (t) { var x = [p.parts.noms[t[2]], t[0], t[1]], i = t[4] === undefined || t[4] === null ? t[0] : t[4]; if (t[3] || i !== t[0]) x.push(t[3]); if (i !== t[0]) x.push(i); return x; }) : null; }
  function llegeixParts(P) { if (!P) return null; var N = []; return { trossos: P.map(function (x) { if (N.indexOf(x[0]) < 0) N.push(x[0]); return [x[1], x[2], N.indexOf(x[0]), x[3] || 0].concat(x[4] === undefined ? [] : [x[4]]); }), noms: N, clares: [] }; }

  // canço: { id, titol, artista, notes, video, origen, so, durada, quan, peça (la resposta), resultat (el del motor), punts }
  function escriu(c) {
    var r = c.resultat, p = c.peça;
    return {
      id: c.id, titol: (c.titol || '').trim(), artista: (c.artista || '').trim(), notes: c.notes || '', video: c.video || null, revisio: c.revisio ? Object.assign({}, c.revisio, { centre: c.revisio.centre || 'acceptat', compassos: c.revisio.compassos || 'acceptat' }) : null, quan: c.quan, origen: c.origen, so: c.so || null, ajustos: c.op && Object.keys(c.op).length ? c.op : null, durada: Math.round(c.durada * 10) / 10,
      temps: escriuTemps(p.temps), real: { compas: p.compas, fase: p.fase, centres: escriuCentres(p), graus: escriuGraus(p), parts: escriuParts(p) },
      motor: { versio: r.versio, trigat: r.trigat || null, bpm: r.bpm, compas: r.compas, fase: r.fase, afinacio: r.afinacio, greus: r.greus, volum: Math.round(r.volum * 1e4) / 1e4, centres: escriuCentres(r), dubte: r.centres.map(function (x) { return [G.nomCentre(x[0]), x[1]]; }), pregunta: r.dubteCentre && r.dubteCentre.length ? r.dubteCentre.map(G.nomCentre) : null, graus: escriuGraus(r), parts: escriuParts(r), temps: iguals(r.temps, p.temps) ? null : escriuTemps(r.temps), primer: c.primer ? { versio: c.primer.versio, bpm: c.primer.bpm, compas: c.primer.compas, fase: c.primer.fase, centre: G.nomCentre(c.primer.centre) } : null },
      punts: c.punts || null, croma: r.croma, detall: c.detall || null
    };
  }
  function iguals(a, b) { return a.length === b.length && a.every(function (x, i) { return Math.abs(x - b[i]) < 0.0015; }); }

  // Del JSON a dades. peça: una de les dues (r: «real» o «motor») · llegeix: { real: peça, motor: peça }
  function peça(temps, r) { var t = llegeixTemps(temps), a = llegeixGraus(r.graus, r.centres, t.length - 1); return { temps: t, acord: a.acord, centre: a.centre, matis: a.matis, baix: a.baix, compas: r.compas, fase: r.fase, parts: llegeixParts(r.parts) }; }
  function llegeix(o) { return { real: peça(o.temps, o.real), motor: peça(o.motor.temps || o.temps, o.motor) }; }

  var API = { FORMAT: FORMAT, escriu: escriu, llegeix: llegeix, peça: peça, escriuGraus: escriuGraus, escriuCentres: escriuCentres };
  if (node) module.exports = API; else arrel.HARMONIA.json = API;
})(typeof self !== 'undefined' ? self : this);
