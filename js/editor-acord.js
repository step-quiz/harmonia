// ════════════════════════════════════════════════════════
// js/editor-acord.js — La targeta d'un acord
//
// Una peça de js/editor.js. Quin acord hi sents, entre els pocs que el motor dubta o entre tots; on més s'aplica, i
// comparar-ho d'oïda amb els altres llocs que s'hi assemblen.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos,
    T = H.taller,
    S = H.estructura,
    R = H.revisio;

  // pan: el que comparteixen les peces de la pantalla d'una cançó (js/editor.js)
  H.editorAcord = function (pan) {
    // S.edicio fixa els llocs equivalents abans de sentir la primera alternativa.
    // Es pot aplicar una correcció a més llocs sense donar-los per resolts.
    function abast(co) {
      var canvi = S.edicio(pan.p, co),
        nums = canvi.altres,
        el = T.crea('<div class="abast"></div>');
      var triats = new Set(),
        confirma = false,
        mode = null,
        abastAnterior;
      function mostra(modificat, triada, abastActual) {
        var nou = modificat ? (triada ? 'tots' : 'aplica') : triada ? 'confirma' : '';
        if (nou === mode && abastActual === abastAnterior) return;
        abastAnterior = abastActual;
        mode = nou;
        el.innerHTML = '';
        triats.clear();
        confirma = false;
        el.hidden = !mode || !nums.length;
        if (el.hidden) return;
        var prefix = modificat ? 'Aplica' : 'Confirma';
        var doble = T.crea('<div class="conjunta"></div>');
        var valida = pan.boto('', '', function () {
          confirma = !confirma;
          actualitza();
        });
        function actualitza() {
          doble.hidden = mode !== 'tots' || !triats.size;
          valida.textContent = triats.size === 1 ? 'Aplica i confirma tots dos' : 'Aplica i confirma els seleccionats';
          valida.setAttribute('aria-label', valida.textContent);
          valida.setAttribute('aria-pressed', confirma);
          if (resum)
            resum.textContent = !triats.size
              ? 'Només aquí · Tria altres compassos'
              : prefix + ' també al ' + Array.from(triats).join(', ');
        }
        function tria(n, si) {
          if (si) triats.add(n);
          else triats.delete(n);
          confirma = false;
          actualitza();
        }
        var resum;
        if (nums.length === 1) {
          el.appendChild(
            A.commutador(
              'Abast del canvi',
              [
                ['aqui', 'Només aquí'],
                ['altres', prefix + ' també al ' + nums[0]]
              ],
              'aqui',
              function (v) {
                tria(nums[0], v === 'altres');
              }
            )
          );
        } else {
          var l = T.crea('<details><summary></summary><div class="passades"></div></details>');
          resum = l.firstChild;
          nums.forEach(function (n) {
            var b = pan.boto('Compàs ' + n, '', function () {
              tria(n, !triats.has(n));
              b.setAttribute('aria-pressed', triats.has(n));
            });
            b.setAttribute('aria-label', b.textContent);
            b.setAttribute('aria-pressed', false);
            l.lastChild.appendChild(b);
          });
          el.appendChild(l);
        }
        doble.appendChild(valida);
        el.appendChild(doble);
        actualitza();
      }
      function aplica(locals, canviats) {
        var destins = [],
          revisats = locals.slice();
        canvi.aplica(Array.from(triats)).forEach(function (x) {
          function alDesti(b) {
            return x.b0 + b - co.b0;
          }
          canviats.forEach(function (b) {
            destins.push(alDesti(b));
          });
          if (confirma || mode === 'confirma')
            locals.forEach(function (b) {
              revisats.push(alDesti(b));
              destins.push(alDesti(b));
            });
        });
        return { confirmats: revisats, destins: Array.from(new Set(destins)) };
      }
      return { el: el, mostra: mostra, aplica: aplica };
    }
    function lloc(t, co) {
      var nom = co.num ? 'Compàs ' + co.num : 'Abans del compàs 1';
      var primer = ((t.b0 + pan.p.fase) % pan.p.compas) + 1,
        ultimTemps = primer + t.b1 - t.b0 - 1;
      if (t.b0 !== co.b0 || t.b1 !== co.b1) nom += ' · temps ' + primer + (ultimTemps > primer ? '–' + ultimTemps : '');
      return nom;
    }
    function interval(a, b) {
      var L = [];
      for (var i = a; i < b; i++) L.push(i);
      return L;
    }
    // L'esborrany només alimenta la pantalla i el reproductor. Ni tan sols un desament asíncron del títol o de la
    // gravació pot desar una prova d'acord.
    function preguntaAcord(q, sonava) {
      var original = pan.c.peça,
        t = q.t,
        dub = !!q.grup,
        k = pan.p.centre[t.b0],
        C = H.graella.compassos(pan.p);
      var co = C.find(function (x) {
        return x.b0 <= t.b0 && t.b0 < x.b1;
      });
      var inici = original.acord[t.b0],
        triat = inici,
        sentit = false,
        locals = [],
        canviats = [];
      var dades = R.mateixaGraella(pan.p, pan.r) && pan.r.altres ? pan.r : null;
      pan.p = pan.copiaPeça(original);
      R.indexa(pan.p, pan.c.revisio);
      var ed = abast(co);
      function torna() {
        pan.p = original;
        pan.esc.refes(pan.p, pan.info());
        pan.so.refes();
      }
      // El compàs i el d'abans, una vegada i una altra. Si la cançó ja hi és, no se'n sent cap tall
      function entorn(on) {
        return [pan.p.temps[C[Math.max(0, C.indexOf(on) - 1)].b0], pan.p.temps[on.b1]];
      }
      function sona(on, font) {
        var e = entorn(on);
        pan.esc.mira(on === co ? t.b0 : on.b0);
        pan.so.queda(e[0], e[1], font);
      }
      function escolta() {
        sona(co, sentit ? 'canço i acords' : 'canço');
      }
      // Comparar amb la gravació sola no canvia el lloc de la decisió.
      function compara() {
        var vistos = new Set(),
          altres = [];
        (q.grup || [t]).forEach(function (u) {
          S.llocs(original, u.b0, u.b1).forEach(function (l) {
            if (l.b0 === t.b0 || vistos.has(l.b0)) return;
            var c2 = C.find(function (x) {
              return x.b0 <= l.b0 && l.b0 < x.b1;
            });
            if (!c2 || c2.b0 === co.b0) return;
            vistos.add(l.b0);
            altres.push({ t: l, co: c2 });
          });
        });
        if (!altres.length || !pan.seSent()) return null;
        var d = T.crea(
          '<details class="escoltes"><summary>Compara d’oïda</summary><div class="passades"></div></details>'
        );
        d.lastChild.appendChild(pan.boto('Torna al ' + (co.num || 'principi'), '', escolta));
        altres
          .sort(function (a, b) {
            return a.t.b0 - b.t.b0;
          })
          .forEach(function (x) {
            d.lastChild.appendChild(
              pan.boto(lloc(x.t, x.co), '', function () {
                sona(x.co, 'canço');
              })
            );
          });
        d.addEventListener('toggle', function () {
          if (!d.open && d.isConnected) escolta();
        });
        return d;
      }
      var escoltes = dub ? compara() : null;
      function actualitza() {
        canviats = interval(co.b0, co.b1).filter(function (b) {
          return ['acord', 'matis', 'baix'].some(function (x) {
            return original[x][b] !== pan.p[x][b];
          });
        });
        ed.mostra(canviats.length > 0, locals.length > 0, canviats.join() + '/' + locals.join());
      }
      function tria(a) {
        sentit = true;
        triat = a;
        var z = a === inici ? null : pan.baix(t.b0, t.b1, a);
        for (var b = t.b0; b < t.b1; b++) {
          pan.p.acord[b] = a;
          pan.p.matis[b] = a === inici ? original.matis[b] : '';
          pan.p.baix[b] = a === inici ? original.baix[b] : z;
        }
        pan.esc.refes(pan.p, pan.info());
        pinta();
        escolta();
      }
      function pinta() {
        locals = dub || triat !== inici || original.pendents.has(t.b0) ? interval(t.b0, t.b1) : [];
        actualitza();
        var paleta = q.tots || !dub || !dades;
        var O = paleta ? H.graus.paleta(k).slice(0, 8) : T.opcions(original, dades, t).slice(0, 3);
        if (O.indexOf(triat) < 0) O[O.length - 1] = triat;
        if (O.indexOf(inici) < 0) O[O.length - 1 - (O[O.length - 1] === triat ? 1 : 0)] = inici;
        var B = O.map(function (a) {
          var x = T.fitxa(
            a,
            k,
            a === inici ? original.matis[t.b0] : '',
            a === inici ? original.baix[t.b0] : 0,
            pan.p.acord[t.b1]
          );
          x.setAttribute('aria-pressed', a === triat);
          x.addEventListener('click', function () {
            tria(a);
          });
          return x;
        });
        pan.carta.el = pan.targeta({
          titol: lloc(t, co),
          classe: paleta ? 'moltes' : 'poques',
          opcions: B,
          text: dub ? pan.compta() + 'Quin acord hi sents?' : 'Si hi sents un altre acord, toca’l.',
          botons: pan.peu([
            pan.boto('Continua', 'gros', continua),
            !paleta
              ? pan.boto('És un altre acord', 'text', function () {
                  q.tots = true;
                  pinta();
                })
              : pan.boto('Més opcions', 'text', mes)
          ])
        });
        if (!pan.revisant)
          pan.carta.el.appendChild(
            pan.boto(dub ? 'Ara no' : 'Cancel·la', 'text', function () {
              torna();
              pan.deixa();
            })
          );
        var opcions = pan.carta.el.querySelector('.opcions');
        opcions.after(ed.el);
        if (escoltes) opcions.after(escoltes);
        pan.pintaSota();
      }
      function continua() {
        var x = ed.aplica(locals, canviats);
        if (R.anota(pan.p, pan.c.revisio, original, dub ? 'guiada' : 'manual', x.confirmats, x.destins)) {
          pan.c.peça = pan.p;
          pan.canvia();
        } else torna();
        if (!locals.length) pan.revisant = null;
        pan.tancaCarta(dub ? co.b1 : co.b0);
      }
      function mes() {
        // El full conserva la tria de la targeta, però cap confirmació implícita d'una tríada si només es retoca el
        // matís, el baix o el centre.
        var editats = new Set(triat !== inici ? interval(t.b0, t.b1) : []);
        pan.carta.el = null;
        pan.pintaSota();
        pan.esc.mira(t.b0);
        var retocat = editats.size > 0;
        var d = T.full({
          peça: pan.p,
          original: original,
          compas: co,
          tros: t,
          abast: ed.el,
          baix: pan.baix,
          seleccio: function (I) {
            if (!retocat) {
              locals = I.filter(function (b) {
                return original.pendents.has(b);
              });
              actualitza();
            }
          },
          escolta: function (a, b) {
            pan.so.tros(a, b, 'canço i acords');
          },
          canvia: function (I, camp) {
            retocat = true;
            if (camp === 'acord')
              I.forEach(function (b) {
                editats.add(b);
              });
            locals = Array.from(editats);
            actualitza();
            pan.esc.refes(pan.p, pan.info());
            pan.so.refes();
          }
        });
        pan.carta.full = d;
        d.enTancar = function () {
          if (d.confirmat) continua();
          else {
            torna();
            pan.deixa();
          }
        };
      }
      pan.obreCarta({ el: null, b0: t.b0, tros: entorn(co), torna: escolta, desfes: torna }, sonava);
      pinta();
      escolta();
    }
    // S'ha tocat un acord. Si porta «?», es pregunta com quan s'ofereix: amb els pocs acords entre els quals es dubta
    function obreCompas(co, i) {
      if (pan.op.nomes) return pan.ves(pan.p.temps[co.b0], true);
      var sonava = pan.carta && !pan.carta.final ? pan.carta.sonava : pan.so.sona();
      pan.descarta();
      var X = H.graella.trossos(pan.p, co, true),
        x = X[i] || X[0];
      preguntaAcord(
        (pan.seSent() &&
          pan.preguntes().filter(function (q) {
            return q.t.b0 === x.b0;
          })[0]) || { t: x },
        sonava
      );
    }

    Object.assign(pan, { lloc: lloc, preguntaAcord: preguntaAcord, obreCompas: obreCompas });
  };
})((window.HARMONIA = window.HARMONIA || {}));
