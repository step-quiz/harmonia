// ════════════════════════════════════════════════════════
// js/taller.js — Les peces que comparteixen ?solution=1 i ?learn=1: d'on surt l'àudio, l'anàlisi en un fil a part, els
// fulls, el de corregir un compàs, els dubtes i els ajustos del compàs
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus,
    A = H.ajustos,
    Y = H.youtube;

  function crea(html) {
    var d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }
  function net(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // Una fila d'una llista de cançons: obrir i esborrar (amb un segon toc). clau: perquè en tornar-hi, el focus hi sigui
  // (js/capes.js)
  function fila(nom, sota, obre, esborra, clau) {
    var li = crea(
        '<li><button type="button" class="nom">' +
          net(nom) +
          '<small>' +
          net(sota) +
          '</small></button><button type="button" class="enllac">Esborra</button></li>'
      ),
      e = li.querySelector('.enllac');
    if (clau) li.querySelector('.nom').dataset.clau = clau;
    li.querySelector('.nom').addEventListener('click', obre);
    e.addEventListener('click', function () {
      if (e.textContent !== 'Esborra') return esborra();
      e.textContent = 'Segur?';
      setTimeout(function () {
        e.textContent = 'Esborra';
      }, 3000);
    });
    return li;
  }
  function hiEs(que) {
    return (' ' + (document.documentElement.getAttribute('data-sense') || '') + ' ').indexOf(' ' + que + ' ') < 0;
  }

  // ── Fil d'anàlisi ────────────────────────────────────────
  // Si el navegador no deixa obrir el fil, l'anàlisi es fa a la mateixa pàgina: s'encalla uns segons, però funciona.
  // El fil diu que viu abans de baixar el motor (js/worker.js): amb mala connexió, s'espera el que calgui. Si el motor
  // no arriba, l'error es diu «xarxa».
  // Quan fa 10 s que no té feina, el fil es tanca: és l'única manera segura de tornar la memòria al mòbil.
  var MOTOR = [
    'ritme',
    'entorn',
    'descodifica',
    'taules',
    'taules-entorn',
    'taules-parts',
    'parts',
    'taules-setimes',
    'setimes',
    'analisi'
  ];
  var fil = null,
    viu = false,
    llest = false,
    sense = false,
    pendents = {},
    num = 0,
    son = null,
    escalfat = false;
  function hiEsMotor(n) {
    return n === 'taules-entorn' ? H.taules && H.taules.entorn : H[n.replace(/-p/, 'P').replace(/-s/, 'S')];
  }
  function motorAqui() {
    return MOTOR.reduce(function (cua, n) {
      return cua.then(function () {
        return new Promise(function (si, no) {
          if (hiEsMotor(n)) return si();
          var s = document.createElement('script');
          s.src = 'js/motor/' + n + '.js';
          s.onload = si;
          s.onerror = function () {
            s.remove();
            no(new Error('xarxa'));
          };
          document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
  }
  // Mentre es grava o es tria un fitxer, el motor ja es va baixant
  function escalfa() {
    if (escalfat) return;
    escalfat = true;
    ['js/worker.js']
      .concat(
        MOTOR.map(function (n) {
          return 'js/motor/' + n + '.js';
        })
      )
      .forEach(function (u) {
        var l = document.createElement('link');
        l.rel = 'prefetch';
        l.as = 'script';
        l.href = u;
        document.head.appendChild(l);
      });
  }
  function aqui(p) {
    motorAqui()
      .then(function () {
        setTimeout(function () {
          try {
            p.si(H.analisi.aten(p.m, p.progres));
          } catch (e) {
            p.no(e);
          }
        }, 30);
      })
      .catch(p.no);
  }
  function tanca() {
    clearTimeout(son);
    if (fil) fil.terminate();
    fil = null;
    viu = llest = false;
  }
  function rendeix() {
    var L = pendents;
    sense = true;
    tanca();
    pendents = {};
    for (var k in L) aqui(L[k]);
  }
  function obreFil() {
    var f = (fil = new Worker('js/worker.js'));
    setTimeout(function () {
      if (fil === f && !viu) rendeix();
    }, 15000);
    f.onmessage = function (e) {
      var d = e.data,
        q = pendents[d.id];
      if (fil !== f) return;
      viu = true;
      if (d.llest) llest = true;
      if (!q) return;
      if (d.progres !== undefined) {
        if (q.progres) q.progres(d.progres);
        return;
      }
      delete pendents[d.id];
      clearTimeout(son);
      if (!Object.keys(pendents).length) son = setTimeout(tanca, 10000);
      if (d.error) q.no(new Error(d.error));
      else q.si(d.resultat);
    };
    f.onerror = function () {
      if (fil !== f) return;
      if (!viu) return rendeix();
      var L = pendents,
        e = new Error(llest ? 'fil' : 'xarxa');
      pendents = {};
      tanca();
      for (var k in L) L[k].no(e);
    };
  }
  // La promesa porta «cancela»: el que se'n demanava ja no cal, i no arribarà mai
  function demana(m, progres) {
    var p = { m: m, progres: progres },
      q = new Promise(function (si, no) {
        p.si = si;
        p.no = no;
      });
    q.cancela = function () {
      if (!pendents[m.id]) return;
      delete pendents[m.id];
      if (!Object.keys(pendents).length) tanca();
    };
    if (sense) {
      aqui(p);
      return q;
    }
    m.id = ++num;
    pendents[m.id] = p;
    clearTimeout(son);
    try {
      if (!fil) obreFil();
      if (m.mostres) {
        var y = m.mostres.slice();
        fil.postMessage(Object.assign({}, m, { mostres: y }), [y.buffer]);
      } else fil.postMessage(m);
    } catch (e) {
      rendeix();
    }
    return q;
  }
  // El detall de l'últim àudio analitzat, per al JSON del mode learn (motor/analisi.js, «detalla»)
  function detall() {
    return demana({ ordre: 'detall' });
  }
  // trigat: els segons que ha durat l'anàlisi en aquest aparell, per al JSON
  function analitza(g, opcions, progres) {
    var t = performance.now(),
      q = demana({ ordre: 'analitza', mostres: g.mostres, freq: g.freq, opcions: opcions }, progres);
    var fet = q.then(function (r) {
      r.trigat = Math.round((performance.now() - t) / 100) / 10;
      return r;
    });
    fet.cancela = q.cancela;
    return fet;
  }
  // L'anàlisi no ha anat bé: es diu per què i, com que la gravació encara hi és, es pot tornar a provar. Dins de el
  function noHaAnatBe(el, e, torna) {
    var xarxa = e && e.message === 'xarxa',
      z = crea('<div class="avis" role="alert"><p></p></div>'),
      b = crea('<button type="button">Torna-ho a provar</button>');
    z.firstChild.textContent = xarxa
      ? "No s'ha pogut baixar tot el que cal per analitzar la cançó. Mira si tens connexió."
      : "L'anàlisi ha fallat.";
    b.addEventListener('click', torna);
    z.appendChild(b);
    el.innerHTML = '';
    el.appendChild(z);
  }
  // Com va l'anàlisi, dins de el. Una cançó sencera pot trigar mig minut en un mòbil
  function progres(el, text) {
    el.innerHTML =
      '<div class="avenc"><p role="status"></p><div role="progressbar" aria-label="Anàlisi de la cançó" aria-valuemin="0" aria-valuemax="100"><u></u></div></div>';
    var b = el.querySelector('[role=progressbar]');
    el.querySelector('p').textContent = text || 'Buscant els acords…';
    return function (x) {
      b.setAttribute('aria-valuenow', Math.round(100 * x));
      b.firstChild.style.width = 100 * x + '%';
    };
  }
  // El baix que se sent de b0 a b1 si l'acord és a: 0, 3 o 5. Quan l'usuari canvia un acord, el baix es torna a
  // proposar i no es perd
  var cromaVell = null,
    X = null;
  function baix(p, r, b0, b1, a) {
    if (
      !r ||
      !r.croma ||
      a < 0 ||
      a > 23 ||
      !H.analisi ||
      !H.descodifica ||
      r.acord.length !== p.acord.length ||
      r.temps[0] !== p.temps[0]
    )
      return 0;
    if (cromaVell !== r.croma) {
      cromaVell = r.croma;
      X = H.analisi.desempaqueta(r.croma).X;
    }
    return H.descodifica.proposaBaix(X, b0, b1, a, H.taules.baix);
  }

  // ── D'on surt l'àudio ────────────────────────────────────
  // op: { max, bo (segons recomanats), te(gravacio), text }
  function font(el, op) {
    el.innerHTML = '';
    var s = crea(
      '<section class="font"><div class="tria"><button type="button" class="gros" data-q="micro">Grava amb el micròfon</button><button type="button" data-q="youtube">Escolta un vídeo de YouTube</button><label class="boto">Tria un fitxer d\'àudio<input type="file" accept="audio/*,.m4a,.mp3,.wav,.aac,.ogg,.mp4"></label></div><div class="feina"></div></section>'
    );
    s.querySelector('.tria').addEventListener('click', escalfa);
    el.appendChild(s);
    if (!hiEs('youtube')) s.querySelector('[data-q=youtube]').hidden = true;
    var feina = s.querySelector('.feina'),
      tria = s.querySelector('.tria'),
      viu = null;
    function avis(t) {
      feina.innerHTML = '<p class="avis" role="alert">' + t + '</p>';
      tria.hidden = false;
    }
    function errorMicro(e) {
      avis(
        e && e.message === 'sense-micro'
          ? 'Aquest navegador no pot fer servir el micròfon. Prova-ho amb Chrome o amb Safari, o tria un fitxer.'
          : "No s'ha pogut obrir el micròfon. Dona-li permís a la configuració del navegador i torna-ho a provar."
      );
    }
    function lliura(g) {
      var n = g.mostres.length / g.freq,
        max = 0;
      for (var i = 0; i < g.mostres.length; i++) if (Math.abs(g.mostres[i]) > max) max = Math.abs(g.mostres[i]);
      if (n < 8)
        return avis(
          'La gravació només dura ' + Math.round(n) + ' s. En calen 10 com a mínim, i amb ' + op.bo + ' va millor.'
        );
      if (max < 0.004)
        return avis("Gairebé no se sent res. Acosta el mòbil a l'altaveu, o apuja el volum, i torna-ho a provar.");
      feina.innerHTML = g.retallat
        ? '<p class="ajuda">' +
          (g.tros ? 'La cançó' : 'El fitxer') +
          ' dura ' +
          Y.rellotge(g.durada) +
          ". El web només n'analitza els primers " +
          op.max / 60 +
          ' minuts.</p>'
        : '';
      tria.hidden = false;
      op.te(g);
    }
    // El que arriba del micròfon, d'un vídeo o d'un fitxer. Si hi ha més d'una cançó, es pregunta quina s'analitza
    function arriba(g) {
      var T = g.cançons ? null : g.origen === 'fitxer' ? [] : H.so.cançons([g.mostres], g.freq),
        m = g.mostres;
      if (T && T.length > 1)
        g.cançons = T.map(function (t) {
          return { t0: t[0], t1: t[1], y: m.subarray(Math.round(t[0] * g.freq), Math.round(t[1] * g.freq)) };
        });
      if (g.cançons) quina(g);
      else lliura(g);
    }
    // La llista de cançons d'una gravació. Quan se'n tria una, queda plegada a sobre del resultat, per si després se'n
    // vol una altra
    function quina(g) {
      var L = g.cançons,
        z = crea(
          '<div class="quina"><p><strong>' +
            (g.origen === 'fitxer' ? 'En aquest fitxer' : 'En aquesta gravació') +
            ' hi ha ' +
            L.length +
            ' cançons.</strong> Quina vols analitzar?</p><ul class="llista"></ul><button type="button" class="enllac" data-q="una">És una sola cançó: analitza-la sencera</button></div>'
        ),
        au = new Audio(),
        sona = -1,
        url = null;
      function mostres(y) {
        return y instanceof Int16Array ? H.so.decimals(y) : y;
      }
      function calla() {
        au.pause();
        sona = -1;
        if (url) URL.revokeObjectURL(url);
        url = null;
        z.querySelectorAll('[data-q=sent]').forEach(function (b) {
          b.textContent = 'Escolta-la';
        });
      }
      function te(x, y, t0) {
        calla();
        lliura(
          Object.assign(
            {
              mostres: y,
              freq: g.freq,
              origen: g.origen,
              nom: g.nom,
              ajustos: Object.assign({}, g.ajustos, { espectre: H.so.espectre(y) }),
              video: g.video
                ? Object.assign({}, g.video, { inici: Math.round(100 * (g.video.inici + t0)) / 100 })
                : undefined
            },
            x
          )
        );
      }
      L.forEach(function (c, i) {
        var li = crea(
            '<li><button type="button" class="nom">Cançó ' +
              (i + 1) +
              '<small>de ' +
              Y.rellotge(c.t0) +
              ' a ' +
              Y.rellotge(c.t1) +
              '</small></button><button type="button" class="enllac" data-q="sent">Escolta-la</button></li>'
          ),
          b = li.querySelector('[data-q=sent]');
        li.querySelector('.nom').addEventListener('click', function () {
          te(
            {
              tros: true,
              nom: g.nom && g.nom + ', cançó ' + (i + 1),
              retallat: c.t1 - c.t0 > op.max + 1,
              durada: c.t1 - c.t0
            },
            mostres(c.y),
            c.t0
          );
          var p = crea(
            '<p class="ajuda">Has triat la cançó ' +
              (i + 1) +
              ' de ' +
              L.length +
              '. <button type="button" class="enllac">Tria\'n una altra</button></p>'
          );
          p.querySelector('button').addEventListener('click', function () {
            feina.innerHTML = '';
            feina.appendChild(z);
          });
          feina.insertBefore(p, feina.firstChild);
        });
        // Vint segons del començament, per saber quina és
        b.addEventListener('click', function () {
          var ja = sona === i;
          calla();
          if (ja) return;
          sona = i;
          b.textContent = 'Atura-la';
          url = URL.createObjectURL(H.so.wav(mostres(c.y.subarray(0, 20 * g.freq)), g.freq));
          au.src = url;
          au.play().catch(calla);
        });
        z.querySelector('ul').appendChild(li);
      });
      au.addEventListener('ended', calla);
      z.querySelector('[data-q=una]').addEventListener('click', function () {
        var n = 0,
          m = op.max * g.freq,
          y,
          p = 0;
        if (g.mostres) y = g.mostres;
        else {
          L.forEach(function (c) {
            n += c.y.length;
          });
          y = new Float32Array(Math.min(n, m));
          L.forEach(function (c) {
            if (p < y.length) y.set(H.so.decimals(c.y.subarray(0, y.length - p)), p);
            p += c.y.length;
          });
        }
        te({ retallat: g.durada > op.max + 1, durada: g.durada }, y, 0);
      });
      feina.innerHTML = '';
      tria.hidden = false;
      feina.appendChild(z);
    }
    // Panell de gravació: temps, volum i botons. comença: { quan(ja, ajuda), mostra(segons), para(), fi(gravacio),
    // cancela() }
    function panell(comença) {
      var p = crea(
        '<div class="grava"><div class="temps" role="timer">0:00</div><div class="volum"><span></span></div><p class="ajuda"></p><div class="fila"><button type="button" class="gros" data-q="fi" disabled>Atura i analitza</button><button type="button" class="enllac" data-q="no">Cancel·la</button></div></div>'
      );
      feina.appendChild(p);
      tria.hidden = true;
      var t = p.querySelector('.temps'),
        v = p.querySelector('.volum span'),
        a = p.querySelector('.ajuda'),
        fi = p.querySelector('[data-q=fi]'),
        rel = null,
        m = null;
      a.textContent = 'Obrint el micròfon…';
      function atura(be) {
        clearInterval(rel);
        if (!m) return;
        var x = m;
        m = null;
        viu = null;
        if (!be) {
          x.tanca();
          if (comença.cancela) comença.cancela();
          p.remove();
          tria.hidden = false;
          return;
        }
        if (comença.para) comença.para();
        a.textContent = 'Preparant la gravació…';
        p.querySelector('.fila').remove();
        x.atura().then(
          function (g) {
            p.remove();
            comença.fi(g);
          },
          function () {
            avis("No s'ha pogut llegir la gravació. Torna-ho a provar, o tria un fitxer.");
          }
        );
      }
      fi.addEventListener('click', function () {
        atura(true);
      });
      p.querySelector('[data-q=no]').addEventListener('click', function () {
        if (m) return atura(false);
        if (comença.cancela) comença.cancela();
        p.remove();
        tria.hidden = false;
      });
      H.so
        .micro(function (x) {
          v.style.width = Math.round(100 * Math.sqrt(x)) + '%';
        })
        .then(function (x) {
          if (!p.isConnected) return x.tanca();
          m = viu = x;
          x.tallat = function () {
            atura(x.segons() > 0);
          };
          comença.quan(function () {
            x.comença();
            fi.disabled = false;
            rel = setInterval(function () {
              var n = x.segons();
              t.textContent = Y.rellotge(n);
              a.textContent =
                n < op.bo
                  ? 'Continua gravant, com a mínim, fins a ' + Y.rellotge(op.bo) + '.'
                  : 'Pots aturar quan vulguis. Si graves fins al final, veuràs totes les parts de la cançó.';
              if (comença.mostra) comença.mostra(n);
              if (n >= op.max) atura(true);
            }, 200);
          }, a);
        })
        .catch(function (e) {
          p.remove();
          errorMicro(e);
        });
    }

    s.querySelector('[data-q=micro]').addEventListener('click', function () {
      feina.innerHTML = '';
      panell({
        quan: function (ja) {
          ja();
        },
        fi: function (g) {
          g.origen = 'micro';
          arriba(g);
        }
      });
    });
    s.querySelector('input[type=file]').addEventListener('change', function () {
      var f = this.files[0];
      this.value = '';
      if (!f) return;
      feina.innerHTML = '<p class="ajuda" role="status">Llegint el fitxer…</p>';
      H.so
        .fitxer(f, op.max)
        .then(function (g) {
          g.origen = 'fitxer';
          g.nom = f.name
            .replace(/\.[^.]+$/, '')
            .replace(/[_-]+/g, ' ')
            .trim();
          arriba(g);
        })
        .catch(function () {
          avis('Aquest fitxer no es pot llegir. Prova-ho amb un MP3, un M4A o un WAV.');
        });
    });
    s.querySelector('[data-q=youtube]').addEventListener('click', function () {
      feina.innerHTML = '';
      var f = crea(
        '<form class="yt"><label>Enllaç del vídeo<input name="url" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=…" required></label><label>Comença a<input name="inici" class="curt" placeholder="0:45"></label><button type="submit" class="gros">Carrega el vídeo</button></form>'
      );
      feina.appendChild(f);
      if (op.video) {
        f.url.value = op.video.url || '';
        f.inici.value = op.video.inici ? Y.rellotge(op.video.inici) : '';
      }
      f.url.focus();
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = Y.llegeix(f.url.value),
          mal = f.querySelector('.avis');
        if (mal) mal.remove();
        if (!v) {
          f.appendChild(
            crea(
              '<p class="avis" role="alert">Aquest enllaç no és d\'un vídeo de YouTube. Copia\'l des del botó «Comparteix» del vídeo.</p>'
            )
          );
          f.url.focus();
          f.url.select();
          return;
        }
        var ini = f.inici.value ? Y.segons(f.inici.value) : v.inici,
          url = f.url.value.trim(),
          caixa = crea(
            '<div><div class="video"></div><p class="ajuda">El web farà sonar el vídeo i l\'escoltarà amb el micròfon. Posa el volum a la meitat: massa fort, el so es distorsiona. No facis servir auriculars.</p><button type="button" class="gros" data-q="ja" disabled>Escolta\'l i analitza\'l</button></div>'
          );
        feina.innerHTML = '';
        feina.appendChild(caixa);
        var ja = caixa.querySelector('[data-q=ja]'),
          enTocar = null;
        Y.posa(caixa.querySelector('.video'), v.id, ini, function (que, codi) {
          if (que === 'toca' && enTocar) {
            var c = enTocar;
            enTocar = null;
            c();
          }
          if (que === 'final' && viu && viu.tallat) viu.tallat(); // s'ha acabat la cançó
          if (que === 'error') {
            if (viu) viu.tanca();
            avis(
              codi === 101 || codi === 150
                ? "Aquest vídeo no es deixa incrustar. Prova'n un altre de la mateixa cançó."
                : 'YouTube no ha pogut obrir aquest vídeo.'
            );
          }
        })
          .then(function (vid) {
            ja.disabled = false;
            ja.addEventListener('click', function () {
              ja.hidden = true;
              var mides = [];
              panell({
                quan: function (comença, ajuda) {
                  enTocar = comença;
                  vid.toca(ini);
                  setTimeout(function () {
                    if (enTocar) ajuda.textContent = 'Prem el botó de reproducció del vídeo.';
                  }, 1800);
                },
                // El rellotge del vídeo arriba amb retard: la mesura bona és de les més grans
                mostra: function (n) {
                  mides.push(vid.temps() - n);
                },
                cancela: function () {
                  vid.atura();
                  ja.hidden = false;
                },
                para: function () {
                  vid.atura();
                },
                fi: function (g) {
                  vid.treu();
                  mides.sort(function (a, b) {
                    return a - b;
                  });
                  g.origen = 'youtube';
                  g.video = {
                    url: url,
                    id: v.id,
                    inici: Math.round(100 * (mides.length ? mides[Math.floor(mides.length * 0.9)] : ini)) / 100
                  };
                  arriba(g);
                }
              });
            });
          })
          .catch(function () {
            avis("No s'ha pogut connectar amb YouTube.");
          });
      });
    });
    return {
      obre: function (q) {
        s.querySelector('[data-q=' + q + ']').click();
      }
    };
  }

  // ── Fulls: la part de baix de la pantalla ────────────────
  // Si darrere hi ha una cançó oberta (js/escena.js), li fa lloc. Mentre no es digui d.vela(), el que hi ha darrere es
  // pot continuar tocant
  function obreFull(html) {
    var vell = document.querySelector('.full');
    if (vell) vell.tanca();
    var d = crea(html),
      E = H.escena && H.escena.actual(),
      v = null;
    document.body.appendChild(d);
    H.capes.posa(d);
    function lloc(si) {
      if (E && E === H.escena.actual()) E.fesLloc(si && !v ? d.offsetHeight : 0);
    }
    function tecla(e) {
      if (e.key === 'Escape') d.tanca();
    }
    d.tanca = function () {
      if (!d.isConnected) return;
      d.remove();
      if (v) v.remove();
      document.removeEventListener('keydown', tecla);
      H.capes.treu(d);
      lloc(false);
      if (d.enTancar) d.enTancar();
    };
    document.addEventListener('keydown', tecla);
    // Enfosqueix el que hi ha darrere, i tocar-ho tanca el full. Un vídeo de YouTube no es pot tapar
    d.vela = function () {
      H.capes.modal(d, true);
      if (document.body.classList.contains('amb-video')) return;
      v = crea('<div class="vela"></div>');
      v.addEventListener('click', d.tanca);
      document.body.insertBefore(v, d);
    };
    // Una feina que dura: el full només diu com va, i el que hi ha darrere no es pot tocar fins que s'acaba. Torna {
    // va(0…1) }
    d.ocupat = function (text, cancela) {
      var z = crea('<div class="feina-full"></div>'),
        va;
      H.capes.modal(d, true);
      Array.prototype.forEach.call(d.children, function (x) {
        if (!x.classList.contains('cap')) x.hidden = true;
      });
      var fet = d.querySelector('[data-q=tanca]');
      if (fet) fet.hidden = true;
      d.appendChild(z);
      va = progres(z, text);
      z.appendChild(crea('<button type="button">Cancel·la</button>')).addEventListener('click', cancela);
      H.capes.enfoca(d);
      lloc(true);
      return { va: va };
    };
    d.mostra = function (n) {
      if (E) E.mostraNum(n);
      lloc(true);
    }; // que el compàs es vegi per sobre del full
    setTimeout(function () {
      if (d.isConnected) lloc(true);
    }, 0);
    return d;
  }
  var MATISOS = ['7', 'maj7', 'sus4', '11', 'add9'];
  // seg: l'acord que ve, si se sap: un Sol7 abans d'un Do és un V7/V
  function fitxa(a, k, matis, baix, seg) {
    var n = A.noms(a, k, seg, matis, baix);
    return crea(
      '<button type="button" class="fitxa g' +
        (a < 0 ? 0 : G.numero(a, k, seg)) +
        '"><b>' +
        n.gran +
        '</b><small>' +
        (n.petit || 'cap acord') +
        '</small></button>'
    );
  }

  // Corregir o matisar un compàs. op: { peça, compas, tros?, abast?, canvia(pulsacions, camp), escolta(t0, t1),
  // baix(b0, b1, acord) }
  function full(op) {
    var p = op.peça,
      c = op.compas,
      k = p.centre[c.b0],
      n = c.b1 - c.b0,
      tria = [],
      i;
    for (i = c.b0; i < c.b1; i++) tria.push(!op.tros || (i >= op.tros.b0 && i < op.tros.b1));
    var d = obreFull(
      '<div class="full" role="dialog" aria-label="Corregeix el compàs"><div class="cap"><strong>' +
        (c.num ? 'Compàs ' + c.num : 'Abans del compàs 1') +
        '</strong><button type="button" class="enllac" data-q="cancella">Cancel·la</button><button type="button" class="enllac" data-q="escolta">Escolta\'l</button><button type="button" class="enllac" data-q="tanca">Fet</button></div><div class="temps-tria" role="group" aria-label="Temps que canvien"></div><div class="paleta"></div>' +
        '<div class="matisos" role="group" aria-label="Matisos"></div><form class="fila"><input class="curt" aria-label="Un altre acord" placeholder="V7/ii, ' +
        A.acord(18, 7, '7') +
        '…" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="submit">Posa\'l</button></form><label class="centre-aqui">A partir d\'aquest compàs, el centre és <select></select></label></div>'
    );
    var tt = d.querySelector('.temps-tria'),
      pal = d.querySelector('.paleta'),
      mat = d.querySelector('.matisos'),
      sel = d.querySelector('select');
    if (op.abast) tt.after(op.abast);
    function primer() {
      return c.b0 + tria.indexOf(true);
    }
    // Als temps triats o, si es diu un acord, només als que el porten: en un compàs amb dos acords, el matís i el baix
    // són del que es veu marcat
    function cada(f, a, camp) {
      var I = [];
      for (var i = 0; i < n; i++)
        if (tria[i] && (a === undefined || p.acord[c.b0 + i] === a)) {
          I.push(c.b0 + i);
          f(c.b0 + i);
        }
      op.canvia(I, camp || 'acord');
      pinta();
    }
    function sona() {
      var b = primer();
      H.so.toca(p.acord[b], p.matis[b], p.baix[b]);
    }
    // Posa l'acord a als temps triats. Si ja sonava en algun temps del compàs, en conserva el baix; si no, el que hi
    // sent el motor
    function posaAcord(a) {
      var z = 0,
        i,
        j;
      for (i = c.b0; i < c.b1; i++) if (p.acord[i] === a && p.baix[i]) z = p.baix[i];
      if (!z) {
        i = primer();
        j = i;
        while (j < c.b1 && tria[j - c.b0]) j++;
        z = op.baix ? op.baix(i, j, a) : 0;
      }
      cada(function (b) {
        if (p.acord[b] === a) return;
        var restaura = op.original && op.original.acord[b] === a;
        p.acord[b] = a;
        p.matis[b] = restaura ? op.original.matis[b] : '';
        p.baix[b] = restaura ? op.original.baix[b] : z;
      });
      sona();
    }
    function pinta() {
      var b = primer(),
        a0 = p.acord[b];
      tt.innerHTML = '<span>Temps</span>';
      pal.innerHTML = '';
      mat.innerHTML = '';
      tria.forEach(function (v, i) {
        var x = crea(
          '<button type="button" aria-pressed="' + v + '">' + (((c.b0 + i + p.fase) % p.compas) + 1) + '</button>'
        );
        x.addEventListener('click', function () {
          tria[i] = !tria[i];
          if (tria.indexOf(true) < 0) tria[i] = true;
          if (op.seleccio)
            op.seleccio(
              tria
                .map(function (si, j) {
                  return si ? c.b0 + j : -1;
                })
                .filter(function (b) {
                  return b >= 0;
                })
            );
          pinta();
        });
        tt.appendChild(x);
      });
      var Q = G.paleta(k);
      if (a0 >= 0 && Q.indexOf(a0) < 0) Q.push(a0);
      Q.push(-1);
      Q.forEach(function (a) {
        var x = fitxa(a, k);
        if (a === a0) x.classList.add('triada');
        x.addEventListener('click', function () {
          posaAcord(a);
        });
        pal.appendChild(x);
      });
      if (a0 >= 0) {
        MATISOS.forEach(function (m) {
          var v = p.matis[b] === m,
            x = crea('<button type="button" aria-pressed="' + v + '">' + m + '</button>');
          x.addEventListener('click', function () {
            cada(
              function (b) {
                p.matis[b] = v ? '' : m;
              },
              a0,
              'matis'
            );
            sona();
          });
          mat.appendChild(x);
        });
        [3, 5].forEach(function (z) {
          var v = p.baix[b] === z,
            x = crea(
              '<button type="button" aria-pressed="' + v + '">baix ' + A.acord(a0, k, '', z).split('/')[1] + '</button>'
            );
          x.addEventListener('click', function () {
            cada(
              function (b) {
                p.baix[b] = v ? 0 : z;
              },
              a0,
              'baix'
            );
            sona();
          });
          mat.appendChild(x);
        });
      }
    }
    for (i = 0; i < 24; i++) sel.appendChild(new Option(A.centre(i), i, false, i === k));
    sel.addEventListener('change', function () {
      var vell = p.centre[c.b0],
        nou = +sel.value;
      for (var b = c.b0; b < p.centre.length && p.centre[b] === vell; b++) p.centre[b] = nou;
      k = nou;
      op.canvia([], 'centre');
      pinta();
    });
    d.querySelector('[data-q=cancella]').addEventListener('click', function () {
      d.tanca();
    });
    d.querySelector('[data-q=tanca]').addEventListener('click', function () {
      d.confirmat = true;
      d.tanca();
    });
    d.querySelector('[data-q=escolta]').addEventListener('click', function () {
      op.escolta(p.temps[c.b0], p.temps[c.b1]);
    });
    d.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var i = this.querySelector('input'),
        r = G.llegeixComplet(i.value, k);
      if (!r) {
        i.setCustomValidity('No entenc aquest acord.');
        i.reportValidity();
        i.addEventListener(
          'input',
          function () {
            i.setCustomValidity('');
          },
          { once: true }
        );
        return;
      }
      cada(function (b) {
        p.acord[b] = r.a;
        p.matis[b] = r.matis;
        p.baix[b] = r.baix;
      });
      i.value = '';
      sona();
    });
    pinta();
    d.mostra(c.num);
    return d;
  }

  // ── Els dubtes ───────────────────────────────────────────
  // Un dubte és un tros (el mateix acord dins d'un compàs) amb poca seguretat. Les semblances només serveixen per a
  // l'escolta. amaga(b), opcional: els que comencen a la pulsació b no s'han de preguntar
  function dubtes(p, r, amaga) {
    if (p.pendents) return agrupa(p, r, H.revisio.trams(p));
    var U = [];
    H.graella.compassos(p).forEach(function (c) {
      H.graella.trossos(p, c).forEach(function (t) {
        if (!H.graella.dubtos(p, t) || (amaga && amaga(t.b0))) return;
        var u = U[U.length - 1];
        if (u && u.b1 === t.b0 && u.a === t.a) {
          u.b1 = t.b1;
          u.c1 = c;
        } else {
          t.c = c;
          U.push(t);
        }
      });
    });
    return agrupa(p, r, U);
  }
  // Un grup no confereix cap permís per modificar la peça ni per confirmar res.
  function agrupa(p, r, U) {
    if (!r || !r.croma)
      return U.map(function (t) {
        return [t];
      });
    var T = [],
      cr = r.croma,
      B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    function vec(t) {
      var v = new Float64Array(24),
        s = 0,
        m = 0,
        i,
        b;
      for (b = t.b0; b < t.b1; b++)
        for (i = 0; i < 12; i++) {
          var x = B.indexOf(cr[b * 12 + i]);
          v[2 * i] += x >> 3;
          v[2 * i + 1] += x & 7;
        }
      for (i = 0; i < 24; i++) m += v[i] / 24;
      for (i = 0; i < 24; i++) {
        v[i] -= m;
        s += v[i] * v[i];
      }
      s = Math.sqrt(s) || 1;
      for (i = 0; i < 24; i++) v[i] /= s;
      return v;
    }
    // Sonen igual si s'assemblen i, a més, la nota més forta del baix és la mateixa: amb la mateixa veu i un altre
    // baix, l'acord és un altre
    U.forEach(function (t) {
      t.v = vec(t);
      t.greu = 12;
      for (var q = 13; q < 24; q++) if (t.v[q] > t.v[t.greu]) t.greu = q;
      for (var i = 0; i < T.length; i++) {
        var u = T[i][0],
          s = 0;
        if (u.a !== t.a || u.greu !== t.greu || u.b1 - u.b0 !== t.b1 - t.b0 || p.centre[u.b0] !== p.centre[t.b0])
          continue;
        for (var j = 0; j < 24; j++) s += u.v[j] * t.v[j];
        if (s > 0.8) {
          T[i].push(t);
          return;
        }
      }
      T.push([t]);
    });
    return T;
  }
  // Alternatives d'un tros: la proposta, les tres més probables i, si la cançó els fa servir, els acords que tenen de
  // fonamental la nota del baix
  function opcions(p, r, t) {
    var v = {};
    for (var b = t.b0; b < t.b1; b++)
      ((r.altres && r.altres[b]) || []).forEach(function (q) {
        v[q[0]] = (v[q[0]] || 0) + q[1];
      });
    var L = [t.a].concat(
      Object.keys(v)
        .map(Number)
        .filter(function (a) {
          return a !== t.a;
        })
        .sort(function (a, b) {
          return v[b] - v[a];
        })
        .slice(0, 3)
    );
    if (r.greus >= 0.5)
      [t.greu - 12, t.greu].forEach(function (a) {
        if (L.indexOf(a) < 0 && p.acord.indexOf(a) >= 0) L.push(a);
      });
    return L;
  }

  // ── Ajustos del compàs ───────────────────────────────────
  // ppm: el tempo d'ara · tempos: els altres que el motor va considerar · fes(que): 'marca' | 'abans' | 'despres' |
  // 'mig' | 'compas' | un tempo nou (número)
  function ajustos(compas, ppm, tempos, fes) {
    function prop(a, b) {
      return Math.abs(Math.log(a / b)) < 0.05;
    }
    var T = [],
      d = crea(
        '<div class="ajustos"><p class="ajuda">Si no quadren, marca\'ls tu o canvia el que calgui:</p><div><button type="button" data-q="marca">Marca els compassos amb el dit</button></div><div class="tempo"><span>El tempo és</span></div><div><span>El compàs comença</span><button type="button" data-q="abans">un temps abans</button><button type="button" data-q="despres">un temps després</button>' +
          (compas === 4 ? '<button type="button" data-q="mig">mig compàs després</button>' : '') +
          '</div><div><span>El compàs és de</span><button type="button" data-q="compas">' +
          (compas === 4 ? 3 : 4) +
          ' temps</button></div></div>'
      ),
      z = d.querySelector('.tempo');
    if (ppm / 2 >= 40) T.push([ppm / 2, 'la meitat (' + Math.round(ppm / 2) + ')']);
    if (ppm * 2 <= 220) T.push([ppm * 2, 'el doble (' + Math.round(ppm * 2) + ')']);
    (tempos || []).forEach(function (t) {
      if (
        !prop(t, ppm) &&
        !T.some(function (x) {
          return prop(x[0], t);
        })
      )
        T.push([t, String(Math.round(t))]);
    });
    T.slice(0, 4).forEach(function (t) {
      var b = crea('<button type="button">' + t[1] + '</button>');
      b.addEventListener('click', function () {
        fes(t[0]);
      });
      z.appendChild(b);
    });
    d.addEventListener('click', function (e) {
      var q = e.target.getAttribute && e.target.getAttribute('data-q');
      if (q) fes(q);
    });
    return d;
  }

  H.taller = {
    baix: baix,
    motorAqui: motorAqui,
    crea: crea,
    obreFull: obreFull,
    net: net,
    fila: fila,
    fitxa: fitxa,
    hiEs: hiEs,
    font: font,
    analitza: analitza,
    noHaAnatBe: noHaAnatBe,
    progres: progres,
    detall: detall,
    full: full,
    dubtes: dubtes,
    agrupa: agrupa,
    opcions: opcions,
    ajustos: ajustos
  };
})((window.HARMONIA = window.HARMONIA || {}));
