// ════════════════════════════════════════════════════════
// js/graella.js — La partitura d'acords: quatre compassos per fila
//
// Una peça és { temps: [L+1 instants], acord: [L], centre: [L], matis: [L]?, baix: [L]?, seguretat: [L]?, compas: 3|4,
//   fase: 0…compas−1 }, on L és el nombre de pulsacions i fase és el lloc del compàs que ocupa la primera
//   matis: «7», «sus4»… · baix: 0 (la fonamental), 3, 5 o 7
//   seguretat: 0–1; 1 − probabilitat d'error; per sota de 0,6 surt amb un «?»
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus,
    A = H.ajustos;

  // Compassos de la peça: { num, b0, b1 } (pulsacions [b0, b1)). num 0: anacrusi, abans del compàs 1
  function compassos(p) {
    var L = p.acord.length,
      C = [],
      b = 0,
      primer = p.compas - p.fase,
      anacrusi = p.fase > 1;
    if (p.fase > 0) {
      C.push({ num: anacrusi ? 0 : 1, b0: 0, b1: Math.min(L, primer) });
      b = primer;
    }
    var n = C.length && !anacrusi ? 2 : 1;
    for (; b < L; b += p.compas) C.push({ num: n++, b0: b, b1: Math.min(L, b + p.compas) });
    return C;
  }
  function mat(p, b) {
    return (p.matis && p.matis[b]) || '';
  }
  function bai(p, b) {
    return (p.baix && p.baix[b]) || 0;
  }
  // Trossos d'un compàs amb el mateix acord: { a, b0, b1 }
  function trossos(p, c, vista) {
    var T = [];
    for (var b = c.b0; b < c.b1; b++) {
      var u = T[T.length - 1];
      if (
        u &&
        (!vista || !p.pendents || p.pendents.has(b) === p.pendents.has(b - 1)) &&
        u.a === p.acord[b] &&
        p.centre[b] === p.centre[b - 1] &&
        mat(p, b) === mat(p, b - 1) &&
        bai(p, b) === bai(p, b - 1)
      )
        u.b1 = b + 1;
      else T.push({ a: p.acord[b], b0: b, b1: b + 1 });
    }
    return T;
  }
  function seguent(p, b) {
    for (var i = b; i < p.acord.length; i++) if (p.acord[i] !== p.acord[b]) return p.acord[i];
    return undefined;
  }

  function pocaSeguretat(p, t) {
    if (!p.seguretat) return false;
    var m = 0;
    for (var b = t.b0; b < t.b1; b++) m += p.seguretat[b] / (t.b1 - t.b0);
    return m < 0.6;
  }

  function dubtos(p, t) {
    if (!p.pendents) return pocaSeguretat(p, t);
    for (var b = t.b0; b < t.b1; b++) if (p.pendents.has(b)) return true;
    return false;
  }

  // Els noms que no caben al seu lloc (V⁷/♭VI, en mig compàs) es fan més petits, fins a sis dècimes. La peça ja ha de
  // ser a la pàgina
  function encabeix(el) {
    var T = Array.prototype.slice.call(el.querySelectorAll('.tros b, .tros small')),
      Z;
    T.forEach(function (x) {
      x.style.removeProperty('--z');
    });
    Z = T.map(function (x) {
      return x.clientWidth && x.scrollWidth > x.clientWidth ? x.clientWidth / x.scrollWidth : 1;
    });
    T.forEach(function (x, i) {
      if (Z[i] < 1) x.style.setProperty('--z', Math.max(0.6, Z[i] - 0.02).toFixed(2));
    });
  }

  // Pinta la peça dins d'el, amb els noms que diuen els ajustos. op.des, op.fins: només els compassos d'entre aquestes
  // dues pulsacions · op.buida: sense acords · op.toca(compas, quin): en tocar un compàs; quin, l'acord que s'ha tocat,
  // si en té més d'un · op.sol: no n'encongeix els noms, perquè es farà després per a unes quantes graelles alhora ·
  // op.compara: { acord, centre } del motor per pulsació; els que no coincideixen surten a sota, anomenats des del
  // centre d'aquesta peça
  function pinta(el, p, op) {
    op = op || {};
    el.innerHTML = '';
    el.classList.add('graella');
    var C = compassos(p).filter(function (c) {
        return op.des === undefined || (c.b0 >= op.des && c.b1 <= op.fins);
      }),
      caixes = [];
    C.forEach(function (c) {
      var d = document.createElement(op.toca ? 'button' : 'div');
      if (op.toca) d.type = 'button';
      d.className = 'compas' + (c.num === 0 ? ' anacrusi' : '');
      d.style.setProperty('--n', p.compas);
      var nom = [],
        h = '';
      if (op.buida) h += '<span class="tros g0" style="flex:' + p.compas + '"></span>';
      else
        trossos(p, c, true).forEach(function (t) {
          var k = p.centre[t.b0],
            s = seguent(p, t.b0),
            mt = mat(p, t.b0),
            z = bai(p, t.b0),
            n = A.noms(t.a, k, s, mt, z),
            dub = dubtos(p, t),
            dif = '',
            b;
          if (op.compara) {
            var v = {};
            for (b = t.b0; b < t.b1; b++)
              if (op.compara.acord[b] !== t.a) v[A.curt(op.compara.acord[b], k, seguent(op.compara, b))] = 1;
            dif = Object.keys(v).join(' ');
          }
          nom.push(G.ambMatis(G.nomGrau(t.a, k, s), mt, 0) + ', ' + A.acord(t.a, k, mt, z) + (dub ? ', dubtós' : ''));
          h +=
            '<span class="tros g' +
            (t.a < 0 ? 0 : G.numero(t.a, k, s)) +
            (dif ? ' dif' : '') +
            (dub ? ' dubte' : '') +
            (t.b1 - t.b0 < c.b1 - c.b0 ? ' curt' + ((t.b1 - t.b0) / (c.b1 - c.b0) < 0.4 ? ' un' : '') : '') +
            '" style="flex:' +
            (t.b1 - t.b0) +
            '" data-b="' +
            t.b0 +
            '"><b>' +
            n.gran +
            '</b><small>' +
            n.petit +
            '</small>' +
            (dif ? '<em>' + dif + '</em>' : '') +
            '</span>';
        });
      // canvi de centre: s'avisa damunt del compàs on comença
      var bc = -1;
      for (var b = c.b0; b < c.b1; b++) if (b > 0 && p.centre[b] !== p.centre[b - 1]) bc = b;
      var canvi = bc >= 0 && !op.buida ? '<span class="canvi">' + A.centre(p.centre[bc]) + '</span>' : '';
      var g1 = /^<span class="tros g(\d)([^"]*)/.exec(h); // el número va del color del text del primer acord
      d.innerHTML =
        '<span class="num t' +
        g1[1] +
        (/ dubte/.test(g1[2]) ? ' dins' : '') +
        '">' +
        (c.num || '') +
        '</span><span class="acords">' +
        h +
        '</span>' +
        canvi;
      d.setAttribute(
        'aria-label',
        (c.num ? 'Compàs ' + c.num : 'Abans del compàs 1') + (nom.length ? ': ' + nom.join('; ') : '')
      );
      if (op.toca)
        d.addEventListener('click', function (e) {
          var x = e.target.closest && e.target.closest('.tros');
          op.toca(c, x ? Array.prototype.indexOf.call(x.parentNode.children, x) : 0);
        });
      d.setAttribute('data-num', c.num);
      el.appendChild(d);
      caixes.push({ c: c, el: d, t0: p.temps[c.b0], t1: p.temps[c.b1] });
    });
    if (!op.sol) encabeix(el);
    var cursor = document.createElement('span');
    cursor.className = 'cursor';
    var ara = null;
    return {
      caixes: caixes,
      // Marca l'instant t (segons); null el treu
      posa: function (t) {
        var x = null;
        if (t !== null)
          for (var i = 0; i < caixes.length; i++)
            if (t >= caixes[i].t0 && t < caixes[i].t1) {
              x = caixes[i];
              break;
            }
        if (x !== ara) {
          if (ara) ara.el.classList.remove('ara');
          if (x) {
            x.el.classList.add('ara');
            x.el.appendChild(cursor);
          } else if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
          ara = x;
          if (x && op.segueix) op.segueix(x.el);
        }
        if (x) cursor.style.left = (100 * (t - x.t0)) / (x.t1 - x.t0) + '%';
      }
    };
  }

  H.graella = {
    compassos: compassos,
    trossos: trossos,
    pinta: pinta,
    encabeix: encabeix,
    seguent: seguent,
    dubtos: dubtos,
    pocaSeguretat: pocaSeguretat
  };
})((window.HARMONIA = window.HARMONIA || {}));
