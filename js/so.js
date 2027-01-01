// ════════════════════════════════════════════════════════
// js/so.js — Gravar, llegir fitxers i sintetitzar els acords
//
// Tot l'àudio es guarda en un sol canal i a 22.050 Hz (H.so.FREQ). Mai no surt del navegador.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var FREQ = 22050;

  function mena(m) {
    try {
      if (navigator.audioSession) navigator.audioSession.type = m;
    } catch (e) {
      /* només Safari */
    }
  }

  // ── Micròfon ─────────────────────────────────────────────
  // Demana el so cru: l'eco, el soroll i el guany automàtics estan pensats per a la veu i es mengen la música.
  var CRU = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
  function flux(id) {
    return navigator.mediaDevices.getUserMedia({ audio: id ? Object.assign({ deviceId: { exact: id } }, CRU) : CRU });
  }
  function treu(f) {
    f.getTracks().forEach(function (t) {
      t.stop();
    });
  }
  function espera(ms) {
    return new Promise(function (si) {
      setTimeout(si, ms);
    });
  }

  // Quin micròfon cal demanar. Si hi ha un altaveu Bluetooth amb micròfon, Chrome d'Android obre aquest encara que no
  // se li demani res: l'altaveu passa al mode de trucada, i la música hi sona com per telèfon. «Speakerphone» és el nom
  // que hi té el del mateix mòbil.
  // L: la llista d'enumerateDevices. Torna { id (null: el que el navegador obre per defecte), noms }. Sense permís, els
  // noms arriben buits
  function quinMicro(L) {
    var M = L.filter(function (d) {
        return d.kind === 'audioinput' && d.label;
      }),
      def = M.filter(function (d) {
        return d.deviceId === 'default';
      })[0],
      BT = /bluetooth|hands-?free|airpods/i;
    var propi = M.filter(function (d) {
      return (
        d !== def &&
        d.deviceId !== 'communications' &&
        !BT.test(d.label) &&
        /speakerphone|iphone|ipad|built-?in|intern|integra|incorpora|array/i.test(d.label)
      );
    })[0];
    var bt =
      M.some(function (d) {
        return BT.test(d.label);
      }) ||
      // a l'iPhone, el Bluetooth hi surt amb el nom de l'altaveu
      (propi && /iphone|ipad/i.test(propi.label) && M.length > 1);
    // En un ordinador el nom del que ve per defecte es veu («Default - …»): si no és Bluetooth, la persona ja l'ha
    // triat
    return {
      id: propi && bt && (!def || BT.test(def.label) || def.label.indexOf(' - ') < 0) ? propi.deviceId : null,
      noms: M.map(function (d) {
        return d.label;
      })
    };
  }
  function mira() {
    return navigator.mediaDevices.enumerateDevices
      ? navigator.mediaDevices
          .enumerateDevices()
          .then(quinMicro)
          .catch(function () {
            return quinMicro([]);
          })
      : Promise.resolve(quinMicro([]));
  }
  // Torna una promesa amb { flux, noms }
  function obreMicro() {
    return mira().then(function (a) {
      return flux(a.id)
        .catch(function (e) {
          if (!a.id) throw e;
          return flux();
        })
        .then(function (f) {
          if (a.noms.length) return { flux: f, noms: a.noms };
          return mira().then(function (b) {
            // el primer cop, els noms només se saben quan ja n'hi ha un d'obert
            if (!b.id) return { flux: f, noms: b.noms };
            treu(f);
            return flux(b.id)
              .catch(function () {
                return flux();
              })
              .then(function (g) {
                return espera(1500).then(function () {
                  return { flux: g, noms: b.noms };
                });
              }); // l'altaveu triga una mica a sortir del mode de trucada
          });
        });
    });
  }

  // ── Dues maneres de gravar ───────────────────────────────
  // Totes dues tornen { nom, comença(), para() → promesa de { x: mostres, freq } }.
  // 1. MediaRecorder: el so va del micròfon a la memòria pel seu compte, sense passar per la sortida d'àudio ni pel fil
  //    de la pàgina.
  // 2. Mostra a mostra, amb Web Audio. Només si la primera no va: allà el micròfon omple una cua curta que es buida al
  //    ritme de la sortida. Si la sortida s'encalla, la cua es desborda i es perd so; i Chrome, després de 30 s de
  //    sortida en silenci, la canvia per un rellotge de programa.
  function descodifica(b, freq) {
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext,
      c = new O(1, 1, freq);
    return new Promise(function (si, no) {
      var p = c.decodeAudioData(b, si, no);
      if (p && p.then) p.then(si, no);
    });
  }
  function mono(a, i0, i1) {
    if (a.numberOfChannels === 1) return a.getChannelData(0).subarray(i0, i1);
    var x = new Float32Array(i1 - i0),
      c,
      i,
      d;
    for (c = 0; c < a.numberOfChannels; c++) {
      d = a.getChannelData(c);
      for (i = i0; i < i1; i++) x[i - i0] += d[i] / a.numberOfChannels;
    }
    return x;
  }
  // Dos minuts de so sense comprimir són 23 MB. Quan ja no calen es tornen de seguida, sense esperar que el navegador
  // faci neteja
  function allibera(x) {
    try {
      if (x.buffer.transfer) x.buffer.transfer(0);
    } catch (e) {
      /* ja ho farà el navegador */
    }
  }
  function ambFitxer(f, mena) {
    var m = null,
      fi = null,
      p = f.getAudioTracks()[0],
      freq = (p.getSettings && p.getSettings().sampleRate) || 48000;
    return {
      nom: mena,
      comença: function () {
        var L = [];
        m = new MediaRecorder(f, { mimeType: mena, audioBitsPerSecond: 192000 });
        fi = new Promise(function (si, no) {
          m.onstop = function () {
            si(new Blob(L, { type: mena }));
          };
          m.onerror = function () {
            no(new Error('gravadora'));
          };
        });
        m.ondataavailable = function (e) {
          if (e.data && e.data.size) L.push(e.data);
        };
        m.start(1000);
      },
      para: function () {
        if (m.state !== 'inactive') m.stop();
        var p = fi;
        m = fi = null;
        return p
          .then(function (b) {
            return b.arrayBuffer();
          })
          .then(function (b) {
            return descodifica(b, freq);
          })
          .then(function (a) {
            return { x: mono(a, 0, a.length), freq: a.sampleRate };
          });
      }
    };
  }
  // Sense comprimir, si es pot. Cada mena es prova amb un tros curt: hi ha navegadors que graven coses que després no
  // saben llegir
  var MENES = ['audio/webm;codecs=pcm', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'],
    bona = null;
  function triaMena(f, i) {
    if (bona) return Promise.resolve(ambFitxer(f, bona));
    i = i || 0;
    while (window.MediaRecorder && i < MENES.length && !MediaRecorder.isTypeSupported(MENES[i])) i++;
    if (!window.MediaRecorder || i >= MENES.length) return ambMostres(f);
    return Promise.resolve()
      .then(function () {
        var g = ambFitxer(f, MENES[i]);
        g.comença();
        return espera(300).then(g.para);
      })
      .then(function (r) {
        if (r.x.length < 0.1 * r.freq) throw new Error('buit');
        bona = MENES[i];
        return ambFitxer(f, bona);
      })
      .catch(function () {
        return triaMena(f, i + 1);
      });
  }
  function ambMostres(f) {
    var C = window.AudioContext || window.webkitAudioContext,
      ctx = new C(),
      font = ctx.createMediaStreamSource(f),
      trossos = [],
      n = 0,
      grava = false,
      node = null,
      nom = 'worklet',
      mut = ctx.createGain();
    mut.gain.value = 0;
    function rep(x) {
      if (grava) {
        trossos.push(x);
        n += x.length;
      }
    }
    function antic() {
      nom = 'script';
      node = ctx.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = function (e) {
        rep(new Float32Array(e.inputBuffer.getChannelData(0)));
      };
    }
    var codi =
      'registerProcessor("grava", class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(2048); this.n = 0; } process(e) { const x = e[0][0]; if (x) for (let i = 0; i < x.length; i++) { this.b[this.n++] = x[i]; if (this.n === 2048) { this.port.postMessage(this.b); this.b = new Float32Array(2048); this.n = 0; } } return true; } });';
    return (
      ctx.audioWorklet
        ? ctx.audioWorklet
            .addModule(URL.createObjectURL(new Blob([codi], { type: 'application/javascript' })))
            .then(function () {
              node = new AudioWorkletNode(ctx, 'grava');
              node.port.onmessage = function (e) {
                rep(e.data);
              };
            })
            .catch(antic)
        : Promise.resolve(antic())
    )
      .then(function () {
        font.connect(node);
        node.connect(mut);
        mut.connect(ctx.destination);
        return ctx.resume ? ctx.resume() : null;
      })
      .then(function () {
        return {
          nom: nom,
          comença: function () {
            trossos = [];
            n = 0;
            grava = true;
          },
          para: function () {
            grava = false;
            var x = new Float32Array(n),
              p = 0;
            trossos.forEach(function (t) {
              x.set(t, p);
              p += t.length;
            });
            try {
              ctx.close();
            } catch (e) {
              /* ja tancat */
            }
            return Promise.resolve({ x: x, freq: ctx.sampleRate });
          }
        };
      });
  }

  // El volum per a la pantalla (0–1). Va a part de la gravació: si s'encalla, no se'n perd res
  function mesura(f, nivell) {
    var C = window.AudioContext || window.webkitAudioContext,
      ctx,
      an,
      b,
      rel;
    try {
      ctx = new C({ latencyHint: 'playback' });
      an = ctx.createAnalyser();
      an.fftSize = 2048;
      b = new Float32Array(an.fftSize);
      an.getFloatTimeDomainData(b);
      ctx.createMediaStreamSource(f).connect(an);
      if (ctx.resume) ctx.resume();
    } catch (e) {
      return function () {
        /* sense mesurador */
      };
    }
    rel = setInterval(function () {
      an.getFloatTimeDomainData(b);
      var s = 0,
        i;
      for (i = 0; i < b.length; i++) s += b[i] * b[i];
      nivell(Math.min(1, Math.sqrt(s / b.length) * 5));
    }, 60);
    return function () {
      clearInterval(rel);
      try {
        ctx.close();
      } catch (e) {
        /* ja tancat */
      }
    };
  }
  // Que la pantalla no s'apagui: mentre es grava, mentre sona una cançó i a la vista «Al piano»
  function despert() {
    var w = null,
      viu = true;
    function demana() {
      if (viu && navigator.wakeLock && document.visibilityState === 'visible')
        navigator.wakeLock
          .request('screen')
          .then(function (x) {
            if (viu) w = x;
            else x.release();
          })
          .catch(function () {
            /* s'apagarà quan toqui */
          });
    }
    demana();
    document.addEventListener('visibilitychange', demana);
    return function () {
      viu = false;
      document.removeEventListener('visibilitychange', demana);
      if (w)
        w.release().catch(function () {
          /* ja estava deixat */
        });
    };
  }

  // El color del so: el nivell de cada terç d'octava, de 50 Hz a 10 kHz, en dB per sota del més fort. Per comparar
  // gravacions i veure si el so ha arribat com per telèfon (res per sobre de 4 o de 8 kHz). x: mostres a FREQ
  function espectre(x) {
    var N = 4096,
      S = H.senyal,
      fft = S.creaFFT(N),
      w = S.hann(N),
      m = new Float64Array(N / 2),
      P = new Float64Array(N / 2),
      i,
      k,
      R = [],
      max = 0;
    for (i = 0; i + N <= x.length; i += N) {
      fft(x, i, w, m, N / 2);
      for (k = 0; k < N / 2; k++) P[k] += m[k] * m[k];
    }
    for (i = -13; i <= 10; i++) {
      var f = 1000 * Math.pow(2, i / 3),
        a = Math.round((f * Math.pow(2, -1 / 6) * N) / FREQ),
        b = Math.max(a + 1, Math.round((f * Math.pow(2, 1 / 6) * N) / FREQ)),
        s = 0;
      for (k = a; k < b && k < N / 2; k++) s += P[k];
      R.push(s);
      max = Math.max(max, s);
    }
    return R.map(function (s) {
      return max ? Math.max(-99, Math.round((10 * Math.log(s / max + 1e-12)) / Math.LN10)) : 0;
    });
  }

  // Torna una promesa amb { comença(), segons(), atura() → promesa de { mostres, freq, ajustos }, tanca(), tallat };
  // nivell(v) rep el volum (0–1). tallat: el que posi aquí qui el fa servir es crida si el sistema tanca el micròfon a
  // mitja gravació. ajustos: vegeu «so» a motor/json.js
  function micro(nivell) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
      return Promise.reject(new Error('sense-micro'));
    mena('play-and-record');
    return obreMicro().then(function (o) {
      var f = o.flux,
        pista = f.getAudioTracks()[0],
        aj = pista.getSettings ? pista.getSettings() : {};
      return triaMena(f)
        .then(function (g) {
          var t0 = 0,
            para = mesura(
              f,
              nivell ||
                function () {
                  /* ningú no el mira */
                }
            ),
            dorm = despert(),
            r;
          function tanca() {
            pista.onended = null;
            treu(f);
            para();
            dorm();
            mena('playback');
          }
          pista.onended = function () {
            if (r.tallat) r.tallat();
          };
          r = {
            tallat: null,
            tanca: tanca,
            comença: function () {
              g.comença();
              t0 = performance.now();
            },
            segons: function () {
              return t0 ? (performance.now() - t0) / 1000 : 0;
            },
            atura: function () {
              var t = r.segons(),
                p = g.para();
              tanca();
              return p.then(function (s) {
                var y = H.senyal.remostreja(s.x, s.freq, FREQ),
                  n = s.x.length,
                  sat = H.senyal.saturat(s.x);
                allibera(s.x);
                return {
                  mostres: y,
                  freq: FREQ,
                  ajustos: {
                    saturat: Math.round(1e4 * sat) / 1e4,
                    eco: aj.echoCancellation,
                    soroll: aj.noiseSuppression,
                    guany: aj.autoGainControl,
                    freq: s.freq,
                    gravadora: g.nom,
                    microfon: pista.label,
                    microfons: o.noms,
                    perdut: Math.round(1000 * (t - n / s.freq)),
                    espectre: espectre(y)
                  }
                };
              });
            }
          };
          return r;
        })
        .catch(function (e) {
          treu(f);
          mena('playback');
          throw e;
        });
    });
  }

  // ── Quantes cançons hi ha ────────────────────────────────
  // Hi ha qui en grava unes quantes de seguides. Analitzades com si fossin una de sola, el centre i les parts de l'una
  // es barregen amb els de les altres.
  // Les separa un silenci: SILENCI dB per sota del nivell típic. Si dura LLARG segons i és ben fondo, sempre. Si no,
  // pot ser una parada de dins d'una cançó: només compta si a banda i banda les notes i el color del so són prou
  // diferents (PES_CANVI, ajustat amb les 34 gravacions de David).
  // C: els canals. Torna [[segon on comença, segon on acaba], …]; si n'hi ha una de sola, de 0 al final
  var SILENCI = 20,
    FONDO = 28,
    CURT = 1,
    LLARG = 2.5,
    MINIM = 40,
    PES_CANVI = [-5.3, 0.86, -0.3];
  function cançons(C, freq) {
    var P = Math.round(freq / 20),
      n = Math.floor(C[0].length / P),
      L = new Float32Array(n),
      S = [],
      i,
      j,
      c,
      s,
      u; // finestres de 50 ms
    for (i = 0; i < n; i++) {
      s = 0;
      for (c = 0; c < C.length; c++) for (j = i * P; j < (i + 1) * P; j++) s += C[c][j] * C[c][j];
      L[i] = (10 * Math.log(s / P + 1e-12)) / Math.LN10;
    }
    var m = Float32Array.from(L).sort()[n >> 1];
    for (i = 0; i < n; i++)
      if (L[i] < m - SILENCI) {
        u = S[S.length - 1];
        if (u && i - u.b <= 10) u.b = i + 1;
        else S.push((u = { a: i, b: i + 1, fons: 0 }));
        if (L[i] < m - FONDO) u.fons++;
      }
    S = S.filter(function (u) {
      return u.b - u.a >= 20 * CURT;
    });
    function trossos() {
      var T = [],
        a = 0;
      S.forEach(function (u) {
        T.push([a, u.a]);
        a = u.b;
      });
      T.push([a, n]);
      return T;
    }
    // Un tros més curt que una cançó s'ajunta amb el del costat, pel silenci més curt dels dos
    for (;;) {
      var T = trossos(),
        k = 0;
      T.forEach(function (t, i) {
        if (t[1] - t[0] < T[k][1] - T[k][0]) k = i;
      });
      if (!S.length || T[k][1] - T[k][0] >= 20 * MINIM) break;
      S.splice(!k ? 0 : k === S.length || S[k - 1].b - S[k - 1].a < S[k].b - S[k].a ? k - 1 : k, 1);
    }
    for (i = S.length - 1; i >= 0; i--) {
      u = S[i];
      T = trossos();
      if ((u.b - u.a < 20 * LLARG || u.fons < 20) && !canvia(C, freq, T[i], T[i + 1])) S.splice(i, 1);
    }
    return trossos().map(function (t, i, T) {
      return [i ? Math.max(0, t[0] / 20 - 0.2) : 0, i < T.length - 1 ? t[1] / 20 + 0.2 : C[0].length / freq];
    });
  }
  // Són dues cançons diferents? Es miren fins a 40 s de cada banda. a, b: en finestres de 50 ms
  function canvia(C, freq, a, b) {
    var N = Math.pow(2, Math.round(Math.log(0.37 * freq) / Math.LN2)),
      fft = H.senyal.creaFFT(N),
      w = H.senyal.hann(N),
      g = new Float64Array(N / 2),
      x = new Float32Array(N);
    function perfil(t0, t1) {
      var Q = new Float64Array(12),
        B = new Float64Array(19),
        q,
        p,
        i,
        c,
        k,
        e,
        s,
        n = 0,
        f = freq / N;
      for (p = Math.round(t0 * freq); p + N <= Math.min(C[0].length, t1 * freq); p += N) {
        for (i = 0; i < N; i++) {
          x[i] = 0;
          for (c = 0; c < C.length; c++) x[i] += C[c][p + i];
        }
        fft(x, 0, w, g, N / 2);
        for (e = 0, k = Math.ceil(60 / f); k * f < 4838; k++) e += g[k] * g[k];
        if (e < 1e-9) continue;
        n++;
        q = new Float64Array(12);
        for (k = Math.ceil(65 / f); k * f < 2000; k++)
          if (g[k] >= g[k - 1] && g[k] > g[k + 1])
            q[(Math.round((12 * Math.log((k * f) / 440)) / Math.LN2) + 1200) % 12] += g[k];
        for (s = 1e-9, i = 0; i < 12; i++) s += q[i] * q[i];
        for (i = 0; i < 12; i++) Q[i] += q[i] / Math.sqrt(s);
        for (k = Math.ceil(60 / f); k * f < 4838; k++)
          B[Math.min(18, Math.floor((3 * Math.log((k * f) / 60)) / Math.LN2))] += (g[k] * g[k]) / e;
      }
      for (s = 0, i = 0; i < 12; i++) s += Q[i] / 12;
      for (e = 1e-9, i = 0; i < 12; i++) {
        Q[i] -= s;
        e += Q[i] * Q[i];
      }
      for (i = 0; i < 12; i++) Q[i] /= Math.sqrt(e);
      return {
        notes: Q,
        color: B.map(function (v) {
          return (10 * Math.log(v / (n || 1) + 1e-5)) / Math.LN10;
        })
      };
    }
    var u = perfil(Math.max(a[0], a[1] - 800) / 20, a[1] / 20),
      v = perfil(b[0] / 20, Math.min(b[1], b[0] + 800) / 20),
      z = 0,
      d = 0,
      i;
    for (i = 0; i < 12; i++) z += u.notes[i] * v.notes[i];
    for (i = 0; i < 19; i++) d += Math.pow(u.color[i] - v.color[i], 2) / 19;
    return PES_CANVI[0] * z + PES_CANVI[1] * Math.sqrt(d) + PES_CANVI[2] > 0;
  }

  // Fitxer d'àudio → mostres. De cada cançó, es queda amb els primers «max» segons
  // Si n'hi ha més d'una, torna { cançons: [{ t0, t1, y: mostres de 16 bits }], freq, durada }: vint minuts fan 55 MB,
  // i el fitxer descomprimit ja no cal
  function fitxer(f, max) {
    return f.arrayBuffer().then(function (b) {
      var C = window.AudioContext || window.webkitAudioContext,
        ctx = new C();
      return new Promise(function (si, no) {
        var p = ctx.decodeAudioData(b, si, no);
        if (p && p.then) p.then(si, no);
      }).then(function (a) {
        try {
          ctx.close();
        } catch (e) {
          /* res */
        }
        var F = a.sampleRate,
          K = [],
          i;
        for (i = 0; i < a.numberOfChannels; i++) K.push(a.getChannelData(i));
        var T = cançons(K, F),
          R = [];
        function tros(t0, t1) {
          var i0 = Math.round(t0 * F),
            x = mono(a, i0, Math.min(a.length, Math.round(t1 * F), i0 + Math.floor(max * F))),
            y = H.senyal.remostreja(x, F, FREQ);
          if (K.length > 1) allibera(x);
          return y;
        }
        if (T.length < 2) {
          var y = tros(0, a.duration);
          allibera(K[0]);
          return {
            mostres: y,
            freq: FREQ,
            durada: a.duration,
            retallat: a.duration > max,
            ajustos: { espectre: espectre(y) }
          };
        }
        return T.reduce(function (cua, t) {
          return cua.then(function () {
            R.push({ t0: t[0], t1: t[1], y: enters(tros(t[0], t[1])) });
            return espera(0);
          });
        }, Promise.resolve()).then(function () {
          K.forEach(allibera);
          return { cançons: R, freq: FREQ, durada: a.duration };
        });
      });
    });
  }
  // De mostres (−1 a 1) a enters de 16 bits, i a l'inrevés
  function enters(x) {
    var y = new Int16Array(x.length),
      i;
    for (i = 0; i < y.length; i++) y[i] = Math.max(-1, Math.min(1, x[i])) * 32767;
    return y;
  }
  function decimals(y) {
    var x = new Float32Array(y.length),
      i;
    for (i = 0; i < x.length; i++) x[i] = y[i] / 32767;
    return x;
  }

  function wav(x, freq) {
    var b = new ArrayBuffer(44 + 2 * x.length),
      v = new DataView(b),
      i,
      s;
    function t(p, q) {
      for (var j = 0; j < q.length; j++) v.setUint8(p + j, q.charCodeAt(j));
    }
    t(0, 'RIFF');
    v.setUint32(4, 36 + 2 * x.length, true);
    t(8, 'WAVEfmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, freq, true);
    v.setUint32(28, 2 * freq, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    t(36, 'data');
    v.setUint32(40, 2 * x.length, true);
    for (i = 0; i < x.length; i++) {
      s = x[i] < -1 ? -1 : x[i] > 1 ? 1 : x[i];
      v.setInt16(44 + 2 * i, s * 32767, true);
    }
    return new Blob([b], { type: 'audio/wav' });
  }

  // ── Síntesi ──────────────────────────────────────────────
  // Suma a y una nota (MIDI) entre t0 i t1, amb quatre harmònics que s'apaguen
  function nota(y, midi, t0, t1, vol, lent) {
    if (t1 <= 0 || t0 * FREQ >= y.length) return;
    var f = 440 * Math.pow(2, (midi - 69) / 12),
      a = Math.max(0, Math.round(t0 * FREQ)),
      b = Math.min(y.length, Math.round((t1 + 0.06) * FREQ)),
      fi = Math.round(t1 * FREQ),
      pes = [1, 0.45, 0.22, 0.1];
    for (var h = 1; h <= 4; h++) {
      var w = (2 * Math.PI * f * h) / FREQ;
      if (f * h > FREQ * 0.45) break;
      var c = 2 * Math.cos(w),
        s1 = -Math.sin(w),
        s2 = -Math.sin(2 * w),
        e = vol * pes[h - 1],
        k = Math.exp(-h / (lent * FREQ)),
        i,
        s; // oscil·lador recursiu
      for (i = a; i < b; i++) {
        s = c * s1 - s2;
        s2 = s1;
        s1 = s;
        e *= k;
        y[i] += s * e * Math.min(1, (i - a) / 110) * (i > fi ? 1 - (i - fi) / (b - fi) : 1);
      }
    }
  }
  var TIPUS = [
    [0, 4, 7],
    [0, 3, 7],
    [0, 3, 6]
  ];
  function acord(y, a, t0, t1, vol, matis, baix) {
    if (a < 0) return;
    var r = a % 12,
      q = TIPUS[Math.floor(a / 12)].slice(),
      m = matis || '',
      f = (r + H.graus.interval(a, baix || 0, m)) % 12;
    if (/sus4|11/.test(m)) q[1] = 5;
    if (/sus2/.test(m)) q[1] = 2;
    if (/maj/.test(m)) q.push(11);
    else if (/^(7|9|11|13)/.test(m)) q.push(10);
    if (/9|11/.test(m)) q.push(2);
    if (/^6/.test(m)) q.push(9);
    nota(y, 36 + (f < 5 ? f + 12 : f), t0, t1, vol * 0.9, 1.6);
    q.forEach(function (i) {
      nota(y, 60 + ((((r + i) % 12) + 5) % 12) - 5, t0, t1, vol * 0.6, 1.2);
    });
  }
  // Un acord de dur segons, per tocar-lo quan calgui (js/reproductor.js), i el cop de cada pulsació; u: la primera del
  // compàs
  function sintetitza(a, matis, baix, dur) {
    var y = new Float32Array(Math.ceil((dur + 0.08) * FREQ));
    acord(y, a, 0, dur, 1, matis, baix);
    return y;
  }
  // Una nota sola (MIDI), amb la seva octava de sota: el teclat del qüestionari
  function sola(n) {
    var y = new Float32Array(Math.round(2.3 * FREQ));
    nota(y, n, 0, 2.2, 1, 1.3);
    nota(y, n - 12, 0, 2.2, 0.8, 1.5);
    return y;
  }
  var clics = {};
  function clic(u) {
    if (!clics[u])
      nota((clics[u] = new Float32Array(Math.round(0.12 * FREQ))), u ? 96 : 84, 0, 0.05, u ? 0.5 : 0.25, 0.03);
    return clics[u];
  }
  // Un sol acord, per provar-lo d'oïda
  var solt = null;
  function toca(a, matis, baix) {
    var y = new Float32Array(FREQ * 1.6);
    acord(y, a, 0.02, 1.5, 0.22, matis, baix);
    if (!solt) solt = new Audio();
    if (solt.src) URL.revokeObjectURL(solt.src);
    if (!document.body.classList.contains('amb-video')) mena('playback');
    solt.src = URL.createObjectURL(wav(y, FREQ));
    solt.play().catch(function () {
      /* cal un toc abans */
    });
  }

  H.so = {
    FREQ: FREQ,
    quinMicro: quinMicro,
    espectre: espectre,
    micro: micro,
    fitxer: fitxer,
    cançons: cançons,
    enters: enters,
    decimals: decimals,
    despert: despert,
    wav: wav,
    sintetitza: sintetitza,
    sola: sola,
    clic: clic,
    toca: toca
  };
})((window.HARMONIA = window.HARMONIA || {}));
