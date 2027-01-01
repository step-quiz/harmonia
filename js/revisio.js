// Els dubtes pertanyen a la graella de temps de la peça. Les agrupacions per escoltar i els números de compàs són
// vistes i no entren al registre.
(function (H) {
  'use strict';
  var G = H.graella,
    camps = ['acord', 'matis', 'baix', 'centre'];

  function ms(t) {
    return Math.round(1000 * t);
  }
  function mateixaGraella(p, r) {
    return !!(
      r &&
      r.temps &&
      r.temps.length === p.temps.length &&
      p.temps.every(function (t, i) {
        return ms(t) === ms(r.temps[i]);
      })
    );
  }
  function inicials(p) {
    var L = [];
    G.compassos(p).forEach(function (c) {
      G.trossos(p, c).forEach(function (t) {
        if (G.pocaSeguretat(p, t)) L.push([t.b0, t.b1]);
      });
    });
    return L;
  }
  function diferents(p, q) {
    var canvis = {};
    camps.forEach(function (k) {
      var I = [];
      p.acord.forEach(function (_, b) {
        var perDefecte = k === 'matis' ? '' : 0;
        if ((p[k] ? p[k][b] : perDefecte) !== (q[k] ? q[k][b] : perDefecte)) I.push(b);
      });
      if (I.length) canvis[k] = I;
    });
    return canvis;
  }
  function afectats(canvis) {
    var B = new Set();
    Object.keys(canvis).forEach(function (k) {
      canvis[k].forEach(function (b) {
        B.add(b);
      });
    });
    return Array.from(B);
  }
  // Índexs derivats. Només es desa el registre de revisio.acords. Les fotografies de desfer poden compartir-ne els
  // trams i les accions perquè no es modifiquen.
  function indexa(p, v) {
    var a = v.acords,
      pendents = new Set(),
      protegits = new Set(a.antics || []),
      aplicats = 0,
      revisats = 0;
    a.inicials.forEach(function (t) {
      for (var b = t[0]; b < t[1]; b++) pendents.add(b);
    });
    var inicial = new Set(pendents);
    if (a.trasllat) {
      a.trasllat.confirmats.forEach(function (b) {
        pendents.delete(b);
        protegits.add(b);
      });
      afectats(a.trasllat.canvis).forEach(function (b) {
        protegits.add(b);
      });
    }
    a.accions.forEach(function (x) {
      // Una progressió escrita posterior pot substituir una tríada ja confirmada. La confirmació antiga només valia per
      // al valor anterior.
      (x.canvis.acord || []).forEach(function (b) {
        if (inicial.has(b)) pendents.add(b);
      });
      if (x.confirmats.length) revisats++;
      x.confirmats.forEach(function (b) {
        pendents.delete(b);
        protegits.add(b);
      });
      var B = afectats(x.canvis);
      aplicats += B.length;
      B.forEach(function (b) {
        protegits.add(b);
      });
    });
    Object.defineProperties(p, {
      pendents: { value: pendents, configurable: true },
      protegits: { value: protegits, configurable: true }
    });
    v.dubtes = a.inicials.length;
    v.revisats = revisats;
    v.resolts = inicial.size - pendents.size;
    v.pendents = pendents.size;
    v.aplicats = aplicats;
  }
  function inicia(p, r, v) {
    var a = v.acords,
      base = mateixaGraella(p, r) && r.seguretat ? r : p;
    if (
      !a ||
      a.versio !== 1 ||
      !a.ms ||
      a.ms.length !== p.temps.length ||
      !p.temps.every(function (t, i) {
        return ms(t) === a.ms[i];
      })
    ) {
      // Una seguretat d'1 en una peça antiga no prova que se n'hagi confirmat la tríada. Preservem l'edició i els
      // comptadors antics.
      if (a || v.dubtes != null || v.tocada || v.revisats) {
        v.anterior = { dubtes: v.dubtes, revisats: v.revisats, acords: a, origen: 'desconegut' };
      }
      a = v.acords = { versio: 1, ms: p.temps.map(ms), inicials: inicials(base), accions: [] };
      if (base !== p) {
        var antics = new Set(afectats(diferents(p, base)));
        p.acord.forEach(function (_, i) {
          if (p.seguretat && p.seguretat[i] !== base.seguretat[i]) antics.add(i);
        });
        if (antics.size) a.antics = Array.from(antics);
      } else if (v.anterior)
        a.antics = p.acord.map(function (_, i) {
          return i;
        });
    }
    indexa(p, v);
  }

  // Una acció pot confirmar sense escriure i escriure sense confirmar.
  // Només els índexs de confirmats resolen un dubte de tríada.
  function anota(p, v, abans, origen, confirmats, destins) {
    var canvis = diferents(abans, p);
    if (!confirmats.length && !Object.keys(canvis).length) return false;
    var x = { origen: origen, confirmats: Array.from(new Set(confirmats)), destins: destins.slice(), canvis: canvis };
    v.acords = Object.assign({}, v.acords, { accions: v.acords.accions.concat([x]) });
    if (Object.keys(canvis).length) v.tocada = true;
    indexa(p, v);
    return true;
  }
  // Una entrada per tram encara pendent. No se suprimeix cap repetició.
  // Es retallen primer els temps resolts, fins i tot a mig acord.
  function trams(p) {
    var L = [];
    G.compassos(p).forEach(function (c) {
      G.trossos(p, c, true).forEach(function (t) {
        if (p.pendents.has(t.b0)) {
          t.c = c;
          L.push(t);
        }
      });
    });
    return L;
  }
  // Els canvis de fase només renumeren els compassos. Si es refà el tempo, només es traslladen les decisions amb tots
  // dos extrems coincidents.
  function realinea(vell, p, r, v) {
    var a = v.acords,
      nous = new Map(),
      extra = new Set(),
      antics = [],
      canvis = {},
      confirmats = [];
    var pendents = new Set(vell.pendents),
      validats = new Set(),
      escrits = {};
    p.temps.forEach(function (t, i) {
      nous.set(ms(t), i);
    });
    camps.forEach(function (k) {
      escrits[k] = new Set();
    });
    (a.trasllat ? [a.trasllat] : []).concat(a.accions).forEach(function (x) {
      (x.canvis.acord || []).forEach(function (b) {
        validats.delete(b);
      });
      x.confirmats.forEach(function (i) {
        validats.add(i);
      });
      Object.keys(x.canvis).forEach(function (k) {
        x.canvis[k].forEach(function (i) {
          escrits[k].add(i);
        });
      });
    });
    vell.protegits.forEach(function (i) {
      var j = nous.get(a.ms[i]),
        antic = (a.antics || []).indexOf(i) !== -1;
      if (j === undefined || j >= p.acord.length || ms(p.temps[j + 1]) !== a.ms[i + 1]) {
        pendents.add(i);
        return;
      }
      if (antic) antics.push(j);
      if (validats.has(i)) {
        confirmats.push(j);
        p.acord[j] = vell.acord[i];
      }
      camps.forEach(function (k) {
        if (!antic && !escrits[k].has(i)) return;
        if ((k === 'matis' || k === 'baix') && p.acord[j] !== vell.acord[i]) {
          extra.add(j);
          return;
        }
        (canvis[k] || (canvis[k] = [])).push(j);
        p[k][j] = vell[k][i];
      });
    });
    pendents.forEach(function (i) {
      for (var b = 0; b < p.acord.length && ms(p.temps[b]) < a.ms[i + 1]; b++) {
        if (ms(p.temps[b + 1]) > a.ms[i]) extra.add(b);
      }
    });
    var L = inicials(r);
    L.forEach(function (t) {
      for (var b = t[0]; b < t[1]; b++) extra.delete(b);
    });
    extra.forEach(function (b) {
      L.push([b, b + 1]);
    });
    // Conservar la procedència i els valors originals també en cas d'ambigüitat.
    v.historial = (v.historial || []).concat([
      {
        registre: a,
        valors: Array.from(vell.protegits, function (i) {
          return [i, vell.acord[i], vell.matis[i], vell.baix[i], vell.centre[i]];
        })
      }
    ]);
    v.acords = {
      versio: 1,
      ms: p.temps.map(ms),
      inicials: L,
      accions: [],
      antics: antics,
      trasllat: { confirmats: confirmats, canvis: canvis }
    };
    v.tocada = Object.keys(canvis).length > 0;
    indexa(p, v);
  }

  H.revisio = {
    inicia: inicia,
    indexa: indexa,
    anota: anota,
    trams: trams,
    realinea: realinea,
    mateixaGraella: mateixaGraella
  };
})((window.HARMONIA = window.HARMONIA || {}));
