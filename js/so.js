// ════════════════════════════════════════════════════════
// js/so.js — Gravar, llegir fitxers i sintetitzar els acords
//
// Tot l'àudio es guarda en un sol canal i a 22.050 Hz (H.so.FREQ). Mai no surt del navegador.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var FREQ = 22050;

  function mena(m) { try { if (navigator.audioSession) navigator.audioSession.type = m; } catch (e) { /* només Safari */ } }

  // ── Micròfon ─────────────────────────────────────────────
  // Demana el so cru: l'eco, el soroll i el guany automàtics estan pensats per a la veu i es mengen la música.
  // Torna una promesa amb { comença(), atura() → {mostres, freq, ajustos}, tanca(), rellotge() }; nivell(v) rep el volum (0–1).
  function micro(nivell) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('sense-micro'));
    mena('play-and-record');
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }).then(function (flux) {
      var C = window.AudioContext || window.webkitAudioContext, ctx = new C(), font = ctx.createMediaStreamSource(flux), trossos = [], n = 0, grava = false, node = null, mut = ctx.createGain(); mut.gain.value = 0;
      function rep(x) { var s = 0; for (var i = 0; i < x.length; i++) s += x[i] * x[i]; if (nivell) nivell(Math.min(1, Math.sqrt(s / x.length) * 5)); if (grava) { trossos.push(x); n += x.length; } }
      function antic() { node = ctx.createScriptProcessor(4096, 1, 1); node.onaudioprocess = function (e) { rep(new Float32Array(e.inputBuffer.getChannelData(0))); }; }
      function connecta() { font.connect(node); node.connect(mut); mut.connect(ctx.destination); }
      var codi = 'registerProcessor("grava", class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(2048); this.n = 0; } process(e) { const x = e[0][0]; if (x) for (let i = 0; i < x.length; i++) { this.b[this.n++] = x[i]; if (this.n === 2048) { this.port.postMessage(this.b); this.b = new Float32Array(2048); this.n = 0; } } return true; } });';
      var prep = ctx.audioWorklet ? ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([codi], { type: 'application/javascript' }))).then(function () { node = new AudioWorkletNode(ctx, 'grava'); node.port.onmessage = function (e) { rep(e.data); }; }).catch(antic) : Promise.resolve(antic());
      return prep.then(function () { connecta(); return ctx.resume ? ctx.resume() : null; }).then(function () {
        var pista = flux.getAudioTracks()[0], aj = pista.getSettings ? pista.getSettings() : {};
        function tanca() { flux.getTracks().forEach(function (t) { t.stop(); }); try { ctx.close(); } catch (e) { /* ja tancat */ } mena('playback'); }
        return {
          comença: function () { trossos = []; n = 0; grava = true; },
          segons: function () { return n / ctx.sampleRate; },
          tanca: tanca,
          atura: function () {
            grava = false; var x = new Float32Array(n), p = 0; trossos.forEach(function (t) { x.set(t, p); p += t.length; });
            tanca(); return { mostres: H.senyal.remostreja(x, ctx.sampleRate, FREQ), freq: FREQ, ajustos: { saturat: Math.round(1e4 * H.senyal.saturat(x)) / 1e4, eco: aj.echoCancellation, soroll: aj.noiseSuppression, guany: aj.autoGainControl, freq: ctx.sampleRate } };
          }
        };
      });
    });
  }

  // Fitxer d'àudio → mostres. Es queda amb els primers «max» segons
  function fitxer(f, max) {
    return f.arrayBuffer().then(function (b) {
      var C = window.AudioContext || window.webkitAudioContext, ctx = new C();
      return new Promise(function (si, no) { var p = ctx.decodeAudioData(b, si, no); if (p && p.then) p.then(si, no); }).then(function (a) {
        var n = Math.min(a.length, Math.floor(max * a.sampleRate)), x = new Float32Array(n), c, i;
        for (c = 0; c < a.numberOfChannels; c++) { var d = a.getChannelData(c); for (i = 0; i < n; i++) x[i] += d[i] / a.numberOfChannels; }
        try { ctx.close(); } catch (e) { /* res */ }
        return { mostres: H.senyal.remostreja(x, a.sampleRate, FREQ), freq: FREQ, retallat: a.duration > max };
      });
    });
  }

  function wav(x, freq) {
    var b = new ArrayBuffer(44 + 2 * x.length), v = new DataView(b), i, s;
    function t(p, q) { for (var j = 0; j < q.length; j++) v.setUint8(p + j, q.charCodeAt(j)); }
    t(0, 'RIFF'); v.setUint32(4, 36 + 2 * x.length, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, freq, true); v.setUint32(28, 2 * freq, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, 2 * x.length, true);
    for (i = 0; i < x.length; i++) { s = x[i] < -1 ? -1 : x[i] > 1 ? 1 : x[i]; v.setInt16(44 + 2 * i, s * 32767, true); }
    return new Blob([b], { type: 'audio/wav' });
  }

  // ── Síntesi ──────────────────────────────────────────────
  // Suma a y una nota (MIDI) entre t0 i t1, amb quatre harmònics que s'apaguen
  function nota(y, midi, t0, t1, vol, lent) {
    if (t1 <= 0 || t0 * FREQ >= y.length) return;
    var f = 440 * Math.pow(2, (midi - 69) / 12), a = Math.max(0, Math.round(t0 * FREQ)), b = Math.min(y.length, Math.round((t1 + 0.06) * FREQ)), fi = Math.round(t1 * FREQ), pes = [1, 0.45, 0.22, 0.1];
    for (var h = 1; h <= 4; h++) {
      var w = 2 * Math.PI * f * h / FREQ; if (f * h > FREQ * 0.45) break;
      var c = 2 * Math.cos(w), s1 = -Math.sin(w), s2 = -Math.sin(2 * w), e = vol * pes[h - 1], k = Math.exp(-h / (lent * FREQ)), i, s;      // oscil·lador recursiu
      for (i = a; i < b; i++) { s = c * s1 - s2; s2 = s1; s1 = s; e *= k; y[i] += s * e * Math.min(1, (i - a) / 110) * (i > fi ? 1 - (i - fi) / (b - fi) : 1); }
    }
  }
  var TIPUS = [[0, 4, 7], [0, 3, 7], [0, 3, 6]];
  function acord(y, a, t0, t1, vol, matis, baix) {
    if (a < 0) return; var r = a % 12, q = TIPUS[Math.floor(a / 12)].slice(), m = matis || '', f = (r + H.graus.interval(a, baix || 0, m)) % 12;
    if (/sus4|11/.test(m)) q[1] = 5; if (/sus2/.test(m)) q[1] = 2; if (/maj/.test(m)) q.push(11); else if (/^(7|9|11|13)/.test(m)) q.push(10); if (/9|11/.test(m)) q.push(2); if (/^6/.test(m)) q.push(9);
    nota(y, 36 + (f < 5 ? f + 12 : f), t0, t1, vol * 0.9, 1.6);
    q.forEach(function (i) { nota(y, 60 + ((r + i) % 12 + 5) % 12 - 5, t0, t1, vol * 0.6, 1.2); });
  }
  // Torna un WAV amb la gravació, els acords de la peça o totes dues coses. mena: 'canço' | 'tot' | 'acords' | 'pols'
  // t0 i t1 (opcionals): només aquell tros, per sentir un compàs de seguida · final: un acord que sona sol quan s'acaba el tros
  function munta(gravacio, peça, mena, t0, t1, final) {
    var d = t0 || 0, x = t1 ? gravacio.mostres.subarray(Math.max(0, Math.round(d * FREQ)), Math.round(t1 * FREQ)) : gravacio.mostres, cua = final === undefined ? 0 : 1.9, y = new Float32Array(x.length + Math.round(cua * FREQ)), i, s = 0, max = 0.01;
    for (i = 0; i < x.length; i++) { s += x[i] * x[i]; if (Math.abs(x[i]) > max) max = Math.abs(x[i]); }
    var rms = Math.sqrt(s / x.length) / max, g = (mena === 'acords' ? 0 : mena === 'canço' ? 0.95 : 0.6) / max;
    if (mena === 'tot' || mena === 'acords') H.graella.compassos(peça).forEach(function (c) { H.graella.trossos(peça, c).forEach(function (t) { acord(y, t.a, peça.temps[t.b0] - d, peça.temps[t.b1] - d, mena === 'tot' ? 0.09 + 0.25 * rms : 0.2, peça.matis && peça.matis[t.b0], peça.baix && peça.baix[t.b0]); }); });
    if (mena === 'pols') for (i = 0; i < peça.acord.length; i++) { var u = (i + peça.fase) % peça.compas === 0; nota(y, u ? 96 : 84, peça.temps[i] - d, peça.temps[i] - d + 0.05, u ? 0.5 : 0.25, 0.03); }
    if (g) for (i = 0; i < x.length; i++) y[i] += x[i] * g * (cua ? Math.min(1, (x.length - i) / (0.4 * FREQ)) : 1);
    if (cua) acord(y, final, x.length / FREQ + 0.15, x.length / FREQ + 1.7, 0.24);
    return wav(y, FREQ);
  }
  // Un sol acord, per provar-lo d'oïda
  var solt = null;
  function toca(a, matis, baix) { var y = new Float32Array(FREQ * 1.6); acord(y, a, 0.02, 1.5, 0.22, matis, baix); if (!solt) solt = new Audio(); if (solt.src) URL.revokeObjectURL(solt.src); mena('playback'); solt.src = URL.createObjectURL(wav(y, FREQ)); solt.play().catch(function () { /* cal un toc abans */ }); }

  H.so = { FREQ: FREQ, micro: micro, fitxer: fitxer, wav: wav, munta: munta, toca: toca };
})(window.HARMONIA = window.HARMONIA || {});
