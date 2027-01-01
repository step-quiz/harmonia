// ════════════════════════════════════════════════════════
// js/magatzem.js — El que es desa en aquest navegador
//
//   IndexedDB «harmonia-cançons» / cançons
//     una fitxa per cançó, sense el so: { clau: «mode/id», mode, id, tocada (quan s'ha desat), text (la cançó, en
//     JSON) }
//   IndexedDB «harmonia» / gravacions
//     el so: de totes les cançons del mode learn, per tornar-les a analitzar amb un motor nou, i de les 10 últimes del
//     mode solution. I els resultats del motor del mode solution, amb «r-» davant de l'id
//   localStorage
//     fins al gener del 2027, les cançons eren aquí (harmonia_solucions i harmonia_learn). En obrir el web, passen a la
//     base. Només s'hi queden si el navegador no en té cap
// Safari ho esborra tot si passen set dies d'ús sense obrir el web, tret que sigui a la pantalla d'inici: per això se'n
// poden fer còpies.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var VELLES = { solution: 'harmonia_solucions', learn: 'harmonia_learn' },
    demanat = false;

  // ── Les bases. Cada feina obre la seva i la tanca: així cap pestanya no en bloqueja una altra
  function opera(nom, mode, fes) {
    return new Promise(function (si, no) {
      if (!window.indexedDB) return no(new Error('sense-base'));
      var cançons = nom === 'cançons',
        r = indexedDB.open(cançons ? 'harmonia-cançons' : 'harmonia', 1);
      r.onupgradeneeded = function () {
        r.result.createObjectStore(nom, { keyPath: cançons ? 'clau' : 'id' });
      };
      r.onerror = function () {
        no(r.error);
      };
      r.onsuccess = function () {
        var b = r.result,
          t,
          x;
        try {
          t = b.transaction(nom, mode);
          x = fes(t.objectStore(nom));
        } catch (e) {
          b.close();
          return no(e);
        }
        t.oncomplete = function () {
          b.close();
          si(x && x.result);
        };
        t.onerror = t.onabort = function () {
          b.close();
          no(t.error || new Error('base'));
        };
      };
    });
  }

  // ── Les cançons d'un mode
  // totes(): per mirar-les, no per canviar-les · copia(id): per obrir-ne una · desa(x) i treu(id): promeses, que fallen
  // si no s'ha pogut escriure
  function llista(mode) {
    var F = [],
      local = false; // F: { id, tocada, text, vista }. La que s'ha desat fa menys, primer
    function fitxa(x, tocada) {
      return { clau: mode + '/' + x.id, mode: mode, id: x.id, tocada: tocada, text: JSON.stringify(x) };
    }
    function posa(f) {
      F = F.filter(function (y) {
        return y.id !== f.id;
      });
      F.push(f);
      F.sort(function (a, b) {
        return b.tocada - a.tocada;
      });
    }
    function velles() {
      try {
        return JSON.parse(localStorage.getItem(VELLES[mode])) || [];
      } catch (e) {
        return [];
      }
    }
    function escriuLocal() {
      localStorage.setItem(VELLES[mode], JSON.stringify(jo.totes()));
    }
    var jo = {
      // Es crida una vegada, abans de res. No falla mai
      carrega: function () {
        var V = velles(),
          ara = Date.now();
        return opera('cançons', 'readonly', function (s) {
          return s.getAll();
        })
          .then(function (L) {
            F = [];
            L.filter(function (f) {
              return f.mode === mode;
            }).forEach(posa);
            if (!V.length) return;
            V = V.map(function (x, i) {
              return fitxa(x, ara - i);
            });
            V.forEach(posa);
            return opera('cançons', 'readwrite', function (s) {
              V.forEach(function (f) {
                s.put(f);
              });
            }).then(function () {
              try {
                localStorage.removeItem(VELLES[mode]);
              } catch (e) {
                /* ja no es llegirà */
              }
            });
          })
          .catch(function () {
            local = true;
            V = velles();
            V.forEach(function (x, i) {
              posa(fitxa(x, ara - i));
            });
          })
          .then(function () {
            return jo;
          });
      },
      totes: function () {
        return F.map(function (f) {
          return f.vista || (f.vista = JSON.parse(f.text));
        });
      },
      copia: function (id) {
        var f = F.filter(function (y) {
          return y.id === id;
        })[0];
        return f ? JSON.parse(f.text) : null;
      },
      tocada: function (id) {
        var f = F.filter(function (y) {
          return y.id === id;
        })[0];
        return f ? f.tocada : 0;
      },
      desa: function (x, tocada) {
        var f = fitxa(x, tocada || Date.now());
        posa(f);
        if (local)
          return new Promise(function (si) {
            escriuLocal();
            si();
          });
        return opera('cançons', 'readwrite', function (s) {
          s.put({ clau: f.clau, mode: f.mode, id: f.id, tocada: f.tocada, text: f.text });
        }).then(persisteix);
      },
      treu: function (id) {
        F = F.filter(function (y) {
          return y.id !== id;
        });
        if (local)
          return new Promise(function (si) {
            escriuLocal();
            si();
          });
        return opera('cançons', 'readwrite', function (s) {
          s.delete(mode + '/' + id);
        });
      }
    };
    return jo;
  }
  // Que el navegador no ho esborri quan li falti espai. El Firefox ho pregunta amb una finestra: no val la pena
  function persisteix() {
    if (demanat || !navigator.storage || !navigator.storage.persist || /Firefox/.test(navigator.userAgent)) return;
    demanat = true;
    navigator.storage.persist().catch(function () {
      /* com fins ara */
    });
  }

  // ── El so i els resultats
  function grava(mode, fes) {
    return opera('gravacions', mode, fes);
  }
  function desaAudio(id, g) {
    var y = new Int16Array(g.mostres.length);
    for (var i = 0; i < y.length; i++) y[i] = Math.max(-1, Math.min(1, g.mostres[i])) * 32767;
    return grava('readwrite', function (s) {
      return s.put({ id: id, freq: g.freq, y: y });
    });
  }
  function llegeixAudio(id) {
    return grava('readonly', function (s) {
      return s.get(id);
    }).then(function (r) {
      if (!r) return null;
      var x = new Float32Array(r.y.length);
      for (var i = 0; i < x.length; i++) x[i] = r.y[i] / 32767;
      return { mostres: x, freq: r.freq };
    });
  }
  function esborraAudio(id) {
    return grava('readwrite', function (s) {
      return s.delete(id);
    });
  }
  function desaResultat(id, r) {
    return grava('readwrite', function (s) {
      return s.put({ id: 'r-' + id, resultat: r });
    });
  }
  function llegeixResultat(id) {
    return grava('readonly', function (s) {
      return s.get('r-' + id);
    }).then(function (r) {
      return r ? r.resultat : null;
    });
  }
  function esborraResultat(id) {
    return esborraAudio('r-' + id);
  }

  // Un fitxer per desar on es vulgui
  function baixa(nom, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = nom;
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 5000);
  }

  H.magatzem = {
    llista: llista,
    baixa: baixa,
    desaAudio: desaAudio,
    llegeixAudio: llegeixAudio,
    esborraAudio: esborraAudio,
    desaResultat: desaResultat,
    llegeixResultat: llegeixResultat,
    esborraResultat: esborraResultat
  };
})((window.HARMONIA = window.HARMONIA || {}));
