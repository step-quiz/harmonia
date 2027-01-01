// ════════════════════════════════════════════════════════
// js/solucio.js — ?solution=1: el web proposa l'harmonia d'una gravació i l'usuari la corregeix
//
// Tot queda en aquest navegador (js/magatzem.js): les cançons, totes; el so, el de les 10 últimes gravades o tretes
// d'un fitxer. Cap cançó no s'esborra sola.
// Per no perdre-les, o per passar-les a un altre aparell, se'n fa una còpia: un fitxer { format, versio, quan, cançons:
// [la fitxa, tocada, resultat] }, sense so.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos,
    T = H.taller,
    M = H.magatzem,
    E = H.editor,
    GRAVACIONS = 10,
    FORMAT = 'harmonia-copia',
    L = M.llista('solution');

  function nom(c) {
    var d = new Date(c.quan);
    return (
      c.titol ||
      'Cançó del ' +
        d.getDate() +
        '/' +
        (d.getMonth() + 1) +
        ', ' +
        d.getHours() +
        ':' +
        ('0' + d.getMinutes()).slice(-2)
    );
  }
  // Les últimes que s'han tocat, per a la portada
  function ultimes(n) {
    return L.carrega().then(function () {
      return L.totes()
        .slice(0, n)
        .map(function (c) {
          return { id: c.id, nom: nom(c), centre: A.centre(E.centrePrincipal(c.peça)) };
        });
    });
  }

  // ── Les còpies ───────────────────────────────────────────
  function bona(x) {
    var p = x && x.peça,
      n = p && Array.isArray(p.acord) ? p.acord.length : 0;
    return (
      n > 0 &&
      typeof x.id === 'string' &&
      /^[\w-]{1,40}$/.test(x.id) &&
      (p.compas === 3 || p.compas === 4) &&
      Array.isArray(p.temps) &&
      p.temps.length === n + 1 &&
      [p.centre, p.matis, p.baix].every(function (y) {
        return Array.isArray(y) && y.length === n;
      }) &&
      (!x.video || /^[\w-]{11}$/.test(x.video.id))
    );
  }
  function fesCopia() {
    var C = L.totes();
    return Promise.all(
      C.map(function (c) {
        return M.llegeixResultat(c.id).catch(function () {
          return null;
        });
      })
    ).then(function (R) {
      M.baixa(
        'harmonia-copia-' + new Date().toISOString().slice(0, 10) + '.json',
        JSON.stringify({
          format: FORMAT,
          versio: 1,
          quan: new Date().toISOString(),
          'cançons': C.map(function (c, i) {
            return Object.assign({}, c, { so: false, tocada: L.tocada(c.id), resultat: R[i] || undefined });
          })
        })
      );
    });
  }
  // Torna quantes n'ha posat i quantes ja hi eren igual o més noves
  function recupera(fitxer) {
    return fitxer.text().then(function (t) {
      var o = JSON.parse(t),
        C = o.format === FORMAT && Array.isArray(o['cançons']) ? o['cançons'].filter(bona) : [],
        ja = 0;
      if (!C.length) throw new Error('buida');
      return C.reduce(function (cua, x) {
        var r = x.resultat,
          quan = +x.tocada || 1;
        if (L.tocada(x.id) >= quan) {
          ja++;
          return cua;
        }
        delete x.resultat;
        delete x.tocada;
        x.so = false;
        return cua
          .then(function () {
            return L.desa(x, quan);
          })
          .then(function () {
            return (
              r &&
              M.desaResultat(x.id, r).catch(function () {
                /* només es podrà veure i corregir */
              })
            );
          });
      }, Promise.resolve()).then(function () {
        return { noves: C.length - ja, ja: ja };
      });
    });
  }

  // ── La pantalla ──────────────────────────────────────────
  function ios() {
    return /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  }
  function instalada() {
    return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  }
  function safari() {
    return ios() || (/Safari\//.test(navigator.userAgent) && !/Chrome\/|Chromium|Android/.test(navigator.userAgent));
  }

  // id: la cançó que s'ha d'obrir de seguida, si n'hi ha
  function obre(P, id) {
    P.innerHTML =
      '<h1>Quina harmonia té aquesta cançó?</h1><p>Grava-la sencera i en veuràs els acords a mesura que sona. Si només en vols un tros, amb 45 segons n\'hi ha prou.</p><div id="font"></div><div id="resultat"></div><div id="llista"></div>';
    var res = document.getElementById('resultat'),
      lli = document.getElementById('llista'),
      ed = null,
      actual = null,
      viva = null,
      torn = 0,
      dit = false,
      diu = '';
    // viva: l'última cançó analitzada i la seva gravació, que es conserva mentre la pàgina és oberta
    T.font(document.getElementById('font'), { max: 480, bo: 45, te: analitza });
    function analitza(g) {
      if (ed) ed.treu();
      ed = null;
      torn++;
      T.analitza(g, {}, T.progres(res))
        .then(function (r) {
          var c = {
            id: Date.now().toString(36),
            titol: g.nom || '',
            quan: new Date().toISOString(),
            video: g.video || null,
            resultat: r
          };
          viva = { c: c, g: g };
          mostra(c, g);
          desa(c);
          guarda(c, g);
        })
        .catch(function (e) {
          T.noHaAnatBe(res, e, function () {
            analitza(g);
          });
        });
    }
    function noDesat() {
      if (dit) return;
      dit = true;
      H.capes.avisa(
        "No s'ha pogut desar la cançó: el navegador no ho permet, o no li queda espai. Abans de tancar la pàgina, torna a la llista i fes-ne una còpia."
      );
    }
    // El resultat del motor va a part: ocupa molt, i només canvia si es refà l'anàlisi
    function desa(c) {
      L.desa({
        id: c.id,
        titol: c.titol,
        quan: c.quan,
        peça: c.peça,
        revisio: c.revisio,
        op: c.op,
        primer: c.primer,
        video: c.video,
        so: c.so
      }).catch(noDesat);
      pintaLlista();
      if (c.resultat && c.desat !== c.resultat) {
        c.desat = c.resultat;
        M.desaResultat(c.id, c.resultat).catch(function () {
          /* només es podrà veure i corregir */
        });
      }
    }
    // La gravació, tret de les que surten de YouTube: aquelles se senten des del vídeo (js/video.js). Se'n conserven
    // les 10 últimes
    function guarda(c, g) {
      if (c.video) return;
      M.desaAudio(c.id, g)
        .then(function () {
          c.so = true;
          desa(c);
          L.totes()
            .filter(function (x) {
              return x.so;
            })
            .sort(function (a, b) {
              return a.quan < b.quan ? 1 : -1;
            })
            .slice(GRAVACIONS)
            .forEach(function (x) {
              var y = L.copia(x.id);
              y.so = false;
              L.desa(y, L.tocada(x.id)).catch(noDesat);
              M.esborraAudio(x.id).catch(function () {
                /* ja no hi era */
              });
            });
        })
        .catch(function () {
          /* sense espai, o en una finestra privada: es podrà sentir fins que es tanqui la pàgina */
        });
    }
    function oblida(id) {
      [M.esborraAudio, M.esborraResultat].forEach(function (f) {
        f(id).catch(function () {
          /* no hi era */
        });
      });
    }
    // Tornar a obrir una cançó de la llista
    function reobre(id) {
      if (viva && viva.c.id === id) return mostra(viva.c, viva.g);
      var t = ++torn,
        c = L.copia(id);
      Promise.all([c.so ? M.llegeixAudio(id) : null, M.llegeixResultat(id)])
        .catch(function () {
          return [];
        })
        .then(function (x) {
          if (t !== torn) return;
          if (x[1]) c.resultat = c.desat = x[1];
          mostra(c, (x[1] && x[0]) || null);
        });
    }
    function mostra(c, g) {
      if (ed) ed.treu();
      actual = c;
      res.innerHTML = '';
      ed = E.obre(res, c, {
        gravacio: g,
        video: c.video,
        desa: desa,
        titol: function () {
          return c.titol;
        },
        buit: nom(Object.assign({}, c, { titol: '' })),
        escriuTitol: function (t) {
          c.titol = t;
          desa(c);
        },
        tanca: function () {
          ed = null;
        }
      });
      if (g && c.video && !c.titol)
        H.youtube.dades(c.video.id).then(function (d) {
          if (!d || c.titol) return;
          c.titol = d.titol + (d.artista ? ', ' + d.artista : '');
          if (actual === c && ed) ed.titol();
          desa(c);
        });
    }

    function pintaLlista() {
      var C = L.totes(),
        safa = safari() && !instalada();
      lli.innerHTML =
        (C.length ? '<h2>Les teves cançons</h2><ul class="llista"></ul>' : '') +
        '<div class="fila copies">' +
        (C.length ? '<button type="button" data-q="copia">Fes-ne una còpia</button>' : '') +
        '<label class="boto">Recupera una còpia<input type="file" accept="application/json,.json"></label>' +
        (H.app.installa
          ? '<button type="button" data-q="installa">Posa Harmonia a la pantalla d\'inici</button>'
          : '') +
        '</div><p class="missatge" role="status"></p>' +
        (C.length
          ? '<p class="ajuda">Les cançons es desen només en aquest navegador. De les ' +
            GRAVACIONS +
            " últimes que has gravat o que has tret d'un fitxer, també se'n desa el so. Les de YouTube se senten des del vídeo.</p>"
          : '') +
        (safa
          ? '<p class="ajuda">Safari les esborra si passes set dies fent-lo servir sense obrir Harmonia. Per no perdre-les, fes-ne una còpia, o afegeix Harmonia a la pantalla d\'inici des del menú de compartir. Allà, la llista comença buida: porta-hi les cançons amb la còpia.</p>'
          : '');
      C.forEach(function (c) {
        lli.querySelector('ul').appendChild(
          T.fila(
            nom(c),
            A.centre(E.centrePrincipal(c.peça)),
            function () {
              reobre(c.id);
            },
            function () {
              if (ed && actual.id === c.id) {
                ed.treu();
                ed = null;
              }
              if (viva && viva.c.id === c.id) viva = null;
              oblida(c.id);
              L.treu(c.id).catch(noDesat);
              pintaLlista();
            },
            'canço-' + c.id
          )
        );
      });
      var mis = lli.querySelector('.missatge'),
        b = lli.querySelector('[data-q=copia]'),
        i = lli.querySelector('[data-q=installa]');
      mis.textContent = diu;
      diu = '';
      if (b)
        b.addEventListener('click', function () {
          fesCopia().then(function () {
            mis.textContent = 'Còpia feta. Desa el fitxer on el puguis trobar. El so no hi va.';
          });
        });
      if (i)
        i.addEventListener('click', function () {
          var e = H.app.installa;
          H.app.installa = null;
          i.remove();
          e.prompt();
        });
      lli.querySelector('input').addEventListener('change', function () {
        var f = this.files[0];
        this.value = '';
        if (!f) return;
        recupera(f).then(
          function (n) {
            diu =
              (n.noves
                ? n.noves === 1
                  ? "S'ha recuperat una cançó."
                  : "S'han recuperat " + n.noves + ' cançons.'
                : '') +
              (n.ja
                ? (n.noves ? ' ' : '') +
                  (n.ja === 1 ? "N'hi ha una que ja hi era." : "N'hi ha " + n.ja + ' que ja hi eren.')
                : '');
            pintaLlista();
          },
          function () {
            mis.textContent = "Aquest fitxer no és una còpia d'Harmonia, o no s'ha pogut desar.";
          }
        );
      });
    }

    L.carrega().then(function () {
      pintaLlista();
      document.addEventListener('ajustos', pintaLlista);
      document.addEventListener('installa', pintaLlista);
      // La cançó que es demana a l'adreça, des de la portada, o la que era oberta quan s'ha tornat a carregar la pàgina
      if (id) history.replaceState(L.copia(id) ? { harmonia: id } : null, '', location.pathname + '?solution=1');
      var h = history.state && history.state.harmonia;
      if (h && L.copia(h)) reobre(h);
      else if (h) history.replaceState(null, '');
    });
  }

  H.solucio = { obre: obre, ultimes: ultimes };
})(window.HARMONIA);
