// ════════════════════════════════════════════════════════
// js/reproductor.js — Fa sonar la cançó i, a sobre, els acords i la pulsació
//
// La cançó surt de la gravació, sencera i sense tocar-la, o del vídeo de YouTube (js/video.js). Si no hi ha ni una cosa
// ni l'altra, només corre el rellotge.
// Els acords i la pulsació es toquen en directe, un per un, un quart de segon abans que els toqui: per això sempre són
// els que es veuen, encara que es canviïn mentre sonen, i no cal refer cap mescla. Amb la gravació, un tros es repeteix
// sense cap tall; amb el vídeo, cal saltar enrere.
// No té botons: qui els pinta (js/escena.js, js/piano.js) s'apunta amb «mira» per saber quan canvia alguna cosa.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var MARGE = 0.25,
    // segons per endavant. Amb la pàgina amagada, els rellotges del navegador només baten un cop per segon
    AMAGADA = 1.6;

  // De cada pulsació, l'acord que hi comença: { a, fi (la pulsació on s'acaba), matis, baix }. A cada compàs es torna a
  // tocar
  function agenda(p) {
    var R = [];
    H.graella.compassos(p).forEach(function (c) {
      H.graella.trossos(p, c).forEach(function (t) {
        R[t.b0] = { a: t.a, fi: t.b1, matis: p.matis && p.matis[t.b0], baix: p.baix && p.baix[t.b0] };
      });
    });
    return R;
  }

  // op: { gravacio ({ mostres, freq }, o { buf } si és un AudioBuffer sencer, o null), peça(), video (el de
  // js/video.js, o null), graella() → { posa(segon o null) }, rang(segon) → [segon, segon] de la part que hi sona,
  //       final(): la cançó s'ha acabat, delVideo(): si hi és, què es fa quan l'usuari engega el vídeo des dels seus
  //       botons; si torna false, segueix sol des d'on és }
  function obre(op) {
    var g = op.gravacio,
      V = op.video || null,
      ctx = null,
      buf = null,
      node = null,
      canal = null,
      sobre = null,
      vius = [],
      fets = {},
      oients = [],
      A = null,
      i;
    var on = { 'canço': !!(g || V), acords: !V, pols: false },
      viu = false,
      perVideo = false,
      c0 = 0,
      s0 = 0,
      lloc = 0,
      volta = null,
      fi = Infinity,
      que = null,
      darrer,
      despres = null,
      cua = null,
      bate = 0,
      sola = null,
      revifat = 0,
      dorm = null,
      corre = false,
      bucle = false,
      espera = 0,
      max = 0.01,
      rms = 0;
    if (g) {
      var Y = g.mostres || g.buf.getChannelData(0),
        x;
      for (i = 0; i < Y.length; i++) {
        x = Math.abs(Y[i]);
        rms += x * x;
        if (x > max) max = x;
      }
      rms = Math.sqrt(rms / Y.length) / max;
    } else rms = 0.2;

    function avisa() {
      oients.forEach(function (f) {
        f();
      });
    }
    function hiEs() {
      return !!g || (!!V && V.hiEs());
    }
    // Sona ara, aquesta font? D'un tros de cançó que no es pot sentir, en sonen els acords
    function hiHa(f) {
      return f === 'canço' && !hiEs() ? false : que ? que.indexOf(f) >= 0 || (f === 'acords' && !hiEs()) : on[f];
    }
    function durada() {
      var T = op.peça().temps;
      return buf ? buf.duration : T[T.length - 1] + 0.3;
    }
    function prepara() {
      // Només Safari. Amb la gravació, «playback»: que soni encara que l'aparell estigui en silenci. Amb el vídeo no
      // pot ser, perquè és una sessió exclusiva i fa callar les altres de la pàgina, també la del vídeo, que és d'un
      // altre web (w3.org/TR/audio-session): amb «auto», els acords s'hi barregen
      try {
        if (navigator.audioSession) navigator.audioSession.type = V ? 'auto' : 'playback';
      } catch (e) {
        /* no en té */
      }
      if (!ctx) {
        var C = window.AudioContext || window.webkitAudioContext;
        try {
          ctx = V || (g && g.buf) ? new C() : new C({ sampleRate: H.so.FREQ });
        } catch (e) {
          ctx = new C();
        } // a la freqüència de la gravació, no cal remostrejar res
        if (g && g.buf) buf = g.buf;
        else if (g) {
          buf = ctx.createBuffer(1, g.mostres.length, g.freq);
          buf.getChannelData(0).set(g.mostres);
        }
        canal = ctx.createGain();
        canal.connect(ctx.destination);
        sobre = ctx.createGain();
        sobre.connect(ctx.destination);
      }
      if (ctx.state !== 'running') ctx.resume();
    }
    function retard() {
      return ctx.outputLatency || ctx.baseLatency || 0;
    }
    // El segon de la peça que sona a l'instant c del context
    function segon(c) {
      var t = s0 + Math.max(0, c - c0);
      return volta && t >= volta[1] ? volta[0] + ((t - volta[0]) % (volta[1] - volta[0])) : t;
    }
    // El que se sent ara mateix; null si el vídeo encara no ho sap
    function ara() {
      if (!viu) return lloc;
      var t = perVideo ? V.quan() : segon(ctx.currentTime - retard());
      return t === null ? null : Math.max(0, t);
    }

    // ── Els acords i la pulsació, en directe
    function toca(y, quan, vol) {
      var n = ctx.createBufferSource(),
        v = ctx.createGain(),
        b = ctx.createBuffer(1, y.length, H.so.FREQ);
      b.getChannelData(0).set(y);
      n.buffer = b;
      v.gain.value = vol;
      n.connect(v);
      v.connect(sobre);
      n.start(Math.max(quan, ctx.currentTime));
      vius.push({ n: n, v: v, fi: quan + y.length / H.so.FREQ });
    }
    function acord(e, quan, dur, vol) {
      if (e.a < 0 || dur < 0.05) return;
      var k = [e.a, e.matis || '', e.baix || 0, Math.round(dur * 20)].join();
      toca((fets[k] = fets[k] || H.so.sintetitza(e.a, e.matis, e.baix, dur)), quan, vol);
    }
    function volum() {
      return hiHa('canço') ? 0.09 + 0.25 * rms : 0.2;
    }
    function volumCanço() {
      return hiHa('canço') ? (hiHa('acords') || hiHa('pols') ? 0.6 : 0.95) / max : 0;
    }
    function calla() {
      vius.forEach(function (x) {
        try {
          x.v.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
          x.n.stop(ctx.currentTime + 0.1);
        } catch (e) {
          /* ja s'havia acabat */
        }
      });
      vius = [];
    }
    // Des del segon t. Si cau a mig acord, sona el que en queda
    function apunta(t, c) {
      var p = op.peça(),
        T = p.temps,
        b = 0,
        a;
      A = agenda(p);
      while (b < p.acord.length - 1 && T[b + 1] <= t + 0.03) b++;
      cua = { b: b, base: c - t };
      if (T[b] >= t - 0.03) return;
      for (a = b; a > 0 && !A[a]; a--);
      cua.b = b + 1;
      if (hiHa('acords') && A[a] && t >= T[0]) acord(A[a], c, Math.min(T[A[a].fi], volta ? volta[1] : fi) - t, volum());
    }
    function mira() {
      if (!viu) return;
      if (ctx.state !== 'running' && performance.now() - revifat > 1000) {
        revifat = performance.now();
        ctx.resume();
      } // l'iPad el pot aturar quan arrenca el vídeo
      if (perVideo && ctx.state !== 'running') {
        cua = null;
        return;
      } // amb el rellotge de l'àudio aturat, tot el que s'hi programés sonaria de cop en tornar
      vius = vius.filter(function (x) {
        return x.fi > ctx.currentTime - 0.2;
      });
      var t = perVideo ? V.quan() : 0,
        p = op.peça(),
        T = p.temps,
        L = p.acord.length,
        lim = ctx.currentTime + (document.hidden ? AMAGADA : MARGE),
        q,
        b,
        e;
      if (t === null) {
        cua = null;
        return;
      }
      if (perVideo) {
        if (!cua) apunta(t, ctx.currentTime - retard());
        else cua.base = ctx.currentTime - retard() - t;
      }
      for (;;) {
        b = cua.b;
        if (b >= L || (volta && T[b] >= volta[1] - 0.02)) {
          if (!volta || perVideo) break;
          cua.base += volta[1] - volta[0];
          cua.b = 0;
          while (T[cua.b] < volta[0] - 0.02) cua.b++;
          continue;
        }
        q = cua.base + T[b];
        if (q > lim || T[b] >= fi - 0.02) break;
        cua.b++;
        if (q < ctx.currentTime - 0.06) continue;
        e = A[b];
        if (hiHa('pols')) {
          var u = (b + p.fase) % p.compas === 0;
          toca(H.so.clic(u), q, hiHa('canço') ? 0.9 : 1);
        }
        if (e && hiHa('acords')) acord(e, q, Math.min(T[e.fi], volta ? volta[1] : fi) - T[b], volum());
      }
      if (
        !perVideo &&
        !volta &&
        ctx.currentTime >= c0 + Math.min(fi, durada()) - s0 + (darrer === undefined ? 0.02 : 1.9)
      )
        acaba();
    }

    // ── Engegar i aturar
    // Mentre sona, la pantalla no s'apaga: es mira, i ningú no la toca durant minuts
    function vetlla(si) {
      if (si && !dorm) dorm = H.so.despert();
      if (!si && dorm) {
        dorm();
        dorm = null;
      }
    }
    function talla() {
      clearInterval(bate);
      clearTimeout(espera);
      if (node) {
        try {
          node.stop();
        } catch (e) {
          /* ja aturat */
        }
        node.disconnect();
        node = null;
      }
      if (ctx) calla();
    }
    // o: { volta: [segon, segon], fi: segon, que: 'canço i acords', final: un acord que sona sol quan s'acaba el tros,
    // despres(): quan s'acaba, si res no l'atura }
    function engega(t, o) {
      o = o || {};
      prepara();
      talla();
      que = o.que || null;
      volta = o.volta || null;
      fi = o.fi === undefined ? Infinity : o.fi;
      darrer = o.final;
      despres = o.despres || null;
      t = Math.max(0, Math.min(t, durada() - 0.05));
      cua = null;
      var vell = perVideo;
      perVideo = !!V && V.hiEs() && hiHa('canço');
      if (vell && !perVideo) V.atura();
      viu = true;
      if (bucle && !que) volta = op.rang(t);
      s0 = t;
      c0 = ctx.currentTime + 0.05;
      if (perVideo) V.toca(t);
      else {
        canal.gain.cancelScheduledValues(0);
        canal.gain.setValueAtTime(volumCanço(), 0);
        if (buf) {
          node = ctx.createBufferSource();
          node.buffer = buf;
          node.connect(canal);
          if (volta) {
            node.loop = true;
            node.loopStart = volta[0];
            node.loopEnd = volta[1];
          }
          node.start(c0, t);
          if (fi < durada()) {
            if (darrer !== undefined) {
              canal.gain.setValueAtTime(canal.gain.value, c0 + fi - t - 0.4);
              canal.gain.linearRampToValueAtTime(0, c0 + fi - t);
            }
            node.stop(c0 + fi - t);
          }
        }
        apunta(t, c0);
        if (darrer !== undefined) acord({ a: darrer }, c0 + fi - t + 0.15, 1.55, 0.24);
      }
      bate = setInterval(mira, 60);
      mira();
      vetlla(true);
      avisa();
      if (!corre) {
        corre = true;
        bat();
      }
    }
    // Quedar-se en un tros, o deixar-lo anar, sense tallar el que sona: només canvia on es torna enrere, i quines fonts
    // se senten
    function canviaVolta(v, q) {
      var t = perVideo ? 0 : segon(ctx.currentTime);
      que = q;
      volta = v;
      fi = Infinity;
      darrer = undefined;
      despres = null;
      if (!perVideo) {
        s0 = t;
        c0 = ctx.currentTime;
      }
      if (node) {
        node.loop = !!v;
        if (v) {
          node.loopStart = v[0];
          node.loopEnd = v[1];
        }
      }
      canal.gain.cancelScheduledValues(0);
      canal.gain.setTargetAtTime(volumCanço(), ctx.currentTime, 0.03);
      jo.refes();
      avisa();
    }
    // La cançó sortiria del mateix lloc d'ara, si sonés això?
    function mateixaFont(q) {
      var x = que,
        si;
      que = q;
      si = perVideo === (!!V && V.hiEs() && hiHa('canço'));
      que = x;
      return si;
    }
    function atura() {
      var t = viu ? ara() : null;
      if (t !== null && !que) lloc = t;
      talla();
      vetlla(false);
      if (perVideo && V) V.atura();
      perVideo = false;
      viu = false;
      despres = null;
      avisa();
    }
    function acaba() {
      var s = despres,
        tot = !que;
      talla();
      if (!s) vetlla(false);
      if (perVideo) V.atura();
      perVideo = false;
      viu = false;
      despres = null;
      if (tot) lloc = 0;
      var q = op.graella();
      if (q) q.posa(null);
      avisa();
      if (s) espera = setTimeout(s, 350);
      else if (tot && op.final) op.final();
    }
    function bat() {
      if (!viu) {
        corre = false;
        return;
      }
      requestAnimationFrame(bat);
      var t = ara(),
        q = op.graella(),
        T = op.peça().temps;
      if (t === null) return;
      if (perVideo) {
        var cru = V.quan();
        if (volta && (t >= volta[1] - 0.02 || (cru !== null && cru < volta[0] - 1.5))) {
          calla();
          cua = null;
          V.toca(volta[0]);
          return;
        }
        if (t >= fi - 0.03 && darrer !== undefined) {
          var x = darrer;
          darrer = undefined;
          V.atura();
          perVideo = false;
          s0 = fi;
          c0 = ctx.currentTime - 0.2;
          acord({ a: x }, ctx.currentTime + 0.05, 1.55, 0.24);
          darrer = -1;
          cua = { b: 1e9, base: 0 };
          return;
        }
        if (t >= Math.min(fi, T[T.length - 1])) return acaba();
      }
      if (!que) lloc = t;
      if (q) q.posa(t < fi ? t : null);
    }
    // El vídeo també es pot engegar i aturar des dels seus botons
    if (V)
      V.canvi = function (si) {
        if (si && !viu && op.delVideo && op.delVideo()) return;
        if (si && !viu) {
          prepara();
          que = null;
          volta = null;
          fi = Infinity;
          darrer = undefined;
          cua = null;
          on['canço'] = true;
          perVideo = viu = true;
          vetlla(true);
          clearInterval(bate);
          bate = setInterval(mira, 60);
          if (!corre) {
            corre = true;
            bat();
          }
        } else if (!si && perVideo) {
          calla();
          clearInterval(bate);
          if (!V.sona()) {
            perVideo = viu = false;
            vetlla(false);
          }
        }
        avisa();
      };

    var jo = {
      toca: function () {
        engega(lloc);
      },
      atura: atura,
      sona: function () {
        return viu;
      },
      ara: function () {
        var t = ara();
        return t === null ? lloc : t;
      },
      desDe: function (t) {
        lloc = t;
        engega(t);
      },
      situa: function (t) {
        if (viu) atura();
        lloc = t;
        var q = op.graella();
        if (q) q.posa(t);
      },
      // De t0 a t1, una vegada i una altra; la primera, des del segon «des»
      volta: function (t0, t1, q, des) {
        engega(des === undefined ? t0 : des, { volta: [t0, t1], que: q || 'canço' });
      },
      // Com «volta», però si la cançó ja hi és a dins, no se'n sent cap tall: segueix i, en arribar al final, torna
      // enrere
      queda: function (t0, t1, q) {
        var t = viu && !que ? ara() : null;
        q = q || 'canço';
        if (t === null || t < t0 - 0.05 || t > t1 - 0.25 || !mateixaFont(q)) jo.volta(t0, t1, q);
        else canviaVolta([t0, t1], q);
      },
      // I segueix endavant des d'on és, si és dins del tros. Torna false si no es pot fer sense tallar
      amolla: function (t0, t1) {
        var t = viu && que && volta ? ara() : null;
        if (t === null || t < t0 - 0.05 || t > t1 + 0.05 || !mateixaFont(null)) return false;
        canviaVolta(bucle ? op.rang(t) : null, null);
        return true;
      },
      // Una nota sola, ara mateix i damunt del que soni; la d'abans calla. siPot: només si l'àudio ja és obert, perquè
      // l'iPad no el deixa obrir fins que s'aixeca el dit. Torna si ha sonat
      nota: function (n, siPot) {
        if (siPot && (!ctx || ctx.state !== 'running')) return false;
        prepara();
        if (sola)
          try {
            sola.v.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
          } catch (e) {
            /* ja s'havia acabat */
          }
        toca(H.so.sola(n), ctx.currentTime + 0.01, 0.32);
        sola = vius[vius.length - 1];
        return true;
      },
      // El que sona d'una volta o d'un tros, sense tornar-lo a començar
      sentir: function (q) {
        if (viu && que) {
          que = q;
          jo.refes();
        }
      },
      tros: function (t0, t1, q, final, fet) {
        engega(t0, { fi: t1, que: q || 'canço i acords', final: final, despres: fet });
      },
      // La peça ha canviat: el que ja estava a punt de sonar es torna a fer
      refes: function () {
        if (!viu || !ctx) return;
        calla();
        cua = null;
        var t = perVideo ? V.quan() : segon(ctx.currentTime);
        if (t !== null && (!perVideo || ctx.state === 'running'))
          apunta(t, perVideo ? ctx.currentTime - retard() : ctx.currentTime);
      },
      encesa: function (f) {
        return on[f];
      },
      fonts: function () {
        return ['canço', 'acords', 'pols'].filter(function (f) {
          return f !== 'canço' || hiEs();
        });
      },
      // Sempre n'hi ha d'haver una d'encesa
      commuta: function (f) {
        if (
          on[f] &&
          !jo.fonts().some(function (x) {
            return x !== f && on[x];
          })
        )
          return;
        on[f] = !on[f];
        if (viu && !que) {
          var t = ara();
          if (t !== null) engega(t);
        }
        avisa();
      },
      repetint: function () {
        return bucle;
      },
      repeteix: function (si) {
        bucle = si;
        if (viu && !que) {
          var t = ara();
          if (t !== null) engega(t);
        }
        avisa();
      },
      mira: function (f) {
        oients.push(f);
      },
      oblida: function (f) {
        oients = oients.filter(function (x) {
          return x !== f;
        });
      },
      // El vídeo no s'ha pogut obrir: queden els acords
      senseVideo: function () {
        if (viu) atura();
        V = null;
        on['canço'] = !!g;
        on.acords = true;
        avisa();
      },
      treu: function () {
        if (viu) atura();
        vetlla(false);
        clearTimeout(espera);
        if (V) V.treu();
        if (ctx)
          ctx.close().catch(function () {
            /* ja tancat */
          });
        ctx = buf = null;
        oients = [];
      }
    };
    return jo;
  }

  H.reproductor = { obre: obre, agenda: agenda };
})((window.HARMONIA = window.HARMONIA || {}));
