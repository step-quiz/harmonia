// ════════════════════════════════════════════════════════
// js/graella.js — La partitura d'acords: quatre compassos per fila
//
// Una peça és { temps: [L+1 instants], acord: [L], centre: [L], matis: [L]?, baix: [L]?, seguretat: [L]?, compas: 3|4, fase: 0…compas−1 }
// matis: «7», «sus4»… · baix: 0 (la fonamental), 3, 5 o 7 · seguretat: 0–1; 1 − probabilitat d'error; per sota de 0,6 surt un interrogant
// on L és el nombre de pulsacions i fase és el lloc del compàs que ocupa la primera pulsació.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus;

  // Compassos de la peça: { num, b0, b1 } (pulsacions [b0, b1)). num 0: anacrusi, abans del compàs 1
  function compassos(p) {
    var L = p.acord.length, C = [], b = 0, primer = p.compas - p.fase, anacrusi = p.fase > 1;
    if (p.fase > 0) { C.push({ num: anacrusi ? 0 : 1, b0: 0, b1: Math.min(L, primer) }); b = primer; }
    var n = C.length && !anacrusi ? 2 : 1;
    for (; b < L; b += p.compas) C.push({ num: n++, b0: b, b1: Math.min(L, b + p.compas) });
    return C;
  }
  function mat(p, b) { return p.matis && p.matis[b] || ''; }
  function bai(p, b) { return p.baix && p.baix[b] || 0; }
  // Trossos d'un compàs amb el mateix acord: { a, b0, b1 }
  function trossos(p, c) {
    var T = [];
    for (var b = c.b0; b < c.b1; b++) { var u = T[T.length - 1]; if (u && u.a === p.acord[b] && p.centre[b] === p.centre[b - 1] && mat(p, b) === mat(p, b - 1) && bai(p, b) === bai(p, b - 1)) u.b1 = b + 1; else T.push({ a: p.acord[b], b0: b, b1: b + 1 }); }
    return T;
  }
  function seguent(p, b) { for (var i = b; i < p.acord.length; i++) if (p.acord[i] !== p.acord[b]) return p.acord[i]; return undefined; }

  function net(x) { return String(x).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function dubtos(p, t) { if (!p.seguretat) return false; var m = 0; for (var b = t.b0; b < t.b1; b++) m += p.seguretat[b] / (t.b1 - t.b0); return m < 0.6; }

  // Els noms que no caben al seu lloc (V⁷/♭VI, en mig compàs) es fan més petits, fins a sis dècimes. La peça ja ha de ser a la pàgina
  function encabeix(el) {
    var T = Array.prototype.slice.call(el.querySelectorAll('.tros b, .tros small')), Z = T.map(function (x) { return x.clientWidth && x.scrollWidth > x.clientWidth ? x.clientWidth / x.scrollWidth : 1; });
    T.forEach(function (x, i) { if (Z[i] < 1) x.style.setProperty('--z', Math.max(0.6, Z[i] - 0.02).toFixed(2)); });
  }

  // Pinta la peça dins d'el. op.des, op.fins: només els compassos d'entre aquestes dues pulsacions · op.buida: sense acords · op.toca(compas): en tocar un compàs · op.compara: { acord, centre } del motor per pulsació; els que no coincideixen surten a sota, anomenats des del centre d'aquesta peça
  function pinta(el, p, op) {
    op = op || {}; el.innerHTML = ''; el.classList.add('graella');
    var C = compassos(p).filter(function (c) { return op.des === undefined || c.b0 >= op.des && c.b1 <= op.fins; }), caixes = [];
    C.forEach(function (c) {
      var d = document.createElement(op.toca ? 'button' : 'div'); if (op.toca) d.type = 'button';
      d.className = 'compas' + (c.num === 0 ? ' anacrusi' : ''); d.style.setProperty('--n', p.compas);
      var nom = [], h = '<span class="num">' + (c.num || '') + '</span>';
      if (op.buida) h += '<span class="tros g0" style="flex:' + p.compas + '"></span>';
      else trossos(p, c).forEach(function (t) {
        var k = p.centre[t.b0], s = seguent(p, t.b0), g = G.nomGrau(t.a, k, s), dub, dif = '', b;
        var mt = mat(p, t.b0), nomA = G.nomAcord(t.a, k, mt, bai(p, t.b0)), i = g.indexOf('/'), html = i < 0 ? g + (mt ? '<sup>' + net(mt) + '</sup>' : '') : g.slice(0, i) + (mt ? '<sup>' + net(mt) + '</sup>' : '') + g.slice(i);
        dub = dubtos(p, t);
        if (op.compara) { var v = {}; for (b = t.b0; b < t.b1; b++) if (op.compara.acord[b] !== t.a) v[G.nomGrau(op.compara.acord[b], k, seguent(op.compara, b))] = 1; dif = Object.keys(v).join(' '); }
        nom.push(G.ambMatis(g, mt, 0) + ', ' + nomA + (dub ? ', dubtós' : ''));
        h += '<span class="tros g' + (t.a < 0 ? 0 : G.numero(t.a, k, s)) + (dif ? ' dif' : '') + (t.b1 - t.b0 < c.b1 - c.b0 ? ' curt' + ((t.b1 - t.b0) / (c.b1 - c.b0) < 0.4 ? ' un' : '') : '') + '" style="flex:' + (t.b1 - t.b0) + '"><b>' + html + (dub ? '<i>?</i>' : '') + '</b><small>' + (t.a < 0 ? '' : nomA) + '</small>' + (dif ? '<em>' + dif + '</em>' : '') + '</span>';
      });
      // canvi de centre: s'avisa damunt del compàs on comença
      var bc = -1; for (var b = c.b0; b < c.b1; b++) if (b > 0 && p.centre[b] !== p.centre[b - 1]) bc = b;
      if (bc >= 0 && !op.buida) h += '<span class="canvi">' + G.nomCentre(p.centre[bc]) + '</span>';
      d.innerHTML = h; d.setAttribute('aria-label', (c.num ? 'Compàs ' + c.num : 'Abans del compàs 1') + (nom.length ? ': ' + nom.join('; ') : ''));
      if (op.toca) d.addEventListener('click', function () { op.toca(c); });
      d.setAttribute('data-num', c.num);
      el.appendChild(d); caixes.push({ c: c, el: d, t0: p.temps[c.b0], t1: p.temps[c.b1] });
    });
    encabeix(el); var cursor = document.createElement('span'); cursor.className = 'cursor'; var ara = null;
    return {
      // Marca l'instant t (segons); null el treu
      posa: function (t) {
        var x = null; if (t !== null) for (var i = 0; i < caixes.length; i++) if (t >= caixes[i].t0 && t < caixes[i].t1) { x = caixes[i]; break; }
        if (x !== ara) { if (ara) ara.el.classList.remove('ara'); if (x) { x.el.classList.add('ara'); x.el.appendChild(cursor); } else if (cursor.parentNode) cursor.parentNode.removeChild(cursor); ara = x; if (x && op.segueix) op.segueix(x.el); }
        if (x) cursor.style.left = 100 * (t - x.t0) / (x.t1 - x.t0) + '%';
      }
    };
  }

  // Graus que surten a la peça, per a la llegenda: primer els de repòs, després els de moviment
  function grausDe(p) {
    var v = {}, R = [];
    for (var b = 0; b < p.acord.length; b++) if (p.acord[b] >= 0) { var s = seguent(p, b), g = G.nomGrau(p.acord[b], p.centre[b], s); v[g] = v[g] || { text: g, numero: G.numero(p.acord[b], p.centre[b], s), n: 0 }; v[g].n++; }
    for (var k in v) R.push(v[k]);
    var ordre = [1, 3, 6, 4, 2, 5, 7]; return R.sort(function (a, b) { return ordre.indexOf(a.numero) - ordre.indexOf(b.numero) || b.n - a.n; });
  }

  H.graella = { compassos: compassos, trossos: trossos, pinta: pinta, encabeix: encabeix, grausDe: grausDe, seguent: seguent, dubtos: dubtos };
})(window.HARMONIA = window.HARMONIA || {});
