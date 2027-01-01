// ════════════════════════════════════════════════════════
// js/editor-compassos.js — El centre, els compassos i refer la proposta
//
// Una peça de js/editor.js. Les dues preguntes que són de tota la cançó, i tornar a analitzar-la amb un altre compàs o
// un altre tempo.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos,
    T = H.taller,
    S = H.estructura,
    R = H.revisio;

  // pan: el que comparteixen les peces de la pantalla d'una cançó (js/editor.js)
  H.editorCompassos = function (pan) {
    // El centre. Cada opció el fa sentir i canvia els graus a l'instant
    function preguntaCentre() {
      var D = pan.centresDubtosos() || [pan.k0].concat(H.editor.altresCentres(pan.k0, pan.r)).slice(0, 2);
      if (D.indexOf(pan.k0) < 0) D[D.length - 1] = pan.k0;
      var vell = pan.c.peça,
        inici = pan.k0;
      pan.p = pan.copiaPeça(vell);
      R.indexa(pan.p, pan.c.revisio);
      function posa(k) {
        pan.p.centre = pan.p.centre.map(function (x) {
          return x === pan.k0 ? k : x;
        });
        pan.k0 = k;
        pan.esc.refes(pan.p, pan.info());
      }
      function pinta() {
        pan.carta.el = pan.targeta({
          titol: 'On descansa la cançó?',
          text: pan.compta() + "Toca'ls: amb quin acord podria acabar la cançó?",
          classe: 'centres',
          opcions: D.map(function (k) {
            var b = pan.boto(A.centre(k), '', function () {
              if (k !== pan.k0) posa(k);
              pinta();
              sentCentre(k);
            });
            b.setAttribute('aria-pressed', k === pan.k0);
            return b;
          }),
          botons: pan.peu([
            pan.boto('Continua', 'gros', function () {
              pan.c.peça = pan.p;
              pan.c.revisio.centre = pan.k0 === (pan.c.primer ? pan.c.primer.centre : inici) ? 'confirmat' : 'canviat';
              pan.canvia();
              pan.tancaCarta(pan.carta.b0);
            }),
            pan.boto('És un altre centre', 'text', altre)
          ])
        });
        pan.pintaSota();
      }
      function altre() {
        var s = T.crea('<select aria-label="Un altre centre"></select>'),
          i;
        for (i = 0; i < 24; i++) s.appendChild(new Option(A.centre(i), i, false, i === pan.k0));
        s.addEventListener('change', function () {
          var k = +s.value;
          if (D.indexOf(k) < 0) D = [D[0], k];
          if (k !== pan.k0) posa(k);
          pinta();
          sentCentre(k);
        });
        this.replaceWith(s);
        s.focus();
      }
      pan.obreCarta({
        el: null,
        torna: function () {
          sentCentre(pan.k0);
        },
        b0:
          H.graella
            .compassos(pan.p)
            .filter(function (x) {
              return pan.p.temps[x.b1] > pan.so.ara();
            })
            .map(function (x) {
              return x.b0;
            })[0] || 0,
        desfes: function () {
          pan.p = vell;
          pan.k0 = inici;
          pan.esc.refes(pan.p, pan.info());
        }
      });
      pinta();
      sentCentre(pan.k0);
    }
    // Vuit segons de cançó que acaben en l'acord k (millor si hi arriba des del seu cinquè grau, i on la cançó és al
    // seu centre) i, després, l'acord k sol
    function sentCentre(k) {
      var L = pan.p.acord.length,
        m = 0,
        lloc = -1,
        b,
        v;
      for (b = 1; b < L; b++)
        if (pan.p.acord[b] === k && pan.p.acord[b - 1] !== k) {
          v =
            1 +
            (pan.p.acord[b - 1] === (k + 7) % 12 ? 1 : 0) +
            pan.p.seguretat[b] +
            pan.p.seguretat[b - 1] +
            (pan.p.temps[b] > 6 ? 0.5 : 0) +
            (pan.p.centre[b] === pan.k0 ? 1 : 0);
          if (v > m) {
            m = v;
            lloc = b;
          }
        }
      var t1 = lloc < 0 ? Math.min(pan.p.temps[L], pan.p.temps[0] + 8) : pan.p.temps[Math.min(L, lloc + 2)];
      pan.so.tros(Math.max(pan.p.temps[0], t1 - 8), t1, 'canço', k);
    }
    // Els compassos: vuit, amb la pulsació a sobre
    function sentPols() {
      var C = H.graella.compassos(pan.p).filter(function (x) {
        return x.num > 0;
      });
      pan.so.volta(pan.p.temps[C[0].b0], pan.p.temps[C[Math.min(7, C.length - 1)].b1], 'canço i pols');
    }
    function preguntaCompassos() {
      pan.obreCarta({
        el: pan.targeta({
          titol: 'Els compassos quadren?',
          text: pan.compta() + 'El so agut ha de caure al primer temps de cada compàs.',
          botons: pan.peu([
            pan.boto('Sí', 'gros', function () {
              quadren();
              pan.tancaCarta(0);
            }),
            pan.boto("No, canvia'ls", 'text', function () {
              var s = pan.carta.sonava;
              pan.carta = null;
              pan.pintaSota();
              fullCompassos(s);
            })
          ])
        }),
        b0: 0,
        torna: sentPols
      });
      sentPols();
    }
    function quadren() {
      var q = pan.c.primer;
      pan.c.revisio.compassos =
        !q || (pan.r.bpm === q.bpm && pan.p.compas === q.compas && pan.p.fase === q.fase) ? 'confirmat' : 'canviat';
      pan.canvia();
    }
    // Mentre hi ha un d'aquests fulls, la cançó de darrere es veu, però no es pot tocar
    function pregunta2(titol, html) {
      var d = T.obreFull(
        '<div class="full" role="dialog" aria-label="' +
          titol +
          '"><div class="cap"><strong>' +
          titol +
          '</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div>' +
          html +
          '<div class="fila"></div></div>'
      );
      H.capes.modal(d, true);
      return d;
    }
    function fullCompassos(sonava, diu) {
      var d = pregunta2('Els compassos', '<p class="ajuda" data-q="diu" role="status"></p>'),
        tempo = pan.r.ppm || pan.r.bpm;
      d.querySelector('[data-q=diu]').textContent = diu || 'El so agut ha de caure al primer temps de cada compàs.';
      d.appendChild(
        T.ajustos(pan.p.compas, tempo, pan.c.primer && pan.c.primer.tempos, function (que) {
          if (que === 'marca') {
            d.enTancar = null;
            fullMarca(sonava);
          } else ajusta(que, d, sonava);
        })
      );
      d.enTancar = function () {
        segueixDesDe(sonava);
      };
      d.querySelector('[data-q=tanca]').addEventListener('click', function () {
        quadren();
        d.tanca();
      });
      sentPols();
    }
    function segueixDesDe(sonava) {
      if (pan.revisant) return pan.seguent();
      if (sonava) pan.so.desDe(pan.p.temps[0]);
      else {
        pan.so.atura();
        pan.so.situa(pan.p.temps[0]);
      }
    }
    // Els compassos, marcats amb el dit: sona la cançó i cada toc és un primer temps. L'instant es pren en prémer, no
    // en deixar anar
    function fullMarca(sonava) {
      var U = [],
        d = pregunta2(
          'Marca els compassos',
          '<p class="ajuda">Sona la cançó. Toca el botó cada vegada que comenci un compàs. Amb cinc o sis tocs n\'hi ha prou.' +
            (teDecisions() ? ' Caldrà revisar els temps que no coincideixin amb la graella nova.' : '') +
            '</p><button type="button" class="tocs">Comença un compàs</button><p class="ajuda" role="status"></p>'
        ),
        b = d.querySelector('.tocs'),
        diu = d.querySelector('[role=status]'),
        f = d.querySelector('.fila');
      var fi = pan.boto('Fet', 'gros', function () {
        var x = (U[U.length - 1] - U[0]) / (U.length - 1);
        if (x < 0.8 || x > 8) {
          diu.textContent =
            "Els tocs no semblen compassos: n'hi ha un cada " +
            String(Math.round(x * 10) / 10).replace('.', ',') +
            ' segons. Torna a començar.';
          return;
        }
        refesProposta({ uns: U, compassos: [pan.p.compas] }, d, sonava);
      });
      function compta() {
        fi.disabled = U.length < 4;
        diu.textContent = !U.length
          ? 'Encara no has marcat cap compàs.'
          : U.length === 1
            ? '1 compàs'
            : U.length + ' compassos';
      }
      function comença() {
        U = [];
        compta();
        pan.so.tros(0, pan.p.temps[pan.p.temps.length - 1], 'canço');
      }
      function toc() {
        if (!pan.so.sona()) return;
        var t = Math.round(pan.so.ara() * 1000) / 1000;
        if (U.length && t - U[U.length - 1] < 0.3) return;
        U.push(t);
        compta();
      }
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        toc();
      });
      b.addEventListener('click', function (e) {
        if (e.detail === 0) toc();
      }); // detail 0: amb el teclat
      var x = d.querySelector('[data-q=tanca]');
      x.textContent = 'Tanca';
      x.addEventListener('click', function () {
        d.tanca();
      });
      d.enTancar = function () {
        segueixDesDe(sonava);
      };
      f.appendChild(fi);
      f.appendChild(pan.boto('Torna a començar', '', comença));
      comença();
    }
    // Moure el primer temps, o un altre compàs, o un altre tempo. Si ja hi ha acords corregits, no es llencen sense
    // avisar
    function teDecisions() {
      return pan.p.protegits.size > 0 || !!pan.c.revisio.historial;
    }
    function ajusta(que, d, sonava) {
      var mou = que === 'abans' || que === 'despres' || que === 'mig',
        f = (pan.p.fase + (que === 'abans' ? 1 : que === 'mig' ? 2 : pan.p.compas - 1)) % pan.p.compas;
      if (mou && teDecisions()) {
        pan.p.fase = f;
        S.quadra(pan.p);
        pan.canvia(true);
        d.enTancar = null;
        d.tanca();
        return fullCompassos(sonava);
      }
      if (teDecisions() && pan.avisat !== que) {
        pan.avisat = que;
        d.querySelector('[data-q=diu]').textContent =
          'Caldrà revisar els temps que no coincideixin amb la graella nova. Torna a prémer el botó si és el que vols.';
        return;
      }
      pan.avisat = null;
      var vell = pan.c.op,
        nou = vell.uns ? { uns: vell.uns } : { ppm: pan.r.ppm || pan.r.bpm };
      if (!vell.uns && pan.r.meitat !== undefined) nou.meitat = pan.r.meitat;
      if (mou) {
        nou.compassos = [pan.p.compas];
        nou.fase = f;
        nou.t0 = pan.p.temps[0];
      } else if (que === 'compas') nou.compassos = [pan.p.compas === 4 ? 3 : 4];
      else {
        var x = que / nou.ppm;
        nou = { ppm: que };
        if (x === 2 || x === 0.5) nou.compassos = [pan.p.compas];
      } // la meitat i el doble, amb el mateix compàs; amb un altre tempo, el tria el motor
      refesProposta(nou, d, sonava);
    }
    function refesProposta(nou, d, sonava) {
      pan.so.atura();
      var feina = d.ocupat('Refent la proposta…', function () {
          d.tanca();
        }),
        q = (pan.refent = T.analitza(pan.g, nou, feina.va));
      function torna(diu) {
        pan.refent = null;
        d.enTancar = null;
        d.tanca();
        fullCompassos(sonava, diu);
      }
      d.enTancar = function () {
        deixaDeRefer();
        fullCompassos(sonava);
      };
      q.then(function (x) {
        if (pan.refent !== q) return;
        var peça = H.editor.proposta(x),
          v = pan.c.revisio;
        pan.c.op = nou;
        if (v.centre)
          peça.centre = peça.centre.map(function () {
            return pan.k0;
          });
        if (teDecisions()) R.realinea(pan.p, peça, x, v);
        else {
          delete v.acords;
          v.dubtes = null;
          R.inicia(peça, x, v);
        }
        pan.r = pan.c.resultat = x;
        pan.p = pan.c.peça = peça;
        v.compassos = null;
        pan.c.punts = null;
        pan.canvia(true);
        torna();
      }).catch(function (e) {
        if (pan.refent === q)
          torna(
            e && e.message === 'xarxa'
              ? "No s'ha pogut baixar tot el que cal per refer la proposta. Mira si tens connexió i torna-ho a provar."
              : "No s'ha pogut refer la proposta. Torna-ho a provar."
          );
      });
    }
    function deixaDeRefer() {
      if (pan.refent) pan.refent.cancela();
      pan.refent = null;
    }

    Object.assign(pan, {
      preguntaCentre: preguntaCentre,
      preguntaCompassos: preguntaCompassos,
      pregunta2: pregunta2,
      fullCompassos: fullCompassos,
      deixaDeRefer: deixaDeRefer
    });
  };
})((window.HARMONIA = window.HARMONIA || {}));
