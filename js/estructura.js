// ════════════════════════════════════════════════════════
// js/estructura.js — La cançó per parts: els acords de cada part, una sola vegada (al full «Tota la cançó»)
//
// Les parts es diuen A, B, C…, per ordre d'aparició, i la que torna porta la mateixa lletra. Ho va decidir David: cap
// nom endevinat, ni que l'usuari en posi (el motor encara en diu un, que aquí no es fa servir).
// peça.parts = { trossos: [[b0, b1, l, to, ini?]…], noms, clares } (js/motor/parts.js): de la pulsació b0 a la b1 hi ha
// la part l, que es diu noms[l], pujada «to» semitons respecte de la primera vegada. ini, només quan no és b0: on
// comença de debò, per comparar-la amb les altres vegades. Li passa a la primera de la cançó, que pot portar al davant
// una anacrusi o un parell de compassos solts, o començar a mig compàs (i llavors ini és negatiu).
// Els acords de la peça hi són sempre sencers, de cap a cap; aquí només es decideix què s'ensenya.
// De cada part s'ensenya una vegada, el «model»: la que s'assembla més a totes les altres. Si una altra vegada és
// clarament diferent (clares: trossos [b0, b1) on ho diu el so; [b0, b1, 1), on ho ha dit l'usuari, que l'ha corregida
// a part o ho ha comprovat d'oïda), es diu a sota.
//
// Una gravació curta sovint no té parts, o en té una de sola, i és el mateix bucle unes quantes vegades: «volta» el
// troba, i també s'ensenya un sol cop.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos,
    T = H.taller;

  // Una peça que és sempre el mateix: { n (compassos), s (on comença la primera volta; −1 si al compàs 1 li falta el
  // primer temps), P (pulsacions d'una volta), fi (on s'acaba la primera), vegades, resta (l'última torna a començar i
  // no s'acaba) }, o null. Totes les voltes han de ser ben iguals
  function volta(p) {
    var L = p.acord.length,
      C = H.graella.compassos(p),
      s = !C.length ? 0 : C[0].num === 0 ? C[0].b1 : -p.fase,
      tot = Math.ceil((L - s) / p.compas),
      n,
      b;
    function igual(a, b) {
      return (
        p.acord[a] === p.acord[b] &&
        p.centre[a] === p.centre[b] &&
        (p.matis[a] || '') === (p.matis[b] || '') &&
        (p.baix[a] || 0) === (p.baix[b] || 0)
      );
    }
    for (n = 1; n <= tot / 2; n++) {
      var P = n * p.compas;
      for (b = s + P; b < L; b++) if (!igual(b, Math.max(0, b - P))) break;
      if (b >= L) return { n: n, s: s, P: P, fi: s + P, vegades: Math.floor(tot / n), resta: tot % n > 0 };
    }
    return null;
  }
  // Una sola part que es va repetint també és un bucle, si totes les vegades són iguals: el mapa no hi diria res
  function bucle(p) {
    return !te(p) ||
      p.parts.trossos.every(function (t) {
        return t[2] === p.parts.trossos[0][2];
      })
      ? volta(p)
      : null;
  }
  function ambParts(p) {
    return te(p) && !bucle(p);
  }

  function te(p) {
    return !!(p.parts && p.parts.trossos.length > 1);
  }
  function lletra(i) {
    return i < 26 ? String.fromCharCode(65 + i) : lletra(Math.floor(i / 26) - 1) + lletra(i % 26);
  }
  // Torna a comptar les lletres, per ordre d'aparició
  function endreça(P) {
    var v = {},
      n = 0;
    P.trossos.forEach(function (t) {
      if (v[t[2]] === undefined) v[t[2]] = n++;
      t[2] = v[t[2]];
    });
    P.noms = [];
    while (P.noms.length < n) P.noms.push(lletra(P.noms.length));
    return P;
  }
  function copia(P) {
    return P
      ? endreça({
          trossos: P.trossos.map(function (t) {
            return t.slice();
          }),
          clares: (P.clares || []).map(function (t) {
            return t.slice();
          })
        })
      : null;
  }
  function puja(a, g) {
    return a < 0 ? a : Math.floor(a / 12) * 12 + (((((a % 12) + g) % 12) + 12) % 12);
  }
  function ini(t) {
    return t[4] === undefined || t[4] === null ? t[0] : t[4];
  }
  // De cada lletra, les vegades que surt (per ordre) i quina fa de model: si pot ser, una que no porti res al davant
  function lletres(p) {
    var R = [],
      v = {};
    p.parts.trossos.forEach(function (t) {
      var x = v[t[2]];
      if (!x) {
        x = v[t[2]] = { l: t[2], nom: p.parts.noms[t[2]], I: [], model: t };
        R.push(x);
      }
      x.I.push(t);
    });
    R.forEach(function (x) {
      var be = -1e9;
      if (x.I.length > 1)
        x.I.forEach(function (t) {
          var s = 0,
            b;
          for (b = t[0]; b < t[1]; b++)
            germanes(p, b).forEach(function (g) {
              if (puja(p.acord[b], g[1]) === p.acord[g[0]]) s++;
            });
          x.I.forEach(function (u) {
            s -= Math.abs(u[1] - ini(u) - t[1] + ini(t));
          });
          s -= Math.abs(ini(t) - t[0]);
          if (s > be) {
            be = s;
            x.model = t;
          }
        });
    });
    return R;
  }
  function tros(p, b) {
    return p.parts.trossos.filter(function (t) {
      return b >= t[0] && b < t[1];
    })[0];
  }
  // El mateix lloc de la part, les altres vegades: [pulsació, semitons]
  function germanes(p, b) {
    var t = tros(p, b);
    return t
      ? p.parts.trossos
          .filter(function (s) {
            var c = ini(s) + b - ini(t);
            return s !== t && s[2] === t[2] && c >= s[0] && c < s[1];
          })
          .map(function (s) {
            return [ini(s) + b - ini(t), s[3] - t[3]];
          })
      : [];
  }
  function matis(p, i) {
    return (p.matis && p.matis[i]) || '';
  }
  function baix(p, i) {
    return (p.baix && p.baix[i]) || 0;
  }
  function mateix(p, i, j, to) {
    return puja(p.acord[i], to) === p.acord[j] && matis(p, i) === matis(p, j) && baix(p, i) === baix(p, j);
  }
  function revisat(p, a, b) {
    return (
      p.parts &&
      (p.parts.clares || []).some(function (c) {
        return c[2] && c[0] < b && a < c[1];
      })
    );
  }
  // On sona el mateix que de b0 a b1: aquell lloc i, a les altres vegades de la part (o a les altres voltes del bucle),
  // els que hi porten els mateixos acords. [{ b0, b1, to }]. Una vegada que és diferent es queda com està; una que
  // s'acaba abans, fins on arriba
  function llocs(p, b0, b1) {
    var R = [{ b0: b0, b1: b1, to: 0 }],
      v = bucle(p),
      L = p.acord.length,
      x;
    function mira(a, q, fi) {
      var z = Math.min(fi, a + b1 - b0);
      if (a < 0 || a === b0 || a >= z || revisat(p, a, z)) return;
      for (var i = a; i < z; i++) if (!mateix(p, b0 + i - a, i, q)) return;
      R.push({ b0: a, b1: z, to: q });
    }
    if (v) for (x = b0 % v.P; x < L; x += v.P) mira(x, 0, L);
    else if (te(p))
      germanes(p, b0).forEach(function (g) {
        mira(g[0], g[1], tros(p, g[0])[1]);
      });
    return R;
  }
  // El que s'ha canviat al primer d'aquests llocs val per a tots. Si n'hi ha cap que ja era diferent, a partir d'ara és
  // perquè ho és
  function copiaA(p, L) {
    var o = L[0],
      k,
      x;
    L.slice(1).forEach(function (l) {
      for (k = 0; k < l.b1 - l.b0; k++) {
        x = l.b0 + k;
        p.acord[x] = puja(p.acord[o.b0 + k], l.to);
        ['matis', 'baix'].forEach(function (c) {
          if (p[c]) p[c][x] = p[c][o.b0 + k];
        });
      }
    });
    if (te(p) && germanes(p, o.b0).length > L.length - 1) marca(p, o.b0, o.b1);
  }
  // L'abast d'una edició manual es decideix sobre la peça original. La primera previsualització pot trencar un bucle o
  // fer que dos acords diferents coincideixin.
  function edicio(p, c) {
    var a = c.b0,
      b = c.b1,
      inici = [],
      altres = [],
      C = H.graella.compassos(p);
    for (var i = a; i < b; i++) inici.push([p.acord[i], matis(p, i), baix(p, i)]);
    // Un tros inicial incomplet pot desplaçar totes les repeticions mig compàs.
    // Cal que els dos extrems siguin barres de compàs, també a l'altra passada.
    if (b - a === p.compas)
      llocs(p, a, b)
        .slice(1)
        .forEach(function (l) {
          var desti = C.find(function (x) {
            return x.b0 === l.b0 && x.b1 === l.b1;
          });
          if (!desti || l.b1 - l.b0 !== p.compas) return;
          for (var j = 0; j < p.compas; j++)
            if (puja(p.centre[a + j], l.to) !== p.centre[l.b0 + j] || (p.protegits && p.protegits.has(l.b0 + j)))
              return;
          altres.push({ num: desti.num, b0: l.b0, to: l.to });
        });

    // Només es copien els temps modificats, fins i tot si no són consecutius.
    // No s'hereta la seguretat dels temps veïns, ni es propaga un canvi de centre.
    function canviat(i) {
      var v = inici[i - a];
      return p.acord[i] !== v[0] || matis(p, i) !== v[1] || baix(p, i) !== v[2];
    }
    function aplica(tria) {
      var i = a,
        destins = altres.filter(function (x) {
          return tria === true || (Array.isArray(tria) && tria.indexOf(x.num) >= 0);
        });
      while (i < b) {
        if (!canviat(i)) {
          i++;
          continue;
        }
        var des = i++;
        while (i < b && canviat(i)) i++;
        var L = [{ b0: des, b1: i, to: 0 }];
        destins.forEach(function (x) {
          L.push({ b0: x.b0 + des - a, b1: x.b0 + i - a, to: x.to });
        });
        copiaA(p, L);
      }
      return destins;
    }
    return {
      altres: altres.map(function (x) {
        return x.num;
      }),
      aplica: aplica
    };
  }

  // L'usuari ha corregit només aquesta vegada, o ha dit que no sona com les altres: a partir d'ara, si és diferent, és
  // perquè ho és
  function marca(p, b0, b1) {
    if (p.parts && b1 > b0) p.parts.clares.push([b0, b1, 1]);
  }
  // Aquesta pulsació ja es veu al model? (Llavors no cal preguntar-ne el dubte)
  function repetida(p, b) {
    var t = tros(p, b),
      m =
        t &&
        lletres(p).filter(function (x) {
          return x.l === t[2];
        })[0].model,
      c = m && ini(m) + b - ini(t);
    return !!m && m !== t && c >= m[0] && c < m[1] && mateix(p, c, b, t[3] - m[3]) && !revisat(p, b, b + 1);
  }
  // Si l'usuari mou el començament dels compassos, les parts hi van al darrere. On comença de debò la primera: al
  // primer compàs, sencer o de mig en amunt (com a js/motor/parts.js), i tants compassos solts més enllà com ja en
  // portava al davant
  function quadra(p) {
    if (!p.parts) return;
    var L = p.acord.length,
      n = p.compas,
      a = (n - p.fase) % n,
      b = 0,
      u = p.parts.trossos[0],
      i0 = 2 * a >= n ? a - n : a,
      solts = u[4] > 0 ? Math.floor(u[4] / n) * n : 0;
    p.parts.trossos.forEach(function (t) {
      t.length = 4;
    });
    if (i0 + solts) u.push(i0 + solts);
    p.parts.trossos.forEach(function (t, i) {
      t[0] = b;
      b = i === p.parts.trossos.length - 1 ? L : Math.max(b, Math.min(L, a + n * Math.round((t[1] - a) / n)));
      t[1] = b;
    });
    neteja(p);
  }
  // Treu els trossos buits i torna a posar les lletres
  function neteja(p) {
    p.parts.trossos = p.parts.trossos.filter(function (t) {
      return t[1] > t[0];
    });
    endreça(p.parts);
  }

  // ── Canviar les parts ────────────────────────────────────
  // La part l i la que la segueix passen a ser una de sola, a tot arreu on van juntes en aquest ordre. i: la vegada des
  // d'on es demana
  function ajunta(p, i) {
    var S = p.parts.trossos,
      a = S[i][2],
      b = S[i + 1][2],
      R = [],
      l = S.every(function (t, j) {
        return t[2] !== a || (S[j + 1] && S[j + 1][2] === b);
      })
        ? a
        : p.parts.noms.length,
      j;
    for (j = 0; j < S.length; j++)
      if (S[j][2] === a && S[j + 1] && S[j + 1][2] === b) {
        R.push([S[j][0], S[j + 1][1], l].concat(S[j].slice(3)));
        j++;
      } else R.push(S[j]);
    p.parts.trossos = R;
    neteja(p);
  }
  // Totes les vegades de la part l es parteixen «d» pulsacions després de començar de debò
  function parteix(p, l, d) {
    var R = [],
      nova = p.parts.noms.length;
    p.parts.trossos.forEach(function (t) {
      var b = ini(t) + d;
      if (t[2] !== l || b <= t[0] || b >= t[1]) return R.push(t);
      R.push([t[0], b, l].concat(t.slice(3)), [b, t[1], nova, t[3]]);
    });
    p.parts.trossos = R;
    neteja(p);
  }
  // La part l comença «k» compassos més enllà (o més enrere, si és negatiu): els que hi guanya o hi perd són de la que
  // va davant. A totes les vegades, o només a una (nomes: 0 és la primera). Si la cançó comença amb ella, els que se'n
  // treuen són una part nova. Torna els trossos nous, o null si no es pot
  function mogudes(p, l, k, nomes) {
    var C = H.graella.compassos(p),
      V = p.parts.trossos,
      S = V.map(function (t) {
        return t.slice();
      }),
      n = 0,
      nova = null,
      mal = false;
    S.forEach(function (t, j) {
      if (t[2] !== l || (nomes !== undefined && nomes !== n++)) return;
      var i = 0;
      while (i < C.length && C[i].b0 < Math.max(t[0], ini(t))) i++;
      if (i + k < 1 || i + k >= C.length) {
        mal = true;
        return;
      }
      t[0] = C[i + k].b0;
      t.length = 4;
      if (j) S[j - 1][1] = t[0];
      else nova = [0, t[0], p.parts.noms.length, 0];
    });
    if (nova) S.unshift(nova);
    return mal ||
      S.some(function (t) {
        return (
          t[1] - t[0] < p.compas &&
          !V.some(function (v) {
            return v[0] === t[0] && v[1] === t[1];
          })
        );
      })
      ? null
      : S;
  }
  function mou(p, l, k, nomes) {
    var S = mogudes(p, l, k, nomes);
    if (!S) return false;
    p.parts.trossos = S;
    neteja(p);
    return true;
  }
  function fusiona(p, l, m) {
    p.parts.trossos.forEach(function (t) {
      if (t[2] === l) t[2] = m;
    });
    neteja(p);
  }

  // ── Textos ───────────────────────────────────────────────
  function vegades(n) {
    return n === 1 ? 'surt una vegada' : 'surt ' + n + ' vegades';
  }
  function llista(L) {
    return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' i ' + L[L.length - 1];
  }
  function graus(p, b0, b1) {
    var o = [];
    for (var b = b0; b < b1; b++)
      if (b === b0 || !mateix(p, b - 1, b, 0)) {
        var a = p.acord[b],
          k = p.centre[b],
          m = matis(p, b),
          z = baix(p, b);
        o.push(
          A.val('gran') === 'acords'
            ? A.acord(a, k, m, z)
            : H.graus.ambMatis(A.curt(a, k, H.graella.seguent(p, b)), m, z)
        );
      }
    return o.join(' ');
  }
  function clara(p, b) {
    var L = p.parts.clares.filter(function (c) {
      return b >= c[0] && b < c[1];
    });
    return (
      L.filter(function (c) {
        return c[2];
      })[0] || L[0]
    );
  }
  // De la pulsació a a la b, la vegada t no fa el mateix que el model, i és clar. pendent: i l'usuari encara no ho ha
  // dit
  function difereix(p, m, t, a, b, pendent) {
    var to = t[3] - m[3];
    for (var k = a; k < b; k++) {
      var q = ini(m) + k - ini(t),
        L = [clara(p, k), clara(p, q)].filter(Boolean);
      if (!L.length || q < m[0] || q >= m[1]) continue;
      if (
        L.some(function (c) {
          return c[2];
        })
      ) {
        if (!pendent && !mateix(p, q, k, to)) return true;
      } else if (p.acord[k] !== puja(p.acord[q], to)) return true;
    }
    return false;
  }
  // En què és clarament diferent una vegada del model: { compas (del model), graus } de cada compàs que no és igual, i
  // si acaba abans
  function diferencies(p, C, m, t) {
    var D = [];
    C.forEach(function (c) {
      if (c.b0 < m[0] || c.b1 > m[1]) return;
      var a = Math.max(t[0], ini(t) + c.b0 - ini(m)),
        b = Math.min(t[1], ini(t) + c.b1 - ini(m));
      if (a < b && difereix(p, m, t, a, b)) D.push({ num: c.num, graus: graus(p, a, b) });
    });
    return D;
  }
  // El mateix, per comparar-ho d'oïda: { i (quina vegada), m0, m1 (pulsacions del model), t0, t1 (de l'altra), num, fi
  // (compassos del model) }. Els compassos seguits van junts, fins a quatre
  function perComparar(p, x) {
    var m = x.model,
      R = [];
    x.I.forEach(function (t, i) {
      var u = null;
      if (t !== m)
        H.graella.compassos(p).forEach(function (c) {
          if (c.b0 < m[0] || c.b1 > m[1]) return;
          var a = ini(t) + c.b0 - ini(m),
            b = Math.min(t[1], a + c.b1 - c.b0);
          if (a < t[0] || a >= t[1] || !difereix(p, m, t, a, b, true)) return;
          if (u && u.m1 === c.b0 && b - u.t0 <= 4 * p.compas) {
            u.m1 = c.b1;
            u.t1 = b;
            u.fi = c.num;
          } else R.push((u = { i: i, m0: c.b0, m1: c.b1, t0: a, t1: b, num: c.num, fi: c.num }));
        });
    });
    return R;
  }
  // Les diferències, en frases: [«La 3a vegada, el compàs 7 és V.»]. Si dues vegades tenen la mateixa, es diu un sol
  // cop
  function notes(p, C, x) {
    var F = [],
      m = x.model;
    function diu(i, que) {
      var f = F.filter(function (y) {
        return y.que === que;
      })[0];
      if (f) f.n.push(i);
      else F.push({ que: que, n: [i] });
    }
    x.I.forEach(function (t, i) {
      if (t === m) return;
      var D = diferencies(p, C, m, t),
        q = t[3] - m[3],
        d = Math.round((t[1] - ini(t) - m[1] + ini(m)) / p.compas),
        fi = null,
        o = [],
        v = C.filter(function (c) {
          return c.b0 >= t[0] && c.b1 <= ini(t) && c.b1 - c.b0 === p.compas;
        });
      if (q)
        diu(
          i,
          'tot sona ' +
            (Math.abs(q) === 1 ? 'un semitò' : Math.abs(q) === 2 ? 'un to' : 'un to i mig') +
            ' més ' +
            (q > 0 ? 'amunt' : 'avall')
        );
      if (v.length)
        diu(
          i,
          'hi ha ' +
            (v.length === 1 ? 'un compàs' : v.length + ' compassos') +
            ' al davant: ' +
            v
              .map(function (c) {
                return graus(p, c.b0, c.b1);
              })
              .join(' | ')
        );
      if (D.length > 2)
        diu(
          i,
          'canvien els compassos ' +
            llista(
              D.map(function (y) {
                return y.num;
              })
            )
        );
      else
        D.forEach(function (y) {
          diu(i, 'el compàs ' + y.num + ' és ' + y.graus);
        });
      if (d < 0) {
        C.forEach(function (c) {
          if (c.b0 >= m[0] && c.b1 <= ini(m) + t[1] - ini(t)) fi = c.num;
        });
        if (fi) diu(i, "s'acaba al compàs " + fi);
      }
      if (d > 0) {
        C.forEach(function (c) {
          if (c.b0 >= ini(t) + m[1] - ini(m) && c.b1 <= t[1]) o.push(graus(p, c.b0, c.b1));
        });
        d = o.length || d;
        diu(
          i,
          (d === 1 ? 'dura un compàs més' : 'dura ' + d + ' compassos més') +
            (o.length && d < 9 ? ': ' + o.join(' | ') : '')
        );
      }
    });
    return F.map(function (f) {
      return (
        'La ' +
        llista(
          f.n.map(function (i, j) {
            return (j ? 'la ' : '') + (i + 1) + 'a';
          })
        ) +
        ' vegada, ' +
        f.que +
        '.'
      );
    });
  }

  // ── El dibuix ────────────────────────────────────────────
  // Tot el que sona, per ordre: { b0, b1, nom }. Les parts; si no n'hi ha, les voltes del bucle; si no, la peça sencera
  function seguit(p) {
    if (ambParts(p))
      return p.parts.trossos.map(function (t) {
        return { b0: t[0], b1: t[1], nom: p.parts.noms[t[2]] };
      });
    var v = volta(p),
      L = p.acord.length,
      R = [],
      i;
    if (!v) return [{ b0: 0, b1: L, nom: '' }];
    for (i = 0; v.s + i * v.P < L; i++)
      R.push({ b0: i ? v.s + i * v.P : 0, b1: Math.min(L, v.s + (i + 1) * v.P), nom: String(i + 1), volta: true });
    return R;
  }
  // Cada part una sola vegada. op: { compara, toca(compas, quin), escolta(segon), edita(lletra)?, compara2(lletra)? }
  function pinta(el, p, op) {
    var C = H.graella.compassos(p);
    el.innerHTML = '';
    lletres(p).forEach(function (x) {
      var d = T.crea(
        '<section class="part"><div class="cap-part"><b class="nom-part">' +
          x.nom +
          '</b><span class="ajuda">' +
          vegades(x.I.length) +
          '</span><button type="button" class="enllac" data-q="edita">Canvia-la</button><button type="button" class="ico" data-q="escolta" aria-label="Escolta la part ' +
          x.nom +
          '">' +
          H.escena.icona('toca') +
          '</button></div><div></div></section>'
      );
      H.graella.pinta(d.lastChild, p, {
        compara: op.compara,
        toca: op.toca,
        des: x.model[0],
        fins: x.model[1],
        sol: true
      });
      notes(p, C, x).forEach(function (n) {
        var q = document.createElement('p');
        q.className = 'ajuda nota-part';
        q.textContent = n;
        d.appendChild(q);
      });
      if (op.compara2 && perComparar(p, x).length) {
        var o = T.crea('<button type="button">Compara-ho d\'oïda</button>');
        o.addEventListener('click', function () {
          op.compara2(x.l);
        });
        d.appendChild(o);
      }
      var e = d.querySelector('[data-q=edita]');
      if (!op.edita) e.remove();
      e.setAttribute('aria-label', 'Canvia la part ' + x.nom);
      e.addEventListener('click', function () {
        op.edita(x.l);
      });
      d.querySelector('[data-q=escolta]').addEventListener('click', function () {
        op.escolta(p.temps[x.model[0]]);
      });
      el.appendChild(d);
    });
    H.graella.encabeix(el);
  }
  // El bucle, un sol cop
  function pintaVolta(el, p, v, op) {
    el.innerHTML = '<p class="diu-volta"></p><div></div>';
    el.firstChild.textContent = diuVolta(v) + '.';
    H.graella.pinta(el.lastChild, p, { compara: op.compara, toca: op.toca, des: 0, fins: v.fi });
  }
  function diuVolta(v) {
    return 'Es repeteix ' + v.vegades + ' vegades' + (v.resta ? ', i al final torna a començar' : '');
  }

  // El full d'una part: on comença i on s'acaba. canvia(t): s'ha canviat alguna cosa; t, si s'ha mogut on comença, el
  // segon d'ara
  function full(p, l, canvia) {
    var x = lletres(p).filter(function (y) {
        return y.l === l;
      })[0],
      i = p.parts.trossos.indexOf(x.I[0]),
      C = H.graella.compassos(p).filter(function (c) {
        return c.b0 > x.model[0] && c.b1 <= x.model[1];
      }),
      seg = p.parts.trossos[i + 1],
      altres = lletres(p).filter(function (y) {
        return y.l !== l;
      });
    var d = T.obreFull(
        '<div class="full" role="dialog" aria-label="Canvia la part ' +
          x.nom +
          '"><div class="cap"><strong>Part ' +
          x.nom +
          '</strong><button type="button" class="enllac" data-q="tanca">Fet</button></div><div class="junts-part"></div></div>'
      ),
      z = d.querySelector('.junts-part');
    H.capes.modal(d, true);
    function fet(t) {
      d.tanca();
      canvia(t);
    }
    function tria(text, L, fes) {
      var e = T.crea('<label>' + T.net(text) + '<select><option value="">Tria\'l…</option></select></label>'),
        s = e.querySelector('select');
      L.forEach(function (o) {
        s.appendChild(new Option(o[1], o[0]));
      });
      s.addEventListener('change', function () {
        if (s.value !== '') {
          fes(+s.value);
          fet();
        }
      });
      z.appendChild(e);
    }
    // On comença. Si surt més d'una vegada, es mou a totes o només en una: els compassos que es poden triar són els del
    // voltant d'aquella vegada
    function comenca() {
      var e = T.crea(
          '<div class="mou"><label>Comença al compàs<select></select></label>' +
            (x.I.length > 1
              ? '<label>i això val per a<select><option value="">totes les vegades</option>' +
                x.I.map(function (t, j) {
                  return (
                    '<option value="' +
                    j +
                    '">la ' +
                    (j + 1) +
                    'a vegada (' +
                    H.youtube.rellotge(p.temps[t[0]]) +
                    ')</option>'
                  );
                }).join('') +
                '</select></label>'
              : '') +
            '</div>'
        ),
        S = e.querySelectorAll('select'),
        on = S[0],
        quina = S[1],
        K = H.graella.compassos(p);
      function nomes() {
        return quina && quina.value !== '' ? +quina.value : undefined;
      }
      function omple() {
        var n = nomes(),
          t = n === undefined ? x.model : x.I[n],
          i = 0,
          k;
        while (i < K.length && K[i].b0 < Math.max(t[0], ini(t))) i++;
        on.innerHTML = '';
        for (k = -12; k <= 12; k++)
          if (K[i + k] && (!k || mogudes(p, l, k, n)))
            on.appendChild(
              new Option((K[i + k].num || '0') + ' (' + graus(p, K[i + k].b0, K[i + k].b1) + ')', k, !k, !k)
            );
        on.disabled = on.length < 2;
      }
      on.addEventListener('change', function () {
        var n = nomes(),
          t = n === undefined ? x.model : x.I[n],
          i = 0;
        while (K[i].b0 < Math.max(t[0], ini(t))) i++;
        t = p.temps[K[i + +on.value].b0];
        if (mou(p, l, +on.value, n)) fet(t);
      });
      if (quina) quina.addEventListener('change', omple);
      omple();
      z.appendChild(e);
      z.appendChild(
        T.crea(
          '<p class="ajuda">' +
            (i
              ? 'El que guanya o perd aquesta part ho perd o ho guanya la que va davant.'
              : 'Els compassos que treguis del començament de la cançó seran una part nova.') +
            '</p>'
        )
      );
    }
    comenca();
    if (C.length)
      tria(
        'Parteix-la en dues. La segona comença al compàs',
        C.map(function (c) {
          return [c.b0 - ini(x.model), c.num + ' (' + graus(p, c.b0, c.b1) + ')'];
        }),
        function (n) {
          parteix(p, l, n);
        }
      );
    if (seg && seg[2] !== l) {
      var b = T.crea(
        '<button type="button">Ajunta-la amb la part ' + p.parts.noms[seg[2]] + ', que la segueix</button>'
      );
      b.addEventListener('click', function () {
        ajunta(p, i);
        fet();
      });
      z.appendChild(b);
    }
    if (altres.length)
      tria(
        'És la mateixa part que',
        altres.map(function (y) {
          return [y.l, 'Part ' + y.nom];
        }),
        function (m) {
          fusiona(p, l, m);
        }
      );
    d.querySelector('[data-q=tanca]').addEventListener('click', function () {
      d.tanca();
    });
    return d;
  }

  // Les diferències d'una part, comparades d'oïda una per una: sona una vegada i després l'altra, i l'usuari diu si fan
  // el mateix. op: { escolta(segon, segon, despres), atura(), canvia(acords) → s'ha respost; acords: n'ha canviat
  // algun; acaba() → s'ha tancat el full }
  function fullCompara(p, l, op) {
    var fetes = 0;
    function posa(a, b, q) {
      p.acord[a] = puja(p.acord[b], q);
      p.matis[a] = p.matis[b];
      p.baix[a] = p.baix[b];
    }
    function seguent() {
      var x = lletres(p).filter(function (y) {
          return y.l === l;
        })[0],
        L = x ? perComparar(p, x) : [],
        vell = document.querySelector('.full'),
        u = L[0];
      if (!u) {
        if (vell) vell.tanca();
        return op.acaba();
      }
      var m = x.model,
        t = x.I[u.i],
        q = t[3] - m[3],
        A = [
          [x.I.indexOf(m), u.m0, u.m0 + u.t1 - u.t0, u.m1],
          [u.i, u.t0, u.t1, u.t1]
        ].sort(function (a, b) {
          return a[0] - b[0];
        }),
        im = x.I.indexOf(m),
        un = u.num === u.fi;
      var d = T.obreFull(
          '<div class="full" role="dialog" aria-label="Compara d\'oïda"><div class="cap"><strong>Part ' +
            x.nom +
            (un ? ', compàs ' + u.num : ', compassos ' + u.num + (u.fi - u.num > 1 ? '–' : ' i ') + u.fi) +
            '</strong><span class="ajuda">' +
            (fetes + 1) +
            ' de ' +
            (fetes + L.length) +
            '</span><button type="button" class="enllac" data-q="tanca">Tanca</button></div><p>Sonen una rere l\'altra. Fan el mateix?</p><div class="oida"></div><div class="fila"></div></div>'
        ),
        z = d.querySelector('.oida'),
        f = d.querySelector('.fila'),
        F = [];
      H.capes.modal(d, true);
      // Si abans hi ha un compàs de la mateixa part, també sona: el canvi se sent millor si se sap d'on ve
      function sona(j, seg) {
        var a = A[j][1],
          abans = u.m0 - m[0] >= p.compas ? p.compas : 0;
        F.forEach(function (e, k) {
          e.classList.toggle('sona', k === j);
        });
        op.escolta(p.temps[a - abans], p.temps[A[j][2]], seg);
      }
      function totes() {
        sona(0, function () {
          if (d.isConnected) sona(1);
        });
      }
      function respon(fes) {
        op.atura();
        if (fes) fes();
        else marca(p, u.t0, u.t1);
        fetes++;
        op.canvia(!!fes);
        seguent();
      }
      A.forEach(function (v, j) {
        var e = T.crea(
          '<div><button type="button">▶ ' + (v[0] + 1) + 'a vegada</button><div class="gra-part"></div></div>'
        );
        z.appendChild(e);
        H.graella.pinta(e.lastChild, p, { des: v[1], fins: v[3] });
        e.firstChild.addEventListener('click', function () {
          sona(j);
        });
        F.push(e);
      });
      function comModel() {
        for (var k = u.t0; k < u.t1; k++) posa(k, u.m0 + k - u.t0, q);
      }
      // La resposta A/B només autoritza les dues passades escoltades.
      function comAltra() {
        for (var k = u.t0; k < u.t1; k++) posa(u.m0 + k - u.t0, k, -q);
      }
      function protegida(inici) {
        for (var i = inici; i < inici + u.t1 - u.t0; i++) {
          if ((p.protegits && p.protegits.has(i)) || revisat(p, i, i + 1)) return true;
        }
        return false;
      }
      var opcions = [['No, són diferents', null]];
      A.forEach(function (v) {
        var model = v[0] === im;
        if (!protegida(model ? u.t0 : u.m0))
          opcions.push(['Sí, com la ' + (v[0] + 1) + 'a', model ? comModel : comAltra]);
      });
      if (opcions.length < 3)
        f.appendChild(
          T.crea('<p class="ajuda">Hi ha una decisió anterior. Si la vols canviar, toca directament el compàs.</p>')
        );
      opcions.forEach(function (r) {
        var b = T.crea('<button type="button">' + r[0] + '</button>');
        b.addEventListener('click', function () {
          respon(r[1]);
        });
        f.appendChild(b);
      });
      var e = T.crea('<button type="button" class="enllac">Torna-les a sentir</button>');
      e.addEventListener('click', totes);
      f.appendChild(e);
      d.querySelector('[data-q=tanca]').addEventListener('click', function () {
        op.atura();
        d.tanca();
        op.acaba();
      });
      d.mostra(u.num);
      totes();
    }
    seguent();
  }

  H.estructura = {
    lletra: lletra,
    te: te,
    volta: volta,
    bucle: bucle,
    ambParts: ambParts,
    pintaVolta: pintaVolta,
    diuVolta: diuVolta,
    seguit: seguit,
    copia: copia,
    lletres: lletres,
    llocs: llocs,
    edicio: edicio,
    puja: puja,
    copiaA: copiaA,
    marca: marca,
    repetida: repetida,
    quadra: quadra,
    ajunta: ajunta,
    parteix: parteix,
    fusiona: fusiona,
    mogudes: mogudes,
    mou: mou,
    ini: ini,
    notes: notes,
    perComparar: perComparar,
    fullCompara: fullCompara,
    pinta: pinta,
    full: full
  };
})((window.HARMONIA = window.HARMONIA || {}));
