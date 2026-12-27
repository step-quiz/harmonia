// ════════════════════════════════════════════════════════
// js/youtube.js — Un vídeo de YouTube incrustat
//
// La pàgina no pot llegir el so del vídeo (és d'un altre web): el fa sonar i l'escolta amb el micròfon.
// Normes de YouTube que s'han de respectar: el reproductor s'ha de veure sencer (mínim 200 × 200 px),
// sense res a sobre, i no se'n pot baixar ni separar l'àudio.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var api = null;

  function carrega() {
    if (api) return api;
    api = new Promise(function (si, no) {
      if (window.YT && window.YT.Player) return si();
      window.onYouTubeIframeAPIReady = function () { si(); };
      var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = function () { api = null; no(new Error('sense-youtube')); }; document.head.appendChild(s);
    });
    return api;
  }

  // «1:05», «65», «1m5s» → segons
  function segons(t) {
    var s = String(t || '').trim(), m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:[.,]\d+)?)s?)?$/.exec(s);
    if (/^\d+(:\d{1,2}){1,2}([.,]\d+)?$/.test(s)) return s.replace(',', '.').split(':').reduce(function (a, b) { return a * 60 + parseFloat(b); }, 0);
    return m && s ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + parseFloat((m[3] || '0').replace(',', '.')) : 0;
  }
  function rellotge(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // Adreça de YouTube → { id, inici } o null
  function llegeix(url) {
    var s = String(url || '').trim(), m = /(?:youtu\.be\/|\/shorts\/|\/embed\/|\/live\/|[?&]v=)([\w-]{11})/.exec(s) || /^([\w-]{11})$/.exec(s), t = /[?&#](?:t|start)=([\dhms:]+)/.exec(s);
    return m ? { id: m[1], inici: t ? segons(t[1]) : 0 } : null;
  }

  // Posa el vídeo dins d'el. Torna una promesa amb { jugador, toca(s), atura(), temps() }. avisa(estat): 'toca' | 'pausa' | 'final' | 'error'
  function posa(el, id, inici, avisa) {
    return carrega().then(function () {
      return new Promise(function (si) {
        el.innerHTML = ''; var d = document.createElement('div'); el.appendChild(d);
        var j = new window.YT.Player(d, {
          videoId: id, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', playerVars: { start: Math.floor(inici), playsinline: 1, rel: 0 },
          events: {
            onReady: function () { si({ jugador: j, toca: function (s) { j.seekTo(s, true); j.playVideo(); }, atura: function () { j.pauseVideo(); }, temps: function () { return j.getCurrentTime(); } }); },
            onStateChange: function (e) { avisa(e.data === 1 ? 'toca' : e.data === 2 ? 'pausa' : e.data === 0 ? 'final' : ''); },
            onError: function (e) { avisa('error', e.data); }
          }
        });
      });
    });
  }

  H.youtube = { llegeix: llegeix, segons: segons, rellotge: rellotge, posa: posa };
})(window.HARMONIA = window.HARMONIA || {});
