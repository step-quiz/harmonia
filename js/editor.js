// ════════════════════════════════════════════════════════
// js/editor.js — La proposta del motor, i l'usuari que la confirma, la corregeix o la matisa
//
// El fan servir ?solution=1 i ?learn=1. Es veu com una partitura: el títol, una línia de dades (centre, compassos i dubtes) i els acords. Si la cançó té
// parts (js/estructura.js), cada una s'ensenya un sol cop, i el que s'hi canvia val per a totes les vegades que surt; «Sencera» ensenya la cançó compàs a
// compàs. Una gravació curta sense parts, si és un bucle, també s'ensenya un sol cop. Com es veu tot plegat ho diuen els ajustos (js/ajustos.js).
// Tocant una dada s'entra a la seva pregunta. Al mode learn, «Repassa la proposta» les fa totes tres seguides:
//   centre      sona un tros de cançó i l'acord de repòs; és aquest, o se'n proven d'altres de la mateixa manera
//   compassos   sonen amb la pulsació; si no quadren, l'usuari els marca amb el dit o els ajusta
//   acords      els dubtes, un per un
// Si el motor dubta del centre, la pregunta és a sobre dels acords, perquè tots els graus en depenen: es prova cada centre i es confirma.
// Un acord dubtós porta el marc ratllat: en tocar-lo, se'n senten les alternatives. Qualsevol altre compàs es toca per corregir-lo o matisar-lo.
// Tot el que es canvia es pot desfer, i res no és obligatori.
//
// canço: { id, titol, quan, resultat, op, peça, revisio, primer, … }. Si no té peça, s'agafa la proposta (resultat).
// primer: { versio, bpm, compas, fase, centre, tempos } de la primera proposta, abans de cap ajust: diu en què s'equivocava el motor.
// op: { gravacio (null si no hi ha l'àudio), video ({ id, inici }: si no hi ha l'àudio, la cançó se sent des d'aquest vídeo), desa(canço), extra(el, canço, ui) → posa més coses sota la graella,
//       titol(): el que es veu a dalt · escriuTitol(text), opcional: es pot canviar allà mateix · buit: el que hi diu si no en té
//       repassa: hi ha el botó «Repassa la proposta»
//       compara(canço) → { acord, centre } del motor per pulsació, o null }
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos, T = H.taller, S = H.estructura;

  function proposta(r) { return completa({ temps: r.temps.slice(), acord: r.acord.slice(), centre: r.centre.slice(), matis: r.matis && r.matis.slice(), baix: r.baix && r.baix.slice(), seguretat: r.seguretat.slice(), compas: r.compas, fase: r.fase, parts: S.copia(r.parts) }); }
  function centrePrincipal(p) { var v = {}, m = p.centre[0]; p.centre.forEach(function (k) { v[k] = (v[k] || 0) + 1; if (v[k] > v[m]) m = k; }); return m; }
  // Per la compatibilitat amb peces i resultats desats abans que hi hagués matisos
  function completa(p) { ['matis', 'baix'].forEach(function (c) { if (!p[c]) p[c] = p.acord.map(function () { return c === 'baix' ? 0 : ''; }); }); return p; }
  // Fins a tres centres que també podrien ser: els següents del motor i, sempre, el relatiu
  function altresCentres(k, r) { var rel = k < 12 ? (k + 9) % 12 + 12 : (k - 9) % 12, L = [rel]; (r ? r.centres : []).forEach(function (c) { if (c[0] !== k && L.indexOf(c[0]) < 0) L.push(c[0]); }); return L.slice(0, 3); }

  function obre(el, c, op) {
    var g = op.gravacio, r = c.resultat, gr = null, so = null, vol = null, piano = null, vid = null; c.peça = completa(c.peça || proposta(r)); c.op = c.op || {}; c.revisio = c.revisio || revisioNova();
    var p = c.peça, k0 = centrePrincipal(p); if (!c.primer && r) c.primer = { versio: r.versio, bpm: r.bpm, compas: r.compas, fase: r.fase, centre: centrePrincipal(r), tempos: r.ppm ? [r.ppm].concat(r.tempos || []) : null }; if (c.revisio.dubtes === null) c.revisio.dubtes = quants();
    el.innerHTML = '<section class="resultat"><div class="cap-canço"><div class="titol-canço"></div><button type="button" class="obre-ajustos" aria-label="Com ho vols veure">' + A.icona('ajustos') + '</button></div><div class="linia-dades"></div><div class="fila repas"></div><p class="avis consell" hidden></p><p class="ajuda sense-so" hidden></p><div class="quin-centre"></div><div class="vista"></div><div class="video-canço" hidden></div><div class="gra"></div><p class="ajuda marcats"></p><details class="escriu"><summary>Com es corregeix?</summary><p class="ajuda" data-q="com"></p></details><div class="extra"></div></section>';
    function $(s) { return el.querySelector(s); }
    var sec = el.firstChild;

    // El motor també es carrega a la pàgina (ja és a la memòria cau del navegador): serveix per proposar el baix d'un acord que es canvia
    T.motorAqui().catch(function () { /* sense el motor, l'acord nou queda amb la fonamental al baix */ });
    function baix(b0, b1, a) { return T.baix(p, r, b0, b1, a); }
    // Hi ha manera de sentir la cançó?
    function seSent() { return !!g || !!vid && vid.hiEs(); }
    // Els dubtes que es poden preguntar: calen les alternatives del motor i la cançó per sentir-los
    function perParts() { return A.val('vista') === 'parts' && S.ambParts(p); }
    function grups() { var v = A.val('vista') === 'parts' && S.bucle(p); return seSent() && r && r.altres ? T.dubtes(p, r, perParts() ? function (b) { return S.repetida(p, b); } : v ? function (b) { return b >= v.fi; } : null) : []; }
    function quants() { return grups().length; }
    function boto(text, fes, classe) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (classe) b.className = classe; b.addEventListener('click', fes); return b; }

    // Els centres entre els quals el motor dubta (el proposat, primer), mentre no s'hagi dit quin és; null si n'està segur
    function centresDubtosos() { return !c.revisio.centre && r && r.dubteCentre && r.dubteCentre.length ? [centrePrincipal(r)].concat(r.dubteCentre) : null; }
    function llista(L) { L = L.map(A.centre); return L.slice(0, -1).join(', ') + ' o ' + L[L.length - 1]; }
    function pintaTitol() { var x = $('.titol-canço').firstChild; if (x && x.tagName === 'INPUT') { if (document.activeElement !== x) x.value = op.titol(); } else if (x) x.textContent = op.titol(); }
    function posaTitol() {
      var x = document.createElement(op.escriuTitol ? 'input' : 'h2'); if (op.escriuTitol) { x.setAttribute('aria-label', 'Títol'); x.placeholder = op.buit; x.addEventListener('input', function () { op.escriuTitol(x.value); }); x.addEventListener('keydown', function (e) { if (e.key === 'Enter') x.blur(); }); }
      $('.titol-canço').appendChild(x); pintaTitol();
    }
    function pintaPassos() {
      var d = $('.linia-dades'), n = quants(), varis = p.centre.some(function (x) { return x !== p.centre[0]; }), dc = centresDubtosos(), D = []; d.innerHTML = '';
      function dada(text, titol, fes) { var b = boto(text, fes); b.setAttribute('aria-label', titol + ': ' + text); D.push(b); return b; }
      dada(A.centre(k0) + (varis ? ', amb canvis' : '') + (dc ? '?' : ''), 'Centre tonal', function () { fullCentre(); });
      if (g) dada(p.compas + '/4' + (r ? ' a ' + Math.round(r.bpm) : ''), 'Compassos', function () { fullCompassos(); });
      if (n) dada(n + (n === 1 ? ' dubte' : ' dubtes'), 'Acords', function () { fullAcords(); }).insertAdjacentHTML('afterbegin', '<i class="mostra"></i>');
      D.forEach(function (b, i) { if (i) d.appendChild(document.createTextNode(' · ')); d.appendChild(b); });
      var f = $('.repas'); f.innerHTML = ''; if (op.repassa && g && !(c.revisio.centre && c.revisio.compassos && !n)) f.appendChild(boto('Repassa la proposta', repassa, 'gros'));
      pintaQuinCentre(dc);
      $('.marcats').textContent = !el.querySelector('.gra .dubte') ? '' : 'El marc ratllat vol dir que l\'acord no és segur.' + (n ? ' Toca\'l per sentir-ne les alternatives.' : '');
      $('.sense-so').hidden = seSent(); $('.sense-so').textContent = (op.video ? 'No s\'ha pogut obrir el vídeo de YouTube.' : 'D\'aquesta cançó no n\'hi ha la gravació.') + ' Només en pots sentir els acords i la pulsació.';
    }
    // La pregunta del centre, a sobre dels acords. Cada botó el fa sentir i canvia els graus; mentre no es confirma, es pot anar provant
    function pintaQuinCentre(L) {
      var z = $('.quin-centre'); z.innerHTML = ''; if (!L) return;
      z.innerHTML = '<strong>On descansa la cançó?</strong><div class="fila"></div><p class="ajuda">Toca\'ls per sentir-los. Els graus surten del centre que triïs.</p>'; var f = z.querySelector('.fila');
      L.forEach(function (k) { var b = boto('▶ ' + A.centre(k), function () { if (k !== k0) { p.centre = p.centre.map(function (x) { return x === k0 ? k : x; }); canvia(); } sentCentre(k); var y = $('.quin-centre [data-k="' + k + '"]'); if (y) y.focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', k === k0); b.dataset.k = k; f.appendChild(b); });
      f.appendChild(boto('Confirma-ho', function () { so.atura(); c.revisio.centre = quinCentre(k0); desa(); pintaPassos(); }, 'enllac'));
    }
    function quinCentre(k) { return k === (c.primer ? c.primer.centre : k0) ? 'confirmat' : 'canviat'; }
    // Les tres preguntes seguides; se salta les que ja tenen resposta. Primer els compassos: si no quadren, el centre i els acords tampoc
    function repassa() {
      if (g && !c.revisio.compassos) return fullCompassos(repassa);
      if (!c.revisio.centre) return fullCentre(repassa);
      if (quants()) return fullAcords();
      acabat();
    }
    // El so que ha arribat no és prou bo: val més repetir la gravació que corregir-ho tot
    function consell() {
      var z = $('.consell'), s = c.so && c.so.saturat >= 0.08, u = 0, i, L = r ? r.seguretat.length : 0; for (i = 0; i < L; i++) if (r.seguretat[i] < 0.6) u++;
      z.hidden = !(s || L && u > 0.35 * L); if (z.hidden) return;
      z.textContent = s ? 'El so ha arribat massa fort, i els pics han quedat retallats. Si pots, abaixa el volum i torna-ho a gravar.' : 'Hi ha molts dubtes, perquè el so no ha arribat prou net. Si pots, torna-ho a gravar amb el volum a la meitat o amb un altaveu extern.';
    }
    // Repàs fet: el que ve ara és a sota de la graella
    function acabat() { var x = $('.extra h2') || $('.extra label'); if (x) x.scrollIntoView({ block: 'start' }); }
    function pregunta(titol, html, seg) { var d = T.obreFull('<div class="full" role="dialog" aria-label="' + titol + '"><div class="cap"><strong>' + titol + '</strong><button type="button" class="enllac" data-q="tanca">Tanca</button></div>' + html + '<div class="fila"></div></div>'); setTimeout(function () { d.mostra(1); }, 0); d.querySelector('[data-q=tanca]').addEventListener('click', function () { so.atura(); d.tanca(); }); return d; }

    // Vuit segons de cançó que acaben en l'acord k (millor si hi arriba des del seu cinquè grau) i, després, l'acord k sol
    function sentCentre(k) {
      var L = p.acord.length, m = 0, lloc = -1, b, v;
      for (b = 1; b < L; b++) if (p.acord[b] === k && p.acord[b - 1] !== k) { v = 1 + (p.acord[b - 1] === (k + 7) % 12 ? 1 : 0) + p.seguretat[b] + p.seguretat[b - 1] + (p.temps[b] > 6 ? 0.5 : 0); if (v > m) { m = v; lloc = b; } }
      var t1 = lloc < 0 ? Math.min(p.temps[L], p.temps[0] + 8) : p.temps[Math.min(L, lloc + 2)]; so.tros(Math.max(p.temps[0], t1 - 8), t1, 'canço', k);
    }
    function posaCentre(k, d, seg) {
      var nou = k !== k0; if (nou) p.centre = p.centre.map(function (x) { return x === k0 ? k : x; });
      c.revisio.centre = quinCentre(k); so.atura(); d.tanca(); if (nou) canvia(); else { desa(); pintaPassos(); } if (seg) seg();
    }
    // El motor en dubta: es trien d'oïda. El primer és el de la proposta
    function fullTriaCentre(seg, L) {
      var k = L.indexOf(k0) < 0 ? L[0] : k0, d = pregunta('Quin és el centre tonal?', '<p class="ajuda">Podria ser ' + llista(L) + '. Toca\'ls: sentiràs un tros de la cançó i, després, l\'acord. Amb quin acord podria acabar la cançó?</p><div class="centres"></div>'), h = d.querySelector('.centres'), f = d.querySelector('.fila');
      function tria(x) { k = x; Array.prototype.forEach.call(h.children, function (b, i) { b.setAttribute('aria-pressed', L[i] === k); }); sentCentre(k); }
      L.forEach(function (x) { h.appendChild(boto(A.centre(x), function () { tria(x); })); });
      var be = boto(seg ? 'Confirma i segueix' : 'Confirma', function () { posaCentre(k, d, seg); }, 'gros'); be.dataset.q = 'be'; f.appendChild(be); f.appendChild(boto('Torna-ho a sentir', function () { sentCentre(k); }));
      f.appendChild(boto('És un altre centre', function () { fullCentre(seg, k); }, 'enllac')); tria(k);
    }
    // k: el centre que es prova. Tocar-ne un altre fa la mateixa pregunta amb l'altre
    function fullCentre(seg, k) {
      if (k === undefined) { var dc = centresDubtosos(); if (dc) return fullTriaCentre(seg, dc); k = k0; }
      var d = pregunta('El centre tonal és ' + A.centre(k) + '?', '<p class="ajuda">Sentiràs un tros de la cançó i, després, l\'acord ' + A.acord(k, k) + '. La cançó hi podria acabar?</p>'), f = d.querySelector('.fila');
      f.appendChild(boto('Sí', function () { posaCentre(k, d, seg); }, 'gros'));
      f.appendChild(boto('Torna-ho a sentir', function () { sentCentre(k); }));
      var t = document.createElement('p'), h = document.createElement('div'), s = document.createElement('select'), i; t.className = 'ajuda'; t.textContent = 'Compara-ho amb un altre centre:'; h.className = 'fila'; d.appendChild(t); d.appendChild(h);
      [k0].concat(altresCentres(k0, r)).filter(function (x) { return x !== k; }).slice(0, 3).forEach(function (a) { h.appendChild(boto(A.centre(a), function () { fullCentre(seg, a); })); });
      s.setAttribute('aria-label', 'Un altre centre'); s.appendChild(new Option('Un altre…', '')); for (i = 0; i < 24; i++) s.appendChild(new Option(A.centre(i), i)); s.addEventListener('change', function () { if (s.value !== '') fullCentre(seg, +s.value); }); h.appendChild(s);
      sentCentre(k);
    }
    function sentPols() { so.tros(p.temps[0], Math.min(p.temps[p.temps.length - 1], p.temps[0] + 20), 'canço i pols'); }
    function fullCompassos(seg) {
      var d = pregunta('Els compassos quadren?', '<p class="ajuda" data-q="diu">El so agut ha de caure al primer temps de cada compàs.</p>'), f = d.querySelector('.fila');
      f.appendChild(boto('Sí', function () { var q = c.primer; c.revisio.compassos = !q || r.bpm === q.bpm && p.compas === q.compas && p.fase === q.fase ? 'confirmat' : 'canviat'; so.atura(); d.tanca(); desa(); pintaPassos(); if (seg) seg(); }, 'gros')); f.appendChild(boto('Torna-ho a sentir', sentPols));
      var tempo = r.ppm || r.bpm; d.appendChild(T.ajustos(p.compas, tempo, c.primer && c.primer.tempos, function (que) { if (que === 'marca') return fullMarca(seg); ajusta(que, d.querySelector('[data-q=diu]'), function () { d.tanca(); fullCompassos(seg); }); })); sentPols();
    }
    // Els compassos, marcats amb el dit: sona la cançó i cada toc és un primer temps. L'instant es pren en prémer, no en deixar anar
    function fullMarca(seg) {
      var U = [], d = pregunta('Marca els compassos', '<p class="ajuda">Sona la cançó. Toca el botó cada vegada que comenci un compàs. Amb cinc o sis tocs n\'hi ha prou.' + (c.revisio.tocada ? ' Es tornarà a fer la proposta i es perdran les teves correccions.' : '') + '</p><button type="button" class="tocs">Comença un compàs</button><p class="ajuda" role="status"></p>'), b = d.querySelector('.tocs'), diu = d.querySelector('[role=status]'), f = d.querySelector('.fila');
      var fi = boto('Fet', function () { var x = (U[U.length - 1] - U[0]) / (U.length - 1); if (x < 0.8 || x > 8) { diu.textContent = 'Els tocs no semblen compassos: n\'hi ha un cada ' + String(Math.round(x * 10) / 10).replace('.', ',') + ' segons. Torna a començar.'; return; } c.op = { uns: U, compassos: [p.compas] }; so.atura(); fi.disabled = true; diu.textContent = 'Refent la proposta…'; torna(function () { fullCompassos(seg); }); }, 'gros');
      function compta() { fi.disabled = U.length < 4; diu.textContent = !U.length ? 'Encara no has marcat cap compàs.' : U.length === 1 ? '1 compàs' : U.length + ' compassos'; }
      function comença() { U = []; compta(); so.tros(0, p.temps[p.temps.length - 1], 'canço'); }
      function toc() { if (!so.sona()) return; var t = Math.round(so.ara() * 1000) / 1000; if (U.length && t - U[U.length - 1] < 0.3) return; U.push(t); compta(); }
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); toc(); }); b.addEventListener('click', function (e) { if (e.detail === 0) toc(); });   // detail 0: amb el teclat
      f.appendChild(fi); f.appendChild(boto('Torna a començar', comença)); comença();
    }
    // El compàs que s'ha tocat: si té un acord dubtós, es pregunta aquell dubte; si no, es corregeix
    function tocaCompas(co) {
      function hiEs(t) { return t.b0 < co.b1 && t.b1 > co.b0; }
      var L = grups().filter(function (x) { return x.some(hiEs); }).map(function (x) { return x.filter(hiEs).concat(x.filter(function (t) { return !hiEs(t); })); }); if (L.length) fullAcords(L); else corregeix(co);
    }
    function fullAcords(L) {
      T.revisa({ peça: p, resultat: r, grups: L || grups(), canvia: tocaPart, baix: baix, escolta: function (a, b, m) { so.tros(a, b, m); }, corregeix: corregeix, acaba: function () { var n = quants(); c.revisio.revisats = Math.max(0, c.revisio.dubtes - n); so.atura(); desa(); pintaPassos(); if (!L && op.repassa && !n && c.revisio.centre && c.revisio.compassos) acabat(); } });
    }
    function toca() { c.revisio.tocada = true; canvia(); }
    // Quan cada part es veu un sol cop, el que s'hi canvia es canvia a totes les vegades que surt
    function tocaPart(b0, b1) { if (perParts()) S.propaga(p, b0, b1); else if (vol) S.propagaVolta(p, vol, b0, b1); else S.marca(p, b0, b1); toca(); }
    function comparaPart(l) { S.fullCompara(p, l, { escolta: function (a, b, despres) { so.tros(a, b, 'canço', undefined, despres); }, atura: function () { so.atura(); }, canvia: function (acords) { c.revisio.comparades = (c.revisio.comparades || 0) + 1; if (acords) c.revisio.tocada = true; canvia(); } }); }
    function corregeix(co) { return T.full({ peça: p, compas: co, canvia: tocaPart, baix: baix, escolta: function (a, b) { so.tros(a, b, seSent() ? 'canço i acords' : 'acords'); } }); }
    function mira(v) { A.posa('vista', v); pinta(); pintaPassos(); }
    function pinta() {
      var o = { compara: op.compara && op.compara(c), toca: tocaCompas, segueix: T.acompanya }, te = S.ambParts(p), v = $('.vista'), b = S.bucle(p), z = $('.gra'), al = boto('', obrePiano, 'al-piano'); v.innerHTML = ''; vol = A.val('vista') === 'parts' ? b : null;
      if (te) v.appendChild(A.commutador('Què es veu', [['parts', 'Per parts'], ['sencera', 'Sencera']], A.val('vista'), mira));
      if (b) { var t = document.createElement('p'); t.innerHTML = '<strong>' + S.diuVolta(b) + '</strong>'; t.appendChild(boto(vol ? 'Mostra-ho tot' : 'Mostra una sola volta', function () { mira(vol ? 'sencera' : 'parts'); }, 'enllac')); v.appendChild(t); }
      al.innerHTML = A.icona('acords') + 'Al piano'; v.appendChild(al);
      if (perParts()) { o.salta = function (t) { so.desDe(t); }; o.escolta = function (a, b) { so.part(a, b); }; o.edita = function (l) { S.full(p, l, function (t) { c.revisio.parts = true; canvia(); if (seSent() && t !== undefined) so.tros(t, t + 8, 'canço'); }); }; if (seSent()) o.compara2 = comparaPart; }
      gr = perParts() ? S.pinta(z, p, o) : vol ? S.pintaVolta(z, p, vol, o) : H.graella.pinta(z, p, o);
      $('[data-q=com]').textContent = (perParts() ? 'Toca un compàs per corregir-lo: canviarà a totes les vegades que surt la part. Toca el nom d\'una part per canviar-lo, o per partir-la o ajuntar-la amb una altra.' : vol ? 'Toca un compàs per corregir-lo: canviarà a totes les voltes.' : 'Toca un compàs per corregir-lo o matisar-lo.' + (te ? ' Aquí només canvia aquell compàs.' : '')) + (r && r.matis ? ' Les sèptimes i els acords suspesos només hi surten quan se senten prou clars: si en falta algun, el pots posar tu.' : '');
    }
    function obrePiano() { gr.posa(null); piano = H.piano.obre({ peça: p, seguit: S.seguit(p), titol: op.titol() || op.buit || '', so: so, tanca: function () { piano = null; } }); }
    // El tros que es repeteix quan s'encén «Repeteix»: la part, o la volta, on hi ha el segon t
    function rang(t) { var L = S.seguit(p), i = L.length - 1; while (i && p.temps[L[i].b0] > t + 0.05) i--; return [p.temps[L[i].b0], p.temps[L[i].b1]]; }
    // Desfer: de cada canvi es guarda com estava tot abans, fins a 60 vegades. El resultat del motor no canvia mai per dins: n'hi ha prou amb recordar quin era
    var pila = [], foto = null, bDesfes = boto('', desfes, 'icona'); bDesfes.dataset.q = 'desfes'; bDesfes.innerHTML = A.icona('desfes') + 'Desfés';
    function fotografia() { var q = Object.assign({}, p, { parts: S.copia(p.parts) }); ['temps', 'acord', 'centre', 'matis', 'baix', 'seguretat'].forEach(function (k) { if (q[k]) q[k] = q[k].slice(); }); return { r: r, op: c.op, revisio: Object.assign({}, c.revisio), peça: q }; }
    function desfes() {
      var s = pila.pop(), f = document.querySelector('.full'), V = {}; if (!s) return; if (f) { f.enTancar = null; f.tanca(); } so.atura();
      el.querySelectorAll('.gra .compas').forEach(function (x) { V[x.getAttribute('data-num')] = x.textContent; });
      r = c.resultat = s.r; c.op = s.op; c.revisio = s.revisio; p = c.peça = s.peça; foto = null; canvia();
      // Que es vegi on era: els compassos que han tornat enrere queden marcats, i el primer, a la vista
      var Z = Array.prototype.filter.call(el.querySelectorAll('.gra .compas'), function (x) { return V[x.getAttribute('data-num')] !== x.textContent; }); if (!Z.length || Z.length > 12) return;
      Z.forEach(function (x) { x.classList.add('desfet'); }); var y = Z[0].getBoundingClientRect(); if (y.top < 10 || y.bottom > innerHeight - 90) Z[0].scrollIntoView({ block: 'center' });
    }
    function desa() { if (foto) foto.revisio = Object.assign({}, c.revisio); op.desa(c); }
    function canvia() { if (foto) { pila.push(foto); if (pila.length > 60) pila.shift(); } k0 = centrePrincipal(p); pinta(); pintaPassos(); if (so) so.refes(); foto = fotografia(); bDesfes.hidden = !pila.length; desa(); }
    // Amb un altre compàs, el motor torna a buscar els acords. Si ja n'hi ha de corregits, no es llencen sense avisar
    var avisat = null;
    function ajusta(que, avis, fet) {
      var mou = que === 'abans' || que === 'despres' || que === 'mig', f = (p.fase + (que === 'abans' ? 1 : que === 'mig' ? 2 : p.compas - 1)) % p.compas;
      if (mou && c.revisio.tocada) { p.fase = f; S.quadra(p); canvia(); return fet(); }
      if (c.revisio.tocada && avisat !== que) { avisat = que; avis.textContent = 'Es tornarà a fer la proposta i es perdran les teves correccions. Torna a prémer el botó si és el que vols.'; return; }
      avisat = null; var vell = c.op, nou = vell.uns ? { uns: vell.uns } : { ppm: r.ppm || r.bpm }; if (!vell.uns && r.meitat !== undefined) nou.meitat = r.meitat;
      if (mou) { nou.compassos = [p.compas]; nou.fase = f; nou.t0 = p.temps[0]; } else if (que === 'compas') nou.compassos = [p.compas === 4 ? 3 : 4]; else { var x = que / nou.ppm; nou = { ppm: que }; if (x === 2 || x === 0.5) nou.compassos = [p.compas]; }      // la meitat i el doble, amb el mateix compàs; amb un altre tempo, el tria el motor
      c.op = nou;
      so.atura(); avis.textContent = 'Refent la proposta…'; torna(fet);
    }
    function torna(fet) {
      T.analitza(g, c.op).then(function (x) { var k = k0, fix = c.revisio.centre; r = c.resultat = x; p = c.peça = proposta(x); if (fix) p.centre = p.centre.map(function () { return k; }); c.revisio.dubtes = quants(); c.revisio.revisats = 0; c.revisio.tocada = false; c.revisio.compassos = null; c.punts = null; canvia(); consell(); fet(); }).catch(function () { pintaPassos(); });
    }

    if (!g && op.video && T.hiEs('youtube')) vid = H.video.obre($('.video-canço'), op.video, function () { vid = null; so.senseVideo(); repinta(); });
    so = T.reproductor(sec, { video: vid, gravacio: g || { mostres: new Float32Array(Math.ceil(p.temps[p.temps.length - 1] * H.so.FREQ)), freq: H.so.FREQ }, peça: function () { return p; }, graella: function () { return piano || gr; }, sona: g || vid ? ['canço', 'acords', 'pols'] : ['acords', 'pols'], enceses: vid ? ['canço'] : ['canço', 'acords'], rang: rang });
    bDesfes.hidden = true; so.el.appendChild(bDesfes); foto = fotografia(); posaTitol(); $('.obre-ajustos').addEventListener('click', function () { A.full(k0); }); pinta(); pintaPassos(); consell(); if (op.extra) op.extra($('.extra'), c, { repinta: function () { pinta(); pintaPassos(); }, peça: function () { return p; }, canvia: toca, titol: pintaTitol });
    function repinta() { pinta(); pintaPassos(); } document.addEventListener('ajustos', repinta);
    el.scrollIntoView({ block: 'start' });
    return { titol: pintaTitol, treu: function () { document.removeEventListener('ajustos', repinta); if (piano) piano.tanca(); so.treu(); var f = document.querySelector('.full'); if (f) f.tanca(); el.innerHTML = ''; } };
  }

  function revisioNova() { return { centre: null, compassos: null, dubtes: null, revisats: 0, tocada: false }; }
  // S'ho ha mirat? No, si l'ha desada tal com ha sortit, amb dubtes pendents i sense tocar res
  function repassada(c) { var v = c.revisio; return !v || v.tocada || v.revisats > 0 || ['confirmat', 'canviat'].indexOf(v.centre) >= 0 && ['confirmat', 'canviat'].indexOf(v.compassos) >= 0; }

  H.editor = { revisioNova: revisioNova, repassada: repassada, obre: obre, proposta: proposta, centrePrincipal: centrePrincipal, completa: completa };
})(window.HARMONIA = window.HARMONIA || {});
