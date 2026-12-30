// ════════════════════════════════════════════════════════
// js/editor.js — Una cançó: el motor ja l'ha proposada tota, i l'usuari l'escolta, la confirma i la corregeix
//
// El fan servir ?solution=1 i ?learn=1. La pantalla la pinta js/escena.js: els acords van sortint a mesura que sonen. Aquí hi ha què es pregunta i quan.
//
// Una sola pregunta cada vegada, i quan la cançó hi arriba:
//   compassos   només al mode learn: sonen amb la pulsació, i l'usuari diu si quadren
//   centre      al mode learn, sempre; si no, quan el motor en dubta
//   dubte       un acord poc segur: l'usuari tria d'oïda entre els més probables. Com a molt, una píndola nova cada quatre compassos
// Primer surt una píndola, que no atura res i se'n va sola si ningú no li fa cas. Si es toca, una targeta: aquell tros sona una vegada i una altra, i el que
// es tria es veu i se sent a l'instant. «Continua» ho dona per bo i la cançó segueix. En acabar-se, es diu quants dubtes queden, i es poden mirar seguits.
// Tocar un acord obre la mateixa targeta. El canvi és local si no es trien explícitament les altres passades equivalents.
// Tota la resta és darrere de «···» i de «Tota la cançó». Qualsevol canvi es pot desfer.
//
// Cançó: { titol, peça, resultat (el del motor, no es toca mai), primer, revisio, op (les opcions d'analitza que ha triat l'usuari), … }
// primer: { versio, bpm, compas, fase, centre, tempos } de la primera proposta, abans de cap ajust: diu en què s'equivocava el motor.
// revisio: què n'ha fet l'usuari (js/motor/json.js)
// op: { gravacio (o null), video, desa(canço), tanca() (s'ha sortit de la cançó), titol(), escriuTitol(text)?, buit (el que es diu si no té títol),
//       repassa (true al mode learn), extra(el, canço, ui)? (el full «Desa la cançó»), compara(canço)? → { acord, centre } del motor per pulsació, o null }
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos, T = H.taller, S = H.estructura, R = H.revisio;

  function proposta(r) { return completa({ temps: r.temps.slice(), acord: r.acord.slice(), centre: r.centre.slice(), matis: r.matis && r.matis.slice(), baix: r.baix && r.baix.slice(), seguretat: r.seguretat.slice(), compas: r.compas, fase: r.fase, parts: r.parts }); }
  function centrePrincipal(p) { var v = {}, m = p.centre[0]; p.centre.forEach(function (k) { v[k] = (v[k] || 0) + 1; if (v[k] > v[m]) m = k; }); return m; }
  // Les peces desades abans que hi hagués matisos no en porten, i les parts es deien Estrofa, Tornada…
  function completa(p) { ['matis', 'baix'].forEach(function (c) { if (!p[c]) p[c] = p.acord.map(function () { return c === 'baix' ? 0 : ''; }); }); p.parts = S.copia(p.parts); return p; }
  // Fins a tres centres que també podrien ser: els següents del motor i, sempre, el relatiu
  function altresCentres(k, r) { var rel = k < 12 ? (k + 9) % 12 + 12 : (k - 9) % 12, L = [rel]; (r ? r.centres : []).forEach(function (c) { if (c[0] !== k && L.indexOf(c[0]) < 0) L.push(c[0]); }); return L.slice(0, 3); }

  function obre(el, c, op) {
    var g = op.gravacio, r = c.resultat, so = null, vid = null, piano = null, esc = null; c.peça = completa(c.peça || proposta(r)); c.op = c.op || {}; c.revisio = c.revisio || revisioNova();
    var p = c.peça, k0 = centrePrincipal(p); if (!c.primer && r) c.primer = { versio: r.versio, bpm: r.bpm, compas: r.compas, fase: r.fase, centre: centrePrincipal(r), tempos: r.ppm ? [r.ppm].concat(r.tempos || []) : null };
    // El motor també es carrega a la pàgina (ja és a la memòria cau del navegador): serveix per proposar el baix d'un acord que es canvia
    T.motorAqui().catch(function () { /* sense el motor, l'acord nou queda amb la fonamental al baix */ });
    function baix(b0, b1, a) { return R.mateixaGraella(p, r) ? T.baix(p, r, b0, b1, a) : 0; }
    function boto(text, classe, fes) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (classe) b.className = classe; b.addEventListener('click', fes); return b; }
    // Hi ha manera de sentir la cançó?
    function seSent() { return !!g || !!vid && vid.hiEs(); }

    // ── Què queda per preguntar ──────────────────────────────
    R.inicia(p, r, c.revisio);
    // La cua segueix els temps pendents. El grup només suggereix escoltes.
    function preguntes() {
      var L = R.trams(c.peça), grup = new Map();
      T.agrupa(c.peça, R.mateixaGraella(c.peça, r) ? r : null, L).forEach(function (g) {
        g.forEach(function (t) { grup.set(t, g); });
      });
      return L.map(function (t) { return { que: 'dubte', grup: grup.get(t), t: t }; });
    }
    // Els centres entre els quals el motor dubta (el proposat, primer), mentre no s'hagi dit quin és; null si n'està segur
    function centresDubtosos() { return !c.revisio.centre && r && r.dubteCentre && r.dubteCentre.length ? [centrePrincipal(r)].concat(r.dubteCentre) : null; }
    function pendents() {
      var L = []; if (op.repassa && g && !c.revisio.compassos) L.push({ que: 'compassos' }); if (seSent() && (op.repassa ? !c.revisio.centre : centresDubtosos())) L.push({ que: 'centre' });
      return seSent() ? L.concat(preguntes()) : L;
    }

    // ── La píndola ───────────────────────────────────────────
    // agenda: a quin compàs toca cada pregunta. pindola: la que ara es veu, { q, des (compàs on ha sortit) } · carta: la que s'està mirant
    var agenda = [], pindola = null, carta = null, ultim = -9, revisant = null;
    function programa() {
      agenda = []; var C = H.graella.compassos(p); function on(b) { for (var i = 0; i < C.length; i++) if (b >= C[i].b0 && b < C[i].b1) return i; return -1; }
      pendents().forEach(function (q) {
        if (q.que === 'compassos') agenda.push([Math.min(3, C.length - 1), q]); else if (q.que === 'centre') agenda.push([Math.min(op.repassa && !c.revisio.compassos ? 7 : 3, C.length - 1), q]);
        else agenda.push([on(q.t.b0), q]);
      });
    }
    function arriba(co) {
      if (carta || !so || !so.sona()) return; var i = H.graella.compassos(p).findIndex(function (x) { return x.b0 === co.b0; }), q = agenda.filter(function (x) { return x[0] === i; }).map(function (x) { return x[1]; })[0];
      if (pindola && (i > pindola.des + 7 || i < pindola.des)) { pindola = null; pintaSota(); }
      if (q && (Math.abs(i - ultim) >= 4 || q.que !== 'dubte')) { ultim = i; pindola = { q: q, des: i }; pintaSota(); }
    }
    function llista(L, un) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' ' + (un || 'o') + ' ' + L[L.length - 1]; }
    function pintaSota() {
      var z = esc.sota, x; z.innerHTML = ''; requestAnimationFrame(function () { if (esc) esc.centra(true); }); if (carta) { if (carta.el) z.appendChild(carta.el); return; }
      if (esc.esLliure() && so.sona()) { z.appendChild(boto('Torna on sona', 'pindola clara', function () { esc.lliure(false); })); return; }
      if (!pindola) return; x = boto('', 'pindola', function () { pregunta(pindola.q); }); x.innerHTML = '<em aria-hidden="true">?</em><span></span>';
      x.lastChild.textContent = pindola.q.que === 'compassos' ? 'Els compassos quadren?' : pindola.q.que === 'centre' ? 'On descansa la cançó?' : 'Aquí dubto: ' + llista(T.opcions(p, R.mateixaGraella(p, r) ? r : {}, pindola.q.t).slice(0, 2).map(function (a) { return A.acord(a, p.centre[pindola.q.t.b0]); })) + '?'; z.appendChild(x);
    }

    // ── Les targetes ─────────────────────────────────────────
    // o: { titol, text, opcions: [element], classe, botons: [element] }
    function targeta(o) { var d = T.crea('<div class="targeta"><h2></h2><p></p></div>'), z; d.firstChild.textContent = o.titol; d.lastChild.textContent = o.text || ''; if (!o.text) d.lastChild.remove(); if (o.opcions) { z = document.createElement('div'); z.className = 'opcions ' + (o.classe || ''); z.style.setProperty('--n', o.opcions.length); o.opcions.forEach(function (x) { z.appendChild(x); }); d.appendChild(z); } o.botons.forEach(function (b) { d.appendChild(b); }); return d; }
    function obreCarta(x) { if (!carta) x.sonava = so.sona(); else x.sonava = carta.sonava; pindola = null; carta = x; if (x.el) pintaSota(); }
    // Es tanca la targeta. b: la pulsació des d'on segueix la cançó
    function tancaCarta(b) {
      var x = carta; if (!x) return; carta = null; esc.mira(null); pintaSota(); if (revisant) return seguent(); var t = p.temps[Math.max(0, Math.min(p.acord.length - 1, b === undefined ? 0 : b))];
      if (x.sonava) so.desDe(t); else { so.atura(); so.situa(t); }
    }
    // Repassar-ho seguit, sense esperar que la cançó hi arribi
    function repassa() { revisant = revisant || { n: 0, tot: pendents().length }; seguent(); }
    function seguent() { var L = pendents(); if (!L.length) { revisant = null; so.atura(); return final(); } revisant.n++; revisant.tot = revisant.n + L.length - 1; pregunta(L[0]); }
    function compta() { return revisant && revisant.tot > 1 ? revisant.n + ' de ' + revisant.tot + '. ' : ''; }
    function deixa() { revisant = null; tancaCarta(carta.b0 || 0); }
    function peu(L) { if (revisant) L.push(boto('Ara no', 'text', function () { carta.sonava = false; carta.desfes && carta.desfes(); deixa(); })); return L; }
    function pregunta(q) { ({ compassos: preguntaCompassos, centre: preguntaCentre, dubte: preguntaAcord }[q.que])(q); }

    // S.edicio fixa els llocs equivalents abans de sentir la primera alternativa.
    // Es pot aplicar una correcció a més llocs sense donar-los per resolts.
    function abast(co) {
      var canvi = S.edicio(p, co), nums = canvi.altres, el = T.crea('<div class="abast"></div>');
      var triats = new Set(), confirma = false, mode = null, abastAnterior;
      function mostra(modificat, triada, abastActual) {
        var nou = modificat ? (triada ? 'tots' : 'aplica') : triada ? 'confirma' : '';
        if (nou === mode && abastActual === abastAnterior) return;
        abastAnterior = abastActual;
        mode = nou; el.innerHTML = ''; triats.clear(); confirma = false;
        el.hidden = !mode || !nums.length;
        if (el.hidden) return;
        var prefix = modificat ? 'Aplica' : 'Confirma';
        var doble = T.crea('<div class="conjunta"></div>');
        var valida = boto('', '', function () {
          confirma = !confirma; actualitza();
        });
        function actualitza() {
          doble.hidden = mode !== 'tots' || !triats.size;
          valida.textContent = triats.size === 1 ? 'Aplica i confirma tots dos' : 'Aplica i confirma els seleccionats';
          valida.setAttribute('aria-label', valida.textContent);
          valida.setAttribute('aria-pressed', confirma);
          if (resum) resum.textContent = !triats.size ? 'Només aquí · Tria altres compassos' :
            prefix + ' també al ' + Array.from(triats).join(', ');
        }
        function tria(n, si) {
          if (si) triats.add(n); else triats.delete(n);
          confirma = false; actualitza();
        }
        var resum;
        if (nums.length === 1) {
          el.appendChild(A.commutador('Abast del canvi', [['aqui', 'Només aquí'], ['altres', prefix + ' també al ' + nums[0]]],
            'aqui', function (v) { tria(nums[0], v === 'altres'); }));
        } else {
          var l = T.crea('<details><summary></summary><div class="passades"></div></details>');
          resum = l.firstChild;
          nums.forEach(function (n) {
            var b = boto('Compàs ' + n, '', function () {
              tria(n, !triats.has(n)); b.setAttribute('aria-pressed', triats.has(n));
            });
            b.setAttribute('aria-label', b.textContent); b.setAttribute('aria-pressed', false); l.lastChild.appendChild(b);
          });
          el.appendChild(l);
        }
        doble.appendChild(valida); el.appendChild(doble); actualitza();
      }
      function aplica(locals, canviats) {
        var destins = [], revisats = locals.slice();
        canvi.aplica(Array.from(triats)).forEach(function (x) {
          function alDesti(b) { return x.b0 + b - co.b0; }
          canviats.forEach(function (b) { destins.push(alDesti(b)); });
          if (confirma || mode === 'confirma') locals.forEach(function (b) {
            revisats.push(alDesti(b)); destins.push(alDesti(b));
          });
        });
        return { confirmats: revisats, destins: Array.from(new Set(destins)) };
      }
      return { el: el, mostra: mostra, aplica: aplica };
    }
    function lloc(t, co) {
      var nom = co.num ? 'Compàs ' + co.num : 'Abans del compàs 1';
      var primer = (t.b0 + p.fase) % p.compas + 1, ultimTemps = primer + t.b1 - t.b0 - 1;
      if (t.b0 !== co.b0 || t.b1 !== co.b1) nom += ' · temps ' + primer + (ultimTemps > primer ? '–' + ultimTemps : '');
      return nom;
    }
    function interval(a, b) { var L = []; for (var i = a; i < b; i++) L.push(i); return L; }

    // L'esborrany només alimenta la pantalla i el reproductor. Ni tan sols un
    // desament asíncron del títol o de la gravació pot desar una prova d'acord.
    function preguntaAcord(q) {
      var original = c.peça, t = q.t, dub = !!q.grup, k = p.centre[t.b0], C = H.graella.compassos(p);
      var co = C.find(function (x) { return x.b0 <= t.b0 && t.b0 < x.b1; });
      var inici = original.acord[t.b0], triat = inici, sentit = false, locals = [], canviats = [];
      var dades = R.mateixaGraella(p, r) && r.altres ? r : null;
      p = copiaPeça(original); R.indexa(p, c.revisio);
      var ed = abast(co);
      function torna() { p = original; esc.refes(p, info()); so.refes(); }
      function sona(on, font) {
        var i = C.indexOf(on);
        esc.mira(on === co ? t.b0 : on.b0);
        so.volta(p.temps[C[Math.max(0, i - 1)].b0], p.temps[on.b1], font);
      }
      function escolta() { sona(co, sentit ? 'canço i acords' : 'canço'); }
      // Comparar amb la gravació sola no canvia el lloc de la decisió.
      function compara() {
        var vistos = new Set(), altres = [];
        (q.grup || [t]).forEach(function (u) {
          S.llocs(original, u.b0, u.b1).forEach(function (l) {
            if (l.b0 === t.b0 || vistos.has(l.b0)) return;
            var c2 = C.find(function (x) { return x.b0 <= l.b0 && l.b0 < x.b1; });
            if (!c2 || c2.b0 === co.b0) return;
            vistos.add(l.b0); altres.push({ t: l, co: c2 });
          });
        });
        if (!altres.length || !seSent()) return null;
        var d = T.crea('<details class="escoltes"><summary>Compara d’oïda</summary><div class="passades"></div></details>');
        d.lastChild.appendChild(boto('Torna al ' + (co.num || 'principi'), '', escolta));
        altres.sort(function (a, b) { return a.t.b0 - b.t.b0; }).forEach(function (x) {
          d.lastChild.appendChild(boto(lloc(x.t, x.co), '', function () { sona(x.co, 'canço'); }));
        });
        d.addEventListener('toggle', function () { if (!d.open && d.isConnected) escolta(); });
        return d;
      }
      var escoltes = dub ? compara() : null;
      function actualitza() {
        canviats = interval(co.b0, co.b1).filter(function (b) {
          return ['acord', 'matis', 'baix'].some(function (x) { return original[x][b] !== p[x][b]; });
        });
        ed.mostra(canviats.length > 0, locals.length > 0, canviats.join() + '/' + locals.join());
      }
      function tria(a) {
        sentit = true; triat = a;
        var z = a === inici ? null : baix(t.b0, t.b1, a);
        for (var b = t.b0; b < t.b1; b++) {
          p.acord[b] = a; p.matis[b] = a === inici ? original.matis[b] : '';
          p.baix[b] = a === inici ? original.baix[b] : z;
        }
        esc.refes(p, info()); pinta(); escolta();
      }
      function pinta() {
        locals = dub || triat !== inici || original.pendents.has(t.b0) ? interval(t.b0, t.b1) : [];
        actualitza();
        var paleta = q.tots || !dub || !dades;
        var O = paleta ? H.graus.paleta(k).slice(0, 8) : T.opcions(original, dades, t).slice(0, 3);
        if (O.indexOf(triat) < 0) O[O.length - 1] = triat;
        if (O.indexOf(inici) < 0) O[O.length - 1 - (O[O.length - 1] === triat ? 1 : 0)] = inici;
        var B = O.map(function (a) {
          var x = T.fitxa(a, k, a === inici ? original.matis[t.b0] : '', a === inici ? original.baix[t.b0] : 0, p.acord[t.b1]);
          x.setAttribute('aria-pressed', a === triat); x.addEventListener('click', function () { tria(a); }); return x;
        });
        carta.el = targeta({
          titol: lloc(t, co), classe: paleta ? 'moltes' : 'poques', opcions: B,
          text: dub ? compta() + 'Quin acord hi sents?' : 'Si hi sents un altre acord, toca’l.',
          botons: peu([boto('Continua', 'gros', continua), !paleta ? boto('És un altre acord', 'text', function () { q.tots = true; pinta(); }) : boto('Més opcions', 'text', mes)])
        });
        if (!revisant) carta.el.appendChild(boto(dub ? 'Ara no' : 'Cancel·la', 'text', function () { torna(); deixa(); }));
        var opcions = carta.el.querySelector('.opcions');
        opcions.after(ed.el);
        if (escoltes) opcions.after(escoltes);
        pintaSota();
      }
      function continua() {
        var x = ed.aplica(locals, canviats);
        if (R.anota(p, c.revisio, original, dub ? 'guiada' : 'manual', x.confirmats, x.destins)) {
          c.peça = p; canvia();
        } else torna();
        if (!locals.length) revisant = null;
        tancaCarta(dub ? co.b1 : co.b0);
      }
      function mes() {
        // El full conserva la tria de la targeta, però cap confirmació implícita
        // d'una tríada si només es retoca el matís, el baix o el centre.
        var editats = new Set(triat !== inici ? interval(t.b0, t.b1) : []);
        carta.el = null; pintaSota(); esc.mira(t.b0);
        var retocat = editats.size > 0;
        var d = T.full({ peça: p, original: original, compas: co, tros: t, abast: ed.el, baix: baix,
          seleccio: function (I) {
            if (!retocat) { locals = I.filter(function (b) { return original.pendents.has(b); }); actualitza(); }
          },
          escolta: function (a, b) { so.tros(a, b, 'canço i acords'); },
          canvia: function (I, camp) {
            retocat = true;
            if (camp === 'acord') I.forEach(function (b) { editats.add(b); });
            locals = Array.from(editats);
            actualitza(); esc.refes(p, info()); so.refes();
          }
        });
        carta.full = d;
        d.enTancar = function () {
          if (d.confirmat) continua();
          else { torna(); deixa(); }
        };
      }
      obreCarta({ el: null, b0: t.b0, torna: escolta, desfes: torna }); pinta(); escolta();
    }
    function obreCompas(co, i) {
      descarta();
      var X = H.graella.trossos(p, co, true), x = X[i] || X[0];
      preguntaAcord({ t: x });
    }

    // El centre. Cada opció el fa sentir i canvia els graus a l'instant
    function preguntaCentre() {
      var D = centresDubtosos() || [k0].concat(altresCentres(k0, r)).slice(0, 2); if (D.indexOf(k0) < 0) D[D.length - 1] = k0; var vell = c.peça, inici = k0;
      p = copiaPeça(vell); R.indexa(p, c.revisio);
      function posa(k) { p.centre = p.centre.map(function (x) { return x === k0 ? k : x; }); k0 = k; esc.refes(p, info()); }
      function pinta() {
        carta.el = targeta({
          titol: 'On descansa la cançó?', text: compta() + 'Toca\'ls: amb quin acord podria acabar la cançó?', classe: 'centres',
          opcions: D.map(function (k) { var b = boto(A.centre(k), '', function () { if (k !== k0) posa(k); pinta(); sentCentre(k); }); b.setAttribute('aria-pressed', k === k0); return b; }),
          botons: peu([boto('Continua', 'gros', function () { c.peça = p; c.revisio.centre = k0 === (c.primer ? c.primer.centre : inici) ? 'confirmat' : 'canviat'; canvia(); tancaCarta(carta.b0); }), boto('És un altre centre', 'text', altre)])
        }); pintaSota();
      }
      function altre() { var s = T.crea('<select aria-label="Un altre centre"></select>'), i; for (i = 0; i < 24; i++) s.appendChild(new Option(A.centre(i), i, false, i === k0)); s.addEventListener('change', function () { var k = +s.value; if (D.indexOf(k) < 0) D = [D[0], k]; if (k !== k0) posa(k); pinta(); sentCentre(k); }); this.replaceWith(s); s.focus(); }
      obreCarta({ el: null, torna: function () { sentCentre(k0); }, b0: H.graella.compassos(p).filter(function (x) { return p.temps[x.b1] > so.ara(); }).map(function (x) { return x.b0; })[0] || 0, desfes: function () { p = vell; k0 = inici; esc.refes(p, info()); } }); pinta(); sentCentre(k0);
    }
    // Vuit segons de cançó que acaben en l'acord k (millor si hi arriba des del seu cinquè grau, i on la cançó és al seu centre) i, després, l'acord k sol
    function sentCentre(k) {
      var L = p.acord.length, m = 0, lloc = -1, b, v;
      for (b = 1; b < L; b++) if (p.acord[b] === k && p.acord[b - 1] !== k) { v = 1 + (p.acord[b - 1] === (k + 7) % 12 ? 1 : 0) + p.seguretat[b] + p.seguretat[b - 1] + (p.temps[b] > 6 ? 0.5 : 0) + (p.centre[b] === k0 ? 1 : 0); if (v > m) { m = v; lloc = b; } }
      var t1 = lloc < 0 ? Math.min(p.temps[L], p.temps[0] + 8) : p.temps[Math.min(L, lloc + 2)]; so.tros(Math.max(p.temps[0], t1 - 8), t1, 'canço', k);
    }

    // Els compassos: vuit, amb la pulsació a sobre
    function sentPols() { var C = H.graella.compassos(p).filter(function (x) { return x.num > 0; }); so.volta(p.temps[C[0].b0], p.temps[C[Math.min(7, C.length - 1)].b1], 'canço i pols'); }
    function preguntaCompassos() {
      obreCarta({ el: targeta({ titol: 'Els compassos quadren?', text: compta() + 'El so agut ha de caure al primer temps de cada compàs.', botons: peu([boto('Sí', 'gros', function () { quadren(); tancaCarta(0); }), boto('No, canvia\'ls', 'text', function () { var s = carta.sonava; carta = null; pintaSota(); fullCompassos(s); })]) }), b0: 0, torna: sentPols }); sentPols();
    }
    function quadren() { var q = c.primer; c.revisio.compassos = !q || r.bpm === q.bpm && p.compas === q.compas && p.fase === q.fase ? 'confirmat' : 'canviat'; canvia(); }
    function pregunta2(titol, html) { return T.obreFull('<div class="full" role="dialog" aria-label="' + titol + '"><div class="cap"><strong>' + titol + '</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div>' + html + '<div class="fila"></div></div>'); }
    function fullCompassos(sonava) {
      var d = pregunta2('Els compassos', '<p class="ajuda" data-q="diu">El so agut ha de caure al primer temps de cada compàs.</p>'), tempo = r.ppm || r.bpm, refet = false;
      d.appendChild(T.ajustos(p.compas, tempo, c.primer && c.primer.tempos, function (que) { refet = true; if (que === 'marca') return fullMarca(sonava); ajusta(que, d.querySelector('[data-q=diu]'), function () { d.tanca(); fullCompassos(sonava); }, function () { refet = false; }); }));
      d.enTancar = function () { if (!refet) segueixDesDe(sonava); }; d.querySelector('[data-q=tanca]').addEventListener('click', function () { refet = false; quadren(); d.tanca(); }); sentPols();
    }
    function segueixDesDe(sonava) { if (revisant) return seguent(); if (sonava) so.desDe(p.temps[0]); else { so.atura(); so.situa(p.temps[0]); } }
    // Els compassos, marcats amb el dit: sona la cançó i cada toc és un primer temps. L'instant es pren en prémer, no en deixar anar
    function fullMarca(sonava) {
      var U = [], d = pregunta2('Marca els compassos', '<p class="ajuda">Sona la cançó. Toca el botó cada vegada que comenci un compàs. Amb cinc o sis tocs n\'hi ha prou.' + (teDecisions() ? ' Caldrà revisar els temps que no coincideixin amb la graella nova.' : '') + '</p><button type="button" class="tocs">Comença un compàs</button><p class="ajuda" role="status"></p>'), b = d.querySelector('.tocs'), diu = d.querySelector('[role=status]'), f = d.querySelector('.fila'), refet = false;
      var fi = boto('Fet', 'gros', function () { var x = (U[U.length - 1] - U[0]) / (U.length - 1); if (x < 0.8 || x > 8) { diu.textContent = 'Els tocs no semblen compassos: n\'hi ha un cada ' + String(Math.round(x * 10) / 10).replace('.', ',') + ' segons. Torna a començar.'; return; } c.op = { uns: U, compassos: [p.compas] }; so.atura(); fi.disabled = true; refet = true; diu.textContent = 'Refent la proposta…'; torna(function () { fullCompassos(sonava); }); });
      function compta() { fi.disabled = U.length < 4; diu.textContent = !U.length ? 'Encara no has marcat cap compàs.' : U.length === 1 ? '1 compàs' : U.length + ' compassos'; }
      function comença() { U = []; compta(); so.tros(0, p.temps[p.temps.length - 1], 'canço'); }
      function toc() { if (!so.sona()) return; var t = Math.round(so.ara() * 1000) / 1000; if (U.length && t - U[U.length - 1] < 0.3) return; U.push(t); compta(); }
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); toc(); }); b.addEventListener('click', function (e) { if (e.detail === 0) toc(); });   // detail 0: amb el teclat
      var x = d.querySelector('[data-q=tanca]'); x.textContent = 'Tanca'; x.addEventListener('click', function () { d.tanca(); }); d.enTancar = function () { if (!refet) segueixDesDe(sonava); }; f.appendChild(fi); f.appendChild(boto('Torna a començar', '', comença)); comença();
    }
    // Amb un altre compàs, el motor torna a buscar els acords. Si ja n'hi ha de corregits, no es llencen sense avisar
    function teDecisions() { return p.protegits.size > 0 || !!c.revisio.historial; }
    var avisat = null;
    function ajusta(que, avis, fet, espera) {
      var mou = que === 'abans' || que === 'despres' || que === 'mig', f = (p.fase + (que === 'abans' ? 1 : que === 'mig' ? 2 : p.compas - 1)) % p.compas;
      if (mou && teDecisions()) { p.fase = f; S.quadra(p); canvia(true); return fet(); }
      if (teDecisions() && avisat !== que) { avisat = que; avis.textContent = 'Caldrà revisar els temps que no coincideixin amb la graella nova. Torna a prémer el botó si és el que vols.'; return espera(); }
      avisat = null; var vell = c.op, nou = vell.uns ? { uns: vell.uns } : { ppm: r.ppm || r.bpm }; if (!vell.uns && r.meitat !== undefined) nou.meitat = r.meitat;
      if (mou) { nou.compassos = [p.compas]; nou.fase = f; nou.t0 = p.temps[0]; } else if (que === 'compas') nou.compassos = [p.compas === 4 ? 3 : 4]; else { var x = que / nou.ppm; nou = { ppm: que }; if (x === 2 || x === 0.5) nou.compassos = [p.compas]; }      // la meitat i el doble, amb el mateix compàs; amb un altre tempo, el tria el motor
      c.op = nou; so.atura(); avis.textContent = 'Refent la proposta…'; torna(fet);
    }
    function torna(fet) {
      T.analitza(g, c.op).then(function (x) {
        var nou = proposta(x), v = c.revisio;
        if (v.centre) nou.centre = nou.centre.map(function () { return k0; });
        if (teDecisions()) R.realinea(p, nou, x, v);
        else { delete v.acords; v.dubtes = null; R.inicia(nou, x, v); }
        r = c.resultat = x; p = c.peça = nou;
        v.compassos = null; c.punts = null; canvia(true); fet();
      }).catch(function () { fet(); });
    }

    // La cançó s'ha acabat, o ja no queda res per mirar
    function final() {
      var n = seSent() ? pendents().length : R.trams(p).length, B = []; pindola = null; esc.mira(null);
      if (n) B.push(boto(n === 1 ? 'Mira\'l' : 'Mira\'ls', 'gros', function () { carta = null; revisant = null; if (seSent()) repassa(); else { pintaSota(); triaDubte(); } }));
      if (op.extra) B.push(boto('Desa-la', 'gros' + (n ? ' clar' : ''), function () { fullDesa(); })); B.push(boto('Tota la cançó', 'gros' + (B.length ? ' clar' : ''), fullTota));
      carta = { el: targeta({ titol: 'Ja tens la cançó', text: n ? n === 1 ? 'Queda un dubte.' : 'Queden ' + n + ' dubtes.' : 'No queda cap dubte.', botons: B }), final: true }; pintaSota();
    }

    // ── Fulls ────────────────────────────────────────────────
    // La forma d'estudi és una vista. Canviar de vista no toca la peça ni l'historial.
    var vistaParts = 'mapa', forma = H.forma && H.forma.estudi(p, r, c.revisio);
    function trams() { return forma && vistaParts === 'mapa' ? H.forma.seguit(forma) : S.seguit(p); }
    function canviaVista(v) {
      vistaParts = v;
      esc.pinta(p, info());
      if (so.ara() > 0) esc.posa(so.ara());
    }
    function fullTota() {
      var d = pregunta2('Tota la cançó', '<div class="tota"></div>'), z = d.querySelector('.tota'), v = S.bucle(p), o = {
        compara: op.compara && op.compara(c), toca: function (co, i) { d.tanca(); obreCompas(co, i); }, escolta: function (t) { d.tanca(); ves(t, true); },
        edita: function (l) { var tr = null; S.full(p, l, function (t) { tr = t; c.revisio.parts = true; canvia(true); fullTota(); if (seSent() && t !== undefined) so.tros(t, t + 8, 'canço'); }).enTancar = function () { esc.mira(null); setTimeout(function () { if (tr === null && !document.querySelector('.full')) fullTota(); }, 0); }; esc.mira(S.lletres(p).filter(function (x) { return x.l === l; })[0].model[0]); },
        compara2: seSent() ? function (l) { S.fullCompara(p, l, { escolta: function (a, b, despres) { so.tros(a, b, 'canço', undefined, despres); }, atura: function () { so.atura(); }, canvia: function (acords) { c.revisio.comparades = (c.revisio.comparades || 0) + 1; if (acords) R.anota(p, c.revisio, foto.peça, 'comparacio', [], []); canvia(); }, acaba: fullTota }); } : null
      };
      d.classList.add('alt'); d.querySelector('.fila').remove(); d.vela(); d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); });
      if (forma) d.enTancar = H.forma.pinta(z, p, forma, o, so, vistaParts, canviaVista);
      else if (S.ambParts(p)) S.pinta(z, p, o); else if (v) S.pintaVolta(z, p, v, o); else H.graella.pinta(z, p, o);
    }
    function fullDesa() { var d = pregunta2('Desa la cançó', '<div class="extra"></div>'); d.classList.add('alt'); d.querySelector('.fila').remove(); d.vela(); d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); }); op.extra(d.querySelector('.extra'), c, { repinta: function () { esc.refes(p, info()); }, peça: function () { return p; }, canvia: function () { if (R.anota(p, c.revisio, foto.peça, 'progressio', [], [])) canvia(); }, titol: pintaTitol }); }
    function fullTitol() {
      if (op.extra) return fullDesa(); if (!op.escriuTitol) return; var d = pregunta2('Com es diu la cançó?', '<input aria-label="Títol">'), x = d.querySelector('input'); d.querySelector('.fila').remove(); d.vela(); x.value = op.titol(); x.placeholder = op.buit; x.addEventListener('input', function () { op.escriuTitol(x.value); pintaTitol(); }); x.addEventListener('keydown', function (e) { if (e.key === 'Enter') d.tanca(); }); d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); }); x.focus();
    }
    function pintaTitol() { esc.titol(op.titol() || op.buit || ''); }
    function triaDubte() {
      var d = pregunta2('Dubtes pendents', '<div class="menu"></div>'), z = d.querySelector('.menu');
      d.vela(); d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); });
      preguntes().forEach(function (q) {
        z.appendChild(boto(lloc(q.t, q.t.c), 'fila-menu', function () { d.tanca(); pregunta(q); }));
      });
    }
    function menu() {
      var d = pregunta2('Més opcions', '<div class="menu"></div>'), z = d.querySelector('.menu'), n = pendents().length, L = so.fonts(); d.querySelector('.fila').remove(); d.vela(); d.querySelector('[data-q=tanca]').addEventListener('click', function () { d.tanca(); });
      function fila(text, valor, fes) { var b = T.crea('<button type="button" class="fila-menu"><span></span><small></small></button>'); b.firstChild.textContent = text; b.lastChild.textContent = valor; b.addEventListener('click', function () { d.tanca(); if (carta) { if (carta.desfes) carta.desfes(); carta = null; esc.mira(null); pintaSota(); } revisant = null; fes(); }); z.appendChild(b); }
      if (pila.length) fila('Desfés l\'últim canvi', '', desfes); if (n) fila(n === 1 ? 'Mira el dubte que queda' : 'Mira els dubtes', n === 1 ? '' : String(n), repassa); if (c.revisio.pendents) fila('Tria un dubte', '', triaDubte); if (op.extra) fila('Desa la cançó', '', fullDesa);
      if (seSent()) fila('Centre tonal', A.centre(k0), preguntaCentre); if (g) fila('Compassos', p.compas + '/4' + (r ? ' a ' + Math.round(r.bpm) : ''), function () { fullCompassos(false); });
      var q = T.crea('<div class="grup-menu"><span>Què hi vols sentir</span><div class="fonts" role="group" aria-label="Què hi vols sentir"></div></div>'), NOMS = { 'canço': 'Cançó', acords: 'Acords', pols: 'Pulsació' };
      function pintaFonts() { q.lastChild.innerHTML = ''; L.forEach(function (f) { var b = boto(NOMS[f], '', function () { so.commuta(f); pintaFonts(); }); b.setAttribute('aria-pressed', so.encesa(f)); q.lastChild.appendChild(b); }); var b = boto('Repeteix la part', '', function () { so.repeteix(!so.repetint()); pintaFonts(); }); b.setAttribute('aria-pressed', so.repetint()); q.lastChild.appendChild(b); } pintaFonts(); z.appendChild(q);
      fila('Al piano', '', obrePiano); fila('Com ho vols veure', '', function () { A.full(k0); }); z.appendChild(T.crea('<p class="ajuda">Per canviar un acord, toca\'l.</p>'));
    }
    function obrePiano() { esc.posa(null); piano = H.piano.obre({ peça: p, seguit: trams(), titol: op.titol() || op.buit || '', so: so, tanca: function () { piano = null; esc.posa(so.ara()); } }); }

    // ── Escoltar ─────────────────────────────────────────────
    // Des del segon t. Si hi havia una targeta oberta, el que s'hi provava no es dona per bo
    function descarta() {
      revisant = null;
      if (carta && carta.full) carta.full.tanca();
      if (carta) { if (carta.desfes) carta.desfes(); carta = null; esc.mira(null); pintaSota(); }
    }
    function ves(t, si) { descarta(); pindola = null; ultim = -9; esc.lliure(false); pintaSota(); if (si || so.sona()) so.desDe(t); else so.situa(t); }
    function engega() { if (so.sona()) return so.atura(); if (carta) return carta.final ? ves(p.temps[0], true) : carta.torna(); esc.lliure(false); so.toca(); }
    // El tros que es repeteix: la part, o la volta, on hi ha el segon t
    function rang(t) { var L = trams(), i = L.length - 1; while (i && p.temps[L[i].b0] > t + 0.05) i--; return [p.temps[L[i].b0], p.temps[L[i].b1]]; }

    // ── Canvis ───────────────────────────────────────────────
    function info() {
      var s = c.so && c.so.saturat >= 0.08, u = 0, i, L = r ? r.seguretat.length : 0; for (i = 0; i < L; i++) if (r.seguretat[i] < 0.6) u++;
      return {
        centre: A.centre(k0) + (centresDubtosos() ? '?' : ''), trams: trams().map(function (t) { return { b0: t.b0, b1: t.b1, nom: t.volta ? '' : t.nom }; }),
        text: !seSent() ? (op.video ? 'No s\'ha pogut obrir el vídeo de YouTube.' : 'D\'aquesta cançó no n\'hi ha la gravació.') + ' Només en pots sentir els acords i la pulsació.' : 'Toca ▶ i els acords aniran sortint.' + (s ? ' El so ha arribat massa fort: si pots, abaixa el volum i torna-la a gravar.' : L && u > 0.35 * L ? ' Hi ha molts dubtes, perquè el so no ha arribat prou net.' : '')
      };
    }
    // Desfer: de cada canvi es guarda com estava tot abans, fins a 60 vegades. El resultat del motor no canvia mai per dins: n'hi ha prou amb recordar quin era
    var pila = [], foto = null;
    function copiaPeça(base) { var q = Object.assign({}, base, { parts: S.copia(base.parts) }); ['temps', 'acord', 'centre', 'matis', 'baix', 'seguretat'].forEach(function (k) { if (q[k]) q[k] = q[k].slice(); }); return q; }
    function fotografia() { return { r: r, op: c.op, revisio: Object.assign({}, c.revisio), peça: copiaPeça(p), punts: c.punts }; }
    function desfes() {
      var s = pila.pop(), vell = p, i; if (!s) return; so.atura(); r = c.resultat = s.r; c.op = s.op; c.revisio = s.revisio; p = c.peça = s.peça; c.punts = s.punts; R.indexa(p, c.revisio); foto = null; canvia(true);
      for (i = 0; i < p.acord.length; i++) if (p.acord[i] !== vell.acord[i] || p.matis[i] !== vell.matis[i] || p.baix[i] !== vell.baix[i]) { so.situa(p.temps[i]); break; }        // que es vegi on era
    }
    function desa() { if (foto) foto.revisio = Object.assign({}, c.revisio); op.desa(c); }
    // tot: han canviat els compassos o les parts, i no només els acords
    function canvia(tot) { pindola = null; if (foto) { pila.push(foto); if (pila.length > 60) pila.shift(); } k0 = centrePrincipal(p); if (tot) { forma = H.forma && H.forma.estudi(p, r, c.revisio); esc.pinta(p, info()); if (so.ara() > 0) esc.posa(so.ara()); } else esc.refes(p, info()); so.refes(); foto = fotografia(); programa(); desa(); }

    // ── Entrar i sortir ──────────────────────────────────────
    // La fletxa del sistema tanca el que hi hagi a sobre i, si no hi ha res, torna a les cançons. Si es torna a carregar la pàgina, la cançó es torna a obrir
    function surt() { if (history.state && history.state.harmonia) history.back(); else tanca(); }
    function enrere() { var f = document.querySelector('.full'); if (piano || f) { history.pushState({ harmonia: c.id }, ''); if (f) f.tanca(); else piano.tanca(); return; } tanca(); }
    function tanca() { jo.treu(); if (op.tanca) op.tanca(); }
    function tecla(e) { if (e.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && !piano) { e.preventDefault(); engega(); } }
    var jo = { titol: function () { pintaTitol(); }, treu: function () { if (!esc) return; if (carta && carta.desfes) carta.desfes(); carta = null; removeEventListener('popstate', enrere); document.removeEventListener('ajustos', torna2); document.removeEventListener('keydown', tecla); var f = document.querySelector('.full'); if (f) { f.enTancar = null; f.tanca(); } if (piano) piano.tanca(); so.treu(); esc.treu(); esc = null; var v = document.querySelector('.video-canço'); if (v) v.remove(); } };
    function torna2() { esc.refes(p, info()); pintaSota(); }

    if (!g && op.video && T.hiEs('youtube')) { var caixa = T.crea('<div class="video-canço"></div>'); document.body.appendChild(caixa); vid = H.video.obre(caixa, op.video, function () { vid = null; caixa.remove(); so.senseVideo(); programa(); esc.refes(p, info()); }); }
    so = H.reproductor.obre({ gravacio: g, video: vid, peça: function () { return p; }, graella: function () { return piano || esc; }, rang: rang, final: final });
    esc = H.escena.obre({ so: so, torna: surt, titol: function () { descarta(); fullTitol(); }, mes: function () { if (carta && carta.full) descarta(); menu(); }, tota: function () { descarta(); fullTota(); }, engega: engega, compas: obreCompas, arriba: arriba, salta: ves, sotaCanvia: pintaSota });
    so.mira(function () { if (esc && !carta) pintaSota(); }); esc.pinta(p, info()); pintaTitol(); programa(); foto = fotografia();
    document.addEventListener('ajustos', torna2); document.addEventListener('keydown', tecla); addEventListener('popstate', enrere); history[history.state && history.state.harmonia ? 'replaceState' : 'pushState']({ harmonia: c.id }, '');
    return jo;
  }

  function revisioNova() { return { centre: null, compassos: null, dubtes: null, revisats: 0, tocada: false }; }
  // S'ho ha mirat? No, si l'ha desada tal com ha sortit, amb dubtes pendents i sense tocar res
  function repassada(c) {
    var v = c.revisio;
    return !v || v.tocada || v.revisats > 0 || v.anterior && v.anterior.revisats > 0 ||
      v.acords && v.acords.antics && v.acords.antics.length > 0 || v.historial && v.historial.length > 0 ||
      ['confirmat', 'canviat'].indexOf(v.centre) >= 0 && ['confirmat', 'canviat'].indexOf(v.compassos) >= 0;
  }

  H.editor = { revisioNova: revisioNova, repassada: repassada, obre: obre, proposta: proposta, centrePrincipal: centrePrincipal, completa: completa };
})(window.HARMONIA = window.HARMONIA || {});
