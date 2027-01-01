// ════════════════════════════════════════════════════════
// js/portada.js — La pàgina d'entrada, i la llista de ?quadra=1
//
// Aquí hi ha la llista de cançons; cada cançó, un cop oberta, és a js/quiz.js.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var Q = H.quiz;

  // ── L'inici ──────────────────────────────────────────────
  // A dalt, l'eina per analitzar una cançó pròpia i les últimes que s'hi han analitzat. A sota, les del banc: a la
  // dreta de cadascuna hi ha les seves caselles, que prenen color quan ja s'han resolt
  var MICRO =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/></svg>';
  H.portada = function (P, quadra) {
    var T = H.taller,
      B = H.banc
        .filter(function (c) {
          return !quadra || c.video;
        })
        .map(Q.dades),
      obert = null,
      baixant = null,
      mal = null;
    if (quadra) {
      munta([]);
      torna();
    } else
      Promise.race([
        H.solucio.ultimes(3),
        new Promise(function (si) {
          setTimeout(si, 600, []);
        })
      ])
        .then(munta, function () {
          munta([]);
        })
        .then(torna);

    function munta(L) {
      P.innerHTML = quadra
        ? '<h1>Quadra els vídeos</h1><p>Obre cada cançó, toca el quadre al primer temps de cada compàs i comprova-ho amb el clic.</p><div class="cançons"></div><p class="fila"></p><p class="ajuda" role="status"></p>'
        : '<h1>Descobreix l\'harmonia de les cançons que escoltes</h1><a class="cançó analitza" href="?solution=1"><span><b>Analitza una cançó teva</b><small>Grava-la i en veuràs els acords</small></span>' +
          MICRO +
          '</a>' +
          (L.length ? '<h2>Les teves últimes cançons</h2><ul class="llista"></ul>' : '') +
          '<h2>Troba els acords d\'oïda</h2><div class="cançons"></div>';
      L.forEach(function (x) {
        var li = T.crea(
          '<li><a class="nom" href="?solution=1&amp;obre=' +
            encodeURIComponent(x.id) +
            '"><span></span><small></small></a></li>'
        );
        li.querySelector('span').textContent = x.nom;
        li.querySelector('small').textContent = x.centre;
        P.querySelector('.llista').appendChild(li);
      });
      pinta();
      document.addEventListener('ajustos', pinta);
    }
    function visibles() {
      return quadra ? B : B.filter(Q.quadrada);
    }
    function pinta() {
      var z = P.querySelector('.cançons');
      H.capes.conserva(z, function () {
        posaCançons(z);
      });
      if (quadra) pintaNumeros();
    }
    function posaCançons(z) {
      z.innerHTML = '';
      visibles().forEach(function (c) {
        var b = T.crea(
            '<button type="button" class="cançó"><span><b>' +
              T.net(c.titol) +
              '</b><small>' +
              T.net(c.artista) +
              '</small></span><span class="tira"></span></button>'
          ),
          t = b.lastChild;
        b.dataset.clau = 'quiz-' + c.id;
        if (quadra) {
          t.className = 'estat';
          t.textContent =
            Q.D.inici[c.id] !== undefined ? 'Quadrada aquí' : c.quadrat === 'dit' ? 'Quadrada' : 'Per quadrar';
        } else {
          c.caselles.forEach(function (x) {
            var u = document.createElement('u');
            u.style.flex = x.n;
            if (Q.D.fetes[c.id]) u.className = 'g' + H.graus.numero(x.a, c.k);
            t.appendChild(u);
          });
          t.style.width = Math.min(6.4, 0.36 * c.volta) + 'rem';
          b.setAttribute('aria-label', c.titol + ', ' + c.artista + (Q.D.fetes[c.id] ? '. Ja la tens' : ''));
        }
        if (c === baixant) b.querySelector('small').textContent = 'Baixant la cançó…';
        if (c === mal) {
          b.querySelector('small').textContent = "No s'ha pogut baixar. Torna-ho a provar.";
          b.querySelector('small').setAttribute('role', 'alert');
        }
        b.addEventListener('click', function () {
          ves(c);
        });
        z.appendChild(b);
      });
    }
    function pintaNumeros() {
      var f = P.querySelector('.fila'),
        diu = P.querySelector('.ajuda');
      f.innerHTML = '';
      if (!Object.keys(Q.D.inici).length) return;
      f.appendChild(
        Q.boto('Copia els números', 'gros', function () {
          var s = JSON.stringify({ inici: Q.D.inici });
          (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject())
            .then(function () {
              diu.textContent = "Copiats. Enganxa'ls al xat.";
            })
            .catch(function () {
              diu.textContent = s;
            });
        })
      );
      f.appendChild(T.crea('<a class="boto" href="./">Ves a les cançons</a>'));
    }
    function seguent(c) {
      var L = visibles(),
        i = L.indexOf(c),
        n,
        x;
      for (n = 1; n < L.length; n++) {
        x = L[(i + n) % L.length];
        if (!Q.D.fetes[x.id]) return x;
      }
      return null;
    }
    // Una cançó amb MP3 s'obre quan ja s'ha baixat; mentrestant, la seva targeta diu com va
    function ves(c) {
      if (obert) obert.treu();
      obert = null;
      mal = null;
      if (!c.audio) {
        baixant = null;
        return mostra(c, null);
      }
      baixant = c;
      if (!Q.esBaixada(c)) pinta();
      Q.baixa(c, function (x) {
        var s = baixant === c && P.querySelector('[data-clau="quiz-' + c.id + '"] small');
        if (s) s.textContent = 'Baixant la cançó… ' + Math.round(100 * x) + ' %';
      }).then(
        function (g) {
          if (baixant === c) {
            baixant = null;
            mostra(c, g);
          }
        },
        function () {
          if (baixant === c) {
            baixant = null;
            mal = c;
            pinta();
          }
        }
      );
    }
    function mostra(c, g) {
      obert = Q.obre(c, {
        gravacio: g,
        quadra: quadra,
        seguent: function () {
          return seguent(c);
        },
        ves: ves,
        tanca: function () {
          obert = null;
          pinta();
        }
      });
    }
    // S'ha tornat a carregar la pàgina amb una cançó oberta, o s'hi torna amb la fletxa d'endavant: es torna a obrir
    function oberta() {
      var h = history.state && history.state.quiz;
      return (
        h &&
        visibles().filter(function (c) {
          return c.id === h;
        })[0]
      );
    }
    function torna() {
      if (oberta()) ves(oberta());
      else if (history.state) history.replaceState(null, '');
      addEventListener('popstate', function () {
        if (!obert && oberta()) ves(oberta());
        else baixant = null;
      });
    }
  };
})((window.HARMONIA = window.HARMONIA || {}));
