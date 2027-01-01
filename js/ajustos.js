// ════════════════════════════════════════════════════════
// js/ajustos.js — Com ho vol veure cadascú: els ajustos, en un sol full, i els noms que en surten
//
//   gran    què va en lletra grossa: 'graus' (I, vi) o 'acords' (Do, La m). L'altre nom queda petit, a sota
//   noms    com es diuen les notes: 'do' (Do, La m) o 'c' (C, Am)
// Els colors són a js/colors.js. Tota la resta es va decidir una vegada per a tothom (TODO.md, «Closed decisions»).
//
// Aquí només canvia el que es veu: el motor i el JSON fan servir sempre els noms de js/motor/graus.js.
// Quan un ajust canvia, «document» rep l'esdeveniment «ajustos», i qui tingui noms a la pantalla els torna a pintar.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus,
    CLAU = 'harmonia_ajustos',
    POT = { gran: ['graus', 'acords'], noms: ['do', 'c'] },
    estat = llegeix();

  function llegeix() {
    var e = {},
      R = {},
      k;
    try {
      e = JSON.parse(localStorage.getItem(CLAU)) || {};
    } catch (x) {
      /* sense emmagatzematge */
    }
    for (k in POT) R[k] = POT[k].indexOf(e[k]) >= 0 ? e[k] : POT[k][0];
    return R;
  }
  function val(k) {
    return estat[k];
  }
  function posa(k, v) {
    if (estat[k] === v) return;
    estat[k] = v;
    try {
      localStorage.setItem(CLAU, JSON.stringify(estat));
    } catch (x) {
      /* només dura aquesta visita */
    }
    document.dispatchEvent(new CustomEvent('ajustos'));
  }

  // ── Noms ─────────────────────────────────────────────────
  var C = { Do: 'C', Re: 'D', Mi: 'E', Fa: 'F', Sol: 'G', La: 'A', Si: 'B' };
  function net(x) {
    return String(x).replace(/[&<>"]/g, function (c) {
      return '&#' + c.charCodeAt(0) + ';';
    });
  }
  function notes(s) {
    return estat.noms === 'c'
      ? s.replace(/Do|Re|Mi|Fa|Sol|La|Si/g, function (n) {
          return C[n];
        })
      : s;
  }
  // «La m7» o «Am7», «Do sus4» o «Csus4», «Re7/Fa♯» o «D7/F♯»
  function acord(a, k, matis, baix) {
    var s = notes(G.nomAcord(a, k, matis, baix));
    return estat.noms === 'c' ? s.replace(/^([A-G][♯♭]*) /, '$1') : s;
  }
  function centre(k) {
    return notes(G.nomCentre(k));
  }
  // El nom que va en gran, en text pla: per a les frases i les llistes
  function curt(a, k, seguent) {
    return estat.gran === 'acords' ? acord(a, k) : G.nomGrau(a, k, seguent);
  }

  function grauHtml(a, k, seguent, matis) {
    var g = G.nomGrau(a, k, seguent),
      i = g.indexOf('/'),
      m = matis ? '<sup>' + net(matis) + '</sup>' : '';
    return i < 0 ? g + m : g.slice(0, i) + m + g.slice(i);
  }
  // La sèptima, petita i a dalt; el baix, darrere. L'espai de «La m» és estret, perquè hi càpiga en mig compàs; si
  // només dura un temps, el nom es parteix per aquí
  function acordHtml(a, k, matis, baix) {
    var b = baix ? '<wbr>/' + net(acord(a, k, matis, baix).split('/')[1]) : '';
    return net(acord(a, k)).replace(' ', '\u2009') + (matis ? '<sup>' + net(matis) + '</sup>' : '') + b;
  }
  // Els dos noms d'un acord, en HTML: { gran, petit }
  function noms(a, k, seguent, matis, baix) {
    if (a < 0) return { gran: '—', petit: '' };
    return estat.gran === 'acords'
      ? { gran: acordHtml(a, k, matis, baix), petit: grauHtml(a, k, seguent, matis) }
      : { gran: grauHtml(a, k, seguent, matis), petit: net(acord(a, k, matis, baix)) };
  }

  // ── Fulls i botons ───────────────────────────────────────
  // Uns quants botons junts, i un de triat. L: [[valor, text]…]
  function commutador(etiqueta, L, ara, tria) {
    var d = document.createElement('div');
    d.className = 'commutador';
    d.setAttribute('role', 'group');
    d.setAttribute('aria-label', etiqueta);
    L.forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = x[1];
      b.setAttribute('aria-pressed', x[0] === ara);
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(d.children, function (y) {
          y.setAttribute('aria-pressed', y === b);
        });
        tria(x[0]);
      });
      d.appendChild(b);
    });
    return d;
  }
  // k: el centre de la cançó, per anomenar els graus de la paleta pròpia
  function full(k) {
    var d = H.taller.obreFull(
        '<div class="full" role="dialog" aria-label="Com ho vols veure"><div class="cap"><strong>Com ho vols veure</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div><div class="ajustos-vista"></div></div>'
      ),
      z = d.querySelector('.ajustos-vista');
    function fila(text, el) {
      var s = document.createElement('span');
      s.textContent = text;
      z.appendChild(s);
      z.appendChild(el);
    }
    fila(
      'En gran',
      commutador(
        'En gran',
        [
          ['graus', 'Graus'],
          ['acords', 'Acords']
        ],
        estat.gran,
        function (v) {
          posa('gran', v);
        }
      )
    );
    fila(
      'Noms',
      commutador(
        'Noms',
        [
          ['do', 'Do, La m'],
          ['c', 'C, Am']
        ],
        estat.noms,
        function (v) {
          posa('noms', v);
        }
      )
    );
    var c = document.createElement('div');
    fila('Colors', c);
    H.colors.tria(c, k);
    d.querySelector('[data-q=tanca]').addEventListener('click', function () {
      d.tanca();
    });
    d.vela();
    return d;
  }

  H.ajustos = {
    val: val,
    posa: posa,
    acord: acord,
    centre: centre,
    curt: curt,
    notes: notes,
    noms: noms,
    commutador: commutador,
    full: full
  };
})((window.HARMONIA = window.HARMONIA || {}));
