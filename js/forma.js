// Mapa d'estudi. Una part pot compartir el principi amb una altra i acabar
// diferent. Els límits són pulsacions [b0, b1), sempre de la passada real.
// No es modifica el mapa del motor ni es copien acords entre passades.
(function (H) {
  'use strict';

  function coincidencia(p, a, b, n) {
    var iguals = 0;
    for (var i = 0; i < n; i++) {
      if (p.acord[a + i] >= 0 && p.acord[a + i] === p.acord[b + i] &&
          p.centre[a + i] === p.centre[b + i]) iguals++;
    }
    return iguals / n;
  }

  // Només si el motor ha agrupat totes les passades sota una sola lletra.
  // Una forma necessita dues passades de referència, una d'allargada i un
  // final propi que no sigui simplement tornar a començar el mateix patró.
  function proposta(p) {
    var t = p.parts && p.parts.trossos, m = p.compas;
    if (!t || t.length < 3 || !m || t[0][0] !== 0 ||
        t[t.length - 1][1] !== p.acord.length || t.some(function (q, i) {
          return q[2] !== t[0][2] || q[3] || q[1] <= q[0] ||
            (i && (q[0] !== t[i - 1][1] || (q[0] + p.fase) % m));
        })) return null;
    // La primera passada pot haver absorbit fins a dos compassos al principi.
    // Cerquem la llargada sencera en una altra passada, sense fixar-la a vuit.
    var candidats = [];
    t.slice(1).forEach(function (q) {
      var n = q[1] - q[0];
      if (n >= 4 * m && n % m === 0 && candidats.indexOf(n) < 0) candidats.push(n);
    });
    function prova(n) {
      var inici = t[0][1] - n, base = [], extres = [], curt = null;
      if (inici < 0 || inici > 2 * m || (inici + p.fase) % m) return null;
      var blocs = t.map(function (q, i) {
        var b0 = i ? q[0] : inici, b1 = q[1], llarg = b1 - b0;
        var x = { b0: b0, b1: b1, nom: 'A', n: Math.floor(llarg / m), resta: llarg % m };
        if (llarg === n) base.push(x);
        else if (llarg > n && llarg <= n + n / 2 && !x.resta) {
          x.tall = b0 + n;
          extres.push(x);
        } else if (i === t.length - 1 && llarg >= 2 * m && llarg <= 3 * n / 4) curt = x;
        return x;
      });
      if (base.length < 2 || !extres.length || base.length + extres.length + (curt ? 1 : 0) !== blocs.length) return null;
      // Una entrada desplaçada ha de guanyar almenys un compàs.
      if (inici && coincidencia(p, inici, base[1].b0, n) - coincidencia(p, 0, base[1].b0, n) < m / n) return null;
      if (base.some(function (a) { return coincidencia(p, inici, a.b0, n) < .75; })) return null;
      var finals = [];
      for (var i = 0; i < extres.length; i++) {
        var b = extres[i], fi = b.b1 - b.tall, millor = -1;
        // La referència és la passada completa que més s'hi assembla.
        base.forEach(function (a) {
          var s = coincidencia(p, a.b0, b.b0, n);
          if (s > millor) { millor = s; b.com = a.b0; }
        });
        if (millor < .75 || coincidencia(p, b.b0, b.tall, fi) > .5 ||
            coincidencia(p, b.com, b.tall, fi) > .5) return null;
        for (var j = b.tall; j < b.b1; j++) if (p.acord[j] < 0) return null;
        var model = finals.find(function (u) {
          return u.b1 - u.tall === fi && coincidencia(p, u.tall, b.tall, fi) >= .75;
        });
        if (!model) finals.push(b);
        b.nom = model ? model.nom : H.estructura.lletra(finals.length);
      }
      // El fragment curt pot ser un final o una gravació interrompuda.
      // Rep una lletra pròpia en aquesta vista provisional i conserva la resta.
      if (curt) curt.nom = H.estructura.lletra(finals.length + 1);
      return { blocs: blocs, inici: inici, llarg: n / m };
    }
    var opcions = candidats.map(prova).filter(Boolean);
    return opcions.length === 1 ? opcions[0] : null;
  }

  // La semblança serveix per resumir. Qualsevol diferència, també un baix,
  // un matís o una correcció local, continua visible i es pot desplegar.
  function variants(p, x) {
    var canvis = [], m = p.compas;
    for (var i = x.b0; i < x.tall; i += m) {
      for (var j = i; j < i + m; j++) {
        var k = x.com + j - x.b0;
        if (p.acord[j] !== p.acord[k] || p.centre[j] !== p.centre[k] ||
            (p.baix && p.baix[j] !== p.baix[k]) || (p.matis && p.matis[j] !== p.matis[k])) {
          canvis.push(i);
          break;
        }
      }
    }
    return canvis;
  }

  // La hipòtesi depèn de l'anàlisi original, mai d'un acord en previsualització.
  // Una divisió manual o una graella nova sempre tenen preferència.
  function estudi(p, r, revisio) {
    if (!r || !r.parts || !p.parts || (revisio && revisio.parts) ||
        p.fase !== r.fase || p.compas !== r.compas || p.acord.length !== r.acord.length ||
        p.parts.trossos.length !== r.parts.trossos.length ||
        p.parts.trossos.some(function (q, i) {
          return q.some(function (v, k) { return r.parts.trossos[i][k] !== v; });
        })) return null;
    var f = proposta(r);
    if (!f) return null;
    var so = Object.assign({}, r, { matis: r.matis || [], baix: r.baix || [] });
    return H.estructura.bucle(so) ? null : f;
  }

  function seguit(f) {
    var R = f.blocs.map(function (x) { return { b0: x.b0, b1: x.b1, nom: x.nom }; });
    if (f.inici) R.unshift({ b0: 0, b1: f.inici, nom: '' });
    return R;
  }

  // El full reutilitza la graella i el reproductor de l'editor. Els botons
  // d'escolta tenen un final exacte, encara que estigui activat el bucle.
  function pinta(el, p, f, op, so, mode, canvia) {
    var T = H.taller, C = H.graella.compassos(p), actiu = null, graelles = [], animacio;
    var zona = document.createElement('div'), triat = f.blocs.find(function (x) { return x.tall; });
    var tipus = H.ajustos.commutador('Vista de les parts', [['mapa', 'Mapa d’estudi'], ['edita', 'Edita les parts']], mode, vista);
    tipus.classList.add('tria-forma');
    el.appendChild(tipus);
    el.appendChild(zona);

    function num(b) { return C.find(function (x) { return x.b0 <= b && b < x.b1; }).num; }
    function rang(a, b) { return num(a) + (num(a) === num(b - 1) ? '' : '–' + num(b - 1)); }
    function unitats(n) { return n === 1 ? '1 compàs' : n + ' compassos'; }
    function rellotge(t) {
      var s = Math.round(t);
      return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
    }
    function icona(b, si) {
      b.setAttribute('aria-pressed', String(si));
      b.setAttribute('aria-label', (si ? 'Atura ' : 'Escolta ') + b.dataset.nom);
      b.innerHTML = H.escena.icona(si ? 'para' : 'toca');
      if (b.dataset.text) b.appendChild(document.createTextNode(b.dataset.text));
    }
    function atura() {
      if (!actiu) return;
      var b = actiu;
      actiu = null;
      cancelAnimationFrame(animacio);
      icona(b, false);
      graelles.forEach(function (g) { g.posa(null); });
      so.atura();
    }
    function segueix() {
      if (!actiu) return;
      if (!so.sona() || !el.isConnected) return atura();
      var t = so.ara();
      graelles.forEach(function (g) { g.posa(t); });
      animacio = requestAnimationFrame(segueix);
    }
    function boto(d, nom, a, b, text) {
      var e = T.crea('<button type="button" class="ico escolta-forma"></button>');
      e.dataset.nom = nom;
      if (text) e.dataset.text = text;
      icona(e, false);
      e.addEventListener('click', function () {
        var repetit = actiu === e;
        atura();
        if (repetit) return;
        so.tros(p.temps[a], p.temps[b], 'canço');
        actiu = e;
        icona(e, true);
        segueix();
      });
      d.appendChild(e);
    }
    function graella(d, a, b) {
      var g = document.createElement('div');
      d.appendChild(g);
      graelles.push(H.graella.pinta(g, p, { des: a, fins: b, compara: op.compara, toca: op.toca }));
      return g;
    }
    function fila(d, text, nom, a, b) {
      var z = T.crea('<div class="fila-forma"><div><strong></strong><small></small></div></div>');
      z.querySelector('strong').textContent = text;
      z.querySelector('small').textContent = 'c. ' + rang(a, b) + ' · ' + rellotge(p.temps[a]) + '–' + rellotge(p.temps[b]);
      boto(z, nom, a, b);
      d.appendChild(z);
    }
    function mostra(fitxa, x) {
      var n = x.n - f.llarg, durada = x.tall ? f.llarg + ' + ' + n + ' compassos' : unitats(x.n);
      if (x.resta) durada += ' i ' + x.resta + ' temps';
      fitxa.innerHTML = '<header class="cap-part"><b class="nom-part"></b><span></span></header>';
      var cap = fitxa.firstChild;
      cap.firstChild.textContent = x.nom;
      cap.lastChild.textContent = durada;
      boto(cap, 'la part ' + x.nom + ' sencera, c. ' + rang(x.b0, x.b1), x.b0, x.b1);
      if (!x.tall) {
        graella(fitxa, x.b0, x.b1);
        if (x.resta) fitxa.appendChild(T.crea('<p class="ajuda">La gravació s’acaba a mig compàs.</p>'));
        return;
      }
      fila(fitxa, unitats(f.llarg) + ' com els d’A', 'l’inici de ' + x.nom, x.b0, x.tall);
      var canvis = variants(p, x), v = canvis.map(num);
      var obre = T.crea('<details><summary></summary></details>');
      obre.firstChild.textContent = 'Mostra els ' + f.llarg + ' compassos';
      fitxa.appendChild(obre);
      graella(obre, x.b0, x.tall);
      obre.addEventListener('toggle', function () {
        obre.firstChild.textContent = (obre.open ? 'Amaga' : 'Mostra') + ' els ' + f.llarg + ' compassos';
        if (obre.open) H.graella.encabeix(obre);
      });
      if (v.length) {
        var avis = T.crea('<p class="ajuda"></p>');
        avis.textContent = 'Respecte d’A (c. ' + rang(x.com, x.com + x.tall - x.b0) + '), ' +
          (v.length === 1 ? 'la proposta varia al compàs ' : 'la proposta varia als compassos ') + v.join(', ') + '.';
        fitxa.insertBefore(avis, obre);
        obre.appendChild(T.crea('<div class="ajuda">Compara d’oïda</div>'));
        canvis.forEach(function (b) {
          var a = x.com + b - x.b0, parell = T.crea('<div class="parell-forma"></div>');
          boto(parell, 'A, compàs ' + num(a), a, a + p.compas, 'A · c. ' + num(a));
          boto(parell, x.nom + ', compàs ' + num(b), b, b + p.compas, x.nom + ' · c. ' + num(b));
          obre.appendChild(parell);
        });
      }
      fila(fitxa, 'Final de ' + x.nom, 'el final de ' + x.nom, x.tall, x.b1);
      var g = graella(fitxa, x.tall, x.b1);
      if (n < 4) {
        g.style.gridTemplateColumns = 'repeat(' + n + ', minmax(0, 1fr))';
        H.graella.encabeix(g);
      }
    }
    function vista(v) {
      atura();
      graelles = [];
      zona.innerHTML = '';
      if (v !== mode) { mode = v; canvia(v); }
      if (v === 'edita') {
        H.estructura.pinta(zona, p, op);
        zona.prepend(T.crea('<p class="ajuda avisa-forma">Aquí veus les parts originals del motor. Si les canvies, farem servir les teves.</p>'));
        return;
      }
      var ordre = T.crea('<div class="ordre-forma" role="group" aria-label="Ordre de les parts. Tria una passada"></div>');
      var fitxa = T.crea('<section class="part estudi" aria-live="polite"></section>');
      zona.appendChild(ordre);
      zona.appendChild(fitxa);
      function tria(x) {
        atura();
        triat = x;
        graelles = [];
        f.blocs.forEach(function (y, i) { ordre.children[i].setAttribute('aria-pressed', String(y === x)); });
        mostra(fitxa, x);
      }
      f.blocs.forEach(function (x) {
        var b = T.crea('<button type="button"><b></b><small></small></button>');
        b.firstChild.textContent = x.nom;
        b.lastChild.textContent = rang(x.b0, x.b1);
        b.setAttribute('aria-label', 'Part ' + x.nom + ', compassos ' + b.lastChild.textContent);
        b.addEventListener('click', function () { tria(x); });
        ordre.appendChild(b);
      });
      tria(triat);
      if (f.inici) {
        var abans = T.crea('<details class="abans-forma"><summary></summary></details>');
        abans.firstChild.textContent = 'Abans d’A · fins a ' + rellotge(p.temps[f.inici]);
        zona.appendChild(abans);
        abans.addEventListener('toggle', function () {
          if (!abans.open) return;
          if (!abans.querySelector('.graella')) {
            H.graella.pinta(abans.appendChild(document.createElement('div')), p,
              { des: 0, fins: f.inici, compara: op.compara, toca: op.toca });
          }
          H.graella.encabeix(abans);
        });
      }
    }
    vista(mode);
    return atura;
  }

  H.forma = { proposta: proposta, estudi: estudi, variants: variants, seguit: seguit, pinta: pinta };
})(window.HARMONIA = window.HARMONIA || {});
