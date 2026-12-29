// ════════════════════════════════════════════════════════
// js/estructura.js — La cançó per parts: a dalt, el mapa; a sota, els acords de cada part una sola vegada
//
// peça.parts = { trossos: [[b0, b1, l, to]…], noms, clares } (js/motor/parts.js): de la pulsació b0 a la b1 hi ha la part l, que es diu noms[l], pujada
// «to» semitons respecte de la primera vegada. Els acords de la peça hi són sempre sencers, de cap a cap; aquí només es decideix què s'ensenya.
// De cada part s'ensenya una vegada, el «model»: la que s'assembla més a totes les altres. Si una altra vegada és clarament diferent
// (clares: trossos [b0, b1) on ho diu el so, o on l'usuari l'ha corregida a part), es diu a sota.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus, T = H.taller, NOMS = ['Intro', 'Estrofa', 'Pretornada', 'Tornada', 'Pont', 'Instrumental', 'Final'];
  var SIGLES = { Intro: 'I', Estrofa: 'V', Pretornada: 'P', Tornada: 'C', Pont: 'B', Instrumental: 'S', Final: 'O' };

  function te(p) { return !!(p.parts && p.parts.trossos.length > 1); }
  function copia(P) { return P ? { trossos: P.trossos.map(function (t) { return t.slice(); }), noms: P.noms.slice(), clares: (P.clares || []).map(function (t) { return t.slice(); }) } : null; }
  function puja(a, g) { return a < 0 ? a : Math.floor(a / 12) * 12 + ((a % 12 + g) % 12 + 12) % 12; }
  // De cada lletra, les vegades que surt (per ordre) i quina fa de model
  function lletres(p) {
    var R = [], v = {}; p.parts.trossos.forEach(function (t) { var x = v[t[2]]; if (!x) { x = v[t[2]] = { l: t[2], nom: p.parts.noms[t[2]], I: [], model: t }; R.push(x); } x.I.push(t); });
    R.forEach(function (x) {
      var be = -1e9; if (x.I.length > 1) x.I.forEach(function (t) {
        var s = 0, b; for (b = t[0]; b < t[1]; b++) germanes(p, b).forEach(function (g) { if (puja(p.acord[b], g[1]) === p.acord[g[0]]) s++; });
        x.I.forEach(function (u) { s -= Math.abs(u[1] - u[0] - t[1] + t[0]); }); if (s > be) { be = s; x.model = t; }
      });
    });
    return R;
  }
  function tros(p, b) { return p.parts.trossos.filter(function (t) { return b >= t[0] && b < t[1]; })[0]; }
  // El mateix lloc de la part, les altres vegades: [pulsació, semitons]
  function germanes(p, b) { var t = tros(p, b); return t ? p.parts.trossos.filter(function (s) { return s !== t && s[2] === t[2] && s[0] + b - t[0] < s[1]; }).map(function (s) { return [s[0] + b - t[0], s[3] - t[3]]; }) : []; }
  // El que s'ha canviat de b0 a b1 val per a totes les vegades que surt la part
  function propaga(p, b0, b1) { for (var b = b0; b < b1; b++) germanes(p, b).forEach(function (g) { var x = g[0]; p.acord[x] = puja(p.acord[b], g[1]); p.matis[x] = p.matis[b]; p.baix[x] = p.baix[b]; if (p.seguretat) p.seguretat[x] = p.seguretat[b]; }); }
  // L'usuari ha corregit només aquesta vegada: a partir d'ara, si és diferent de les altres, és perquè ho és
  function marca(p, b0, b1) { if (p.parts && b1 > b0) p.parts.clares.push([b0, b1]); }
  // Aquesta pulsació ja es veu al model? (Llavors no cal preguntar-ne el dubte)
  function repetida(p, b) { var t = tros(p, b), m = t && lletres(p).filter(function (x) { return x.l === t[2]; })[0].model, c = m && m[0] + b - t[0]; return !!m && m !== t && c < m[1] && puja(p.acord[c], t[3] - m[3]) === p.acord[b]; }
  // Si l'usuari mou el començament dels compassos, les parts hi van al darrere
  function quadra(p) {
    if (!p.parts) return; var L = p.acord.length, n = p.compas, a = (n - p.fase) % n, b = 0;
    p.parts.trossos.forEach(function (t, i) { t[0] = b; b = i === p.parts.trossos.length - 1 ? L : Math.max(b, Math.min(L, a + n * Math.round((t[1] - a) / n))); t[1] = b; }); neteja(p);
  }
  // Treu els trossos buits, ajunta-ho tot en ordre i torna a comptar les lletres
  function neteja(p) { var N = [], v = {}, P = p.parts; P.trossos = P.trossos.filter(function (t) { return t[1] > t[0]; }); P.trossos.forEach(function (t) { if (v[t[2]] === undefined) { v[t[2]] = N.length; N.push(P.noms[t[2]]); } t[2] = v[t[2]]; }); P.noms = N; }

  // ── Canviar les parts ────────────────────────────────────
  // Dues parts no es poden dir igual: la segona porta una lletra al darrere
  function posaNom(p, l, nom) { var s = nom.replace(/\s+/g, ' ').trim().slice(0, 24), n = s, k = 0; if (!s) return; while (p.parts.noms.some(function (x, i) { return i !== l && x === n; })) n = s + ' ' + 'BCDEFGHIJKLM'.charAt(k++); p.parts.noms[l] = n; }
  // La part l i la que la segueix passen a ser una de sola, a tot arreu on van juntes en aquest ordre. i: la vegada des d'on es demana
  function ajunta(p, i) {
    var S = p.parts.trossos, a = S[i][2], b = S[i + 1][2], R = [], l = S.every(function (t, j) { return t[2] !== a || S[j + 1] && S[j + 1][2] === b; }) ? a : p.parts.noms.length, j;
    for (j = 0; j < S.length; j++) if (S[j][2] === a && S[j + 1] && S[j + 1][2] === b) { R.push([S[j][0], S[j + 1][1], l, S[j][3]]); j++; } else R.push(S[j]);
    p.parts.trossos = R; if (l !== a) posaNom(p, l, p.parts.noms[a]); neteja(p);
  }
  // Totes les vegades de la part l es parteixen «d» pulsacions després de començar
  function parteix(p, l, d) { var R = [], nova = p.parts.noms.length; p.parts.trossos.forEach(function (t) { if (t[2] !== l || t[0] + d >= t[1]) return R.push(t); R.push([t[0], t[0] + d, l, t[3]], [t[0] + d, t[1], nova, t[3]]); }); p.parts.trossos = R; posaNom(p, nova, 'Part nova'); neteja(p); }
  function fusiona(p, l, m) { p.parts.trossos.forEach(function (t) { if (t[2] === l) t[2] = m; }); neteja(p); }

  // ── Textos ───────────────────────────────────────────────
  function vegades(n) { return n === 1 ? 'surt una vegada' : 'surt ' + n + ' vegades'; }
  function llista(L) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' i ' + L[L.length - 1]; }
  function graus(p, b0, b1) { var o = []; for (var b = b0; b < b1; b++) if (b === b0 || p.acord[b] !== p.acord[b - 1]) o.push(G.nomGrau(p.acord[b], p.centre[b], H.graella.seguent(p, b))); return o.join(' '); }
  function clara(p, b) { return p.parts.clares.some(function (c) { return b >= c[0] && b < c[1]; }); }
  // En què és clarament diferent una vegada del model: { compas (del model), graus } de cada compàs que no és igual, i si acaba abans
  function diferencies(p, C, m, t) {
    var D = []; C.forEach(function (c) {
      if (c.b0 < m[0] || c.b1 > m[1]) return; var a = t[0] + c.b0 - m[0], b = Math.min(t[1], a + c.b1 - c.b0), k = a, dif = false; if (a >= t[1]) return;
      for (; k < b; k++) if (p.acord[k] !== puja(p.acord[m[0] + k - t[0]], t[3] - m[3]) && (clara(p, k) || clara(p, m[0] + k - t[0]))) dif = true; if (dif) D.push({ num: c.num, graus: graus(p, a, b) });
    }); return D;
  }
  // Les diferències, en frases: [«La 3a vegada, el compàs 7 és V.»]. Si dues vegades tenen la mateixa, es diu un sol cop
  function notes(p, C, x) {
    var F = [], m = x.model; function diu(i, que) { var f = F.filter(function (y) { return y.que === que; })[0]; if (f) f.n.push(i); else F.push({ que: que, n: [i] }); }
    x.I.forEach(function (t, i) {
      if (t === m) return; var D = diferencies(p, C, m, t), q = t[3] - m[3], d = Math.round((t[1] - t[0] - m[1] + m[0]) / p.compas), fi = null, o = [];
      if (q) diu(i, 'tot sona ' + (Math.abs(q) === 1 ? 'un semitò' : Math.abs(q) === 2 ? 'un to' : 'un to i mig') + ' més ' + (q > 0 ? 'amunt' : 'avall'));
      if (D.length > 2) diu(i, 'canvien els compassos ' + llista(D.map(function (y) { return y.num; }))); else D.forEach(function (y) { diu(i, 'el compàs ' + y.num + ' és ' + y.graus); });
      if (d < 0) { C.forEach(function (c) { if (c.b0 >= m[0] && c.b1 <= m[0] + t[1] - t[0]) fi = c.num; }); if (fi) diu(i, 's\'acaba al compàs ' + fi); }
      if (d > 0) { C.forEach(function (c) { if (c.b0 >= t[0] + m[1] - m[0] && c.b1 <= t[1]) o.push(graus(p, c.b0, c.b1)); }); d = o.length || d; diu(i, (d === 1 ? 'dura un compàs més' : 'dura ' + d + ' compassos més') + (o.length && d < 9 ? ': ' + o.join(' | ') : '')); }
    });
    return F.map(function (f) { return 'La ' + llista(f.n.map(function (i, j) { return (j ? 'la ' : '') + (i + 1) + 'a'; })) + ' vegada, ' + f.que + '.'; });
  }

  // ── El dibuix ────────────────────────────────────────────
  // op: { compara, toca(compas), segueix(element), salta(segon), escolta(segon, segon), edita(lletra) }. Torna { posa(segon o null) }, com H.graella.pinta
  function pinta(el, p, op) {
    el.innerHTML = '<div class="mapa" role="group" aria-label="Mapa de la cançó"></div><p class="ajuda">Toca una part per sentir la cançó des d\'allà.</p><div class="parts"></div>'; el.classList.remove('graella');
    var L = lletres(p), C = H.graella.compassos(p), S = p.parts.trossos, M = el.firstChild, P = el.lastChild, per = {}, blocs = [], ara = null, linia = document.createElement('span'); linia.className = 'cursor';
    function quants(t) { return Math.max(1, Math.round((t[1] - t[0]) / p.compas)); }
    function sigla(x, i) { var w = x.nom.split(' '), s = SIGLES[w[0]] || w[0].charAt(0).toUpperCase(); return s + (w[1] && SIGLES[w[0]] ? '′' : s === 'V' && x.I.length > 1 ? i + 1 : ''); }
    L.forEach(function (x) {
      per[x.l] = x; var d = T.crea('<section class="part"><div class="cap-part"><button type="button" class="nom-part"><b>' + T.net(sigla(x, -1).replace('0', '')) + '</b><span>' + T.net(x.nom) + '</span></button><span class="ajuda">' + vegades(x.I.length) + '</span><button type="button" class="enllac">Escolta-la</button></div><div class="gra-part"></div></section>');
      x.gr = H.graella.pinta(d.querySelector('.gra-part'), p, { compara: op.compara, toca: op.toca, segueix: op.segueix, des: x.model[0], fins: x.model[1] }); x.el = d;
      notes(p, C, x).forEach(function (n) { var q = document.createElement('p'); q.className = 'ajuda nota-part'; q.textContent = n; d.appendChild(q); });
      d.querySelector('.nom-part').addEventListener('click', function () { op.edita(x.l); }); d.querySelector('.nom-part').setAttribute('aria-label', x.nom + ': canvia el nom o la part');
      d.querySelector('.enllac').addEventListener('click', function () { op.escolta(p.temps[x.model[0]], p.temps[x.model[1]]); }); P.appendChild(d);
    });
    H.graella.encabeix(P);
    // El mapa: l'amplada és la durada. En files de com a molt 80 compassos o deu trossos
    var tot = S.reduce(function (s, t) { return s + quants(t); }, 0), F = Math.max(1, Math.ceil(tot / 80), Math.ceil(S.length / 10)), n = 0, fila = null, k = -1;
    S.forEach(function (t, i) {
      var f = Math.min(F - 1, Math.floor(F * (n + quants(t) / 2) / tot)), x = per[t[2]]; if (f !== k) { k = f; fila = document.createElement('div'); M.appendChild(fila); } n += quants(t);
      var b = document.createElement('button'); b.type = 'button'; b.style.flex = quants(t) + ' 1 0'; b.textContent = sigla(x, x.I.indexOf(t)); b.setAttribute('aria-label', x.nom + (x.I.length > 1 ? ', ' + (x.I.indexOf(t) + 1) + 'a vegada' : '') + ', al ' + H.youtube.rellotge(p.temps[t[0]]) + '. Escolta-la');
      b.addEventListener('click', function () { op.salta(p.temps[t[0]]); }); fila.appendChild(b); blocs.push(b);
    });
    return {
      posa: function (s) {
        var i = -1, j; if (s !== null) for (j = 0; j < S.length; j++) if (s >= p.temps[S[j][0]] && s < p.temps[S[j][1]]) i = j;
        if (i !== ara) { blocs.forEach(function (b, j) { b.classList.toggle('ara', j === i); b.classList.toggle('igual', i >= 0 && j !== i && S[j][2] === S[i][2]); }); if (ara !== null && ara >= 0 && (i < 0 || S[ara][2] !== S[i][2])) per[S[ara][2]].gr.posa(null); ara = i; if (i >= 0) blocs[i].appendChild(linia); else if (linia.parentNode) linia.parentNode.removeChild(linia); }
        if (i < 0) return; var t = S[i], m = per[t[2]].model, b = t[0]; linia.style.left = 100 * (s - p.temps[t[0]]) / (p.temps[t[1]] - p.temps[t[0]]) + '%';
        while (b < t[1] - 1 && p.temps[b + 1] <= s) b++; var c = m[0] + b - t[0];
        per[t[2]].gr.posa(c < m[1] ? p.temps[c] + (p.temps[c + 1] - p.temps[c]) * (s - p.temps[b]) / (p.temps[b + 1] - p.temps[b]) : null);
      }
    };
  }

  // El full d'una part: com es diu, i on comença i s'acaba. canvia(): s'ha canviat alguna cosa
  function full(p, l, canvia) {
    var x = lletres(p).filter(function (y) { return y.l === l; })[0], i = p.parts.trossos.indexOf(x.I[0]), C = H.graella.compassos(p).filter(function (c) { return c.b0 > x.model[0] && c.b1 <= x.model[1]; }), seg = p.parts.trossos[i + 1], altres = lletres(p).filter(function (y) { return y.l !== l; });
    var d = T.obreFull('<div class="full" role="dialog" aria-label="Canvia aquesta part"><div class="cap"><strong>' + T.net(x.nom) + '</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div><p>Com es diu aquesta part?</p><div class="matisos"></div><form class="fila"><input class="curt" aria-label="Un altre nom" placeholder="Un altre nom" maxlength="24"><button type="submit">Posa\'l</button></form><p class="ajuda">Si no comença o no s\'acaba on toca:</p><div class="junts-part"></div></div>');
    var noms = d.querySelector('.matisos'), z = d.querySelector('.junts-part');
    function fet() { d.tanca(); canvia(); }
    function tria(text, L, fes) { var e = T.crea('<label>' + T.net(text) + '<select><option value="">Tria\'l…</option></select></label>'), s = e.querySelector('select'); L.forEach(function (o) { s.appendChild(new Option(o[1], o[0])); }); s.addEventListener('change', function () { if (s.value !== '') { fes(+s.value); fet(); } }); z.appendChild(e); }
    NOMS.forEach(function (n) { var b = T.crea('<button type="button" aria-pressed="' + (n === x.nom) + '">' + n + '</button>'); b.addEventListener('click', function () { posaNom(p, l, n); fet(); }); noms.appendChild(b); });
    d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = this.querySelector('input').value; if (v.trim()) { posaNom(p, l, v); fet(); } });
    if (C.length) tria('Parteix-la en dues. La segona comença al compàs', C.map(function (c) { return [c.b0 - x.model[0], c.num + ' (' + graus(p, c.b0, c.b1) + ')']; }), function (n) { parteix(p, l, n); });
    if (seg && seg[2] !== l) { var b = T.crea('<button type="button">Ajunta-la amb la següent (' + T.net(p.parts.noms[seg[2]]) + ')</button>'); b.addEventListener('click', function () { ajunta(p, i); fet(); }); z.appendChild(b); }
    if (altres.length) tria('És la mateixa part que', altres.map(function (y) { return [y.l, y.nom]; }), function (m) { fusiona(p, l, m); });
    d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); }); return d;
  }

  H.estructura = { NOMS: NOMS, te: te, copia: copia, lletres: lletres, propaga: propaga, marca: marca, repetida: repetida, quadra: quadra, posaNom: posaNom, ajunta: ajunta, parteix: parteix, fusiona: fusiona, notes: notes, pinta: pinta, full: full };
})(window.HARMONIA = window.HARMONIA || {});
