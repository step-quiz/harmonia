// ════════════════════════════════════════════════════════
// js/quiz-quadra.js — L'eina per fer caure els compassos on toca al vídeo
//
// Una peça de js/quiz.js. El mètode, pas a pas, és a QUADRA.md.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';

  // pan: el que comparteixen les peces de la pantalla del qüestionari (js/quiz.js)
  H.quizQuadra = function (pan) {
    // ── Quadrar el vídeo
    // Uns quants tocs i, després, un clic que es pot moure. Si algú ja l'ha quadrat, només el clic; amb ?quadra=1, el
    // que ha dit el micròfon no compta
    function obreQuadra() {
      pan.so.atura();
      pan.torna = pan.pas;
      pan.U = [];
      pan.clic = H.quiz.D.inici[pan.c.id] !== undefined || (pan.op.quadra ? pan.c.quadrat === 'dit' : !!pan.c.quadrat);
      if (pan.op.quadra) pan.omple();
      pan.ves('quadra');
    }
    function mou(s) {
      pan.video.inici = Math.round((pan.video.inici + s) * 1000) / 1000;
      if (!pan.so.sona() || Math.abs(s) > 0.5) pan.sona();
      else pan.so.refes();
    }
    function toc() {
      var s = pan.vid && pan.vid.quan();
      if (!pan.so.sona() || s === null) return;
      s += pan.video.inici;
      if (pan.U.length && Math.abs(s - pan.U[pan.U.length - 1]) < 0.3) return;
      pan.U.push(s);
      pintaQuadra();
    }
    function pintaQuadra() {
      var COM = pan.V.temps[pan.b0 + pan.V.compas] - pan.V.temps[pan.b0];
      if (!pan.clic) {
        if (!pan.cos.firstChild) {
          var q = H.quiz.boto('Toca aquí', 'tocs', function (e) {
            if (e.detail === 0) toc();
          });
          q.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            toc();
          });
          pan.cos.appendChild(q);
        }
        pan.carta({
          titol: 'Quadra el vídeo',
          text:
            'Toca ▶ i, després, toca el quadre al primer temps de cada compàs. Fes el primer toc ' +
            pan.c.comenca +
            '.' +
            (pan.U.length ? ' ' + (pan.U.length === 1 ? 'Un toc.' : pan.U.length + ' tocs.') : ''),
          gros: [
            'Comprova-ho amb el clic',
            function () {
              if (pan.U.length) pan.video.inici = Math.round(1000 * H.quiz.tocs(pan.U, pan.V, pan.b0)) / 1000;
              pan.clic = true;
              pan.cos.innerHTML = '';
              pintaQuadra();
              pan.sona();
            },
            !pan.U.length || pan.U.length > 3
          ],
          petits: [['Deixa-ho com estava', deixa]]
        });
      } else {
        if (!pan.cos.firstChild) {
          var z = pan.T.crea('<div class="opcions centres"></div>');
          z.style.setProperty('--n', 2);
          [
            ['Una mica abans', -0.03],
            ['Una mica després', 0.03],
            ['Un compàs abans', -COM],
            ['Un compàs després', COM]
          ].forEach(function (x) {
            z.appendChild(
              H.quiz.boto(x[0], '', function () {
                mou(x[1]);
              })
            );
          });
          pan.cos.appendChild(z);
        }
        pan.carta({
          titol: 'El clic va amb la cançó?',
          text:
            'El clic més agut ha de caure al primer temps de cada compàs. El primer de tots, ' + pan.c.comenca + '.',
          gros: [
            'Ja va bé',
            function () {
              H.quiz.D.inici[pan.c.id] = pan.video.inici;
              H.quiz.desa();
              surtQuadra();
            }
          ],
          petits: [
            [
              'Torna a tocar els compassos',
              function () {
                pan.so.atura();
                pan.U = [];
                pan.clic = false;
                pan.cos.innerHTML = '';
                pintaQuadra();
              }
            ],
            ['Deixa-ho com estava', deixa]
          ]
        });
      }
    }
    function deixa() {
      pan.video.inici = H.quiz.inici(pan.c);
      surtQuadra();
    }
    function surtQuadra() {
      pan.so.atura();
      if (pan.op.quadra) return pan.surt();
      var e = pan.errors;
      pan.ves(pan.torna);
      pan.errors = e;
      pan.pinta();
    }

    Object.assign(pan, { obreQuadra: obreQuadra, pintaQuadra: pintaQuadra });
  };
})((window.HARMONIA = window.HARMONIA || {}));
