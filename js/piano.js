// ════════════════════════════════════════════════════════
// js/piano.js — La vista «Al piano»: per tocar amb l'iPad (o el mòbil, de costat) al faristol
//
// Pantalla completa, la part que toca en lletra molt grossa i la pantalla sempre encesa. Cada part és tal com sona
// aquella vegada, amb les seves diferències, i no pas el model de js/estructura.js. Quan la cançó passa a la part
// següent, la vista també; per arribar-hi a temps, a sota se'n veu la primera fila (si hi cap; si no, el primer acord
// surt a dalt). Sense fer sonar res, es passa de part amb les fletxes o el mapa.
// La cançó és la mateixa que sona a la pàgina (js/reproductor.js): aquí només hi ha uns altres botons.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';

  // op: { peça, seguit: [{ b0, b1, nom, volta? }…] (H.estructura.seguit), titol, so (H.reproductor), tanca() }
  // Torna { posa(segon o null), tanca() }: posa té el mateix paper que el de H.graella.pinta
  function obre(op) {
    var T = H.taller,
      p = op.peça,
      L = op.seguit,
      so = op.so,
      i = -1,
      gr = null,
      bot = H.escena.botons(so, ['acords', 'repeteix']),
      sencera = document.documentElement;
    var d = T.crea(
      '<div class="piano" role="dialog" aria-modal="true" aria-label="Al piano"><div class="cap-piano"><button type="button" class="passa" data-q="abans" aria-label="La part d\'abans">‹</button><div class="qui" aria-live="polite"><strong></strong><span></span></div><button type="button" class="passa" data-q="despres" aria-label="La part següent">›</button><button type="button" data-q="tanca">Fet</button></div><div class="mapa"><div></div></div><div class="part-gran"></div><div class="part-seguent"></div></div>'
    );
    function $(s) {
      return d.querySelector(s);
    }
    var gran = $('.part-gran'),
      seg = $('.part-seguent'),
      mapa = $('.mapa > div'),
      vell = document.querySelector('.full');
    if (vell) vell.tanca();

    function graella(el, b0, b1, op) {
      el.innerHTML = '';
      var g = document.createElement('div');
      el.appendChild(g);
      return H.graella.pinta(g, p, Object.assign({ des: b0, fins: b1 }, op));
    }
    // La primera fila de la part següent: quatre compassos, i els que hi hagi abans del primer
    function primera(t) {
      var C = H.graella.compassos(p).filter(function (c) {
          return c.b0 >= t.b0 && c.b1 <= t.b1;
        }),
        n = C.length && C[0].num === 0 ? 5 : 4;
      return C.length ? C[Math.min(n, C.length) - 1].b1 : t.b1;
    }
    // Si la part no hi cap, que la fila que sona quedi a dalt de tot i es vegin les que venen
    function segueix(e) {
      if (gran.scrollHeight > gran.clientHeight + 4)
        gran.scrollTop += e.getBoundingClientRect().top - gran.getBoundingClientRect().top - 18;
    }

    function mostra(j) {
      i = Math.max(0, Math.min(L.length - 1, j));
      var t = L[i],
        s = L[i + 1],
        b = s && s.b0;
      $('.qui strong').textContent = t.volta ? t.nom + ' de ' + L.length : t.nom ? 'Part ' + t.nom : op.titol;
      $('.qui span').textContent = !s
        ? L.length > 1
          ? "És l'última"
          : ''
        : s.volta
          ? ''
          : 'Després, ' + s.nom + ': ' + H.ajustos.curt(p.acord[b], p.centre[b], H.graella.seguent(p, b));
      Array.prototype.forEach.call(mapa.children, function (x, k) {
        x.classList.toggle('ara', k === i);
      });
      var x = mapa.children[i];
      if (x) mapa.scrollLeft = x.offsetLeft - (mapa.clientWidth - x.offsetWidth) / 2;
      if (L.length > 1) {
        $('[data-q=abans]').disabled = !i;
        $('[data-q=despres]').disabled = !s;
      }
      seg.hidden = true;
      gr = graella(gran, t.b0, t.b1, { segueix: segueix });
      gran.scrollTop = 0;
      if (!s || s.volta) return;
      // La fila següent només s'hi queda si la part d'ara continua cabent-hi sencera
      seg.hidden = false;
      graella(seg, s.b0, primera(s));
      seg.insertAdjacentHTML('afterbegin', '<p>Després, <b>' + s.nom + '</b></p>');
      if (gran.scrollHeight > gran.clientHeight + 4) seg.hidden = true;
      H.graella.encabeix(gran);
    }
    // Anar a una part: si la cançó sona, hi salta; si no, només es gira full, i el botó d'escoltar començarà des d'allà
    function ves(j) {
      if (j < 0 || j >= L.length) return;
      var t = p.temps[L[j].b0];
      if (so.sona()) so.desDe(t);
      else so.situa(t);
      mostra(j);
    }

    if (L.length > 1)
      L.forEach(function (t, k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.style.flex = t.b1 - t.b0 + ' 1 0';
        b.textContent = t.nom;
        b.setAttribute('aria-label', (t.volta ? 'Volta ' : 'Part ') + t.nom);
        b.addEventListener('click', function () {
          ves(k);
        });
        mapa.appendChild(b);
      });
    else {
      $('.mapa').remove();
      $('[data-q=abans]').remove();
      $('[data-q=despres]').remove();
    }
    function boto(q, fes) {
      var b = $('[data-q=' + q + ']');
      if (b) b.addEventListener('click', fes);
    }
    boto('abans', function () {
      ves(i - 1);
    });
    boto('despres', function () {
      ves(i + 1);
    });
    boto('tanca', tanca);

    function tecla(e) {
      if (e.key === 'Escape') tanca();
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') ves(i - 1);
      else if (e.key === 'ArrowRight' || e.key === 'PageDown') ves(i + 1);
    } // PageUp i PageDown: els pedals de girar full
    var rellotge = 0;
    function mida() {
      clearTimeout(rellotge);
      rellotge = setTimeout(function () {
        mostra(i);
      }, 120);
    }
    function on(s) {
      for (var k = L.length - 1; k > 0; k--) if (s >= p.temps[L[k].b0]) return k;
      return 0;
    }
    function tanca() {
      if (!d.isConnected) return;
      dorm();
      clearTimeout(rellotge);
      removeEventListener('resize', mida);
      document.removeEventListener('keydown', tecla);
      bot.treu();
      d.remove();
      document.body.classList.remove('amb-piano');
      if (document.fullscreenElement)
        document.exitFullscreen().catch(function () {
          /* ja n'havia sortit */
        });
      H.capes.treu(d);
      op.tanca();
    }

    document.body.classList.add('amb-piano');
    document.body.appendChild(d);
    H.capes.posa(d, { modal: true });
    d.querySelector('.cap-piano').insertBefore(bot.el, $('[data-q=tanca]'));
    bot.toca.addEventListener('click', function () {
      if (so.sona()) so.atura();
      else so.toca();
    });
    var dorm = H.so.despert();
    addEventListener('resize', mida);
    document.addEventListener('keydown', tecla);
    mostra(on(so.ara()));
    // L'iPhone no deixa posar una pàgina a pantalla completa: la vista ocupa igualment tota la finestra
    if (sencera.requestFullscreen) {
      var q = sencera.requestFullscreen();
      if (q && q.catch)
        q.catch(function () {
          /* no s'ha volgut */
        });
    }
    return {
      tanca: tanca,
      posa: function (s) {
        if (s === null) return gr.posa(null);
        var k = on(s);
        if (k !== i) mostra(k);
        gr.posa(s);
      }
    };
  }

  H.piano = { obre: obre };
})((window.HARMONIA = window.HARMONIA || {}));
