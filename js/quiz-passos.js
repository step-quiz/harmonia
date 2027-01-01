// ════════════════════════════════════════════════════════
// js/quiz-passos.js — Les dues primeres preguntes: on descansa la cançó, i si és major o menor
//
// Una peça de js/quiz.js.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos;

  // pan: el que comparteixen les peces de la pantalla del qüestionari (js/quiz.js)
  H.quizPassos = function (pan) {
    // ── 1. El centre, en un teclat de Do a Do
    function nomNota(n) {
      return A.centre(n % 12).split(' ')[0];
    }
    function teclat() {
      var t = pan.T.crea('<div class="tecles" role="group" aria-label="Teclat"></div>'),
        NE = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };
      [0, 2, 4, 5, 7, 9, 11, 12, 1, 3, 6, 8, 10].forEach(function (n) {
        var negra = NE[n],
          ja = false,
          b = H.quiz.boto(negra ? '' : nomNota(n), negra ? 'negra' : 'blanca', function () {
            if (!ja) pan.so.nota(60 + n);
            ja = false;
            tria1(n);
          });
        if (negra) b.style.left = 12.5 * negra + '%';
        b.addEventListener('pointerdown', function () {
          ja = pan.so.nota(60 + n, true);
          if (ja) tria1(n);
        });
        b.dataset.n = n;
        b.setAttribute('aria-label', nomNota(n) + (n === 12 ? ' agut' : ''));
        t.appendChild(b);
      });
      return t;
    }
    function tria1(n) {
      pan.tecla = n;
      pan.gros.disabled = false;
      H.quiz.cada(pan.cos.querySelectorAll('.tecles button'), function (b) {
        b.setAttribute('aria-pressed', +b.dataset.n === n);
      });
    }
    function pintaCentre() {
      if (!pan.cos.firstChild) pan.cos.appendChild(teclat());
      if (pan.tecla !== null) tria1(pan.tecla);
      pan.carta({
        titol: 'On descansa la cançó?',
        text: pan.errors
          ? "Encara no. Ara la cançó s'aturarà on descansa: busca al teclat la nota més greu que hi sents."
          : 'Toca ▶ i busca al teclat la nota on la cançó podria acabar.',
        gros: ['És aquesta', diusCentre, pan.tecla !== null],
        petits: pan.errors
          ? [
              ['Torna-la a sentir', sentDescans],
              [
                'Digues-me-la',
                function () {
                  pan.so.nota(60 + (pan.k % 12));
                  acabaCentre('És ');
                }
              ]
            ]
          : []
      });
    }
    function sentDescans() {
      pan.so.tros(pan.R[0], pan.R[1], 'canço');
    }
    function diusCentre() {
      if (pan.tecla % 12 === pan.k % 12) return acabaCentre('Sí, és ');
      pan.errors++;
      pintaCentre();
      sentDescans();
    }
    // A partir d'aquí, la tònica es diu sempre igual: Do♯, i no Re♭, si la cançó és en Do♯ menor
    function tonica() {
      return A.centre(pan.k).split(' ')[0];
    }
    function acabaCentre(com) {
      pan.titolMode = com + tonica() + '. Major o menor?';
      pan.ves('mode');
    }
    // ── 2. Major o menor
    // Sona la cançó fins on descansa i, després, l'acord sol. Si s'equivoca, ja se sap quin és: se li diu, i pot
    // comparar-los
    function pintaMode() {
      pan.cos.innerHTML = '';
      var z = pan.T.crea('<div class="opcions centres"></div>');
      z.style.setProperty('--n', 2);
      pan.cos.appendChild(z);
      [pan.k % 12, (pan.k % 12) + 12].forEach(function (x) {
        var b = H.quiz.boto(tonica() + ' ' + A.centre(x).split(' ')[1], '', function () {
          pan.mode = x;
          sentMode();
          pan.pinta();
        });
        b.setAttribute('aria-pressed', pan.mode === x);
        z.appendChild(b);
      });
      if (pan.dit)
        pan.carta({
          titol: 'És ' + A.centre(pan.k),
          text: "Toca'ls un altre cop i sentiràs la diferència.",
          gros: ['Continua', aAcords]
        });
      else
        pan.carta({
          titol: pan.titolMode,
          text: 'Toca els dos acords. Amb quin dels dos podria acabar la cançó?',
          gros: [
            'És aquest',
            function () {
              if (pan.mode === pan.k) return aAcords();
              pan.dit = true;
              pan.mode = pan.k;
              sentMode();
              pan.pinta();
            },
            pan.mode !== null
          ]
        });
    }
    function sentMode() {
      pan.so.tros(Math.max(pan.R[0], pan.R[1] - 4.5), pan.R[1], 'canço', pan.mode);
    }
    function aAcords() {
      pan.ves('acords');
      pan.sona();
    }

    Object.assign(pan, { pintaCentre: pintaCentre, pintaMode: pintaMode });
  };
})((window.HARMONIA = window.HARMONIA || {}));
