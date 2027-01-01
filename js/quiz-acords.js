// ════════════════════════════════════════════════════════
// js/quiz-acords.js — La tercera pregunta: els acords, casella per casella, i la cançó resolta
//
// Una peça de js/quiz.js.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus,
    A = H.ajustos;

  // pan: el que comparteixen les peces de la pantalla del qüestionari (js/quiz.js)
  H.quizAcords = function (pan) {
    // ── 3. Els acords
    function pendent(i) {
      return pan.estat[i] === 'buida' || pan.estat[i] === 'mal';
    }
    function propera(i) {
      for (var n = 0; n < pan.C.length; n++) if (pendent((i + n) % pan.C.length)) return (i + n) % pan.C.length;
      return null;
    }
    // L'acord a de la casella i, a totes les voltes
    // El que és bo sona amb la sèptima i el baix que té a la cançó: si no, hi faria una dissonància. El nom sencer no
    // surt fins al final
    function posaAcord(i, a) {
      for (var r = pan.b0; r < pan.b1; r += pan.P)
        for (var j = 0; j < pan.C[i].n; j++) {
          var b = r + pan.C[i].b + j,
            bo = a === pan.V.acord[b];
          pan.p.acord[b] = a;
          pan.p.matis[b] = bo ? pan.V.matis[b] : '';
          pan.p.baix[b] = bo ? pan.V.baix[b] : 0;
        }
    }
    function omple() {
      pan.C.forEach(function (x, i) {
        posaAcord(i, x.a);
        pan.estat[i] = 'be';
      });
      pan.sel = null;
    }
    function tria(i) {
      pan.sel = i;
      H.quiz.cada(pan.gr.querySelectorAll('.casella'), function (e, j) {
        e.classList.toggle('triada', j === i);
      });
      H.quiz.cada(pan.cos.querySelectorAll('.fitxa'), function (f) {
        f.disabled = i === null;
        f.setAttribute('aria-pressed', i !== null && pan.p.acord[pan.b0 + pan.C[i].b] === +f.dataset.a);
      });
    }
    function pintaGraella() {
      pan.gr.innerHTML = '';
      pan.gr.style.setProperty('--c', Math.min(4, pan.P / pan.V.compas));
      pan.ara = -1;
      var z = null;
      pan.C.forEach(function (x, i) {
        if (x.b % pan.V.compas === 0) {
          z = pan.T.crea('<div class="compas"><span class="acords"></span></div>');
          pan.gr.appendChild(z);
        }
        var b = pan.b0 + x.b,
          a = pan.p.acord[b],
          mal = pan.estat[i] === 'mal',
          tot = pan.pas === 'fet',
          m = tot ? pan.p.matis[b] : '',
          z5 = tot ? pan.p.baix[b] : 0,
          n = A.noms(a, pan.k, undefined, m, z5),
          e = pan.T.crea(
            '<button type="button" class="tros casella' +
              (x.n < pan.V.compas ? ' curt' : '') +
              (a < 0 || mal ? ' grisa' : ' g' + G.numero(a, pan.k)) +
              (mal ? ' dubte' : '') +
              '" style="flex:' +
              x.n +
              '">' +
              (a < 0 ? '' : '<b>' + n.gran + '</b><small>' + n.petit + '</small>') +
              '</button>'
          );
        e.setAttribute(
          'aria-label',
          'Compàs ' +
            (x.c + 1) +
            ': ' +
            (a < 0 ? 'sense acord' : G.nomGrau(a, pan.k) + ', ' + A.acord(a, pan.k, m, z5)) +
            (mal ? ', encara no' : '')
        );
        e.addEventListener('click', function () {
          if (pan.pas === 'acords' && pan.estat[i] !== 'be') tria(i);
          pan.sonaCasella(i);
        });
        z.firstChild.appendChild(e);
      });
      H.graella.encabeix(pan.gr);
    }
    function pintaAcords() {
      pintaGraella();
      if (!pan.cos.firstChild) {
        var z = pan.T.crea('<div class="opcions" role="group" aria-label="Acords"></div>');
        z.style.setProperty('--n', pan.F.length);
        pan.cos.appendChild(z);
        pan.F.forEach(function (a) {
          var f = pan.T.fitxa(a, pan.k);
          f.dataset.a = a;
          f.addEventListener('click', function () {
            var i = pan.sel;
            if (i === null) return;
            posaAcord(i, a);
            pan.estat[i] = 'posada';
            pan.pinta();
            pan.sonaCasella(i);
          });
          z.appendChild(f);
        });
      }
      tria(pan.sel);
      pan.carta({
        titol: A.centre(pan.k) + '. Quins acords hi sents?',
        text:
          pan.estat.indexOf('mal') >= 0
            ? 'Encara no. Escolta les caselles que tenen «?» i prova-hi un altre acord.'
            : pan.estat.indexOf('be') >= 0 && pan.estat.indexOf('buida') >= 0
              ? 'Aquestes ja van bé. Omple les que falten.'
              : 'Omple les caselles. Cada acord sonarà damunt de la cançó.',
        gros: ['Comprova', comprova, pan.estat.indexOf('posada') >= 0],
        petits: [
          pan.errors
            ? [
                "Ensenya-me'ls",
                function () {
                  pan.vist = true;
                  acaba();
                }
              ]
            : null,
          ['Què són els números?', numeros]
        ]
      });
    }
    // Es pot comprovar quan es vulgui, encara que quedin caselles buides
    function comprova() {
      pan.C.forEach(function (x, i) {
        var a = pan.p.acord[pan.b0 + x.b];
        pan.estat[i] = a < 0 ? 'buida' : a === x.a ? 'be' : 'mal';
      });
      if (
        !pan.estat.some(function (e) {
          return e !== 'be';
        })
      )
        return acaba();
      if (pan.estat.indexOf('mal') >= 0) pan.errors++;
      pan.sel = propera(0);
      pan.pinta();
      pan.sonaCasella(pan.sel);
    }
    function acaba() {
      omple();
      H.quiz.D.fetes[pan.c.id] = new Date().toISOString().slice(0, 10);
      H.quiz.desa();
      pan.ves('fet');
      pan.sona();
    }
    // Què volen dir els números dels acords, amb els de la cançó
    function numeros() {
      var ORD = ['1a', '2a', '3a', '4a', '5a', '6a', '7a'],
        f = pan.T.obreFull(
          '<div class="full" role="dialog" aria-label="Què són els números?"><div class="cap"><strong>Què són els números?</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div>' +
            "<p>Cada número diu sobre quina nota de l'escala es construeix l'acord. En " +
            A.centre(pan.k) +
            ':</p><ul class="graus">' +
            pan.F.map(function (a) {
              return (
                '<li><span class="fitxa g' +
                G.numero(a, pan.k) +
                '" aria-pressed="true"><b>' +
                G.nomGrau(a, pan.k) +
                '</b></span><span>' +
                A.notes(G.nomAcord(a, pan.k).split(' ')[0]) +
                ' és la ' +
                ORD[G.numero(a, pan.k) - 1] +
                ' nota</span></li>'
              );
            }).join('') +
            '</ul>' +
            "<p>Si està escrit en majúscules, l'acord és major. Si està escrit en minúscules, és menor.</p></div>"
        );
      f.querySelector('[data-q=tanca]').addEventListener('click', function () {
        f.tanca();
      });
      f.vela();
    }
    // ── 4. Resolta: els acords, amb els seus matisos
    function pintaFet() {
      pintaGraella();
      var s = pan.op.seguent();
      pan.carta({
        titol: pan.vist ? 'Aquests són els acords' : 'Ja la tens',
        text: A.notes(pan.c.diu),
        gros: s
          ? [
              'Una altra cançó',
              function () {
                pan.op.ves(s);
              }
            ]
          : ['Torna a les cançons', pan.surt],
        petits: [
          ['La cançó sencera', sencera],
          ['Torna-hi', reinicia]
        ]
      });
    }
    function reinicia() {
      pan.so.atura();
      pan.C.forEach(function (x, i) {
        posaAcord(i, -1);
        pan.estat[i] = 'buida';
      });
      pan.tecla = pan.mode = null;
      pan.dit = pan.vist = false;
      pan.sel = 0;
      pan.ves('centre');
    }
    // Tota la gravació, a la pantalla de sempre, i només per escoltar-la
    function sencera() {
      var E = H.editor,
        g = pan.op.gravacio || null,
        x = {
          id: 'banc-' + pan.c.id,
          titol: pan.c.titol,
          peça: Object.assign({}, pan.V, { parts: H.estructura.copia(pan.V.parts) }),
          revisio: Object.assign(E.revisioNova(), { centre: 'confirmat', compassos: 'confirmat' })
        };
      pan.treu();
      E.obre(null, x, {
        nomes: true,
        gravacio: g,
        video: pan.video,
        desa: function () {
          /* és del banc */
        },
        titol: function () {
          return x.titol;
        },
        tanca: function () {
          pan.op.ves(pan.c);
        }
      });
    }
    // ── La cançó va passant per les caselles
    // Quan deixa enrere la que s'acaba d'omplir, la tria passa a la següent que quedi per fer
    function posa(t) {
      if (!pan.tenAcords()) return;
      var b = pan.b0,
        i,
        j;
      if (t === null || t < pan.t0 - 0.05 || t >= pan.t1) {
        pan.lloc = pan.ara = -1;
        pan.punts.remove();
        H.quiz.cada(pan.gr.querySelectorAll('.sona'), function (x) {
          x.classList.remove('sona');
        });
        return;
      }
      while (b < pan.b1 - 1 && pan.V.temps[b + 1] <= t) b++;
      if (b - pan.b0 === pan.lloc && pan.punts.isConnected) return;
      pan.lloc = b - pan.b0;
      j = pan.lloc % pan.P;
      for (i = pan.C.length - 1; pan.C[i].b > j; i--);
      if (i !== pan.ara) {
        pan.ara = i;
        if (pan.pas === 'acords' && pan.sel !== null && i !== pan.sel && !pendent(pan.sel)) tria(propera(i));
      }
      var L = pan.gr.querySelectorAll('.casella');
      if (pan.punts.parentNode !== L[i]) {
        H.quiz.cada(L, function (x, n) {
          x.classList.toggle('sona', n === i);
        });
        pan.punts.innerHTML = new Array(pan.C[i].n + 1).join('<u></u>');
        L[i].appendChild(pan.punts);
      }
      H.quiz.cada(pan.punts.children, function (u, n) {
        u.classList.toggle('ja', n <= j - pan.C[i].b);
      });
    }

    Object.assign(pan, {
      omple: omple,
      pintaAcords: pintaAcords,
      numeros: numeros,
      pintaFet: pintaFet,
      reinicia: reinicia,
      posa: posa
    });
  };
})((window.HARMONIA = window.HARMONIA || {}));
