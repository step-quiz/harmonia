// ════════════════════════════════════════════════════════
// js/escena.js — La pantalla d'una cançó: els acords van sortint a mesura que sonen
//
// Com la lletra d'una cançó a la pantalla: quatre compassos per línia, la que sona al mig, la que ve i la d'abans més
// clares, i la resta amagada fins que li toca. A sota, una sola cosa cada vegada: una píndola que avisa d'una pregunta
// o la targeta que la fa. A baix, on som i tres botons. Tota la resta és darrere de «···» i de «Tota la cançó».
// Aquí només es pinta i se segueix la cançó. Què es pregunta i què passa quan es respon és a js/editor.js.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var T = H.taller,
    oberta = null,
    quiet = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var DIBUIX = {
    torna: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
    mes: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2"/>',
    tota: '<rect x="3.5" y="4" width="7" height="7" rx="2"/><rect x="13.5" y="4" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    so: '<path d="M4 9.6v4.8h3.1l4.9 4V5.6l-4.9 4z" fill="currentColor"/><path d="M15.4 9.2a4 4 0 010 5.6M18 6.8a7.4 7.4 0 010 10.4"/>',
    mut: '<path d="M4 9.6v4.8h3.1l4.9 4V5.6l-4.9 4z" fill="currentColor"/><path d="M15.8 9.6l4.8 4.8M20.6 9.6l-4.8 4.8"/>',
    repeteix:
      '<path d="M17 2.5l3.5 3.5L17 9.5M3.5 11V9a3 3 0 013-3h14M7 21.5L3.5 18 7 14.5M20.5 13v2a3 3 0 01-3 3h-14"/>',
    toca: '<path d="M7 4.6v14.8c0 1 1.1 1.6 2 1.1l12-7.4c.8-.5.8-1.7 0-2.2L9 3.5c-.9-.5-2 .1-2 1.1z" fill="currentColor" stroke="none"/>',
    para: '<path d="M7.8 5v14M16.2 5v14" stroke-width="4.6"/>'
  };
  function icona(que) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + DIBUIX[que] + '</svg>';
  }

  // Una icona amb el seu nom a sota. Els que s'engeguen i s'apaguen porten aria-pressed; l'altaveu, a més, surt ratllat
  // quan calla
  function ambNom(que, nom, atributs) {
    return (
      '<button type="button" class="ico nom" ' + atributs + '>' + icona(que) + '<small>' + nom + '</small></button>'
    );
  }
  function encen(b, si) {
    b.setAttribute('aria-pressed', si);
    if (b.dataset.so === 'acords') b.querySelector('svg').innerHTML = DIBUIX[si ? 'so' : 'mut'];
  }

  // Els botons del reproductor, on calguin: ▶, i els que es digui de «acords» i «repeteix». Torna { el, treu() }
  function botons(so, quins) {
    var d = document.createElement('div');
    d.className = 'botons-so';
    d.innerHTML =
      '<button type="button" class="toca"></button>' +
      quins
        .map(function (q) {
          return q === 'acords'
            ? ambNom('so', 'Acords', 'data-so="acords"')
            : ambNom('repeteix', 'Repeteix', 'data-so="repeteix" aria-label="Repeteix la part que sona"');
        })
        .join('');
    var b = d.firstChild;
    function pinta() {
      b.innerHTML = icona(so.sona() ? 'para' : 'toca');
      b.setAttribute('aria-label', so.sona() ? 'Atura' : 'Escolta la cançó');
      d.querySelectorAll('[data-so]').forEach(function (x) {
        encen(x, x.dataset.so === 'acords' ? so.encesa('acords') : so.repetint());
      });
      if (fora) encen(fora, so.encesa('acords'));
    }
    var fora = null; // el botó dels acords, si la pantalla se l'ha endut a un altre lloc
    d.querySelectorAll('[data-so]').forEach(function (x) {
      x.addEventListener('click', function () {
        if (x.dataset.so === 'acords') so.commuta('acords');
        else so.repeteix(!so.repetint());
      });
    });
    so.mira(pinta);
    pinta();
    return {
      el: d,
      toca: b,
      acords: function () {
        return (fora = d.querySelector('[data-so=acords]'));
      },
      treu: function () {
        so.oblida(pinta);
        d.remove();
      }
    };
  }

  // op: { so, clau (js/capes.js), torna(), titol() (en tocar-lo), mes(), tota(), engega() (el botó ▶),
  //   compas(compas, quin) (s'ha tocat un acord), arriba(compas) (la cançó hi és) }
  // Torna { sota (l'element de les preguntes), pinta(peça, info), refes(peça), titol(text), posa(segon o null),
  //   sotaCanvia(), mira(b0 o null), ofereix(b0 o null), lliure(), fesLloc(px), treu() }
  function obre(op) {
    if (oberta) oberta.treu();
    var so = op.so;
    var d = T.crea(
      '<div class="canço" role="dialog" aria-modal="true" aria-label="Cançó"><header class="cap-canço"><button type="button" class="ico" data-q="torna" aria-label="Torna a les cançons">' +
        icona('torna') +
        '</button><button type="button" class="titol-canço"></button><button type="button" class="ico" data-q="mes" aria-label="Més opcions">' +
        icona('mes') +
        '</button></header>' +
        '<div class="escenari parada" tabindex="-1"><div class="dins"></div></div><div class="sota"></div>' +
        '<footer class="peu-canço"><div class="on" role="slider" tabindex="0" aria-label="On som de la cançó" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div><div class="botons">' +
        ambNom('tota', 'Tota', 'data-q="tota" aria-label="Tota la cançó"') +
        '</div></footer></div>'
    );
    function $(s) {
      return d.querySelector(s);
    }
    var esc = $('.escenari'),
      dins = $('.dins'),
      on = $('.on'),
      bot = botons(so, ['acords']),
      punts = T.crea('<span class="punts" aria-hidden="true"></span>'),
      p = null,
      LIN = [],
      caixes = [],
      trams = [],
      linia = -1,
      ara = -1,
      pols = -1,
      ample = 0,
      segueix = true,
      mirat = null,
      arrossega = false,
      fi = 1;
    $('.botons').appendChild(bot.toca);
    $('.botons').appendChild(bot.acords());
    $('[data-q=torna]').addEventListener('click', op.torna);
    $('[data-q=mes]').addEventListener('click', op.mes);
    $('[data-q=tota]').addEventListener('click', op.tota);
    $('.titol-canço').addEventListener('click', op.titol);
    bot.toca.addEventListener('click', op.engega);

    // ── Les línies
    function graella(l) {
      l.clau = clau(l);
      l.gr = H.graella.pinta(l.fila, p, { des: l.b0, fins: l.b1, toca: op.compas, sol: true });
    }
    // Tot el que es veu en una línia: si no ha canviat, no cal tornar-la a pintar
    function clau(l) {
      var A = H.ajustos,
        k = [A.val('gran'), A.val('noms'), H.graella.seguent(p, l.b1 - 1)],
        b;
      for (b = l.b0; b < l.b1; b++)
        k.push(
          p.acord[b],
          p.centre[b],
          p.centre[b - 1],
          p.matis[b],
          p.baix[b],
          p.pendents ? +p.pendents.has(b) : p.seguretat ? p.seguretat[b].toFixed(2) : 1
        );
      return k.join();
    }
    // info: { centre, text (a sota del centre, a l'obertura), trams: [{ b0, b1, nom }] }
    function pinta(peça, info) {
      p = peça;
      LIN = [];
      linia = ara = pols = -1;
      dins.innerHTML = '<div class="obertura"><h2></h2><p></p></div>';
      dins.querySelector('h2').textContent = info.centre;
      dins.querySelector('p').textContent = info.text;
      fi = p.temps[p.temps.length - 1];
      var C = H.graella.compassos(p);
      on.innerHTML = '';
      trams = [];
      info.trams.forEach(function (t) {
        var L = C.filter(function (c) {
            return c.b0 >= t.b0 && c.b0 < t.b1;
          }),
          i = 0,
          n,
          s;
        if (!L.length) return;
        while (i < L.length) {
          n = L[i].num === 0 ? 1 : 4;
          var x = L.slice(i, i + n);
          s = T.crea(
            '<section class="linia">' + (i === 0 && t.nom ? '<p class="nom-tram"></p>' : '') + '<div></div></section>'
          );
          if (i === 0 && t.nom) s.firstChild.textContent = t.nom;
          dins.appendChild(s);
          LIN.push({ el: s, fila: s.lastChild, b0: x[0].b0, b1: x[x.length - 1].b1 });
          i += n;
        }
        var u = T.crea('<span><u></u></span>'),
          t0 = p.temps[L[0].b0],
          t1 = p.temps[L[L.length - 1].b1];
        u.style.flex = t1 - t0 + ' 1 0';
        on.appendChild(u);
        trams.push({ el: u.firstChild, t0: t0, t1: t1 });
      });
      LIN.forEach(graella);
      H.graella.encabeix(dins);
      compta();
      if (LIN[0]) {
        LIN[0].el.classList.add('ara');
        if (LIN[1]) LIN[1].el.classList.add('ve');
      }
    }
    function compta() {
      caixes = [];
      LIN.forEach(function (l, i) {
        l.gr.caixes.forEach(function (c) {
          caixes.push(c);
          c.l = i;
        });
      });
    }
    // Els acords han canviat, però no els compassos
    function refes(peça, info) {
      p = peça;
      LIN.filter(function (l) {
        return l.clau !== clau(l);
      })
        .map(function (l) {
          graella(l);
          return l.fila;
        })
        .forEach(H.graella.encabeix);
      compta();
      dins.querySelector('h2').textContent = info.centre;
      dins.querySelector('p').textContent = info.text;
      var a = ara;
      ara = pols = -1;
      if (a >= 0 && caixes[a]) marca(a);
      if (mirat !== null) mira(mirat);
    }

    // ── Seguir la cançó
    function centra(suau) {
      if (esc.clientWidth !== ample) {
        if (ample) H.graella.encabeix(dins);
        ample = esc.clientWidth;
      } // s'ha girat el mòbil, o la targeta ha pres lloc als acords
      var l = LIN[Math.max(0, linia)];
      if (!l || !segueix) return;
      var f = l.fila,
        y =
          f.getBoundingClientRect().top -
          esc.getBoundingClientRect().top +
          esc.scrollTop -
          (esc.clientHeight - f.offsetHeight) * 0.46;
      esc.scrollTo({ top: y, behavior: suau && !(quiet && quiet.matches) ? 'smooth' : 'auto' });
    }
    function posaLinia(i, suau) {
      if (i === linia) return;
      linia = i;
      LIN.forEach(function (l, j) {
        l.el.classList.toggle('ara', j === i);
        l.el.classList.toggle('ve', j === i + 1);
        l.el.classList.toggle('feta', j === i - 1);
      });
      centra(suau !== false);
    }
    function marca(k) {
      if (ara >= 0 && caixes[ara]) caixes[ara].el.classList.remove('sona');
      ara = k;
      pols = -1;
      if (k < 0) {
        punts.remove();
        return;
      }
      var c = caixes[k];
      c.el.classList.add('sona');
      punts.innerHTML = new Array(c.c.b1 - c.c.b0 + 1).join('<u></u>');
      c.el.appendChild(punts);
      if (mirat === null) posaLinia(c.l);
    }
    function quin(t) {
      for (var i = Math.max(0, ara), n = 0; n < caixes.length; n++, i = (i + 1) % caixes.length)
        if (t >= caixes[i].t0 && t < caixes[i].t1) return i;
      return -1;
    }
    function posa(t) {
      if (!p) return;
      if (t === null) return marca(-1);
      var k = quin(t),
        i,
        b;
      esc.classList.remove('parada');
      if (k !== ara) {
        marca(k);
        if (k >= 0 && op.arriba) op.arriba(caixes[k].c);
      }
      if (k >= 0) {
        b = caixes[k].c.b0;
        for (i = 0; b + i + 1 < caixes[k].c.b1 && p.temps[b + i + 1] <= t; i++);
        if (i !== pols) {
          pols = i;
          Array.prototype.forEach.call(punts.children, function (u, j) {
            u.classList.toggle('ja', j <= i);
          });
        }
      }
      if (!arrossega) pintaOn(t);
    }
    // L'usuari mou la llista amb el dit: es veu tota, i no se li pren fins que torna
    function lliure(si) {
      if (segueix === !si) return;
      segueix = !si;
      esc.classList.toggle('lliure', si);
      op.sotaCanvia();
      if (!si) centra(true);
    }
    ['touchmove', 'wheel'].forEach(function (e) {
      esc.addEventListener(
        e,
        function () {
          if (mirat === null) lliure(true);
        },
        { passive: true }
      );
    });
    // El compàs que es pregunta, encara que en soni un altre
    function mira(b) {
      mirat = b;
      esc.classList.toggle('amb-carta', b !== null);
      caixes.forEach(function (c) {
        c.el.classList.toggle('mira', b !== null && b >= c.c.b0 && b < c.c.b1);
      });
      if (b === null) return;
      esc.classList.remove('parada');
      if (!segueix) {
        segueix = true;
        esc.classList.remove('lliure');
      }
      var x = caixes.filter(function (c) {
        return b >= c.c.b0 && b < c.c.b1;
      })[0];
      if (x) {
        linia = -1;
        posaLinia(x.l);
      }
    }

    // ── On som
    function pintaOn(t) {
      trams.forEach(function (x) {
        x.el.style.width = 100 * Math.max(0, Math.min(1, (t - x.t0) / (x.t1 - x.t0))) + '%';
      });
      on.setAttribute('aria-valuenow', Math.round((100 * Math.max(0, t)) / fi));
      on.setAttribute('aria-valuetext', H.youtube.rellotge(t));
    }
    function onEs(e) {
      var r = on.getBoundingClientRect(),
        x = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width));
      return trams[0].t0 + x * (trams[trams.length - 1].t1 - trams[0].t0);
    }
    on.addEventListener('pointerdown', function (e) {
      if (!trams.length) return;
      arrossega = true;
      try {
        on.setPointerCapture(e.pointerId);
      } catch (x) {
        /* sense captura */
      }
      pintaOn(onEs(e));
    });
    on.addEventListener('pointermove', function (e) {
      if (arrossega) pintaOn(onEs(e));
    });
    ['pointerup', 'pointercancel'].forEach(function (n) {
      on.addEventListener(n, function (e) {
        if (!arrossega) return;
        arrossega = false;
        if (n === 'pointerup') op.salta(onEs(e));
      });
    });
    on.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k || !caixes.length) return;
      e.preventDefault();
      op.salta(caixes[Math.max(0, Math.min(caixes.length - 1, ara + k))].t0);
    });

    // L'acord que el botó «Atura't aquí» ofereix: la cançó hi és, o hi arriba de seguida
    function ofereix(b) {
      var x = dins.querySelector('.tros.ofert'),
        y = b === null ? null : dins.querySelector('.tros[data-b="' + b + '"]');
      if (x !== y) {
        if (x) x.classList.remove('ofert');
        if (y) y.classList.add('ofert');
      }
    }

    function mida() {
      centra(false);
    }
    addEventListener('resize', mida);
    document.body.appendChild(d);
    H.capes.posa(d, { modal: true, clau: op.clau });
    document.body.classList.add('amb-canço');
    esc.scrollTop = 0;
    var jo = {
      el: d,
      sota: $('.sota'),
      toca: bot.toca,
      pinta: pinta,
      refes: refes,
      posa: posa,
      mira: mira,
      ofereix: ofereix,
      lliure: lliure,
      esLliure: function () {
        return !segueix;
      },
      centra: centra,
      titol: function (t) {
        $('.titol-canço').textContent = t;
        d.setAttribute('aria-label', t || 'Cançó');
      },
      mostraNum: function (n) {
        var x = caixes.filter(function (c) {
          return c.c.num === n;
        })[0];
        if (x) mira(x.c.b0);
      },
      // Hi ha un full que tapa els px de sota: la línia que es mira ha de quedar al mig del que es veu
      fesLloc: function (px) {
        var h = $('.sota').offsetHeight + $('.peu-canço').offsetHeight;
        esc.style.marginBottom = px ? Math.max(0, px - h) + 'px' : '';
        centra(true);
      },
      treu: function () {
        removeEventListener('resize', mida);
        bot.treu();
        d.remove();
        if (oberta === jo) {
          oberta = null;
          document.body.classList.remove('amb-canço');
        }
        H.capes.treu(d);
      }
    };
    return (oberta = jo);
  }

  H.escena = {
    obre: obre,
    botons: botons,
    icona: icona,
    ambNom: ambNom,
    encen: encen,
    actual: function () {
      return oberta;
    }
  };
})((window.HARMONIA = window.HARMONIA || {}));
