// ════════════════════════════════════════════════════════
// js/motor/json.js — El JSON del mode learn: escriure'l i tornar-lo a llegir
//
// Peça = { temps: [L+1], acord: [L], centre: [L], compas, fase } (vegeu js/graella.js). En el JSON:
//   temps    { t0, d } — t0 en segons i les durades de cada pulsació en mil·lisegons, separades per espais
//   graus    «I:4 V:4 vi:4 IV:4» — grau i quantes pulsacions dura; «—» vol dir que no hi ha acord
//   centres  [[pulsació, «La menor»], …] — on comença cada centre
//   croma    el que ha sentit el motor, 12 caràcters per pulsació (analisi.js, empaqueta)
// ════════════════════════════════════════════════════════
(function (arrel) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports, G = node ? require('./graus.js') : arrel.HARMONIA.graus;
  var FORMAT = 'harmonia-learn/1';

  function seguent(p, b) { for (var i = b; i < p.acord.length; i++) if (p.acord[i] !== p.acord[b]) return p.acord[i]; return undefined; }
  function escriuGraus(p) {
    var R = [], b, ant = null;
    for (b = 0; b < p.acord.length; b++) { var c = p.acord[b] + '/' + p.centre[b]; if (c === ant) R[R.length - 1][1]++; else R.push([G.nomGrau(p.acord[b], p.centre[b], seguent(p, b)), 1]); ant = c; }
    return R.map(function (x) { return x[0] + ':' + x[1]; }).join(' ');
  }
  function escriuCentres(p) { var R = []; p.centre.forEach(function (k, b) { if (b === 0 || k !== p.centre[b - 1]) R.push([b, G.nomCentre(k)]); }); return R; }
  function llegeixGraus(text, centres, L) {
    var acord = [], centre = [], j = 0, b;
    for (b = 0; b < L; b++) { while (j < centres.length - 1 && centres[j + 1][0] <= b) j++; centre.push(G.llegeixCentre(centres[j][1])); }
    text.split(' ').forEach(function (x) { var i = x.lastIndexOf(':'), n = +x.slice(i + 1), a = G.llegeixAcord(x.slice(0, i), centre[acord.length]); while (n--) acord.push(a); });
    return { acord: acord, centre: centre };
  }
  function escriuTemps(t) { var d = [], a = Math.round(t[0] * 1000), i; for (i = 1; i < t.length; i++) { var b = Math.round(t[i] * 1000); d.push(b - a); a = b; } return { t0: Math.round(t[0] * 1000) / 1000, d: d.join(' ') }; }
  function llegeixTemps(o) { var a = Math.round(o.t0 * 1000), R = [a / 1000]; o.d.split(' ').forEach(function (x) { a += +x; R.push(a / 1000); }); return R; }

  // canço: { id, titol, artista, notes, video, origen, so, durada, quan, peça (la resposta), resultat (el del motor), punts, corba }
  function escriu(c) {
    var r = c.resultat, p = c.peça;
    return {
      id: c.id, titol: c.titol || '', artista: c.artista || '', notes: c.notes || '', video: c.video || null, quan: c.quan, origen: c.origen, so: c.so || null, durada: Math.round(c.durada * 10) / 10,
      temps: escriuTemps(p.temps), real: { compas: p.compas, fase: p.fase, centres: escriuCentres(p), graus: escriuGraus(p) },
      motor: { versio: r.versio, bpm: r.bpm, compas: r.compas, fase: r.fase, afinacio: r.afinacio, greus: r.greus, volum: Math.round(r.volum * 1e4) / 1e4, centres: escriuCentres(r), dubte: r.centres.map(function (x) { return [G.nomCentre(x[0]), x[1]]; }), graus: escriuGraus(r), temps: iguals(r.temps, p.temps) ? null : escriuTemps(r.temps) },
      punts: c.punts || null, corba: c.corba || null, croma: r.croma
    };
  }
  function iguals(a, b) { return a.length === b.length && a.every(function (x, i) { return Math.abs(x - b[i]) < 0.0015; }); }

  // Del JSON a dades: { real: peça, motor: peça }
  function llegeix(o) {
    var t = llegeixTemps(o.temps), L = t.length - 1, a = llegeixGraus(o.real.graus, o.real.centres, L), tm = o.motor.temps ? llegeixTemps(o.motor.temps) : t, m = llegeixGraus(o.motor.graus, o.motor.centres, tm.length - 1);
    return { real: { temps: t, acord: a.acord, centre: a.centre, compas: o.real.compas, fase: o.real.fase }, motor: { temps: tm, acord: m.acord, centre: m.centre, compas: o.motor.compas, fase: o.motor.fase } };
  }

  var API = { FORMAT: FORMAT, escriu: escriu, llegeix: llegeix, escriuGraus: escriuGraus, escriuCentres: escriuCentres };
  if (node) module.exports = API; else arrel.HARMONIA.json = API;
})(typeof self !== 'undefined' ? self : this);
