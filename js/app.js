// ════════════════════════════════════════════════════════
// js/app.js — Quin mode toca
//
//   (sense paràmetre)   la portada i el qüestionari, amb les cançons del banc (js/portada.js, js/quiz.js); amb
//                       ?quadra=1, l'eina per quadrar-ne els vídeos
//   ?solution=1         el web proposa l'harmonia d'una gravació i l'usuari la corregeix (js/solucio.js)
//   ?learn=1            David resol cançons i copia el JSON (js/learn.js)
//   ?prova=1            David prova el web en un aparell, pas a pas, i copia el resultat (js/prova.js)
// El que només fa servir un mode es demana quan hi cal, i no surt a index.html.
//
// Una pàgina pot fixar el mode sense adreça amb <html data-mode="learn">, i treure el que on es publiqui no pot
// funcionar amb data-sense="youtube baixa" (així es fa la còpia de prova que es publica com a artifact).
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var q = new URLSearchParams(location.search),
    fixat = document.documentElement.getAttribute('data-mode'),
    P = document.getElementById('principal');
  if (window.faltaUnFitxer) return window.noHaArribat(); // index.html

  // Es baixen tots alhora i s'executen per ordre
  function carrega(L) {
    return Promise.all(
      L.map(function (u) {
        return new Promise(function (si, no) {
          var s = document.createElement('script');
          s.src = u;
          s.async = false;
          s.onload = si;
          s.onerror = no;
          document.body.appendChild(s);
        });
      })
    ).catch(function () {
      window.noHaArribat();
      return new Promise(function () {
        /* s'atura aquí */
      });
    });
  }
  function es(mode) {
    return fixat === mode || (!fixat && q.get(mode) === '1');
  }

  H.app = { principal: P, rotul: document.getElementById('mode'), installa: null };
  // Chrome deixa posar el web a la pantalla d'inici amb un botó propi, si se li guarda la pregunta (js/solucio.js)
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    H.app.installa = e;
    document.dispatchEvent(new CustomEvent('installa'));
  });

  if (es('learn'))
    carrega(['js/motor/json.js', 'js/motor/analisi.js', 'js/learn.js']).then(function () {
      H.learn();
    });
  else if (es('solution'))
    carrega(['js/solucio.js']).then(function () {
      H.solucio.obre(P, q.get('obre'));
    });
  else if (es('prova'))
    carrega(['js/motor/json.js', 'js/banc.js', 'js/prova.js']).then(function () {
      H.prova(P);
    });
  else
    carrega([
      'js/motor/json.js',
      'js/banc.js',
      'js/quiz.js',
      'js/quiz-passos.js',
      'js/quiz-acords.js',
      'js/quiz-quadra.js',
      'js/solucio.js',
      'js/portada.js'
    ]).then(function () {
      H.portada(P, q.get('quadra') === '1');
    });
})(window.HARMONIA);
