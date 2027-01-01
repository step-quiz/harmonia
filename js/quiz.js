// ════════════════════════════════════════════════════════
// js/quiz.js — El qüestionari: trobar d'oïda els acords d'una cançó coneguda
//
// Les cançons són a js/banc.js (el fa tools/banc.js). De cadascuna, un tros que es va repetint, amb el vídeo de YouTube
// o, si la cançó és de David, amb el seu MP3 (audio/), i tres preguntes, l'una darrere l'altra:
//   centre   on descansa la cançó: una nota, en un teclat
//   mode     major o menor
//   acords   quin acord hi ha a cada casella. Si el tros és un bucle, només se n'omple una volta
// El que l'usuari hi posa sona damunt de la cançó: la peça que toca js/reproductor.js és la seva, i no pas la resposta.
// No hi ha punts. Després d'un error es pot comparar d'oïda tantes vegades com calgui, i un botó diu la resposta.
//
// Aquí hi ha els càlculs, el que es desa i la pantalla d'una cançó. La resta:
//   js/portada.js       la pàgina d'entrada, amb la llista de cançons
//   js/quiz-passos.js   les dues primeres preguntes
//   js/quiz-acords.js   la tercera, i la cançó resolta
//   js/quiz-quadra.js   l'eina per fer caure els compassos on toca al vídeo, amb uns quants tocs i un clic. És a «···»,
//                       perquè cada aparell pot anar una mica tard, i amb ?quadra=1 serveix per quadrar tot el banc i
//                       copiar-ne els números
// Mentre una cançó no està quadrada, només surt a l'aparell on algú l'ha quadrada.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus,
    A = H.ajustos,
    CLAU = 'harmonia_quiz';

  // ── Sense pantalla (tests/test-quiz.js) ──────────────────
  // Els acords més habituals de cada tonalitat, de més a menys, comptant des de la tònica (12 o més, menor): si és
  // major i si és menor
  var HABITUALS = [
    [0, 7, 5, 21, 14, 16],
    [12, 10, 8, 3, 17, 7]
  ];

  // Quantes pulsacions fa una volta dels acords d'un tros: compassos sencers i, com a molt, la meitat. Si no es
  // repeteixen, tot el tros
  function volta(p, b0, b1) {
    var P, b;
    for (P = p.compas; 2 * P <= b1 - b0; P += p.compas) {
      if ((b1 - b0) % P) continue;
      for (b = b0; b + P < b1 && p.acord[b] === p.acord[b + P]; b++);
      if (b + P >= b1) return P;
    }
    return b1 - b0;
  }
  // Una casella per acord i compàs, d'una sola volta: { b (des del començament del tros), n (pulsacions), a (la
  // resposta), c (a quin compàs és) }
  function caselles(p, b0, P) {
    var R = [],
      i;
    for (i = 0; i < P; i++)
      if (i % p.compas === 0 || p.acord[b0 + i] !== p.acord[b0 + i - 1])
        R.push({ b: i, n: 1, a: p.acord[b0 + i], c: Math.floor(i / p.compas) });
      else R[R.length - 1].n++;
    return R;
  }
  // Els acords per triar: els de les caselles i algun dels habituals, de manera que en sobri un com a mínim i n'hi hagi
  // quatre o més. Per ordre de grau
  function fitxes(C, k) {
    var F = [],
      n;
    C.forEach(function (x) {
      if (F.indexOf(x.a) < 0) F.push(x.a);
    });
    n = Math.max(4, F.length + 1);
    HABITUALS[k < 12 ? 0 : 1].forEach(function (x) {
      var a = ((x + k) % 12) + (x < 12 ? 0 : 12);
      if (F.length < n && F.indexOf(a) < 0) F.push(a);
    });
    return F.sort(function (a, b) {
      return G.numero(a, k) - G.numero(b, k) || a - b;
    });
  }
  // On se sent que la cançó descansa: set segons que s'acaben quan arriba l'acord de tònica. Val més si hi arriba des
  // del cinquè grau, a principi de compàs, amb la tònica al baix, a prop del tros i si dura prou per sentir-l'hi
  function descans(p, b0, b1) {
    var T = p.temps,
      L = p.acord.length,
      m = -1e9,
      lloc = b0,
      fi = b0 + 1,
      b,
      v,
      e;
    for (b = 1; b < L; b++) {
      if (p.acord[b] !== p.centre[b] || p.acord[b - 1] < 0 || p.acord[b - 1] === p.acord[b] || T[b] - T[0] < 5)
        continue;
      for (e = b + 1; e < L && p.acord[e] === p.acord[b]; e++);
      v =
        (p.acord[b - 1] % 12 === (p.centre[b] + 7) % 12 ? 2 : 0) +
        ((b + p.fase) % p.compas === 0 ? 1 : 0) -
        (p.baix[b] ? 3 : 0) -
        (T[e] - T[b] < 1.1 ? 3 : 0) -
        Math.max(0, b0 - b, b - b1) / 16;
      if (v > m) {
        m = v;
        lloc = b;
        fi = e;
      }
    }
    return [Math.max(T[0], T[lloc] - 7), Math.min(T[Math.min(fi, lloc + p.compas)], T[lloc] + 1.6)];
  }
  // Els tocs de qui quadra el vídeo (segons del vídeo), el primer al primer compàs del tros. Torna el segon del vídeo
  // on cau l'instant 0 de la peça
  function tocs(U, p, b0) {
    var D = [],
      o = U[0] - p.temps[b0],
      R;
    for (var b = b0; b < p.acord.length; b += p.compas) D.push(p.temps[b]);
    R = U.map(function (u) {
      var m = 1e9;
      D.forEach(function (x) {
        if (Math.abs(u - o - x) < Math.abs(m)) m = u - o - x;
      });
      return o + m;
    }).sort(function (a, b) {
      return a - b;
    });
    return (R[(R.length - 1) >> 1] + R[R.length >> 1]) / 2;
  }

  // ── El que es desa: les cançons resoltes i, si aquí s'ha quadrat el vídeo, on hi cau l'instant 0 ──
  var D = { fetes: {}, inici: {} };
  try {
    D = Object.assign(D, JSON.parse(localStorage.getItem(CLAU)));
  } catch (e) {
    /* sense emmagatzematge */
  }
  function desa() {
    try {
      localStorage.setItem(CLAU, JSON.stringify(D));
    } catch (e) {
      /* només dura aquesta visita */
    }
  }
  function quadrada(c) {
    return !!c.audio || !!c.quadrat || D.inici[c.id] !== undefined;
  }
  function inici(c) {
    return D.inici[c.id] === undefined ? c.video.inici : D.inici[c.id];
  }
  function dades(c) {
    if (!c.peça) {
      c.peça = H.json.peça(c.temps, c.real);
      c.k = c.peça.centre[c.tros[0]];
      c.volta = volta(c.peça, c.tros[0], c.tros[1]);
      c.caselles = caselles(c.peça, c.tros[0], c.volta);
    }
    return c;
  }
  // L'MP3 d'una cançó, sencer i descomprimit: { buf }, com el vol js/reproductor.js. Només se'n guarda un, perquè ocupa
  // força memòria. va(0…1)
  var guardat = null;
  function baixa(c, va) {
    if (guardat && guardat.c === c) return Promise.resolve(guardat.g);
    return fetch(c.audio)
      .then(function (r) {
        if (!r.ok) throw new Error('xarxa');
        var tot = +r.headers.get('content-length'),
          lector = tot && r.body && r.body.getReader && r.body.getReader(),
          T = [],
          n = 0;
        if (!lector) return r.arrayBuffer();
        return (function llegeix() {
          return lector.read().then(function (x) {
            if (x.done) return new Blob(T).arrayBuffer();
            T.push(x.value);
            n += x.value.length;
            va(Math.min(1, n / tot));
            return llegeix();
          });
        })();
      })
      .then(function (y) {
        var O = window.OfflineAudioContext || window.webkitOfflineAudioContext,
          x = new O(2, 1, 44100);
        return new Promise(function (si, no) {
          var q = x.decodeAudioData(y, si, no);
          if (q && q.catch) q.catch(no);
        });
      })
      .then(function (buf) {
        guardat = { c: c, g: { buf: buf } };
        return guardat.g;
      });
  }
  function boto(text, classe, fes) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (classe) b.className = classe;
    b.addEventListener('click', fes);
    return b;
  }
  function cada(L, f) {
    Array.prototype.forEach.call(L, f);
  }

  // ── Una cançó ────────────────────────────────────────────
  // op: { gravacio (si la cançó no surt d'un vídeo), quadra (s'hi ve a quadrar el vídeo), seguent() → una altra per
  // resoldre, o null, ves(cançó), tanca() }
  function obre(c, op) {
    var pan = {
      c: c,
      op: op,
      tenAcords: tenAcords,
      sona: sona,
      sonaCasella: sonaCasella,
      carta: carta,
      pinta: pinta,
      ves: ves,
      surt: surt,
      treu: treu
    };
    [H.quizPassos, H.quizAcords, H.quizQuadra].forEach(function (f) {
      f(pan);
    });
    dades(pan.c);
    pan.T = H.taller;
    var S = H.escena,
      icona = S.icona;
    pan.V = pan.c.peça;
    pan.b0 = pan.c.tros[0];
    pan.b1 = pan.c.tros[1];
    pan.k = pan.c.k;
    pan.P = pan.c.volta;
    pan.C = pan.c.caselles;
    pan.F = fitxes(pan.C, pan.k);
    pan.t0 = pan.V.temps[pan.b0];
    pan.t1 = pan.V.temps[pan.b1];
    pan.R = descans(pan.V, pan.b0, pan.b1);
    // La peça que sona: la que va fent l'usuari. Al començament no té cap acord
    pan.p = {
      temps: pan.V.temps,
      centre: pan.V.centre,
      compas: pan.V.compas,
      fase: pan.V.fase,
      acord: pan.V.acord.map(function () {
        return -1;
      }),
      matis: pan.V.acord.map(function () {
        return '';
      }),
      baix: pan.V.acord.map(function () {
        return 0;
      })
    };
    // estat de cada casella: buida, posada, be o mal · sel: la triada, o null · ara: la que sona · lloc: a quina
    // pulsació del tros és la cançó
    pan.pas = 'centre';
    pan.tecla = null;
    pan.mode = null;
    pan.dit = false;
    pan.estat = pan.C.map(function () {
      return 'buida';
    });
    pan.sel = 0;
    pan.ara = -1;
    pan.lloc = -1;
    pan.errors = 0;
    pan.vist = false;
    pan.titolMode = '';
    var ambAcords = true;
    pan.torna = null;
    pan.U = [];
    pan.clic = false;
    var mort = false,
      mut = false;
    pan.video = pan.c.video && { id: pan.c.video.id, inici: inici(pan.c) };
    var caixa = pan.T.crea('<div class="video-canço gran"></div>');
    pan.punts = pan.T.crea('<span class="punts" aria-hidden="true"></span>');
    var d = pan.T.crea(
      '<div class="canço quiz" role="dialog" aria-modal="true"><header class="cap-canço"><button type="button" class="ico" data-q="torna" aria-label="Torna a les cançons">' +
        icona('torna') +
        '</button><h1 class="titol-canço"></h1><button type="button" class="ico" data-q="mes" aria-label="Més opcions">' +
        icona('mes') +
        '</button></header>' +
        '<div class="dins-quiz"><div class="graella" hidden></div><div class="carta"><h2 tabindex="-1" aria-live="polite"></h2><p aria-live="polite"></p><div class="cos"></div><div class="peu-carta"><button type="button" class="toca"></button><button type="button" class="gros"></button>' +
        S.ambNom('so', 'Acords', 'data-so="acords" hidden') +
        '</div><div class="petits"></div></div></div></div>'
    );
    function $(s) {
      return d.querySelector(s);
    }
    pan.gr = $('.graella');
    pan.cos = $('.cos');
    pan.gros = $('.gros');
    var toca = $('.toca'),
      fes = null;
    $('.titol-canço').textContent = pan.c.titol;
    d.setAttribute('aria-label', pan.c.titol);
    document.body.appendChild(d);
    if (pan.video) document.body.appendChild(caixa);
    document.body.classList.add('amb-canço', 'amb-quiz');
    d.classList.toggle('sense-video', !pan.video);
    H.capes.posa(d, { modal: true, clau: 'quiz-' + pan.c.id });
    pan.vid = pan.video ? H.video.obre(caixa, pan.video, senseVideo) : null;
    pan.so = H.reproductor.obre({
      gravacio: pan.op.gravacio || null,
      video: pan.vid,
      peça: function () {
        return pan.p;
      },
      graella: function () {
        return { posa: pan.posa };
      },
      rang: function () {
        return [pan.t0, pan.t1];
      },
      delVideo: function () {
        if (pan.pas === 'quadra' && !pan.clic) return false;
        sona();
        return true;
      }
    });
    function pintaToca() {
      var si = pan.so.sona();
      toca.innerHTML = icona(si ? 'para' : 'toca');
      toca.setAttribute('aria-label', si ? 'Atura' : 'Escolta');
    }
    pan.so.mira(pintaToca);
    pintaToca();
    function senseVideo() {
      if (mort) return;
      pan.vid = null;
      caixa.remove();
      pan.so.senseVideo();
      pan.gr.hidden = true;
      $('[data-q=mes]').style.visibility = 'hidden';
      d.classList.add('sense-video');
      mut = true;
      var z = $('.carta');
      z.innerHTML =
        '<h2 tabindex="-1">El vídeo no s\'ha pogut obrir</h2><p>Mira si tens connexió. Si no s\'obre, tria una altra cançó.</p><div class="peu-carta"></div><div class="petits"></div>';
      z.querySelector('.peu-carta').appendChild(
        boto('Torna-ho a provar', 'gros', function () {
          pan.op.ves(pan.c);
        })
      );
      z.querySelector('.petits').appendChild(boto('Torna a les cançons', 'text', surt));
      H.capes.enfoca(z.querySelector('h2'));
    }

    // ── Què sona. Fins que no es pregunten els acords, només la cançó. des: el segon on ha de començar, dins del tros
    function tenAcords() {
      return pan.pas === 'acords' || pan.pas === 'fet';
    }
    function que() {
      return tenAcords() && ambAcords ? 'canço i acords' : 'canço';
    }
    function sona(des) {
      if (pan.pas !== 'quadra') return pan.so.volta(pan.t0, pan.t1, que(), des);
      if (pan.clic) return pan.so.volta(pan.t0, pan.t1, pan.op.quadra ? 'canço i acords i pols' : 'canço i pols');
      pan.U = [];
      pan.pintaQuadra();
      // torna a començar: el primer toc diu quin compàs és el primer, i els d'abans ja no valen
      pan.so.tros(Math.max(0, pan.t0 - 8), 1e9, 'canço');
    }
    // La casella i, a la mateixa volta on és la cançó
    function sonaCasella(i) {
      sona(pan.V.temps[pan.b0 + Math.max(0, Math.floor(pan.lloc / pan.P)) * pan.P + pan.C[i].b]);
    }
    // Amb els acords o sense, per comparar
    var acords = $('[data-so=acords]');
    S.encen(acords, true);
    acords.addEventListener('click', function () {
      ambAcords = !ambAcords;
      S.encen(acords, ambAcords);
      pan.so.sentir(que());
    });
    toca.addEventListener('click', function () {
      if (pan.so.sona()) pan.so.atura();
      else sona();
    });

    // ── La targeta. o: { titol, text, gros: [text, què fa, es pot prémer?], petits: [[text, què fa] o null…] }
    function carta(o) {
      $('.carta h2').textContent = o.titol;
      $('.carta p').textContent = o.text;
      pan.gros.textContent = o.gros[0];
      fes = o.gros[1];
      pan.gros.disabled = o.gros[2] === false;
      var z = $('.petits');
      z.innerHTML = '';
      (o.petits || []).forEach(function (x) {
        if (x) z.appendChild(boto(x[0], 'text', x[1]));
      });
      var a = document.activeElement;
      if (a === pan.gros && pan.gros.disabled) H.capes.enfoca($('.carta h2'));
    }
    pan.gros.addEventListener('click', function () {
      fes();
    });
    function pinta() {
      pan.gr.hidden = acords.hidden = !tenAcords();
      H.capes.conserva(
        $('.dins-quiz'),
        {
          centre: pan.pintaCentre,
          mode: pan.pintaMode,
          acords: pan.pintaAcords,
          fet: pan.pintaFet,
          quadra: pan.pintaQuadra
        }[pan.pas],
        $('.carta h2')
      );
    }
    function ves(nou) {
      pan.pas = nou;
      pan.errors = 0;
      pan.cos.innerHTML = '';
      pinta();
      $('.dins-quiz').scrollTop = 0;
      H.capes.enfoca($('.carta h2'));
    }

    // ── «···», entrar i sortir
    // La fletxa del sistema tanca el que hi hagi a sobre i, si no hi ha res, torna a les cançons
    function menu() {
      var f = pan.T.obreFull(
          '<div class="full" role="dialog" aria-label="Més opcions"><div class="cap"><strong>Més opcions</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div><div class="menu"></div></div>'
        ),
        z = f.querySelector('.menu');
      function fila(text, que) {
        z.appendChild(
          boto(text, 'fila-menu', function () {
            f.tanca();
            que();
          })
        );
      }
      fila('Com ho vols veure', function () {
        A.full(pan.k);
      });
      if (pan.pas !== 'quadra') {
        fila('Què són els números?', pan.numeros);
        if (pan.vid) fila('El vídeo i els acords no van junts', pan.obreQuadra);
        fila('Torna a començar', pan.reinicia);
      }
      f.querySelector('[data-q=tanca]').addEventListener('click', function () {
        f.tanca();
      });
      f.vela();
    }
    function surt() {
      if (history.state && history.state.quiz) history.back();
      else tanca();
    }
    function enrere() {
      var f = document.querySelector('.full');
      if (f) {
        history.pushState({ quiz: pan.c.id }, '');
        f.tanca();
        return;
      }
      tanca();
    }
    function tanca() {
      treu();
      pan.op.tanca();
    }
    function tecles(e) {
      if (e.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) {
        e.preventDefault();
        toca.click();
      }
    }
    function refes() {
      if (!mut) {
        pan.cos.innerHTML = '';
        pinta();
      }
    }
    function treu() {
      if (mort) return;
      mort = true;
      removeEventListener('popstate', enrere);
      document.removeEventListener('keydown', tecles);
      document.removeEventListener('ajustos', refes);
      var f = document.querySelector('.full');
      if (f) f.tanca();
      pan.so.treu();
      d.remove();
      caixa.remove();
      document.body.classList.remove('amb-canço', 'amb-quiz', 'amb-video');
      H.capes.treu(d);
    }
    $('[data-q=torna]').addEventListener('click', surt);
    $('[data-q=mes]').addEventListener('click', menu);
    addEventListener('popstate', enrere);
    document.addEventListener('keydown', tecles);
    document.addEventListener('ajustos', refes);
    history[history.state && history.state.quiz ? 'replaceState' : 'pushState']({ quiz: pan.c.id }, '');
    if (pan.op.quadra) pan.obreQuadra();
    else if (D.fetes[pan.c.id]) {
      pan.omple();
      ves('fet');
    } else pinta();
    return { treu: treu };
  }

  function esBaixada(c) {
    return !!guardat && guardat.c === c;
  }
  H.quiz = {
    obre: obre,
    volta: volta,
    caselles: caselles,
    fitxes: fitxes,
    descans: descans,
    tocs: tocs,
    D: D,
    desa: desa,
    inici: inici,
    quadrada: quadrada,
    dades: dades,
    baixa: baixa,
    esBaixada: esBaixada,
    boto: boto,
    cada: cada
  };
})((window.HARMONIA = window.HARMONIA || {}));
