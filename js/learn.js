// ════════════════════════════════════════════════════════
// js/learn.js — ?learn=1: David confirma, corregeix o matisa la proposta, i en baixa el JSON
//
// La proposta surt sola en tenir l'àudio (js/editor.js) i es desa de seguida com a esborrany, amb l'àudio, per no
// perdre res. «Confirma-ho i desa» la dona per bona i puntua el motor contra la resposta. Al JSON només hi van les
// cançons confirmades.
// Quina durada calia no es mesura aquí, que feia treballar massa el mòbil: surt del JSON (tools/avalua-corpus.js
// --durades).
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus,
    A = H.ajustos,
    T = H.taller,
    M = H.magatzem,
    J = H.json,
    E = H.editor,
    L = M.llista('learn');

  function aparell() {
    var ua = navigator.userAgent,
      tactil = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches),
      mena = !tactil ? 'ordinador' : Math.min(screen.width, screen.height) < 600 ? 'mòbil' : 'tauleta';
    var nav = /Edg\//.test(ua)
        ? 'Edge'
        : /Firefox\/|FxiOS/.test(ua)
          ? 'Firefox'
          : /Chrome\/|CriOS/.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'altre',
      sis = /Android/.test(ua)
        ? 'Android'
        : /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && tactil)
          ? 'iOS'
          : /Windows/.test(ua)
            ? 'Windows'
            : /Mac/.test(ua)
              ? 'Mac'
              : /CrOS/.test(ua)
                ? 'ChromeOS'
                : 'Linux';
    return mena + ', ' + nav + ', ' + sis;
  }
  // El que diu el motor, portat a les pulsacions de la resposta (amb un motor nou poden no ser les mateixes)
  function alinea(r, p) {
    var o = { acord: [], centre: [] },
      i = 0;
    for (var b = 0; b < p.acord.length; b++) {
      var t = (p.temps[b] + p.temps[b + 1]) / 2;
      while (i < r.acord.length - 1 && r.temps[i + 1] <= t) i++;
      o.acord.push(r.acord[i]);
      o.centre.push(r.centre[i]);
    }
    return o;
  }
  function tant(x) {
    return x === null || x === undefined ? '—' : String(x).replace('.', ',') + '\u00a0%';
  }
  function nom(c) {
    return (c.titol || 'Sense títol') + (c.artista ? ', ' + c.artista : '');
  }

  H.learn = function () {
    var P = H.app.principal,
      ed = null,
      oberta = null,
      dit = false,
      diu = '';
    H.app.rotul.textContent = 'Mode learn';
    P.innerHTML =
      '<h1>Resol una cançó</h1><p>Tria una gravació, si pot ser de la cançó sencera. Els acords aniran sortint a mesura que soni, i el web et preguntarà el que no tingui clar.</p><div id="font"></div><div id="feina"></div><div id="llista"></div>';
    var feina = document.getElementById('feina'),
      lli = document.getElementById('llista');
    T.font(document.getElementById('font'), { max: 480, bo: 90, te: nova });
    L.carrega().then(function () {
      pintaLlista();
      document.addEventListener('ajustos', pintaLlista);
      // S'ha tornat a carregar la pàgina amb una cançó oberta: es torna a obrir
      var h = history.state && history.state.harmonia;
      if (h && L.copia(h)) reobre(h);
      else if (h) history.replaceState(null, '');
    });
    function reobre(id) {
      var c = posaAlDia(L.copia(id));
      audio(c).then(function (g) {
        obre(c, g);
      });
    }

    function nova(g) {
      if (ed) ed.treu();
      ed = null;
      T.analitza(g, {}, T.progres(feina))
        .then(function (r) {
          var c = {
            id: Date.now().toString(36),
            titol: g.nom || '',
            artista: '',
            notes: '',
            quan: new Date().toISOString(),
            origen: g.origen,
            so: g.ajustos || null,
            video: g.video || null,
            durada: r.durada,
            resultat: r,
            estat: 'esborrany'
          };
          obre(c, g);
          desa(c, g);
          return T.detall()
            .then(function (d) {
              c.detall = d;
              desa(c, null);
            })
            .catch(function () {
              /* el JSON anirà sense detall */
            });
        })
        .catch(function (e) {
          T.noHaAnatBe(feina, e, function () {
            nova(g);
          });
        });
    }

    // c: la cançó que s'edita; g: l'àudio, o null si aquest navegador ja no el té
    function obre(c, g) {
      if (ed) ed.treu();
      oberta = c;
      feina.innerHTML = '';
      ed = E.obre(feina, c, {
        gravacio: g,
        repassa: true,
        titol: function () {
          return nom(c);
        },
        desa: function (x) {
          desa(x, null);
        },
        compara: function (x) {
          return x.punts ? alinea(x.resultat, x.peça) : null;
        },
        extra: function (el, c, ui) {
          extra(el, c, ui, g);
        },
        tanca: function () {
          ed = null;
          desaJa();
        }
      });
    }

    function extra(el, c, ui, g) {
      el.innerHTML =
        '<div class="dades"><label>Títol<input data-c="titol"></label><label>Artista<input data-c="artista"></label><label>Enllaç de YouTube<input data-c="url" type="url"></label><label>El fragment comença a<input data-c="inici" class="curt" placeholder="0:45"></label><label class="ample">Vols dir-me res més d\'aquesta cançó?<textarea data-c="notes" rows="2"></textarea></label></div><div class="fila"><button type="button" class="gros" data-q="desa">Confirma-ho i desa</button></div><div class="compara"></div>' +
        '<details class="escriu"><summary>Vols escriure tu una progressió?</summary><form class="prog"><label>Progressió<input name="text" placeholder="I V vi IV" autocapitalize="off" autocorrect="off" spellcheck="false"></label><label>Des del compàs<input name="des" class="curt" type="number" min="1" value="1"></label><label>Fins al compàs<input name="fins" class="curt" type="number" min="1" placeholder="el final"></label><button type="submit">Reparteix-la</button></form><p class="ajuda">Cada acord ocupa un compàs. Si n\'hi ha dos en un compàs, separa els compassos amb barres: I | V | vi | IV V.</p><p class="missatge" role="status"></p></details>';
      function $(s) {
        return el.querySelector(s);
      }
      ['titol', 'artista', 'notes'].forEach(function (k) {
        $('[data-c=' + k + ']').value = c[k] || '';
        $('[data-c=' + k + ']').addEventListener('input', function () {
          c[k] = this.value;
          if (c.auto) delete c.auto[k];
          ui.titol();
          desaAviat(c);
        });
      });
      $('[data-c=url]').value = c.video ? c.video.url : '';
      $('[data-c=inici]').value = c.video && c.video.inici ? H.youtube.rellotge(c.video.inici) : '';
      function video() {
        var url = $('[data-c=url]').value.trim(),
          v = H.youtube.llegeix(url),
          t = $('[data-c=inici]').value,
          ini = t ? H.youtube.segons(t) : v ? v.inici : 0,
          vell = c.video;
        c.video = v
          ? {
              url: url,
              id: v.id,
              inici: vell && vell.id === v.id && Math.round(vell.inici) === Math.round(ini) ? vell.inici : ini
            }
          : null;
      }
      ['url', 'inici'].forEach(function (k) {
        $('[data-c=' + k + ']').addEventListener('input', function () {
          video();
          desaAviat(c);
          if (k === 'url') omple();
        });
      });
      // Títol i artista surten del vídeo. No toca mai el que ha escrit la persona; si canvia l'enllaç, refà el que
      // havia posat el web (c.auto)
      function omple() {
        var id = c.video && c.video.id;
        if (!id) return;
        H.youtube.dades(id).then(function (d) {
          if (!d || !c.video || c.video.id !== id) return;
          var fet = false;
          c.auto = c.auto || {};
          ['titol', 'artista'].forEach(function (k) {
            if (d[k] && c[k] !== d[k] && (!String(c[k] || '').trim() || c.auto[k] === c[k])) {
              c[k] = c.auto[k] = d[k];
              $('[data-c=' + k + ']').value = d[k];
              fet = true;
            }
          });
          if (fet) {
            ui.titol();
            desa(c, null);
          }
        });
      }
      omple();

      $('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var p = ui.peça(),
          mis = $('.missatge'),
          C = H.graella.compassos(p),
          des = Math.max(1, +this.des.value || 1),
          fins = +this.fins.value || Infinity,
          i0 = 0;
        while (i0 < C.length && C[i0].num < des) i0++;
        if (i0 >= C.length) {
          mis.textContent = 'Aquesta gravació només té ' + C[C.length - 1].num + ' compassos.';
          return;
        }
        var r = G.llegeixProgressio(this.text.value, p.centre[C[i0].b0]);
        if (r.error || !r.compassos.length) {
          mis.textContent = r.error
            ? 'No entenc «' + r.error + '». Escriu graus (I, vi, V/V) o noms (Do, La m).'
            : 'Escriu la progressió, per exemple I V vi IV.';
          return;
        }
        var canvis = [],
          conflictes = [];
        for (var i = i0; i < C.length && C[i].num <= fins; i++) {
          var A = r.compassos[(i - i0) % r.compassos.length],
            c0 = C[i],
            tot = p.compas,
            d0 = i === 0 ? tot - (c0.b1 - c0.b0) : 0;
          for (var b = c0.b0; b < c0.b1; b++) {
            var x = A[Math.min(A.length - 1, Math.floor(((b - c0.b0 + d0) * A.length) / tot))];
            if (p.acord[b] === x.a && p.matis[b] === x.matis && p.baix[b] === x.baix) continue;
            if (p.protegits.has(b) && conflictes.indexOf(c0.num) < 0) conflictes.push(c0.num);
            canvis.push([b, x]);
          }
        }
        if (
          conflictes.length &&
          !window.confirm(
            'Substitueixes decisions anteriors als compassos ' +
              conflictes.join(', ') +
              '. Si canvia un acord que havies confirmat, el dubte es tornarà a obrir. Vols continuar?'
          )
        )
          return;
        canvis.forEach(function (q) {
          var b = q[0],
            x = q[1];
          p.acord[b] = x.a;
          p.matis[b] = x.matis;
          p.baix[b] = x.baix;
        });
        mis.textContent = '';
        ui.canvia();
      });

      $('[data-q=desa]').addEventListener('click', function () {
        video();
        var p = ui.peça();
        c.estat = 'confirmada';
        c.punts = H.analisi.puntua(c.resultat, p);
        ui.repinta();
        delete c.corba;
        $('.compara').innerHTML = '';
        escriu(c, g).then(mostra, function () {
          $('.compara').innerHTML =
            '<p class="avis">No s\'ha pogut desar. Torna a la llista i baixa el JSON abans de tancar la pàgina.</p>';
        });
      });
      function mostra() {
        var z = $('.compara'),
          q = c.punts;
        if (!q) {
          z.innerHTML = '';
          return;
        }
        if (!E.repassada(c)) {
          z.innerHTML =
            '<p><strong>Desada, però sense repassar.</strong> És la proposta tal com ha sortit, i el JSON no dirà què hi falla. Escolta-la, contesta el que et pregunti i torna-la a desar.</p>';
          return;
        }
        z.innerHTML =
          "<p><strong>Desada.</strong> La proposta encertava l'acord el " +
          tant(q.acords) +
          ' del temps, i el centre tonal, el ' +
          tant(q.centre) +
          '.</p>' +
          (q.acords < 100
            ? '<p class="ajuda">A «Tota la cançó», sota de cada acord que has canviat hi ha el que deia la proposta.</p>'
            : '');
      }
      mostra();
    }

    // Mentre s'escriu, desar espera una pausa de mig segon
    var espera = null;
    function desaAviat(c) {
      if (espera && espera.c.id !== c.id) desaJa();
      if (espera) clearTimeout(espera.t);
      espera = { c: c, t: setTimeout(desaJa, 500) };
    }
    function desaJa() {
      if (espera) desa(espera.c, null);
    }
    addEventListener('pagehide', desaJa);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) desaJa();
    });
    function desa(c, g) {
      return escriu(c, g).catch(function () {
        /* ja s'ha dit */
      });
    }
    // La promesa falla si la cançó no s'ha pogut escriure; l'avís surt una sola vegada
    function escriu(c, g) {
      if (espera) {
        var e = espera;
        clearTimeout(e.t);
        espera = null;
        if (e.c.id !== c.id) desa(e.c, null);
      }
      var fet = L.desa(c).catch(function (e) {
        if (!dit)
          H.capes.avisa(
            "No s'ha pogut desar la cançó: el navegador no ho permet, o no li queda espai. Baixa el JSON abans de tancar la pàgina."
          );
        dit = true;
        throw e;
      });
      pintaLlista();
      return fet.then(function () {
        return (
          g &&
          M.desaAudio(c.id, g).catch(function () {
            /* sense àudio desat: només no es podrà tornar a sentir ni a analitzar */
          })
        );
      });
    }
    // Les cançons desades amb la primera versió no tenien estat
    function posaAlDia(c) {
      c.estat = c.estat || (c.punts ? 'confirmada' : 'esborrany');
      E.completa(c.peça);
      return c;
    }
    function totes() {
      return L.totes()
        .map(posaAlDia)
        .sort(function (a, b) {
          return a.quan < b.quan ? 1 : -1;
        });
    }
    function confirmades() {
      return totes().filter(function (c) {
        return c.estat === 'confirmada';
      });
    }
    function json() {
      desaJa();
      return JSON.stringify({
        format: J.FORMAT,
        copiat: new Date().toISOString(),
        aparell: aparell(),
        'cançons': confirmades().map(function (c) {
          c.punts = H.analisi.puntua(c.resultat, c.peça);
          return J.escriu(c);
        })
      });
    }
    function audio(c) {
      return M.llegeixAudio(c.id).catch(function () {
        return null;
      });
    }

    function pintaLlista() {
      var C = totes(),
        n = confirmades().length;
      if (!C.length) {
        lli.innerHTML = '';
        return;
      }
      lli.innerHTML =
        '<h2>Les cançons</h2><ul class="llista"></ul>' +
        (n
          ? '<div class="fila"><button type="button" class="gros" data-q="baixa">Baixa el JSON</button><button type="button" data-q="copia">Copia\'l</button><button type="button" data-q="repeteix">Torna a analitzar-les totes</button></div><p class="missatge" role="status"></p><p class="ajuda">Baixa el JSON i adjunta\'l al xat. També el pots copiar, però és un text tan llarg que el teclat del mòbil pot anar lent una estona.</p><p class="ajuda">Fes-ho sovint: Safari esborra aquestes dades si passen set dies sense obrir el web. L\'àudio no hi va.</p>'
          : '<p class="ajuda">Quan en confirmis una, aquí podràs copiar el JSON.</p>');
      C.forEach(function (c) {
        var sota =
          c.estat !== 'confirmada'
            ? 'Per confirmar'
            : !E.repassada(c)
              ? 'Desada sense repassar'
              : A.centre(E.centrePrincipal(c.peça)) +
                '. La proposta encertava: acords, ' +
                tant(c.punts && c.punts.acords) +
                '; centre, ' +
                tant(c.punts && c.punts.centre);
        lli.querySelector('ul').appendChild(
          T.fila(
            nom(c),
            sota,
            function () {
              reobre(c.id);
            },
            function () {
              if (espera && espera.c.id === c.id) {
                clearTimeout(espera.t);
                espera = null;
              }
              if (ed && oberta.id === c.id) {
                ed.treu();
                ed = null;
              }
              L.treu(c.id).catch(function () {
                /* continuarà a la llista */
              });
              M.esborraAudio(c.id).catch(function () {
                /* no hi era */
              });
              pintaLlista();
            },
            'canço-' + c.id
          )
        );
      });
      if (!n) return;
      var mis = lli.querySelector('.missatge');
      mis.textContent = diu;
      diu = '';
      if (!T.hiEs('baixa')) lli.querySelector('[data-q=baixa]').hidden = true;
      lli.querySelector('[data-q=copia]').addEventListener('click', function () {
        var t = json();
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
          .then(function () {
            mis.textContent =
              'Copiat: ' + n + (n === 1 ? ' cançó' : ' cançons') + ', ' + Math.round(t.length / 1024) + ' kB.';
          })
          .catch(function () {
            mis.innerHTML =
              'No s\'ha pogut copiar sol. Selecciona aquest text i copia\'l:<textarea rows="4" readonly></textarea>';
            var a = mis.querySelector('textarea');
            a.value = t;
            a.select();
          });
      });
      lli.querySelector('[data-q=baixa]').addEventListener('click', function () {
        M.baixa('harmonia-learn-' + new Date().toISOString().slice(0, 10) + '.json', json());
      });
      lli.querySelector('[data-q=repeteix]').addEventListener('click', repeteix);
    }

    // Amb un motor nou: es torna a analitzar l'àudio desat i es compara amb la mateixa resposta.
    // Mentre dura, cap cançó no es pot obrir ni esborrar: el que s'hi canviés es perdria en desar-ne l'anàlisi nova
    function repeteix() {
      desaJa();
      var I = confirmades().map(function (c) {
          return c.id;
        }),
        abans = 0,
        ara = 0,
        k = 0,
        sense = 0,
        noves = 0,
        mal = 0,
        prou = false,
        font = document.getElementById('font'),
        q = null;
      font.inert = true;
      lli.innerHTML = '<h2>Les cançons</h2><div></div><p class="fila"><button type="button">Atura-ho</button></p>';
      var va = T.progres(lli.querySelector('div'), ' '),
        text = lli.querySelector('.avenc p'),
        b = lli.querySelector('button');
      b.addEventListener('click', function () {
        prou = true;
        if (q) q.cancela();
        acaba();
      });
      H.capes.enfoca(b);
      function una(i) {
        if (prou) return;
        if (i === I.length) return acaba();
        var c = posaAlDia(L.copia(I[i]));
        text.textContent = 'Analitzant ' + (i + 1) + ' de ' + I.length + ': ' + nom(c);
        va(i / I.length);
        audio(c)
          .then(function (g) {
            if (!g) {
              sense++;
              return;
            }
            q = T.analitza(g, c.op || {}, function (x) {
              if (!prou) va((i + x) / I.length);
            });
            return q.then(function (r) {
              return T.detall()
                .then(function (d) {
                  c.detall = d;
                })
                .catch(function () {
                  /* sense detall */
                })
                .then(function () {
                  if (prou) return;
                  var vell = c.punts;
                  // si no s'havia repassat, la «resposta» era la proposta vella: ara, la nova
                  if (!E.repassada(c)) {
                    noves++;
                    c.peça = E.proposta(r);
                    c.primer = null;
                    c.revisio = E.revisioNova();
                  }
                  c.resultat = r;
                  delete c.corba;
                  c.punts = H.analisi.puntua(r, c.peça);
                  if (E.repassada(c) && vell && vell.acords !== null && c.punts.acords !== null) {
                    k++;
                    abans += vell.acords;
                    ara += c.punts.acords;
                  }
                  return L.desa(c);
                });
            });
          })
          .catch(function () {
            mal++;
          })
          .then(function () {
            una(i + 1);
          });
      }
      function acaba() {
        var R = [];
        if (prou) R.push('Ho has aturat: les que faltaven continuen com estaven.');
        if (k)
          R.push(
            'Acords encertats: abans, ' +
              tant(Math.round((10 * abans) / k) / 10) +
              '; ara, ' +
              tant(Math.round((10 * ara) / k) / 10) +
              '.'
          );
        if (noves)
          R.push(
            noves === 1
              ? 'La cançó sense repassar ja té la proposta nova.'
              : 'Les ' + noves + ' cançons sense repassar ja tenen la proposta nova.'
          );
        if (sense)
          R.push(
            sense === I.length
              ? "Aquest navegador no guarda l'àudio de cap cançó."
              : "No s'ha trobat l'àudio de " + sense + '.'
          );
        if (mal)
          R.push(
            mal === 1
              ? "N'hi ha una que no s'ha pogut analitzar o desar."
              : "N'hi ha " + mal + " que no s'han pogut analitzar o desar."
          );
        font.inert = false;
        diu = R.join(' ');
        pintaLlista();
      }
      una(0);
    }
  };
})(window.HARMONIA);
