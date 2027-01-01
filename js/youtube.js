// ════════════════════════════════════════════════════════
// js/youtube.js — Un vídeo de YouTube incrustat
//
// La pàgina no pot llegir el so del vídeo (és d'un altre web): el fa sonar i l'escolta amb el micròfon.
// Normes de YouTube que s'han de respectar: el reproductor s'ha de veure sencer (mínim 200 × 200 px), sense res a
// sobre, i no se'n pot baixar ni separar l'àudio.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var api = null;

  function carrega() {
    if (api) return api;
    api = new Promise(function (si, no) {
      if (window.YT && window.YT.Player) return si();
      window.onYouTubeIframeAPIReady = function () {
        si();
      };
      var s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = function () {
        api = null;
        no(new Error('sense-youtube'));
      };
      document.head.appendChild(s);
    });
    return api;
  }

  // «1:05», «65», «1m5s» → segons
  function segons(t) {
    var s = String(t || '').trim(),
      m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:[.,]\d+)?)s?)?$/.exec(s);
    if (/^\d+(:\d{1,2}){1,2}([.,]\d+)?$/.test(s))
      return s
        .replace(',', '.')
        .split(':')
        .reduce(function (a, b) {
          return a * 60 + parseFloat(b);
        }, 0);
    return m && s ? +(m[1] || 0) * 3600 + +(m[2] || 0) * 60 + parseFloat((m[3] || '0').replace(',', '.')) : 0;
  }
  function rellotge(s) {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  // Adreça de YouTube → { id, inici } o null
  function llegeix(url) {
    var s = String(url || '').trim(),
      m = /(?:youtu\.be\/|\/shorts\/|\/embed\/|\/live\/|[?&]v=)([\w-]{11})/.exec(s) || /^([\w-]{11})$/.exec(s),
      t = /[?&#](?:t|start)=([\dhms:]+)/.exec(s);
    return m ? { id: m[1], inici: t ? segons(t[1]) : 0 } : null;
  }

  // Posa el vídeo dins d'el. Torna una promesa amb { jugador, toca(s), atura(), temps(), treu() }. avisa(estat): 'toca'
  // | 'pausa' | 'final' | 'carrega' (espera dades) | 'bloquejat' (el navegador vol que l'engegui el dit) | 'error' | ''
  // (encara no ha començat)
  function posa(el, id, inici, avisa) {
    return carrega().then(function () {
      return new Promise(function (si) {
        el.innerHTML = '';
        var d = document.createElement('div');
        el.appendChild(d);
        var j = new window.YT.Player(d, {
          videoId: id,
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          playerVars: { start: Math.floor(inici), playsinline: 1, rel: 0 },
          events: {
            onReady: function () {
              si({
                jugador: j,
                toca: function (s) {
                  j.seekTo(s, true);
                  j.playVideo();
                },
                atura: function () {
                  j.pauseVideo();
                },
                temps: function () {
                  return j.getCurrentTime();
                },
                treu: function () {
                  try {
                    j.destroy();
                  } catch (e) {
                    /* ja no hi era */
                  }
                }
              });
            },
            onStateChange: function (e) {
              avisa(
                e.data === 1 ? 'toca' : e.data === 2 ? 'pausa' : e.data === 0 ? 'final' : e.data === 3 ? 'carrega' : ''
              );
            },
            onAutoplayBlocked: function () {
              avisa('bloquejat');
            },
            onError: function (e) {
              avisa('error', e.data);
            }
          }
        });
      });
    });
  }

  // Títol del vídeo i nom del canal → { titol, artista }. «Bruno Mars - The Lazy Song (Official Music Video)» → The
  // Lazy Song, Bruno Mars
  var SOBRA =
    /\b(official|oficial|video|v[ií]deo|videoclip|clip|audio|[àá]udio|lyrics?|letra|lletra|visuali[sz]er|remaster(ed)?|remasteri[sz]ed|hd|hq|4k|m\/v|mv)\b/i;
  function net(s) {
    return String(s || '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function pla(s) {
    return net(s)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z0-9]/g, '');
  }
  function separa(titol, canal) {
    var tema = / - Topic$/.test(canal || ''),
      c = net(canal).replace(/ - Topic$/, ''),
      t = net(
        String(titol || '').replace(/[(\[][^()\[\]]*[)\]]/g, function (x) {
          return SOBRA.test(x) ? ' ' : x;
        })
      ),
      m,
      a;
    if (/VEVO$/i.test(c)) c = c.replace(/\s*VEVO$/i, '').replace(/([a-zà-ÿ])([A-Z])/g, '$1 $2');
    c = net(c.replace(/\s+(official|oficial)$/i, ''));
    t = net(t.split(/\s+[|•]\s+/)[0]);
    t = net(
      t.replace(/\s+[-–—]\s+[^-–—]*$/, function (x) {
        return SOBRA.test(x) && (tema || /\s[-–—]\s/.test(t.slice(0, t.length - x.length))) ? '' : x;
      })
    );
    if (tema) return { titol: t, artista: c };
    m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t);
    if (!m) return { titol: t.replace(/^["«“](.+)["»”]$/, '$1'), artista: c };
    a = pla(m[2]) && pla(m[2]) === pla(c);
    return { titol: net(a ? m[1] : m[2]).replace(/^["«“](.+)["»”]$/, '$1'), artista: net(a ? m[2] : m[1]) };
  }
  // Demana a YouTube (oEmbed, sense clau) com es diu el vídeo. Si no es pot saber, torna null i els camps queden com
  // estaven
  var sabuts = {};
  function dades(id) {
    if (!id || !window.fetch) return Promise.resolve(null);
    if (!sabuts[id])
      sabuts[id] = window
        .fetch(
          'https://www.youtube.com/oembed?format=json&url=' +
            encodeURIComponent('https://www.youtube.com/watch?v=' + id)
        )
        .then(function (r) {
          if (!r.ok) throw 0;
          return r.json();
        })
        .then(function (o) {
          return o.title ? separa(o.title, o.author_name) : null;
        })
        .catch(function () {
          delete sabuts[id];
          return null;
        });
    return sabuts[id];
  }

  H.youtube = { separa: separa, dades: dades, llegeix: llegeix, segons: segons, rellotge: rellotge, posa: posa };
})((window.HARMONIA = window.HARMONIA || {}));
