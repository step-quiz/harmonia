// ════════════════════════════════════════════════════════
// js/magatzem.js — El que es desa en aquest navegador
//
//   localStorage.harmonia_solucions   llista de peces del mode ?solution=1 (sense àudio)
//   localStorage.harmonia_learn       llista de cançons resoltes al mode ?learn=1 (sense àudio)
//   IndexedDB «harmonia» / gravacions l'àudio de les cançons del mode learn, per tornar-les a analitzar amb un motor nou
// Safari ho esborra tot si passen set dies sense obrir el web: per això el JSON s'ha de copiar.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var memoria = {};
  function llista(clau) { if (memoria[clau]) return memoria[clau]; try { return JSON.parse(localStorage.getItem(clau)) || []; } catch (e) { return []; } }
  function desaLlista(clau, L) { try { localStorage.setItem(clau, JSON.stringify(L)); delete memoria[clau]; return true; } catch (e) { memoria[clau] = L; return false; } }

  function base() {
    return new Promise(function (si, no) {
      if (!window.indexedDB) return no(new Error('sense-base'));
      var r = indexedDB.open('harmonia', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('gravacions', { keyPath: 'id' }); }; r.onsuccess = function () { si(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  function opera(mode, fes) { return base().then(function (b) { return new Promise(function (si, no) { var t = b.transaction('gravacions', mode), r = fes(t.objectStore('gravacions')); t.oncomplete = function () { b.close(); si(r && r.result); }; t.onerror = t.onabort = function () { b.close(); no(t.error); }; }); }); }
  function desaAudio(id, g) { var y = new Int16Array(g.mostres.length); for (var i = 0; i < y.length; i++) y[i] = Math.max(-1, Math.min(1, g.mostres[i])) * 32767; return opera('readwrite', function (s) { return s.put({ id: id, freq: g.freq, y: y }); }); }
  function llegeixAudio(id) { return opera('readonly', function (s) { return s.get(id); }).then(function (r) { if (!r) return null; var x = new Float32Array(r.y.length); for (var i = 0; i < x.length; i++) x[i] = r.y[i] / 32767; return { mostres: x, freq: r.freq }; }); }
  function esborraAudio(id) { return opera('readwrite', function (s) { return s.delete(id); }); }

  H.magatzem = { llista: llista, desaLlista: desaLlista, desaAudio: desaAudio, llegeixAudio: llegeixAudio, esborraAudio: esborraAudio };
})(window.HARMONIA = window.HARMONIA || {});
