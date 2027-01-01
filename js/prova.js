// ════════════════════════════════════════════════════════
// js/prova.js — ?prova=1: David prova el web en un aparell de debò, pas a pas
//
// Hi ha coses que cap prova automàtica no pot dir: si YouTube engega el vídeo, si se sent alhora que els acords, com
// grava el micròfon, com es veu al faristol. El que es pot mesurar es mesura sol; la resta es pregunta.
// Tot queda desat en aquest navegador (harmonia_prova), perquè uns quants passos es fan en una altra pantalla i s'hi ha
// de tornar. Al final, un botó ho copia tot, amb els números de ?quadra=1, per enganxar-ho al xat.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var T = H.taller,
    CLAU = 'harmonia_prova',
    SINO = ['Sí', 'No', 'No ho sé'],
    D = { respostes: {}, mesures: {}, notes: '' };
  try {
    D = Object.assign(D, JSON.parse(localStorage.getItem(CLAU)));
  } catch (e) {
    /* comença de nou */
  }
  function desa() {
    try {
      localStorage.setItem(CLAU, JSON.stringify(D));
    } catch (e) {
      /* només dura aquesta visita */
    }
  }

  var PASSOS = [
    {
      id: 'video',
      titol: 'El vídeo i els acords',
      text: 'Toca ▶. Haurien de sonar «Hello» i, a sobre, els acords.',
      fes: video,
      preguntes: [
        ['canço', 'Se sent la cançó?'],
        ['acords', 'Se senten els acords a sobre?'],
        ['junts', 'Els acords canvien quan toca?']
      ]
    },
    {
      id: 'quadra',
      titol: 'Quadra els quatre vídeos',
      text: 'Obre cada cançó, toca el quadre al primer temps de cada compàs i comprova-ho amb el clic. Quan acabis, torna aquí.',
      fes: quadra
    },
    {
      id: 'micro',
      titol: 'El micròfon',
      text: 'Fes sonar música amb un altre aparell i grava 8 segons.',
      fes: micro,
      preguntes: [['net', 'La gravació se sent bé?']]
    },
    {
      id: 'analisi',
      titol: 'Analitza una cançó',
      text: "Grava'n una, sencera si pots. Mentre soni, toca «Atura't aquí» quan surti un dubte, i resol-lo.",
      va: ['?solution=1', 'Analitza una cançó'],
      preguntes: [
        ['surt', 'Han sortit els acords?'],
        ['atura', "«Atura't aquí» fa el que volies?"]
      ]
    },
    {
      id: 'piano',
      titol: 'Al piano',
      text: "Obre la cançó que has analitzat, toca «···» i tria «Al piano». Posa l'aparell al faristol.",
      va: ['?solution=1', 'Ves a les cançons'],
      preguntes: [
        ['lletra', 'Es llegeix bé des del piano?'],
        ['tapa', 'Hi ha res que tapi els acords o els botons?'],
        ['pedal', 'Si tens pedal, passa de part?', ['Sí', 'No', 'No en tinc']]
      ]
    },
    {
      id: 'inici',
      titol: "A la pantalla d'inici",
      text: "Des del menú del navegador, posa Harmonia a la pantalla d'inici i obre-la des d'allà.",
      preguntes: [['obre', "S'obre sense la barra del navegador?"]]
    }
  ];

  // ── El que es pot mesurar
  function video(z) {
    var c = H.banc.filter(function (x) {
        return x.id === 'hello';
      })[0],
      V = H.json.peça(c.temps, c.real),
      t0 = V.temps[c.tros[0]],
      t1 = V.temps[c.tros[1]],
      caixa = T.crea('<div class="video-prova"></div>'),
      b = boto("▶ Engega'l", 'gros', toca),
      diu = T.crea('<p class="ajuda" role="status"></p>'),
      vid,
      so,
      ini = 0,
      mira = 0;
    z.appendChild(caixa);
    z.appendChild(b);
    z.appendChild(diu);
    pinta();
    function pinta() {
      var m = D.mesures.video;
      if (!m) return;
      diu.textContent = m.falla
        ? "El vídeo no s'ha pogut obrir."
        : (m.dit ? 'El navegador ha demanat que toquis el vídeo. ' : 'Ha arrencat sense tocar el vídeo. ') +
          'Ha trigat ' +
          String(m.segons).replace('.', ',') +
          ' s.';
    }
    function mesura(m) {
      D.mesures.video = m;
      desa();
      pinta();
    }
    function toca() {
      if (so && so.sona()) return so.atura();
      if (!vid) {
        vid = H.video.obre(caixa, { id: c.video.id, inici: c.video.inici }, function () {
          clearInterval(mira);
          mesura({ falla: true });
          so.treu();
          so = vid = null;
          b.textContent = '▶ Torna-ho a provar';
        });
        so = H.reproductor.obre({
          gravacio: null,
          video: vid,
          peça: function () {
            return V;
          },
          graella: function () {
            return null;
          },
          rang: function () {
            return [t0, t1];
          },
          delVideo: function () {
            so.volta(t0, t1, 'canço i acords');
            return true;
          }
        });
        so.mira(function () {
          b.textContent = so && so.sona() ? "Atura'l" : "▶ Engega'l";
        });
      }
      ini = performance.now();
      var dit = false;
      clearInterval(mira);
      so.volta(t0, t1, 'canço i acords');
      mira = setInterval(function () {
        if (/Prem el botó/.test(caixa.textContent)) dit = true;
        if (!vid || vid.quan() === null) return;
        clearInterval(mira);
        mesura({ segons: Math.round((performance.now() - ini) / 100) / 10, dit: dit });
      }, 100);
    }
  }
  function quadrats() {
    try {
      return JSON.parse(localStorage.getItem('harmonia_quiz')).inici || {};
    } catch (e) {
      return {};
    }
  }
  function quadra(z) {
    var n = Object.keys(quadrats()).length;
    z.appendChild(T.crea('<a class="boto gros" href="?quadra=1">Quadra els vídeos</a>'));
    z.appendChild(
      T.crea(
        '<p class="ajuda">' +
          (n
            ? "En aquest aparell n'has quadrat " +
              n +
              ' de ' +
              H.banc.filter(function (c) {
                return c.video;
              }).length +
              '.'
            : "Encara no n'has quadrat cap en aquest aparell.") +
          '</p>'
      )
    );
  }
  function micro(z) {
    var b = boto('Grava 8 segons', 'gros', grava),
      diu = T.crea('<p class="ajuda" role="status"></p>'),
      au = document.createElement('audio');
    au.controls = true;
    au.hidden = true;
    z.appendChild(b);
    z.appendChild(diu);
    z.appendChild(au);
    pinta();
    function pinta() {
      var m = D.mesures.micro;
      if (m)
        diu.textContent = m.error
          ? "No s'ha pogut gravar (" + m.error + ').'
          : 'Gravats ' +
            String(m.segons).replace('.', ',') +
            ' s. ' +
            (m.pic < 0.02 ? 'El so arriba molt fluix.' : m.pic > 0.98 ? 'El so arriba massa fort.' : 'El volum és bo.');
    }
    function mesura(m) {
      D.mesures.micro = m;
      desa();
      pinta();
      b.disabled = false;
    }
    function grava() {
      b.disabled = true;
      au.hidden = true;
      diu.textContent = 'Obrint el micròfon…';
      H.so
        .micro(function () {
          /* el volum ja es mesura al final */
        })
        .then(
          function (m) {
            m.comença();
            var r = setInterval(function () {
              var s = m.segons();
              diu.textContent = 'Gravant… ' + Math.min(8, Math.floor(s)) + ' s';
              if (s < 8) return;
              clearInterval(r);
              m.atura().then(
                function (g) {
                  var pic = 0,
                    q = 0,
                    i;
                  for (i = 0; i < g.mostres.length; i++) {
                    pic = Math.max(pic, Math.abs(g.mostres[i]));
                    q += g.mostres[i] * g.mostres[i];
                  }
                  mesura({
                    segons: Math.round((10 * g.mostres.length) / g.freq) / 10,
                    freq: g.freq,
                    pic: Math.round(1000 * pic) / 1000,
                    rms: Math.round(10000 * Math.sqrt(q / g.mostres.length)) / 10000,
                    ajustos: g.ajustos && Object.assign({}, g.ajustos, { espectre: undefined })
                  });
                  au.src = URL.createObjectURL(H.so.wav(g.mostres, g.freq));
                  au.hidden = false;
                },
                function (e) {
                  mesura({ error: String((e && e.message) || e) });
                }
              );
            }, 200);
          },
          function (e) {
            mesura({ error: String((e && (e.name || e.message)) || e) });
          }
        );
    }
  }
  function aparell() {
    return {
      navegador: navigator.userAgent,
      pantalla: [screen.width, screen.height, devicePixelRatio],
      finestra: [innerWidth, innerHeight],
      instalada: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
      base: !!window.indexedDB,
      sessio: !!navigator.audioSession,
      despert: !!navigator.wakeLock,
      sencera: !!document.documentElement.requestFullscreen
    };
  }

  // ── La pàgina
  function boto(text, classe, fes) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (classe) b.className = classe;
    b.addEventListener('click', fes);
    return b;
  }
  function fet(s) {
    var R = D.respostes[s.id] || {};
    return s.id === 'quadra'
      ? Object.keys(quadrats()).length > 0
      : s.preguntes.every(function (q) {
          return R[q[0]];
        });
  }
  H.prova = function (P) {
    H.app.rotul.textContent = 'Prova';
    P.innerHTML =
      '<h1>Prova Harmonia en aquest aparell</h1><p>Són sis passos. Pots sortir i tornar quan vulguis: les respostes es desen soles. Quan acabis, copia el resultat i enganxa\'l al xat. Fes-ho al mòbil i també a l\'iPad.</p><div class="passos"></div><section class="pas"><h2>Alguna cosa més?</h2><textarea rows="3" aria-label="Alguna cosa més"></textarea></section><div class="fila"></div><p class="missatge" role="status"></p>';
    var z = P.querySelector('.passos'),
      a = P.querySelector('textarea'),
      mis = P.querySelector('.missatge');
    PASSOS.forEach(function (s, i) {
      var e = T.crea(
          '<section class="pas"><h2><span>' +
            (i + 1) +
            '</span> ' +
            s.titol +
            '</h2><p>' +
            T.net(s.text) +
            '</p><div class="fes"></div></section>'
        ),
        f = e.querySelector('.fes');
      z.appendChild(e);
      if (s.fes) s.fes(f);
      if (s.va) f.appendChild(T.crea('<a class="boto gros" href="' + s.va[0] + '">' + s.va[1] + '</a>'));
      function marca() {
        e.classList.toggle('fet', fet(s));
      }
      (s.preguntes || []).forEach(function (q) {
        var R = (D.respostes[s.id] = D.respostes[s.id] || {});
        e.appendChild(T.crea('<p class="pregunta">' + T.net(q[1]) + '</p>'));
        e.appendChild(
          H.ajustos.commutador(
            q[1],
            (q[2] || SINO).map(function (x) {
              return [x, x];
            }),
            R[q[0]],
            function (v) {
              R[q[0]] = v;
              desa();
              marca();
            }
          )
        );
      });
      marca();
    });
    a.value = D.notes;
    a.addEventListener('input', function () {
      D.notes = a.value;
      desa();
    });
    P.querySelector('.fila').appendChild(
      boto('Copia el resultat', 'gros', function () {
        var t = JSON.stringify({
          prova: 1,
          quan: new Date().toISOString(),
          aparell: aparell(),
          respostes: D.respostes,
          mesures: D.mesures,
          quadrats: quadrats(),
          notes: D.notes
        });
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
          .then(function () {
            mis.textContent = "Copiat. Enganxa'l al xat.";
          })
          .catch(function () {
            mis.innerHTML = 'Selecciona aquest text i copia\'l:<textarea rows="4" readonly></textarea>';
            var x = mis.querySelector('textarea');
            x.value = t;
            x.select();
          });
      })
    );
    P.querySelector('.fila').appendChild(
      boto('Comença de nou', '', function () {
        D = { respostes: {}, mesures: {}, notes: '' };
        desa();
        H.prova(P);
      })
    );
  };
})(window.HARMONIA);
