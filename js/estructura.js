// ════════════════════════════════════════════════════════
// js/estructura.js — La cançó per parts: a dalt, el mapa; a sota, els acords de cada part una sola vegada
//
// peça.parts = { trossos: [[b0, b1, l, to]…], noms, clares } (js/motor/parts.js): de la pulsació b0 a la b1 hi ha la part l, que es diu noms[l], pujada
// «to» semitons respecte de la primera vegada. Els acords de la peça hi són sempre sencers, de cap a cap; aquí només es decideix què s'ensenya.
// De cada part s'ensenya una vegada, el «model»: la que s'assembla més a totes les altres. Si una altra vegada és clarament diferent
// (clares: trossos [b0, b1) on ho diu el so; [b0, b1, 1), on ho ha dit l'usuari, que l'ha corregida a part o ho ha comprovat d'oïda), es diu a sota.
//
// Una gravació curta sovint no té parts, o en té una de sola, i és el mateix bucle unes quantes vegades: «volta» el troba, i també s'ensenya un sol cop.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos, T = H.taller, NOMS = ['Intro', 'Estrofa', 'Pretornada', 'Tornada', 'Pont', 'Instrumental', 'Final'];
  var SIGLES = { Intro: 'I', Estrofa: 'V', Pretornada: 'P', Tornada: 'C', Pont: 'B', Instrumental: 'S', Final: 'O' };

  // Una peça que és sempre el mateix: { n (compassos), s (on comença la primera volta; −1 si al compàs 1 li falta el primer temps), P (pulsacions d'una
  // volta), fi (on s'acaba la primera), vegades, resta (l'última torna a començar i no s'acaba) }, o null. Totes les voltes han de ser ben iguals
  function volta(p) {
    var L = p.acord.length, C = H.graella.compassos(p), s = !C.length ? 0 : C[0].num === 0 ? C[0].b1 : -p.fase, tot = Math.ceil((L - s) / p.compas), n, b;
    function igual(a, b) { return p.acord[a] === p.acord[b] && p.centre[a] === p.centre[b] && (p.matis[a] || '') === (p.matis[b] || '') && (p.baix[a] || 0) === (p.baix[b] || 0); }
    for (n = 1; n <= tot / 2; n++) { var P = n * p.compas; for (b = s + P; b < L; b++) if (!igual(b, Math.max(0, b - P))) break; if (b >= L) return { n: n, s: s, P: P, fi: s + P, vegades: Math.floor(tot / n), resta: tot % n > 0 }; }
    return null;
  }
  // Una sola part que es va repetint també és un bucle, si totes les vegades són iguals: el mapa no hi diria res
  function bucle(p) { return !te(p) || p.parts.trossos.every(function (t) { return t[2] === p.parts.trossos[0][2]; }) ? volta(p) : null; }
  function ambParts(p) { return te(p) && !bucle(p); }
  // La pulsació de la primera volta que correspon a la pulsació b
  function aLaPrimera(v, b) { return b < v.fi ? b : Math.max(0, v.s + (b - v.s) % v.P); }
  // El que s'ha canviat a la primera volta, de b0 a b1, val per a totes
  function propagaVolta(p, v, b0, b1) { for (var b = Math.max(b0, v.s, 0); b < b1; b++) for (var x = b + v.P; x < p.acord.length; x += v.P) { p.acord[x] = p.acord[b]; p.matis[x] = p.matis[b]; p.baix[x] = p.baix[b]; if (p.seguretat) p.seguretat[x] = p.seguretat[b]; } }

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
  // L'usuari ha corregit només aquesta vegada, o ha dit que no sona com les altres: a partir d'ara, si és diferent, és perquè ho és
  function marca(p, b0, b1) { if (p.parts && b1 > b0) p.parts.clares.push([b0, b1, 1]); }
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
  // La part l comença «k» compassos més enllà (o més enrere, si és negatiu): els que hi guanya o hi perd són de la que va davant. A totes les vegades, o
  // només a una (nomes: 0 és la primera). Si la cançó comença amb ella, els que se'n treuen són una part nova. Torna els trossos nous, o null si no es pot
  function mogudes(p, l, k, nomes) {
    var C = H.graella.compassos(p), V = p.parts.trossos, S = V.map(function (t) { return t.slice(); }), n = 0, nova = null, mal = false;
    S.forEach(function (t, j) {
      if (t[2] !== l || nomes !== undefined && nomes !== n++) return; var i = 0; while (i < C.length && C[i].b0 < t[0]) i++;
      if (i + k < 1 || i + k >= C.length) { mal = true; return; } t[0] = C[i + k].b0; if (j) S[j - 1][1] = t[0]; else nova = [0, t[0], p.parts.noms.length, 0];
    });
    if (nova) S.unshift(nova);
    return mal || S.some(function (t) { return t[1] - t[0] < p.compas && !V.some(function (v) { return v[0] === t[0] && v[1] === t[1]; }); }) ? null : S;
  }
  function mou(p, l, k, nomes) { var S = mogudes(p, l, k, nomes); if (!S) return false; p.parts.trossos = S; if (S[0][2] === p.parts.noms.length) posaNom(p, S[0][2], 'Intro'); neteja(p); return true; }
  function fusiona(p, l, m) { p.parts.trossos.forEach(function (t) { if (t[2] === l) t[2] = m; }); neteja(p); }

  // ── Textos ───────────────────────────────────────────────
  function vegades(n) { return n === 1 ? 'surt una vegada' : 'surt ' + n + ' vegades'; }
  function llista(L) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' i ' + L[L.length - 1]; }
  function graus(p, b0, b1) { var o = []; for (var b = b0; b < b1; b++) if (b === b0 || p.acord[b] !== p.acord[b - 1]) o.push(A.curt(p.acord[b], p.centre[b], H.graella.seguent(p, b))); return o.join(' '); }
  function clara(p, b) { var L = p.parts.clares.filter(function (c) { return b >= c[0] && b < c[1]; }); return L.filter(function (c) { return c[2]; })[0] || L[0]; }
  // De la pulsació a a la b, la vegada t no fa el mateix que el model, i és clar. pendent: i l'usuari encara no ho ha dit
  function difereix(p, m, t, a, b, pendent) {
    for (var k = a; k < b; k++) { var q = m[0] + k - t[0], L = [clara(p, k), clara(p, q)].filter(Boolean); if (L.length && p.acord[k] !== puja(p.acord[q], t[3] - m[3]) && !(pendent && L.some(function (c) { return c[2]; }))) return true; } return false;
  }
  // En què és clarament diferent una vegada del model: { compas (del model), graus } de cada compàs que no és igual, i si acaba abans
  function diferencies(p, C, m, t) {
    var D = []; C.forEach(function (c) {
      if (c.b0 < m[0] || c.b1 > m[1]) return; var a = t[0] + c.b0 - m[0], b = Math.min(t[1], a + c.b1 - c.b0); if (a < t[1] && difereix(p, m, t, a, b)) D.push({ num: c.num, graus: graus(p, a, b) });
    }); return D;
  }
  // El mateix, per comparar-ho d'oïda: { i (quina vegada), m0, m1 (pulsacions del model), t0, t1 (de l'altra), num, fi (compassos del model) }. Els compassos
  // seguits van junts, fins a quatre
  function perComparar(p, x) {
    var m = x.model, R = []; x.I.forEach(function (t, i) {
      var u = null; if (t !== m) H.graella.compassos(p).forEach(function (c) {
        if (c.b0 < m[0] || c.b1 > m[1]) return; var a = t[0] + c.b0 - m[0], b = Math.min(t[1], a + c.b1 - c.b0); if (a >= t[1] || !difereix(p, m, t, a, b, true)) return;
        if (u && u.m1 === c.b0 && b - u.t0 <= 4 * p.compas) { u.m1 = c.b1; u.t1 = b; u.fi = c.num; } else R.push(u = { i: i, m0: c.b0, m1: c.b1, t0: a, t1: b, num: c.num, fi: c.num });
      });
    }); return R;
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
  function sigla(x, i) { var w = x.nom.split(' '), s = SIGLES[w[0]] || w[0].charAt(0).toUpperCase(); return s + (w[1] && SIGLES[w[0]] ? '′' : s === 'V' && x.I.length > 1 ? i + 1 : ''); }
  // Tot el que sona, per ordre: { b0, b1, nom, sigla }. Les parts; si no n'hi ha, les voltes del bucle; si no, la peça sencera
  function seguit(p) {
    if (ambParts(p)) { var per = {}; lletres(p).forEach(function (x) { per[x.l] = x; }); return p.parts.trossos.map(function (t) { var x = per[t[2]]; return { b0: t[0], b1: t[1], nom: x.nom, sigla: sigla(x, x.I.indexOf(t)) }; }); }
    var v = volta(p), L = p.acord.length, R = [], i; if (!v) return [{ b0: 0, b1: L, nom: '', sigla: '' }];
    for (i = 0; v.s + i * v.P < L; i++) R.push({ b0: i ? v.s + i * v.P : 0, b1: Math.min(L, v.s + (i + 1) * v.P), nom: (i + 1) + 'a volta', sigla: String(i + 1), volta: true }); return R;
  }
  // op: { compara, toca(compas), segueix(element), salta(segon), escolta(segon, segon), edita(lletra), compara2(lletra) }. Torna { posa(segon o null) }, com
  // H.graella.pinta
  function pinta(el, p, op) {
    el.innerHTML = '<div class="mapa" role="group" aria-label="Mapa de la cançó"></div><p class="ajuda">Toca una part per sentir la cançó des d\'allà.</p><div class="parts"></div>'; el.classList.remove('graella');
    var L = lletres(p), C = H.graella.compassos(p), S = p.parts.trossos, M = el.firstChild, P = el.lastChild, per = {}, blocs = [], ara = null, linia = document.createElement('span'); linia.className = 'cursor';
    function quants(t) { return Math.max(1, Math.round((t[1] - t[0]) / p.compas)); }
    L.forEach(function (x) {
      per[x.l] = x; var d = T.crea('<section class="part"><div class="cap-part"><button type="button" class="nom-part"><b>' + T.net(sigla(x, -1).replace('0', '')) + '</b><span>' + T.net(x.nom) + '</span></button><span class="ajuda">' + vegades(x.I.length) + '</span><button type="button" class="enllac">Escolta-la</button></div><div class="gra-part"></div></section>');
      x.gr = H.graella.pinta(d.querySelector('.gra-part'), p, { compara: op.compara, toca: op.toca, segueix: op.segueix, des: x.model[0], fins: x.model[1] }); x.el = d;
      notes(p, C, x).forEach(function (n) { var q = document.createElement('p'); q.className = 'ajuda nota-part'; q.textContent = n; d.appendChild(q); });
      if (op.compara2 && perComparar(p, x).length) { var o = T.crea('<button type="button">Compara-ho d\'oïda</button>'); o.addEventListener('click', function () { op.compara2(x.l); }); d.appendChild(o); }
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

  // El bucle, un sol cop. Torna { posa(segon o null) }, com els altres
  function pintaVolta(el, p, v, op) {
    el.innerHTML = ''; el.classList.remove('graella'); var d = document.createElement('div'); el.appendChild(d);
    var gr = H.graella.pinta(d, p, { compara: op.compara, toca: op.toca, segueix: op.segueix, des: 0, fins: v.fi });
    return { posa: function (s) {
      if (s === null || s < p.temps[Math.max(0, v.fi)]) return gr.posa(s); var b = v.fi, L = p.acord.length; while (b < L - 1 && p.temps[b + 1] <= s) b++; var q = aLaPrimera(v, b);
      gr.posa(p.temps[q] + (p.temps[q + 1] - p.temps[q]) * Math.min(0.999, (s - p.temps[b]) / (p.temps[b + 1] - p.temps[b])));
    } };
  }
  function diuVolta(v) { return 'Es repeteix ' + v.vegades + ' vegades' + (v.resta ? ', i al final torna a començar' : ''); }

  // El full d'una part: com es diu, i on comença i s'acaba. canvia(t): s'ha canviat alguna cosa; t, si s'ha mogut on comença, el segon d'ara
  function full(p, l, canvia) {
    var x = lletres(p).filter(function (y) { return y.l === l; })[0], i = p.parts.trossos.indexOf(x.I[0]), C = H.graella.compassos(p).filter(function (c) { return c.b0 > x.model[0] && c.b1 <= x.model[1]; }), seg = p.parts.trossos[i + 1], altres = lletres(p).filter(function (y) { return y.l !== l; });
    var d = T.obreFull('<div class="full" role="dialog" aria-label="Canvia aquesta part"><div class="cap"><strong>' + T.net(x.nom) + '</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div><p>Com es diu aquesta part?</p><div class="matisos"></div><form class="fila"><input class="curt" aria-label="Un altre nom" placeholder="Un altre nom" maxlength="24"><button type="submit">Posa\'l</button></form><p class="ajuda">Si no comença o no s\'acaba on toca:</p><div class="junts-part"></div></div>');
    var noms = d.querySelector('.matisos'), z = d.querySelector('.junts-part');
    function fet(t) { d.tanca(); canvia(t); }
    function tria(text, L, fes) { var e = T.crea('<label>' + T.net(text) + '<select><option value="">Tria\'l…</option></select></label>'), s = e.querySelector('select'); L.forEach(function (o) { s.appendChild(new Option(o[1], o[0])); }); s.addEventListener('change', function () { if (s.value !== '') { fes(+s.value); fet(); } }); z.appendChild(e); }
    // On comença. Si surt més d'una vegada, es mou a totes o només en una: els compassos que es poden triar són els del voltant d'aquella vegada
    function comenca() {
      var e = T.crea('<div class="mou"><label>Comença al compàs<select></select></label>' + (x.I.length > 1 ? '<label>i això val per a<select><option value="">totes les vegades</option>' + x.I.map(function (t, j) { return '<option value="' + j + '">la ' + (j + 1) + 'a vegada (' + H.youtube.rellotge(p.temps[t[0]]) + ')</option>'; }).join('') + '</select></label>' : '') + '</div>'), S = e.querySelectorAll('select'), on = S[0], quina = S[1], K = H.graella.compassos(p);
      function nomes() { return quina && quina.value !== '' ? +quina.value : undefined; }
      function omple() {
        var n = nomes(), t = n === undefined ? x.model : x.I[n], i = 0, k; while (i < K.length && K[i].b0 < t[0]) i++; on.innerHTML = '';
        for (k = -12; k <= 12; k++) if (K[i + k] && (!k || mogudes(p, l, k, n))) on.appendChild(new Option((K[i + k].num || '0') + ' (' + graus(p, K[i + k].b0, K[i + k].b1) + ')', k, !k, !k)); on.disabled = on.length < 2;
      }
      on.addEventListener('change', function () { var n = nomes(), t = n === undefined ? x.model : x.I[n], i = 0; while (K[i].b0 < t[0]) i++; t = p.temps[K[i + +on.value].b0]; if (mou(p, l, +on.value, n)) fet(t); });
      if (quina) quina.addEventListener('change', omple); omple(); z.appendChild(e); z.appendChild(T.crea('<p class="ajuda">El que guanya o perd aquesta part ho perd o ho guanya la que va davant.</p>'));
    }
    NOMS.forEach(function (n) { var b = T.crea('<button type="button" aria-pressed="' + (n === x.nom) + '">' + n + '</button>'); b.addEventListener('click', function () { posaNom(p, l, n); fet(); }); noms.appendChild(b); });
    d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = this.querySelector('input').value; if (v.trim()) { posaNom(p, l, v); fet(); } });
    comenca();
    if (C.length) tria('Parteix-la en dues. La segona comença al compàs', C.map(function (c) { return [c.b0 - x.model[0], c.num + ' (' + graus(p, c.b0, c.b1) + ')']; }), function (n) { parteix(p, l, n); });
    if (seg && seg[2] !== l) { var b = T.crea('<button type="button">Ajunta-la amb la següent (' + T.net(p.parts.noms[seg[2]]) + ')</button>'); b.addEventListener('click', function () { ajunta(p, i); fet(); }); z.appendChild(b); }
    if (altres.length) tria('És la mateixa part que', altres.map(function (y) { return [y.l, y.nom]; }), function (m) { fusiona(p, l, m); });
    d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); }); return d;
  }

  // Les diferències d'una part, comparades d'oïda una per una: sona una vegada i després l'altra, i l'usuari diu si fan el mateix.
  // op: { escolta(segon, segon, despres), atura(), canvia(acords) → s'ha respost; acords: n'ha canviat algun }
  function fullCompara(p, l, op) {
    var fetes = 0;
    function posa(a, b, q) { p.acord[a] = puja(p.acord[b], q); p.matis[a] = p.matis[b]; p.baix[a] = p.baix[b]; if (p.seguretat) p.seguretat[a] = 1; }
    function seguent() {
      var x = lletres(p).filter(function (y) { return y.l === l; })[0], L = x ? perComparar(p, x) : [], vell = document.querySelector('.full'), u = L[0]; if (!u) { if (vell) vell.tanca(); return; }
      var m = x.model, t = x.I[u.i], q = t[3] - m[3], A = [[x.I.indexOf(m), u.m0, u.m0 + u.t1 - u.t0, u.m1], [u.i, u.t0, u.t1, u.t1]].sort(function (a, b) { return a[0] - b[0]; }), im = x.I.indexOf(m), un = u.num === u.fi;
      var d = T.obreFull('<div class="full" role="dialog" aria-label="Compara d\'oïda"><div class="cap"><strong>' + T.net(x.nom) + (un ? ', compàs ' + u.num : ', compassos ' + u.num + (u.fi - u.num > 1 ? '–' : ' i ') + u.fi) + '</strong><span class="ajuda">' + (fetes + 1) + ' de ' + (fetes + L.length) + '</span><button type="button" class="enllac" data-q="tanca">Tanca</button></div><p>Sonen una rere l\'altra. Fan el mateix?</p><div class="oida"></div><div class="fila"></div></div>'), z = d.querySelector('.oida'), f = d.querySelector('.fila'), F = [];
      // Si abans hi ha un compàs de la mateixa part, també sona: el canvi se sent millor si se sap d'on ve
      function sona(j, seg) { var a = A[j][1], abans = u.m0 - m[0] >= p.compas ? p.compas : 0; F.forEach(function (e, k) { e.classList.toggle('sona', k === j); }); op.escolta(p.temps[a - abans], p.temps[A[j][2]], seg); }
      function totes() { sona(0, function () { if (d.isConnected) sona(1); }); }
      function respon(fes) { op.atura(); if (fes) fes(); else marca(p, u.t0, u.t1); fetes++; op.canvia(!!fes); seguent(); }
      A.forEach(function (v, j) { var e = T.crea('<div><button type="button">▶ ' + (v[0] + 1) + 'a vegada</button><div class="gra-part"></div></div>'); z.appendChild(e); H.graella.pinta(e.lastChild, p, { des: v[1], fins: v[3] }); e.firstChild.addEventListener('click', function () { sona(j); }); F.push(e); });
      function comModel() { for (var k = u.t0; k < u.t1; k++) posa(k, u.m0 + k - u.t0, q); }
      // Com l'altra: el model, i les vegades que feien el mateix que el model
      function comAltra() { for (var k = u.t0; k < u.t1; k++) { var b = u.m0 + k - u.t0, vell = p.acord[b]; germanes(p, b).concat([[b, 0]]).forEach(function (g) { if (g[0] !== k && p.acord[g[0]] === puja(vell, g[1])) posa(g[0], k, g[1] - q); }); } }
      [['No, són diferents', null]].concat(A.map(function (v) { return ['Sí, com la ' + (v[0] + 1) + 'a', v[0] === im ? comModel : comAltra]; })).forEach(function (r) { var b = T.crea('<button type="button">' + r[0] + '</button>'); b.addEventListener('click', function () { respon(r[1]); }); f.appendChild(b); });
      var e = T.crea('<button type="button" class="enllac">Torna-les a sentir</button>'); e.addEventListener('click', totes); f.appendChild(e);
      d.querySelector('[data-q=tanca]').addEventListener('click', function () { op.atura(); d.tanca(); }); d.mostra(u.num); totes();
    }
    seguent();
  }

  H.estructura = { NOMS: NOMS, te: te, volta: volta, bucle: bucle, ambParts: ambParts, propagaVolta: propagaVolta, pintaVolta: pintaVolta, diuVolta: diuVolta, seguit: seguit, copia: copia, lletres: lletres, propaga: propaga, marca: marca, repetida: repetida, quadra: quadra, posaNom: posaNom, ajunta: ajunta, parteix: parteix, fusiona: fusiona, mogudes: mogudes, mou: mou, notes: notes, perComparar: perComparar, fullCompara: fullCompara, pinta: pinta, full: full };
})(window.HARMONIA = window.HARMONIA || {});
