// ════════════════════════════════════════════════════════
// js/editor-dubtes.js — Què es pregunta mentre la cançó sona, i les targetes
//
// Una peça de js/editor.js. Quins dubtes queden, a quin compàs s'ofereix cadascun (la píndola i el botó «Atura't
// aquí»), i obrir i tancar la targeta que pregunta.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos,
    T = H.taller,
    R = H.revisio;

  // pan: el que comparteixen les peces de la pantalla d'una cançó (js/editor.js)
  H.editorDubtes = function (pan) {
    // La cua segueix els temps pendents. El grup només suggereix escoltes.
    function preguntes() {
      var L = R.trams(pan.c.peça),
        grup = new Map();
      T.agrupa(pan.c.peça, R.mateixaGraella(pan.c.peça, pan.r) ? pan.r : null, L).forEach(function (g) {
        g.forEach(function (t) {
          grup.set(t, g);
        });
      });
      return L.map(function (t) {
        return { que: 'dubte', grup: grup.get(t), t: t };
      });
    }
    // Els centres entre els quals el motor dubta (el proposat, primer), mentre no s'hagi dit quin és; null si n'està
    // segur
    function centresDubtosos() {
      return !pan.c.revisio.centre && pan.r && pan.r.dubteCentre && pan.r.dubteCentre.length
        ? [H.editor.centrePrincipal(pan.r)].concat(pan.r.dubteCentre)
        : null;
    }
    function pendents() {
      var L = [];
      if (pan.op.repassa && pan.g && !pan.c.revisio.compassos) L.push({ que: 'compassos' });
      if (pan.seSent() && (pan.op.repassa ? !pan.c.revisio.centre : centresDubtosos())) L.push({ que: 'centre' });
      return pan.seSent() ? L.concat(preguntes()) : L;
    }
    function compasDe(b) {
      return pan.C.findIndex(function (x) {
        return b >= x.b0 && b < x.b1;
      });
    }
    function programa() {
      pan.C = H.graella.compassos(pan.p);
      pan.fites = {};
      pan.perCompas = [];
      function fita(i, q) {
        i = Math.min(i, pan.C.length - 1);
        if (!pan.fites[i]) pan.fites[i] = q;
      }
      pendents().forEach(function (q) {
        if (q.que === 'compassos') return fita(3, q);
        if (q.que === 'centre') return fita(pan.op.repassa && !pan.c.revisio.compassos ? 7 : 3, q);
        var i = compasDe(q.t.b0);
        if (!pan.perCompas[i]) pan.perCompas[i] = q;
      });
      // El lloc del botó ja hi és des del començament: si anés i vingués, els acords es mourien
      if (pan.esc) pan.esc.el.classList.toggle('amb-dubtes', pan.perCompas.length > 0);
    }
    // La cançó ha arribat a un compàs. El dubte que s'ofereix és el d'aquest compàs; si no en té, el del que ve; si no,
    // el que s'acaba de sentir
    function arriba(co) {
      if (pan.carta || !pan.so || !pan.so.sona()) return;
      var i = compasDe(co.b0),
        q = pan.fites[i],
        vell = pan.avis && pan.avis.q;
      if (q) pan.avis = { q: q, des: i };
      else if (!pan.avis || pan.avis.q.que === 'dubte' || i > pan.avis.des + 7 || i < pan.avis.des) {
        q = pan.perCompas[i] || pan.perCompas[i + 1] || pan.perCompas[i - 1];
        pan.avis = q ? { q: q, des: i } : null;
      }
      if ((pan.avis && pan.avis.q) !== vell) pintaSota();
    }
    // Després de contestar, el dubte que toqui ja s'ofereix, sense esperar el compàs següent
    function arribaAra() {
      var t = pan.so.sona() ? pan.so.ara() : null,
        i =
          t === null
            ? -1
            : pan.C.findIndex(function (x) {
                return t >= pan.p.temps[x.b0] && t < pan.p.temps[x.b1];
              });
      if (i >= 0) arriba(pan.C[i]);
    }
    function llista(L, un) {
      return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' ' + (un || 'o') + ' ' + L[L.length - 1];
    }
    function pintaSota() {
      var z = pan.esc.sota,
        nova = pan.carta && pan.carta.el && !pan.carta.vista;
      z.setAttribute('aria-live', pan.carta && !pan.carta.final ? 'off' : 'polite');
      // D'un dubte al següent, el botó és el mateix: si canviés amb el dit a sobre, el toc es perdria
      var ja = !pan.carta && !pan.esc.esLliure() && pan.avis && pan.avis.q.que === 'dubte' && z.querySelector('.atura');
      if (ja) diuDubte(ja);
      else
        H.capes.conserva(
          z,
          function () {
            z.innerHTML = '';
            posaSota(z);
          },
          pan.esc.toca
        );
      if (nova) {
        pan.carta.vista = true;
        if (!pan.carta.final) H.capes.enfoca(pan.carta.el.querySelector('h2'));
      }
      pan.esc.ofereix(!pan.carta && pan.avis && pan.avis.q.que === 'dubte' ? pan.avis.q.t.b0 : null);
      requestAnimationFrame(function () {
        if (pan.esc) pan.esc.centra(true);
      });
    }
    function posaSota(z) {
      if (pan.carta) {
        if (pan.carta.el) z.appendChild(pan.carta.el);
        return;
      }
      if (pan.esc.esLliure() && pan.so.sona()) {
        z.appendChild(
          pan.boto('Torna on sona', 'pindola clara', function () {
            pan.esc.lliure(false);
          })
        );
        return;
      }
      if (!pan.avis) return;
      var q = pan.avis.q,
        dub = q.que === 'dubte',
        x = pan.boto('', 'pindola' + (dub ? ' atura' : ''), function () {
          pregunta(pan.avis.q);
        });
      x.innerHTML = '<em aria-hidden="true">?</em><span><b></b> <small></small></span>';
      z.appendChild(x);
      if (dub) diuDubte(x);
      else x.lastChild.textContent = q.que === 'compassos' ? 'Els compassos quadren?' : 'On descansa la cançó?';
    }
    function diuDubte(x) {
      var t = pan.avis.q.t;
      x.querySelector('b').textContent = pan.so.sona() ? "Atura't aquí" : 'Resol el dubte';
      x.querySelector('small').textContent =
        llista(
          T.opcions(pan.p, R.mateixaGraella(pan.p, pan.r) ? pan.r : {}, t)
            .slice(0, 2)
            .map(function (a) {
              return A.acord(a, pan.p.centre[t.b0]);
            })
        ) + '?';
    }
    // ── Les targetes ─────────────────────────────────────────
    // o: { titol, text, opcions: [element], classe, botons: [element] }
    function targeta(o) {
      var d = T.crea('<div class="targeta"><h2 tabindex="-1"></h2><p></p></div>'),
        z;
      d.firstChild.textContent = o.titol;
      d.lastChild.textContent = o.text || '';
      if (!o.text) d.lastChild.remove();
      if (o.opcions) {
        z = document.createElement('div');
        z.className = 'opcions ' + (o.classe || '');
        z.style.setProperty('--n', o.opcions.length);
        o.opcions.forEach(function (x) {
          z.appendChild(x);
        });
        d.appendChild(z);
      }
      o.botons.forEach(function (b) {
        d.appendChild(b);
      });
      return d;
    }
    // x: { el, b0, tros? ([segon, segon]: el que se sent mentre és oberta), torna(), desfes()? }. sonava: si la cançó
    // sonava abans d'obrir-la
    function obreCarta(x, sonava) {
      x.sonava = sonava !== undefined ? sonava : pan.carta ? pan.carta.sonava : pan.so.sona();
      pan.avis = null;
      pan.carta = x;
      if (x.el) pintaSota();
    }
    // Es tanca la targeta, i la cançó segueix des d'on és, sense cap tall. Si no pot ser, des de la pulsació b
    function tancaCarta(b) {
      var x = pan.carta;
      if (!x) return;
      pan.carta = null;
      pan.esc.mira(null);
      pintaSota();
      if (pan.revisant) return seguent();
      if (!x.sonava) {
        pan.so.atura();
        pan.so.situa(temps(b));
        return;
      }
      if (!(x.tros && pan.so.amolla(x.tros[0], x.tros[1]))) pan.so.desDe(temps(b));
      arribaAra();
    }
    function temps(b) {
      return pan.p.temps[Math.max(0, Math.min(pan.p.acord.length - 1, b || 0))];
    }
    // Repassar-ho seguit, sense esperar que la cançó hi arribi
    function repassa() {
      pan.revisant = pan.revisant || { n: 0, tot: pendents().length };
      seguent();
    }
    function seguent() {
      var L = pendents();
      if (!L.length) {
        pan.revisant = null;
        pan.so.atura();
        return final();
      }
      pan.revisant.n++;
      pan.revisant.tot = pan.revisant.n + L.length - 1;
      pregunta(L[0]);
    }
    function compta() {
      return pan.revisant && pan.revisant.tot > 1 ? pan.revisant.n + ' de ' + pan.revisant.tot + '. ' : '';
    }
    function deixa() {
      pan.revisant = null;
      tancaCarta(pan.carta.b0 || 0);
    }
    function peu(L) {
      if (pan.revisant)
        L.push(
          pan.boto('Ara no', 'text', function () {
            pan.carta.sonava = false;
            pan.carta.desfes && pan.carta.desfes();
            deixa();
          })
        );
      return L;
    }
    function pregunta(q) {
      ({ compassos: pan.preguntaCompassos, centre: pan.preguntaCentre, dubte: pan.preguntaAcord })[q.que](q);
    }
    // La cançó s'ha acabat, o ja no queda res per mirar
    function final() {
      var n = pan.seSent() ? pendents().length : R.trams(pan.p).length,
        B = [];
      pan.avis = null;
      pan.esc.mira(null);
      if (n)
        B.push(
          pan.boto(n === 1 ? "Mira'l" : "Mira'ls", 'gros', function () {
            pan.carta = null;
            pan.revisant = null;
            if (pan.seSent()) repassa();
            else {
              pintaSota();
              pan.triaDubte();
            }
          })
        );
      if (pan.op.extra)
        B.push(
          pan.boto('Desa-la', 'gros' + (n ? ' clar' : ''), function () {
            pan.fullDesa();
          })
        );
      B.push(pan.boto('Tota la cançó', 'gros' + (B.length ? ' clar' : ''), pan.fullTota));
      pan.carta = {
        el: targeta({
          titol: 'Ja tens la cançó',
          text: pan.op.nomes
            ? ''
            : n
              ? n === 1
                ? 'Queda un dubte.'
                : 'Queden ' + n + ' dubtes.'
              : 'No queda cap dubte.',
          botons: B
        }),
        final: true
      };
      pintaSota();
    }

    Object.assign(pan, {
      preguntes: preguntes,
      centresDubtosos: centresDubtosos,
      pendents: pendents,
      programa: programa,
      arriba: arriba,
      pintaSota: pintaSota,
      targeta: targeta,
      obreCarta: obreCarta,
      tancaCarta: tancaCarta,
      repassa: repassa,
      seguent: seguent,
      compta: compta,
      deixa: deixa,
      peu: peu,
      pregunta: pregunta,
      final: final
    });
  };
})((window.HARMONIA = window.HARMONIA || {}));
