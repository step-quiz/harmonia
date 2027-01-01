// ════════════════════════════════════════════════════════
// js/video.js — El vídeo de YouTube fa de gravació quan ja no n'hi ha
//
// De les cançons gravades d'un vídeo no se'n desa l'àudio (les normes de YouTube no ho deixen): en tornar-les a obrir,
// la cançó se sent des del vídeo mateix, i el cursor i els acords el segueixen. L'instant 0 de la peça és el segon
// «inici» del vídeo. El fa servir js/reproductor.js.
// El rellotge del vídeo arriba a batzegades (unes quatre vegades per segon) i sempre amb retard: la mesura bona és la
// més avançada de les últimes.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var RECORD = 2500,
    PREM = 'Prem el botó de reproducció del vídeo.'; // RECORD: ms de mesures que es recorden

  // Un rellotge que encerta el segon del vídeo a partir de lectures endarrerides. ara: ms · llegeix(ara, segon llegit)
  // → el segon d'ara, o null si encara no se sap
  function rellotge() {
    var M = [],
      vell = null;
    return {
      zero: function () {
        M = [];
        vell = null;
      },
      llegeix: function (ara, s) {
        if (s !== vell) {
          var d = s - ara / 1000,
            u = M[M.length - 1];
          if (u && Math.abs(d - u[1]) > 1) M = [];
          vell = s;
          M.push([ara, d]);
        } // si salta més d'un segon, algú ha mogut el vídeo
        while (M.length > 2 && ara - M[0][0] > RECORD) M.shift();
        return M.length < 2
          ? null
          : ara / 1000 +
              Math.max.apply(
                null,
                M.map(function (m) {
                  return m[1];
                })
              );
      }
    };
  }

  // Posa el vídeo a la caixa. video: { id, inici } · falla(): no es pot obrir o no es deixa incrustar
  function obre(caixa, video, falla) {
    // estat, com els de YouTube: −1 encara no ha començat, 0 s'ha acabat, 1 sona, 2 pausa, 3 espera dades · demanat: el
    // segon on s'ha demanat que toqui, fins que sona · vol: el segon on s'ha saltat, fins que el rellotge ho diu
    var j = null,
      estat = -1,
      mort = false,
      viu = false,
      demanat = null,
      vol = null,
      des = 0,
      insistit = false,
      aturant = false,
      avis = 0,
      R = rellotge(),
      finestra = document.createElement('div'),
      diu = document.createElement('p');
    caixa.innerHTML = '';
    caixa.hidden = false;
    finestra.className = 'video';
    diu.className = 'ajuda';
    diu.setAttribute('role', 'status');
    caixa.appendChild(finestra);
    caixa.appendChild(diu);
    document.body.classList.add('amb-video');
    var jo = {
      canvi: function () {
        // el reproductor hi posa la seva: el vídeo ha començat a sonar o s'ha aturat, des d'aquí o des dels seus botons
      },
      hiEs: function () {
        return !mort;
      },
      sona: function () {
        return !mort && viu;
      }, // també mentre espera dades
      // El segon de la peça que sona ara, o null si encara no se sap
      quan: function () {
        if (!j || estat !== 1) return null;
        var s = j.temps(),
          ja = performance.now();
        // Després d'un salt, uns instants encara diu el segon d'abans. Si al cap d'un segon encara hi és, el salt s'ha
        // perdut (passa quan el vídeo l'ha hagut d'engegar el dit): s'hi torna una vegada i, si no, se segueix on sigui
        if (vol !== null && Math.abs(s - vol) > 1.5) {
          if (ja - des < 1000) return null;
          des = ja;
          if (!insistit) {
            insistit = true;
            j.toca(vol);
            return null;
          }
        }
        // I si el salt és curt, el segon d'abans és a prop: com a molt, el vídeo pot ser on s'ha saltat més el que ha
        // passat des de llavors
        if (vol !== null && ja - des < 600 && (s < vol - 0.15 || s > vol + (ja - des) / 1000 + 0.15)) return null;
        if (vol !== null) {
          vol = null;
          R.zero();
        }
        var v = R.llegeix(ja, s);
        return v === null ? null : v - video.inici;
      },
      toca: function (t) {
        if (mort) return;
        viu = true;
        demanat = Math.max(0, video.inici + t);
        clearTimeout(avis);
        diu.textContent = '';
        if (!j) {
          diu.textContent = 'Obrint el vídeo…';
          return;
        }
        vol = demanat;
        des = performance.now();
        insistit = false;
        R.zero();
        j.toca(demanat);
        if (estat === 1 && !aturant) demanat = null;
        else
          avis = setTimeout(function () {
            if (demanat !== null && estat !== 3) diu.textContent = PREM;
          }, 3000);
      },
      atura: function () {
        var cal = estat === 1 || estat === 3 || demanat !== null;
        clearTimeout(avis);
        demanat = null;
        viu = false;
        diu.textContent = '';
        if (!mort && j && cal) {
          aturant = true;
          j.atura();
        }
      },
      treu: function () {
        mort = true;
        clearTimeout(avis);
        if (j) j.treu();
        caixa.innerHTML = '';
        caixa.hidden = true;
        document.body.classList.remove('amb-video');
      }
    };
    function malament() {
      if (mort) return;
      jo.treu();
      falla();
    }
    H.youtube
      .posa(finestra, video.id, video.inici, function (que) {
        if (mort) return;
        if (que === 'error') return malament();
        if (que === 'bloquejat') {
          if (demanat !== null) diu.textContent = PREM;
          return;
        }
        estat = que === 'toca' ? 1 : que === 'pausa' ? 2 : que === 'final' ? 0 : que === 'carrega' ? 3 : -1;
        R.zero();
        if (estat === 3 || estat < 0) return;
        aturant = false;
        // la pausa d'abans, que arriba quan ja s'ha tornat a demanar que toqui
        if (estat === 2 && demanat !== null) return;
        viu = estat === 1;
        if (viu) {
          des = performance.now();
          demanat = null;
          diu.textContent = '';
          clearTimeout(avis);
        }
        jo.canvi(viu);
      })
      .then(function (x) {
        if (mort) return x.treu();
        j = x;
        if (demanat !== null) jo.toca(demanat - video.inici);
      }, malament);
    return jo;
  }

  H.video = { obre: obre, rellotge: rellotge };
})((window.HARMONIA = window.HARMONIA || {}));
