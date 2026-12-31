// ════════════════════════════════════════════════════════
// js/quiz.js — El qüestionari: trobar d'oïda els acords d'una cançó coneguda
//
// Les cançons són a js/banc.js (el fa tools/banc.js). De cadascuna, un tros que es va repetint amb el vídeo de YouTube, i tres preguntes, l'una darrere l'altra:
//   centre   on descansa la cançó: una nota, en un teclat
//   mode     major o menor
//   acords   quin acord hi ha a cada casella. Si el tros és un bucle, només se n'omple una volta
// El que l'usuari hi posa sona damunt de la cançó: la peça que toca js/reproductor.js és la seva, i no pas la resposta. No hi ha punts. Després d'un error es
// pot comparar d'oïda tantes vegades com calgui, i un botó diu la resposta.
// quadra: l'eina per fer caure els compassos on toca al vídeo, amb uns quants tocs i un clic. És a «···», perquè cada aparell pot anar una mica tard, i amb
// ?quadra=1 serveix per quadrar tot el banc i copiar-ne els números. Mentre una cançó no està quadrada, només surt a l'aparell on algú l'ha quadrada.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus, A = H.ajustos, CLAU = 'harmonia_quiz';

  // ── Sense pantalla (tests/test-quiz.js) ──────────────────
  // Els acords més habituals de cada tonalitat, de més a menys, comptant des de la tònica (12 o més, menor): si és major i si és menor
  var HABITUALS = [[0, 7, 5, 21, 14, 16], [12, 10, 8, 3, 17, 7]];

  // Quantes pulsacions fa una volta dels acords d'un tros: compassos sencers i, com a molt, la meitat. Si no es repeteixen, tot el tros
  function volta(p, b0, b1) {
    var P, b; for (P = p.compas; 2 * P <= b1 - b0; P += p.compas) { if ((b1 - b0) % P) continue; for (b = b0; b + P < b1 && p.acord[b] === p.acord[b + P]; b++); if (b + P >= b1) return P; }
    return b1 - b0;
  }
  // Una casella per acord i compàs, d'una sola volta: { b (des del començament del tros), n (pulsacions), a (la resposta), c (a quin compàs és) }
  function caselles(p, b0, P) {
    var R = [], i; for (i = 0; i < P; i++) if (i % p.compas === 0 || p.acord[b0 + i] !== p.acord[b0 + i - 1]) R.push({ b: i, n: 1, a: p.acord[b0 + i], c: Math.floor(i / p.compas) }); else R[R.length - 1].n++;
    return R;
  }
  // Els acords per triar: els de les caselles i algun dels habituals, de manera que en sobri un com a mínim i n'hi hagi quatre o més. Per ordre de grau
  function fitxes(C, k) {
    var F = [], n; C.forEach(function (x) { if (F.indexOf(x.a) < 0) F.push(x.a); }); n = Math.max(4, F.length + 1);
    HABITUALS[k < 12 ? 0 : 1].forEach(function (x) { var a = (x + k) % 12 + (x < 12 ? 0 : 12); if (F.length < n && F.indexOf(a) < 0) F.push(a); });
    return F.sort(function (a, b) { return G.numero(a, k) - G.numero(b, k) || a - b; });
  }
  // On se sent que la cançó descansa: set segons que s'acaben quan arriba l'acord de tònica. Val més si hi arriba des del cinquè grau, a principi de compàs, amb la tònica al baix i a prop del tros
  function descans(p, b0, b1) {
    var T = p.temps, L = p.acord.length, m = -1e9, lloc = b0, b, v;
    for (b = 1; b < L; b++) {
      if (p.acord[b] !== p.centre[b] || p.acord[b - 1] < 0 || p.acord[b - 1] === p.acord[b] || T[b] - T[0] < 5) continue;
      v = (p.acord[b - 1] % 12 === (p.centre[b] + 7) % 12 ? 2 : 0) + ((b + p.fase) % p.compas === 0 ? 1 : 0) - (p.baix[b] ? 3 : 0) - Math.max(0, b0 - b, b - b1) / 16; if (v > m) { m = v; lloc = b; }
    }
    return [Math.max(T[0], T[lloc] - 7), Math.min(T[Math.min(L, lloc + p.compas)], T[lloc] + 1.6)];
  }
  // Els tocs de qui quadra el vídeo (segons del vídeo), el primer al primer compàs del tros. Torna el segon del vídeo on cau l'instant 0 de la peça
  function tocs(U, p, b0) {
    var D = [], o = U[0] - p.temps[b0], R; for (var b = b0; b < p.acord.length; b += p.compas) D.push(p.temps[b]);
    R = U.map(function (u) { var m = 1e9; D.forEach(function (x) { if (Math.abs(u - o - x) < Math.abs(m)) m = u - o - x; }); return o + m; }).sort(function (a, b) { return a - b; });
    return (R[(R.length - 1) >> 1] + R[R.length >> 1]) / 2;
  }

  // ── El que es desa: les cançons resoltes i, si aquí s'ha quadrat el vídeo, on hi cau l'instant 0 ──
  var D = { fetes: {}, inici: {} }; try { D = Object.assign(D, JSON.parse(localStorage.getItem(CLAU))); } catch (e) { /* sense emmagatzematge */ }
  function desa() { try { localStorage.setItem(CLAU, JSON.stringify(D)); } catch (e) { /* només dura aquesta visita */ } }
  function quadrada(c) { return !!c.quadrat || D.inici[c.id] !== undefined; }
  function inici(c) { return D.inici[c.id] === undefined ? c.video.inici : D.inici[c.id]; }
  function dades(c) {
    if (!c.peça) { c.peça = H.json.peça(c.temps, c.real); c.k = c.peça.centre[c.tros[0]]; c.volta = volta(c.peça, c.tros[0], c.tros[1]); c.caselles = caselles(c.peça, c.tros[0], c.volta); }
    return c;
  }
  function boto(text, classe, fes) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (classe) b.className = classe; b.addEventListener('click', fes); return b; }
  function cada(L, f) { Array.prototype.forEach.call(L, f); }

  // ── L'inici: les cançons. A la dreta de cadascuna hi ha les seves caselles, que prenen color quan ja s'han resolt ──
  function portada(P, quadra) {
    var T = H.taller, B = H.banc.map(dades), obert = null;
    P.innerHTML = quadra ? '<h1>Quadra els vídeos</h1><p>Obre cada cançó, toca el quadre al primer temps de cada compàs i comprova-ho amb el clic.</p><div class="cançons"></div><p class="fila"></p><p class="ajuda" role="status"></p>'
      : '<h1>Descobreix l\'harmonia de les cançons que escoltes</h1><p>Tria\'n una i troba\'n els acords d\'oïda.</p><div class="cançons"></div><p><a class="boto" href="?solution=1">Analitza una cançó teva</a></p>';
    function visibles() { return quadra ? B : B.filter(quadrada); }
    function pinta() {
      var z = P.querySelector('.cançons'); z.innerHTML = '';
      visibles().forEach(function (c) {
        var b = T.crea('<button type="button" class="cançó"><span><b>' + T.net(c.titol) + '</b><small>' + T.net(c.artista) + '</small></span><span class="tira"></span></button>'), t = b.lastChild;
        if (quadra) { t.className = 'estat'; t.textContent = D.inici[c.id] !== undefined ? 'Quadrada aquí' : c.quadrat === 'dit' ? 'Quadrada' : 'Per quadrar'; }
        else { c.caselles.forEach(function (x) { var u = document.createElement('u'); u.style.flex = x.n; if (D.fetes[c.id]) u.className = 'g' + G.numero(x.a, c.k); t.appendChild(u); }); t.style.width = Math.min(6.4, 0.36 * c.volta) + 'rem'; b.setAttribute('aria-label', c.titol + ', ' + c.artista + (D.fetes[c.id] ? '. Ja la tens' : '')); }
        b.addEventListener('click', function () { ves(c); }); z.appendChild(b);
      });
      if (quadra) pintaNumeros();
    }
    function pintaNumeros() {
      var f = P.querySelector('.fila'), diu = P.querySelector('.ajuda'); f.innerHTML = ''; if (!Object.keys(D.inici).length) return;
      f.appendChild(boto('Copia els números', 'gros', function () {
        var s = JSON.stringify({ inici: D.inici }); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { diu.textContent = 'Copiats. Enganxa\'ls al xat.'; }).catch(function () { diu.textContent = s; });
      })); f.appendChild(T.crea('<a class="boto" href="./">Ves a les cançons</a>'));
    }
    function seguent(c) { var L = visibles(), i = L.indexOf(c), n, x; for (n = 1; n < L.length; n++) { x = L[(i + n) % L.length]; if (!D.fetes[x.id]) return x; } return null; }
    function ves(c) { if (obert) obert.treu(); obert = obre(c, { quadra: quadra, seguent: function () { return seguent(c); }, ves: ves, tanca: function () { obert = null; pinta(); } }); }
    pinta(); document.addEventListener('ajustos', pinta);
    // S'ha tornat a carregar la pàgina amb una cançó oberta, o s'hi torna amb la fletxa d'endavant: es torna a obrir
    function oberta() { var h = history.state && history.state.quiz; return h && visibles().filter(function (c) { return c.id === h; })[0]; }
    if (oberta()) ves(oberta()); else if (history.state) history.replaceState(null, ''); addEventListener('popstate', function () { if (!obert && oberta()) ves(oberta()); });
  }

  // ── Una cançó ────────────────────────────────────────────
  // op: { quadra (s'hi ve a quadrar el vídeo), seguent() → una altra per resoldre, o null, ves(cançó), tanca() }
  function obre(c, op) {
    dades(c); var T = H.taller, icona = H.escena.icona, V = c.peça, b0 = c.tros[0], b1 = c.tros[1], k = c.k, P = c.volta, C = c.caselles, F = fitxes(C, k), t0 = V.temps[b0], t1 = V.temps[b1], R = descans(V, b0, b1);
    // La peça que sona: la que va fent l'usuari. Al començament no té cap acord
    var p = { temps: V.temps, centre: V.centre, compas: V.compas, fase: V.fase, acord: V.acord.map(function () { return -1; }), matis: V.acord.map(function () { return ''; }), baix: V.acord.map(function () { return 0; }) };
    // estat de cada casella: buida, posada, be o mal · sel: la triada, o null · ara: la que sona · lloc: a quina pulsació del tros és la cançó
    var pas = 'centre', tecla = null, mode = null, dit = false, estat = C.map(function () { return 'buida'; }), sel = 0, ara = -1, lloc = -1, errors = 0, vist = false, titolMode = '', ambAcords = true, torna = null, U = [], clic = false, mort = false;
    var video = { id: c.video.id, inici: inici(c) }, caixa = T.crea('<div class="video-canço gran"></div>'), punts = T.crea('<span class="punts" aria-hidden="true"></span>');
    var d = T.crea('<div class="canço quiz"><header class="cap-canço"><button type="button" class="ico" data-q="torna" aria-label="Torna a les cançons">' + icona('torna') + '</button><h1 class="titol-canço"></h1><button type="button" class="ico" data-q="mes" aria-label="Més opcions">' + icona('mes') + '</button></header>' +
      '<div class="dins-quiz"><div class="graella" hidden></div><div class="carta"><h2 aria-live="polite"></h2><p aria-live="polite"></p><div class="cos"></div><div class="peu-carta"><button type="button" class="toca"></button><button type="button" class="gros"></button><button type="button" class="ico" data-q="acords" aria-label="Fes sonar també els acords" hidden>' + icona('acords') + '</button></div><div class="petits"></div></div></div></div>');
    function $(s) { return d.querySelector(s); }
    var gr = $('.graella'), cos = $('.cos'), gros = $('.gros'), toca = $('.toca'), fes = null; $('.titol-canço').textContent = c.titol; document.body.appendChild(d); document.body.appendChild(caixa); document.body.classList.add('amb-canço', 'amb-quiz');
    var vid = H.video.obre(caixa, video, senseVideo), so = H.reproductor.obre({ gravacio: null, video: vid, peça: function () { return p; }, graella: function () { return { posa: posa }; }, rang: function () { return [t0, t1]; }, delVideo: function () { if (pas === 'quadra' && !clic) return false; sona(); return true; } });
    function pintaToca() { var si = so.sona(); toca.innerHTML = icona(si ? 'para' : 'toca'); toca.setAttribute('aria-label', si ? 'Atura' : 'Escolta'); }
    so.mira(pintaToca); pintaToca();
    function senseVideo() { if (mort) return; vid = null; caixa.remove(); so.senseVideo(); gr.hidden = true; $('[data-q=mes]').hidden = true; $('.carta').innerHTML = '<h2>El vídeo no s\'ha pogut obrir</h2><p>Mira si tens connexió i torna-ho a provar. Si no s\'obre, tria una altra cançó.</p>'; }

    // ── Què sona. Fins que no es pregunten els acords, només la cançó. des: el segon on ha de començar, dins del tros
    function tenAcords() { return pas === 'acords' || pas === 'fet'; }
    function que() { return tenAcords() && ambAcords ? 'canço i acords' : 'canço'; }
    function sona(des) {
      if (pas !== 'quadra') return so.volta(t0, t1, que(), des);
      if (clic) return so.volta(t0, t1, op.quadra ? 'canço i acords i pols' : 'canço i pols');
      U = []; pintaQuadra(); so.tros(Math.max(0, t0 - 8), 1e9, 'canço');       // torna a començar: el primer toc diu quin compàs és el primer, i els d'abans ja no valen
    }
    // La casella i, a la mateixa volta on és la cançó
    function sonaCasella(i) { sona(V.temps[b0 + Math.max(0, Math.floor(lloc / P)) * P + C[i].b]); }
    // Amb els acords o sense, per comparar
    var acords = $('[data-q=acords]'); acords.setAttribute('aria-pressed', true); acords.addEventListener('click', function () { ambAcords = !ambAcords; acords.setAttribute('aria-pressed', ambAcords); so.sentir(que()); });
    toca.addEventListener('click', function () { if (so.sona()) so.atura(); else sona(); });

    // ── La targeta. o: { titol, text, gros: [text, què fa, es pot prémer?], petits: [[text, què fa] o null…] }
    function carta(o) {
      $('.carta h2').textContent = o.titol; $('.carta p').textContent = o.text; gros.textContent = o.gros[0]; fes = o.gros[1]; gros.disabled = o.gros[2] === false;
      var z = $('.petits'); z.innerHTML = ''; (o.petits || []).forEach(function (x) { if (x) z.appendChild(boto(x[0], 'text', x[1])); });
    }
    gros.addEventListener('click', function () { fes(); });
    function pinta() { gr.hidden = acords.hidden = !tenAcords(); ({ centre: pintaCentre, mode: pintaMode, acords: pintaAcords, fet: pintaFet, quadra: pintaQuadra })[pas](); }
    function ves(nou) { pas = nou; errors = 0; cos.innerHTML = ''; pinta(); $('.dins-quiz').scrollTop = 0; }

    // ── 1. El centre, en un teclat de Do a Do
    function nomNota(n) { return A.centre(n % 12).split(' ')[0]; }
    function teclat() {
      var t = T.crea('<div class="tecles" role="group" aria-label="Teclat"></div>'), NE = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };
      [0, 2, 4, 5, 7, 9, 11, 12, 1, 3, 6, 8, 10].forEach(function (n) {
        var negra = NE[n], ja = false, b = boto(negra ? '' : nomNota(n), negra ? 'negra' : 'blanca', function () { if (!ja) so.nota(60 + n); ja = false; tria1(n); }); if (negra) b.style.left = 12.5 * negra + '%';
        b.addEventListener('pointerdown', function () { ja = so.nota(60 + n, true); if (ja) tria1(n); }); b.dataset.n = n; b.setAttribute('aria-label', nomNota(n) + (n === 12 ? ' agut' : '')); t.appendChild(b);
      }); return t;
    }
    function tria1(n) { tecla = n; gros.disabled = false; cada(cos.querySelectorAll('.tecles button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.n === n); }); }
    function pintaCentre() {
      if (!cos.firstChild) cos.appendChild(teclat()); if (tecla !== null) tria1(tecla);
      carta({ titol: 'On descansa la cançó?', text: errors ? 'Encara no. Ara la cançó s\'aturarà on descansa: busca al teclat la nota més greu que hi sents.' : 'Toca ▶ i busca al teclat la nota on la cançó podria acabar.', gros: ['És aquesta', diusCentre, tecla !== null],
        petits: errors ? [['Torna-la a sentir', sentDescans], ['Digues-me-la', function () { so.nota(60 + k % 12); acabaCentre('És '); }]] : [] });
    }
    function sentDescans() { so.tros(R[0], R[1], 'canço'); }
    function diusCentre() { if (tecla % 12 === k % 12) return acabaCentre('Sí, és '); errors++; pintaCentre(); sentDescans(); }
    function acabaCentre(com) { titolMode = com + nomNota(k) + '. Major o menor?'; ves('mode'); }

    // ── 2. Major o menor: sona la cançó fins on descansa i, després, l'acord sol. Si s'equivoca, ja se sap quin és: se li diu, i pot comparar-los
    function pintaMode() {
      cos.innerHTML = ''; var z = T.crea('<div class="opcions centres"></div>'); z.style.setProperty('--n', 2); cos.appendChild(z);
      [k % 12, k % 12 + 12].forEach(function (x) { var b = boto(A.centre(x), '', function () { mode = x; sentMode(); pintaMode(); }); b.setAttribute('aria-pressed', mode === x); z.appendChild(b); });
      if (dit) carta({ titol: 'És ' + A.centre(k), text: 'Toca\'ls un altre cop i sentiràs la diferència.', gros: ['Continua', aAcords] });
      else carta({ titol: titolMode, text: 'Toca els dos acords. Amb quin dels dos podria acabar la cançó?', gros: ['És aquest', function () { if (mode === k) return aAcords(); dit = true; mode = k; sentMode(); pintaMode(); }, mode !== null] });
    }
    function sentMode() { so.tros(Math.max(R[0], R[1] - 4.5), R[1], 'canço', mode); }
    function aAcords() { ves('acords'); sona(); }

    // ── 3. Els acords
    function pendent(i) { return estat[i] === 'buida' || estat[i] === 'mal'; }
    function propera(i) { for (var n = 0; n < C.length; n++) if (pendent((i + n) % C.length)) return (i + n) % C.length; return null; }
    // L'acord a de la casella i, a totes les voltes. ple: amb els matisos i el baix de la cançó
    function posaAcord(i, a, ple) { for (var r = b0; r < b1; r += P) for (var j = 0; j < C[i].n; j++) { var b = r + C[i].b + j; p.acord[b] = a; p.matis[b] = ple ? V.matis[b] : ''; p.baix[b] = ple ? V.baix[b] : 0; } }
    function omple() { C.forEach(function (x, i) { posaAcord(i, x.a, true); estat[i] = 'be'; }); sel = null; }
    function tria(i) {
      sel = i; cada(gr.querySelectorAll('.casella'), function (e, j) { e.classList.toggle('triada', j === i); });
      cada(cos.querySelectorAll('.fitxa'), function (f) { f.disabled = i === null; f.setAttribute('aria-pressed', i !== null && p.acord[b0 + C[i].b] === +f.dataset.a); });
    }
    function pintaGraella() {
      gr.innerHTML = ''; gr.style.setProperty('--c', Math.min(4, P / V.compas)); ara = -1; var z = null;
      C.forEach(function (x, i) {
        if (x.b % V.compas === 0) { z = T.crea('<div class="compas"><span class="acords"></span></div>'); gr.appendChild(z); }
        var b = b0 + x.b, a = p.acord[b], mal = estat[i] === 'mal', n = A.noms(a, k, undefined, p.matis[b], p.baix[b]), e = T.crea('<button type="button" class="tros casella' + (x.n < V.compas ? ' curt' : '') + (a < 0 || mal ? ' grisa' : ' g' + G.numero(a, k)) + (mal ? ' dubte' : '') + '" style="flex:' + x.n + '">' + (a < 0 ? '' : '<b>' + n.gran + '</b><small>' + n.petit + '</small>') + '</button>');
        e.setAttribute('aria-label', 'Compàs ' + (x.c + 1) + ': ' + (a < 0 ? 'sense acord' : G.nomGrau(a, k) + ', ' + A.acord(a, k, p.matis[b], p.baix[b])) + (mal ? ', encara no' : ''));
        e.addEventListener('click', function () { if (pas === 'acords' && estat[i] !== 'be') tria(i); sonaCasella(i); }); z.firstChild.appendChild(e);
      });
      H.graella.encabeix(gr);
    }
    function pintaAcords() {
      pintaGraella(); if (!cos.firstChild) {
        var z = T.crea('<div class="opcions" role="group" aria-label="Acords"></div>'); z.style.setProperty('--n', F.length); cos.appendChild(z);
        F.forEach(function (a) { var f = T.fitxa(a, k); f.dataset.a = a; f.addEventListener('click', function () { var i = sel; if (i === null) return; posaAcord(i, a); estat[i] = 'posada'; pintaAcords(); sonaCasella(i); }); z.appendChild(f); });
      }
      tria(sel); carta({ titol: A.centre(k) + '. Quins acords hi sents?', text: errors ? 'Encara no. Escolta les caselles que tenen «?» i prova-hi un altre acord.' : 'Omple les caselles. Cada acord sonarà damunt de la cançó.', gros: ['Comprova', comprova, estat.indexOf('buida') < 0 && estat.indexOf('mal') < 0],
        petits: [errors ? ['Ensenya-me\'ls', function () { vist = true; acaba(); }] : null, ['Què són els números?', numeros]] });
    }
    function comprova() {
      C.forEach(function (x, i) { estat[i] = p.acord[b0 + x.b] === x.a ? 'be' : 'mal'; }); if (estat.indexOf('mal') < 0) return acaba();
      errors++; sel = propera(0); pintaAcords(); sonaCasella(sel);
    }
    function acaba() { omple(); D.fetes[c.id] = new Date().toISOString().slice(0, 10); desa(); ves('fet'); sona(); }
    // Què volen dir els números dels acords, amb els de la cançó
    function numeros() {
      var ORD = ['1a', '2a', '3a', '4a', '5a', '6a', '7a'], f = T.obreFull('<div class="full" role="dialog" aria-label="Què són els números?"><div class="cap"><strong>Què són els números?</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div>' +
        '<p>Cada número diu sobre quina nota de l\'escala es construeix l\'acord. En ' + A.centre(k) + ':</p><ul class="graus">' + F.map(function (a) { return '<li><span class="fitxa g' + G.numero(a, k) + '" aria-pressed="true"><b>' + G.nomGrau(a, k) + '</b></span><span>' + A.notes(G.nomAcord(a, k).split(' ')[0]) + ' és la ' + ORD[G.numero(a, k) - 1] + ' nota</span></li>'; }).join('') + '</ul>' +
        '<p>Si està escrit en majúscules, l\'acord és major. Si està escrit en minúscules, és menor.</p></div>');
      f.querySelector('[data-q=tanca]').addEventListener('click', function () { f.tanca(); }); f.vela();
    }

    // ── 4. Resolta: els acords, amb els seus matisos
    function pintaFet() {
      pintaGraella(); var s = op.seguent();
      carta({ titol: vist ? 'Aquests són els acords' : 'Ja la tens', text: A.notes(c.diu), gros: s ? ['Una altra cançó', function () { op.ves(s); }] : ['Torna a les cançons', surt], petits: [['La cançó sencera', sencera], ['Torna-hi', reinicia]] });
    }
    function reinicia() { so.atura(); C.forEach(function (x, i) { posaAcord(i, -1); estat[i] = 'buida'; }); tecla = mode = null; dit = vist = false; sel = 0; ves('centre'); }
    // Tota la gravació, a la pantalla de sempre, i només per escoltar-la
    function sencera() {
      var E = H.editor, x = { id: 'banc-' + c.id, titol: c.titol, peça: Object.assign({}, V, { parts: H.estructura.copia(V.parts) }), revisio: Object.assign(E.revisioNova(), { centre: 'confirmat', compassos: 'confirmat' }) };
      treu(); E.obre(null, x, { nomes: true, gravacio: null, video: video, desa: function () { /* és del banc */ }, titol: function () { return x.titol; }, tanca: function () { op.ves(c); } });
    }

    // ── La cançó va passant per les caselles. Quan deixa enrere la que s'acaba d'omplir, la tria passa a la següent que quedi per fer
    function posa(t) {
      if (!tenAcords()) return; var b = b0, i, j;
      if (t === null || t < t0 - 0.05 || t >= t1) { lloc = ara = -1; punts.remove(); cada(gr.querySelectorAll('.sona'), function (x) { x.classList.remove('sona'); }); return; }
      while (b < b1 - 1 && V.temps[b + 1] <= t) b++; if (b - b0 === lloc && punts.isConnected) return; lloc = b - b0; j = lloc % P; for (i = C.length - 1; C[i].b > j; i--);
      if (i !== ara) { ara = i; if (pas === 'acords' && sel !== null && i !== sel && !pendent(sel)) tria(propera(i)); }
      var L = gr.querySelectorAll('.casella'); if (punts.parentNode !== L[i]) { cada(L, function (x, n) { x.classList.toggle('sona', n === i); }); punts.innerHTML = new Array(C[i].n + 1).join('<u></u>'); L[i].appendChild(punts); }
      cada(punts.children, function (u, n) { u.classList.toggle('ja', n <= j - C[i].b); });
    }

    // ── Quadrar el vídeo: uns quants tocs i, després, un clic que es pot moure. Si algú ja l'ha quadrat, només el clic; amb ?quadra=1, el que ha dit el micròfon no compta
    function obreQuadra() { so.atura(); torna = pas; U = []; clic = D.inici[c.id] !== undefined || (op.quadra ? c.quadrat === 'dit' : !!c.quadrat); if (op.quadra) omple(); ves('quadra'); }
    function mou(s) { video.inici = Math.round((video.inici + s) * 1000) / 1000; if (!so.sona() || Math.abs(s) > 0.5) sona(); else so.refes(); }
    function toc() { var s = vid && vid.quan(); if (!so.sona() || s === null) return; s += video.inici; if (U.length && Math.abs(s - U[U.length - 1]) < 0.3) return; U.push(s); pintaQuadra(); }
    function pintaQuadra() {
      var COM = V.temps[b0 + V.compas] - V.temps[b0];
      if (!clic) {
        if (!cos.firstChild) { var q = boto('Toca aquí', 'tocs', function (e) { if (e.detail === 0) toc(); }); q.addEventListener('pointerdown', function (e) { e.preventDefault(); toc(); }); cos.appendChild(q); }
        carta({ titol: 'Quadra el vídeo', text: 'Toca ▶ i, després, toca el quadre al primer temps de cada compàs. Fes el primer toc ' + c.comenca + '.' + (U.length ? ' ' + (U.length === 1 ? 'Un toc.' : U.length + ' tocs.') : ''), gros: ['Comprova-ho amb el clic', function () { if (U.length) video.inici = Math.round(1000 * tocs(U, V, b0)) / 1000; clic = true; cos.innerHTML = ''; pintaQuadra(); sona(); }, !U.length || U.length > 3], petits: [['Deixa-ho com estava', deixa]] });
      } else {
        if (!cos.firstChild) { var z = T.crea('<div class="opcions centres"></div>'); z.style.setProperty('--n', 2); [['Una mica abans', -0.03], ['Una mica després', 0.03], ['Un compàs abans', -COM], ['Un compàs després', COM]].forEach(function (x) { z.appendChild(boto(x[0], '', function () { mou(x[1]); })); }); cos.appendChild(z); }
        carta({ titol: 'El clic va amb la cançó?', text: 'El clic més agut ha de caure al primer temps de cada compàs. El primer de tots, ' + c.comenca + '.', gros: ['Ja va bé', function () { D.inici[c.id] = video.inici; desa(); surtQuadra(); }], petits: [['Torna a tocar els compassos', function () { so.atura(); U = []; clic = false; cos.innerHTML = ''; pintaQuadra(); }], ['Deixa-ho com estava', deixa]] });
      }
    }
    function deixa() { video.inici = inici(c); surtQuadra(); }
    function surtQuadra() { so.atura(); if (op.quadra) return surt(); var e = errors; ves(torna); errors = e; pinta(); }

    // ── «···», entrar i sortir. La fletxa del sistema tanca el que hi hagi a sobre i, si no hi ha res, torna a les cançons
    function menu() {
      var f = T.obreFull('<div class="full" role="dialog" aria-label="Més opcions"><div class="cap"><strong>Més opcions</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div><div class="menu"></div></div>'), z = f.querySelector('.menu');
      function fila(text, que) { z.appendChild(boto(text, 'fila-menu', function () { f.tanca(); que(); })); }
      fila('Com ho vols veure', function () { A.full(k); }); if (pas !== 'quadra') { fila('Què són els números?', numeros); if (vid) fila('El vídeo i els acords no van junts', obreQuadra); fila('Torna a començar', reinicia); } f.querySelector('[data-q=tanca]').addEventListener('click', function () { f.tanca(); }); f.vela();
    }
    function surt() { if (history.state && history.state.quiz) history.back(); else tanca(); }
    function enrere() { var f = document.querySelector('.full'); if (f) { history.pushState({ quiz: c.id }, ''); f.tanca(); return; } tanca(); }
    function tanca() { treu(); op.tanca(); }
    function tecles(e) { if (e.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); toca.click(); } }
    function refes() { if (vid) { cos.innerHTML = ''; pinta(); } }
    function treu() { if (mort) return; mort = true; removeEventListener('popstate', enrere); document.removeEventListener('keydown', tecles); document.removeEventListener('ajustos', refes); var f = document.querySelector('.full'); if (f) f.tanca(); so.treu(); d.remove(); caixa.remove(); document.body.classList.remove('amb-canço', 'amb-quiz', 'amb-video'); }
    $('[data-q=torna]').addEventListener('click', surt); $('[data-q=mes]').addEventListener('click', menu); addEventListener('popstate', enrere); document.addEventListener('keydown', tecles); document.addEventListener('ajustos', refes);
    history[history.state && history.state.quiz ? 'replaceState' : 'pushState']({ quiz: c.id }, '');
    if (op.quadra) obreQuadra(); else if (D.fetes[c.id]) { omple(); ves('fet'); } else pinta();
    return { treu: treu };
  }

  H.quiz = { portada: portada, volta: volta, caselles: caselles, fitxes: fitxes, descans: descans, tocs: tocs };
})(window.HARMONIA = window.HARMONIA || {});
