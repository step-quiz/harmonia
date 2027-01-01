// ════════════════════════════════════════════════════════
// js/editor-fulls.js — El menú «···» i els fulls que no pregunten res
//
// Una peça de js/editor.js. «Tota la cançó», el títol, «Desa la cançó», triar un dubte i «Més opcions».
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos,
    T = H.taller,
    S = H.estructura,
    R = H.revisio;

  // pan: el que comparteixen les peces de la pantalla d'una cançó (js/editor.js)
  H.editorFulls = function (pan) {
    // ── Fulls ────────────────────────────────────────────────
    function fullTota() {
      var d = pan.pregunta2('Tota la cançó', '<div class="tota"></div>'),
        z = d.querySelector('.tota'),
        v = S.bucle(pan.p),
        o = {
          compara: pan.op.compara && pan.op.compara(pan.c),
          toca: function (co, i) {
            d.tanca();
            pan.obreCompas(co, i);
          },
          escolta: function (t) {
            d.tanca();
            pan.ves(t, true);
          },
          edita: pan.op.nomes
            ? null
            : function (l) {
                var tr = null;
                S.full(pan.p, l, function (t) {
                  tr = t;
                  pan.c.revisio.parts = true;
                  pan.canvia(true);
                  fullTota();
                  if (pan.seSent() && t !== undefined) pan.so.tros(t, t + 8, 'canço');
                }).enTancar = function () {
                  pan.esc.mira(null);
                  setTimeout(function () {
                    if (tr === null && !document.querySelector('.full')) fullTota();
                  }, 0);
                };
                pan.esc.mira(
                  S.lletres(pan.p).filter(function (x) {
                    return x.l === l;
                  })[0].model[0]
                );
              },
          compara2:
            pan.seSent() && !pan.op.nomes
              ? function (l) {
                  S.fullCompara(pan.p, l, {
                    escolta: function (a, b, despres) {
                      pan.so.tros(a, b, 'canço', undefined, despres);
                    },
                    atura: function () {
                      pan.so.atura();
                    },
                    canvia: function (acords) {
                      pan.c.revisio.comparades = (pan.c.revisio.comparades || 0) + 1;
                      if (acords) R.anota(pan.p, pan.c.revisio, pan.foto.peça, 'comparacio', [], []);
                      pan.canvia();
                    },
                    acaba: fullTota
                  });
                }
              : null
        };
      d.classList.add('alt');
      d.querySelector('.fila').remove();
      d.vela();
      d.querySelector('[data-q=tanca]').addEventListener('click', function () {
        d.tanca();
      });
      if (S.ambParts(pan.p)) S.pinta(z, pan.p, o);
      else if (v) S.pintaVolta(z, pan.p, v, o);
      else H.graella.pinta(z, pan.p, o);
    }
    function fullDesa() {
      var d = pan.pregunta2('Desa la cançó', '<div class="extra"></div>');
      d.classList.add('alt');
      d.querySelector('.fila').remove();
      d.vela();
      d.querySelector('[data-q=tanca]').addEventListener('click', function () {
        d.tanca();
      });
      pan.op.extra(d.querySelector('.extra'), pan.c, {
        repinta: function () {
          pan.esc.refes(pan.p, pan.info());
        },
        peça: function () {
          return pan.p;
        },
        canvia: function () {
          if (R.anota(pan.p, pan.c.revisio, pan.foto.peça, 'progressio', [], [])) pan.canvia();
        },
        titol: pan.pintaTitol
      });
    }
    function fullTitol() {
      if (pan.op.extra) return fullDesa();
      if (!pan.op.escriuTitol) return;
      var d = pan.pregunta2('Com es diu la cançó?', '<input aria-label="Títol">'),
        x = d.querySelector('input');
      d.querySelector('.fila').remove();
      d.vela();
      x.value = pan.op.titol();
      x.placeholder = pan.op.buit;
      x.addEventListener('input', function () {
        pan.op.escriuTitol(x.value);
        pan.pintaTitol();
      });
      x.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') d.tanca();
      });
      d.querySelector('[data-q=tanca]').addEventListener('click', function () {
        d.tanca();
      });
      x.focus();
    }
    function triaDubte() {
      var d = pan.pregunta2('Dubtes pendents', '<div class="menu"></div>'),
        z = d.querySelector('.menu');
      d.vela();
      d.querySelector('[data-q=tanca]').addEventListener('click', function () {
        d.tanca();
      });
      pan.preguntes().forEach(function (q) {
        z.appendChild(
          pan.boto(pan.lloc(q.t, q.t.c), 'fila-menu', function () {
            d.tanca();
            pan.pregunta(q);
          })
        );
      });
    }
    function menu() {
      var d = pan.pregunta2('Més opcions', '<div class="menu"></div>'),
        z = d.querySelector('.menu'),
        n = pan.pendents().length,
        L = pan.so.fonts();
      d.querySelector('.fila').remove();
      d.vela();
      d.querySelector('[data-q=tanca]').addEventListener('click', function () {
        d.tanca();
      });
      function fila(text, valor, fes) {
        var b = T.crea('<button type="button" class="fila-menu"><span></span><small></small></button>');
        b.firstChild.textContent = text;
        b.lastChild.textContent = valor;
        b.addEventListener('click', function () {
          d.tanca();
          if (pan.carta) {
            if (pan.carta.desfes) pan.carta.desfes();
            pan.carta = null;
            pan.esc.mira(null);
            pan.pintaSota();
          }
          pan.revisant = null;
          fes();
        });
        z.appendChild(b);
      }
      if (!pan.op.nomes) {
        if (pan.pila.length) fila("Desfés l'últim canvi", '', pan.desfes);
        if (n) fila(n === 1 ? 'Mira el dubte que queda' : 'Mira els dubtes', n === 1 ? '' : String(n), pan.repassa);
        if (pan.preguntes().length > (n === 1 ? 1 : 0)) fila('Tria un dubte', '', triaDubte);
        if (pan.op.extra) fila('Desa la cançó', '', fullDesa);
        if (pan.seSent()) fila('Centre tonal', A.centre(pan.k0), pan.preguntaCentre);
        if (pan.g)
          fila('Compassos', pan.p.compas + '/4' + (pan.r ? ' a ' + Math.round(pan.r.bpm) : ''), function () {
            pan.fullCompassos(false);
          });
      }
      var q = T.crea(
          '<div class="grup-menu"><span>Què hi vols sentir</span><div class="fonts" role="group" aria-label="Què hi vols sentir"></div></div>'
        ),
        NOMS = { 'canço': 'Cançó', acords: 'Acords', pols: 'Pulsació' };
      function pintaFonts() {
        q.lastChild.innerHTML = '';
        L.forEach(function (f) {
          var b = pan.boto(NOMS[f], '', function () {
            pan.so.commuta(f);
            pintaFonts();
          });
          b.setAttribute('aria-pressed', pan.so.encesa(f));
          q.lastChild.appendChild(b);
        });
        var b = pan.boto('Repeteix la part', '', function () {
          pan.so.repeteix(!pan.so.repetint());
          pintaFonts();
        });
        b.setAttribute('aria-pressed', pan.so.repetint());
        q.lastChild.appendChild(b);
      }
      pintaFonts();
      z.appendChild(q);
      fila('Al piano', '', pan.obrePiano);
      fila('Com ho vols veure', '', function () {
        A.full(pan.k0);
      });
      if (!pan.op.nomes) z.appendChild(T.crea('<p class="ajuda">Per canviar un acord, toca\'l.</p>'));
    }

    Object.assign(pan, {
      fullTota: fullTota,
      fullDesa: fullDesa,
      fullTitol: fullTitol,
      triaDubte: triaDubte,
      menu: menu
    });
  };
})((window.HARMONIA = window.HARMONIA || {}));
