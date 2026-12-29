// ════════════════════════════════════════════════════════
// js/video.js — El vídeo de YouTube fa de gravació quan ja no n'hi ha
//
// De les cançons gravades d'un vídeo no se'n desa l'àudio (les normes de YouTube no ho deixen): en tornar-les a obrir, la cançó se sent des del vídeo
// mateix, i el cursor i els acords el segueixen. L'instant 0 de la peça és el segon «inici» del vídeo. El fa servir H.taller.reproductor.
// El rellotge del vídeo arriba a batzegades (unes quatre vegades per segon) i sempre amb retard: la mesura bona és la més avançada de les últimes.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var RECORD = 2500;   // ms de mesures que es recorden

  // Un rellotge que encerta el segon del vídeo a partir de lectures endarrerides. ara: ms · llegeix(ara, segon llegit) → el segon d'ara, o null si encara no se sap
  function rellotge() {
    var M = [], vell = null;
    return {
      zero: function () { M = []; vell = null; },
      llegeix: function (ara, s) {
        if (s !== vell) { var d = s - ara / 1000, u = M[M.length - 1]; if (u && Math.abs(d - u[1]) > 1) M = []; vell = s; M.push([ara, d]); }   // si salta més d'un segon, algú ha mogut el vídeo
        while (M.length > 2 && ara - M[0][0] > RECORD) M.shift();
        return M.length < 2 ? null : ara / 1000 + Math.max.apply(null, M.map(function (m) { return m[1]; }));
      }
    };
  }

  // Posa el vídeo a la caixa. video: { id, inici } · falla(): no es pot obrir o no es deixa incrustar
  function obre(caixa, video, falla) {
    var j = null, estat = -1, mort = false, viu = false, demanat = null, vol = null, avis = 0, R = rellotge(), finestra = document.createElement('div'), diu = document.createElement('p'); caixa.innerHTML = ''; caixa.hidden = false; finestra.className = 'video'; diu.className = 'ajuda'; diu.setAttribute('role', 'status'); caixa.appendChild(finestra); caixa.appendChild(diu);
    document.body.classList.add('amb-video');
    var jo = {
      canvi: function () { /* el reproductor hi posa la seva: el vídeo ha començat a sonar o s'ha aturat, des d'aquí o des dels seus botons */ },
      hiEs: function () { return !mort; }, sona: function () { return !mort && viu; },   // també mentre espera dades
      // El segon de la peça que sona ara, o null si encara no se sap
      quan: function () {
        if (!j || estat !== 1) return null; var s = j.temps(); if (vol !== null) { if (Math.abs(s - vol) > 1.5) return null; vol = null; R.zero(); }   // després d'un salt, uns instants encara diu el segon d'abans
        var v = R.llegeix(performance.now(), s); return v === null ? null : v - video.inici;
      },
      toca: function (t) {
        if (mort) return; var q = caixa.getBoundingClientRect(); if (q.bottom > innerHeight - 70 && !document.body.classList.contains('amb-piano')) scrollTo({ top: scrollY + q.top - 8 });   // que es vegi sencer
        viu = true; demanat = Math.max(0, video.inici + t); clearTimeout(avis); diu.textContent = ''; if (!j) { diu.textContent = 'Obrint el vídeo…'; return; }
        vol = demanat; R.zero(); j.toca(demanat); if (estat === 1) demanat = null; else avis = setTimeout(function () { if (demanat !== null && estat !== 3) diu.textContent = 'Prem el botó de reproducció del vídeo.'; }, 1800);
      },
      atura: function () { clearTimeout(avis); demanat = null; viu = false; if (!mort && j && (estat === 1 || estat === 3)) j.atura(); },
      treu: function () { mort = true; clearTimeout(avis); if (j) j.treu(); caixa.innerHTML = ''; caixa.hidden = true; document.body.classList.remove('amb-video'); }
    };
    function malament() { if (mort) return; jo.treu(); falla(); }
    H.youtube.posa(finestra, video.id, video.inici, function (que) {
      if (mort) return; if (que === 'error') return malament();
      estat = que === 'toca' ? 1 : que === 'pausa' ? 2 : que === 'final' ? 0 : 3; if (estat !== 3) viu = estat === 1; if (estat === 1) { demanat = null; diu.textContent = ''; clearTimeout(avis); } R.zero(); if (estat !== 3) jo.canvi(viu);
    }).then(function (x) { if (mort) return x.treu(); j = x; if (demanat !== null) jo.toca(demanat - video.inici); }, malament);
    return jo;
  }

  H.video = { obre: obre, rellotge: rellotge };
})(window.HARMONIA = window.HARMONIA || {});
