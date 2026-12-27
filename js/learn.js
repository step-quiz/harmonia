// ════════════════════════════════════════════════════════
// js/learn.js — ?learn=1: David diu l'harmonia real d'una gravació i en copia el JSON
//
// Passos: 1) l'àudio · 2) els compassos quadren? · 3) la resposta: centre i progressió · 4) comparar i desar.
// La proposta del motor no s'ensenya fins al pas 4, perquè no condicioni la resposta.
// En desar, el motor torna a analitzar retalls de 10, 15, 20, 30, 45, 60 i 90 s de la mateixa gravació (la «corba»):
// d'aquí surten la durada mínima i l'òptima.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus, T = H.taller, M = H.magatzem, J = H.json, CLAU = 'harmonia_learn';
  var TONIQUES = ['Do', 'Do♯ / Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯ / Sol♭', 'Sol', 'La♭ / Sol♯', 'La', 'Si♭', 'Si'];

  function aparell() {
    var ua = navigator.userAgent, tactil = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), mena = !tactil ? 'ordinador' : Math.min(screen.width, screen.height) < 600 ? 'mòbil' : 'tauleta';
    var nav = /Edg\//.test(ua) ? 'Edge' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'altre', sis = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && tactil) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'ChromeOS' : 'Linux';
    return mena + ', ' + nav + ', ' + sis;
  }
  // El que diu el motor, portat a les pulsacions de la resposta (amb un motor nou poden no ser les mateixes)
  function alinea(r, p) {
    var o = { acord: [], centre: [] }, i = 0;
    for (var b = 0; b < p.acord.length; b++) { var t = (p.temps[b] + p.temps[b + 1]) / 2; while (i < r.acord.length - 1 && r.temps[i + 1] <= t) i++; o.acord.push(r.acord[i]); o.centre.push(r.centre[i]); }
    return o;
  }
  function tant(x) { return x === null || x === undefined ? '—' : String(x).replace('.', ',') + ' %'; }

  H.learn = function () {
    var P = H.app.principal, so = null; H.app.rotul.textContent = 'Mode learn';
    P.innerHTML = '<h1>Resol una cançó</h1><p>Grava\'n uns 90 segons, des que comença una estrofa o una tornada. Amb una gravació llarga, el web mateix prova retalls més curts i mesura quina durada cal.</p><div id="font"></div><div id="feina"></div><div id="llista"></div>';
    var feina = document.getElementById('feina'), lli = document.getElementById('llista');
    var font = T.font(document.getElementById('font'), { max: 120, bo: 90, te: nova });
    pintaLlista();

    function nova(g) {
      if (so) { so.treu(); so = null; }
      feina.innerHTML = '<p class="ajuda" role="status">Analitzant…</p>';
      T.analitza(g, {}).then(function (r) {
        var L = r.acord.length;
        obre({ id: Date.now().toString(36), titol: '', artista: '', notes: '', quan: new Date().toISOString(), origen: g.origen, so: g.ajustos || null, video: g.video || null, durada: r.durada, resultat: r, op: {}, peça: { temps: r.temps.slice(), acord: new Array(L).fill(-1), centre: new Array(L).fill(0), compas: r.compas, fase: r.fase } }, g);
      }).catch(function () { feina.innerHTML = '<p class="avis" role="alert">L\'anàlisi ha fallat. Torna-ho a provar amb una altra gravació.</p>'; });
    }

    // c: la cançó que s'edita; g: l'àudio, o null si aquest navegador ja no el té
    function obre(c, g) {
      if (so) { so.treu(); so = null; }
      var p = c.peça, gr = null, vist = !!c.punts, tensCentre = vist, k0 = p.centre[0];
      feina.innerHTML = '<section class="resultat"><h2>1. Comprova els compassos</h2><p class="ajuda">Escolta la cançó amb la pulsació: el so agut ha de caure al primer temps de cada compàs.</p><div class="aju"></div>' +
        '<h2>2. Escriu la resposta</h2><div class="fila resposta"><label>Centre tonal<span class="junts"><select data-q="ton"><option value="">Tria\'l</option>' + TONIQUES.map(function (t, i) { return '<option value="' + i + '">' + t + '</option>'; }).join('') + '</select><select data-q="mode"><option value="0">major</option><option value="12">menor</option></select></span></label><button type="button" data-q="sona">Escolta\'l</button></div>' +
        '<form class="prog"><label>Progressió<input name="text" placeholder="I V vi IV" autocapitalize="off" autocorrect="off" spellcheck="false"></label><label>Des del compàs<input name="des" class="curt" type="number" min="1" value="1"></label><button type="submit" class="gros">Reparteix-la</button></form><p class="ajuda">Cada acord ocupa un compàs. Si n\'hi ha dos en un compàs, separa els compassos amb barres: I | V | vi | IV V. Després toca els compassos que siguin diferents.</p><p class="missatge" role="status"></p>' +
        '<div class="lle"></div><div class="gra"></div>' +
        '<h2>3. Compara i desa</h2><div class="dades"><label>Títol<input data-c="titol"></label><label>Artista<input data-c="artista"></label><label>Enllaç de YouTube<input data-c="url" type="url"></label><label>El fragment comença a<input data-c="inici" class="curt" placeholder="0:45"></label><label class="ample">Vols dir-me res més d\'aquesta cançó?<textarea data-c="notes" rows="2"></textarea></label></div><div class="fila"><button type="button" class="gros" data-q="desa">Compara i desa</button></div><div class="compara"></div></section>';
      function $(s) { return feina.querySelector(s); }
      var ton = $('[data-q=ton]'), mode = $('[data-q=mode]'), mis = $('.missatge'), form = $('form.prog');
      if (tensCentre) { ton.value = k0 % 12; mode.value = k0 < 12 ? 0 : 12; }
      $('[data-c=titol]').value = c.titol; $('[data-c=artista]').value = c.artista; $('[data-c=notes]').value = c.notes; $('[data-c=url]').value = c.video ? c.video.url : ''; $('[data-c=inici]').value = c.video && c.video.inici ? H.youtube.rellotge(c.video.inici) : '';

      function respost() { return p.acord.some(function (a) { return a >= 0; }); }
      function pinta() {
        var r = respost(); if (r) H.colors.llegenda($('.lle'), H.graella.grausDe(p)); else $('.lle').innerHTML = '';
        gr = H.graella.pinta($('.gra'), p, { buida: !r, compara: vist ? alinea(c.resultat, p) : null, toca: function (co) { if (!tensCentre) return diu('Tria primer el centre tonal.'); T.full({ peça: p, compas: co, canvia: canvia, escolta: function (a, b) { if (so) so.tros(a, b, 'tot'); } }); }, segueix: T.acompanya });
        var a = $('.aju'), obert = !a.firstChild || a.firstChild.open; a.innerHTML = ''; if (g) T.ajustos(a, p.compas, ajusta, obert);
      }
      function diu(t) { mis.textContent = t; }
      function canvia() { pinta(); if (so) so.refes(); }
      function centre() { return ton.value === '' ? null : +ton.value + +mode.value; }
      function triaCentre() {
        var k = centre(); if (k === null) return; var vell = p.centre[0]; p.centre = p.centre.map(function (x) { return !tensCentre || x === vell ? k : x; }); tensCentre = true; diu(''); H.so.toca(k); canvia();
      }
      ton.addEventListener('change', triaCentre); mode.addEventListener('change', triaCentre); $('[data-q=sona]').addEventListener('click', function () { var k = centre(); if (k === null) diu('Tria primer el centre tonal.'); else H.so.toca(k); });

      function ajusta(que) {
        if (que === 'abans' || que === 'despres') { p.fase = (p.fase + (que === 'abans' ? 1 : p.compas - 1)) % p.compas; if (respost()) diu('Els acords no s\'han mogut. Si ara no quadren, torna a repartir la progressió.'); return canvia(); }
        if (que === 'compas') c.op.compassos = [p.compas === 4 ? 3 : 4]; else c.op.factorTempo = (c.op.factorTempo || 1) * (que === 'doble' ? 2 : 0.5);
        var havia = respost();
        T.analitza(g, c.op).then(function (r) { var L = r.acord.length, k = p.centre[0]; c.resultat = r; p = c.peça = { temps: r.temps.slice(), acord: new Array(L).fill(-1), centre: new Array(L).fill(k), compas: r.compas, fase: r.fase }; vist = false; diu(havia ? 'Els compassos han canviat: torna a repartir la progressió.' : ''); canvia(); });
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault(); if (!tensCentre) return diu('Tria primer el centre tonal.');
        var C = H.graella.compassos(p), des = Math.max(1, +form.des.value || 1), i0 = 0; while (i0 < C.length && C[i0].num < des) i0++;
        if (i0 >= C.length) return diu('Aquesta gravació només té ' + C[C.length - 1].num + ' compassos.');
        var r = G.llegeixProgressio(form.text.value, p.centre[C[i0].b0]); if (r.error) return diu('No entenc «' + r.error + '». Escriu graus (I, vi, V/V) o noms (Do, La m).'); if (!r.compassos.length) return diu('Escriu la progressió, per exemple I V vi IV.');
        for (var i = i0; i < C.length; i++) { var A = r.compassos[(i - i0) % r.compassos.length], c0 = C[i], tot = p.compas, d0 = c0.num === 1 || c0.num === 0 ? tot - (c0.b1 - c0.b0) : 0; if (i > 0 && i === C.length - 1) d0 = 0; for (var b = c0.b0; b < c0.b1; b++) p.acord[b] = A[Math.min(A.length - 1, Math.floor((b - c0.b0 + d0) * A.length / tot))]; }
        vist = false; diu(''); canvia(); if (so) so.tria('tot');
      });

      $('[data-q=desa]').addEventListener('click', function () {
        if (!tensCentre || !respost()) return diu('Falta la teva resposta: el centre tonal i la progressió.');
        c.titol = $('[data-c=titol]').value.trim(); c.artista = $('[data-c=artista]').value.trim(); c.notes = $('[data-c=notes]').value.trim();
        var url = $('[data-c=url]').value.trim(), v = H.youtube.llegeix(url), ini = H.youtube.segons($('[data-c=inici]').value); if (v) { var vell = c.video; c.video = { url: url, id: v.id, inici: vell && vell.id === v.id && Math.round(vell.inici) === Math.round(ini) ? vell.inici : ini }; } else c.video = null;
        c.punts = H.analisi.puntua(c.resultat, p); vist = true; pinta(); mostra(); desa(c, g);
        if (g) { var z = $('.compara .corba'); T.corba(g, p, function (x) { z.textContent = 'Mesurant quina durada calia… ' + Math.round(100 * x) + ' %'; }).then(function (R) { c.corba = R; desa(c, null); mostra(); }).catch(function () { z.textContent = 'No s\'ha pogut mesurar la durada.'; }); }
      });
      function mostra() {
        var z = $('.compara'), q = c.punts, d = c.resultat.centres.map(function (x) { return G.nomCentre(x[0]) + ' (' + Math.round(100 * x[1]) + ' %)'; }); if (!q) { z.innerHTML = ''; return; }
        z.innerHTML = '<p><strong>Desada.</strong> El motor encerta l\'acord el ' + tant(q.acords) + ' del temps, i el centre tonal, el ' + tant(q.centre) + '.</p><p class="ajuda">Centre que proposa: ' + d.join('; ') + '. A la graella, sota de cada acord diferent hi ha el que ha dit el motor.</p><p class="corba ajuda"></p>' +
          (c.corba && c.corba.length ? '<table><caption>Encert segons la durada de l\'àudio</caption><tr><th>Durada</th><th>Acords</th><th>Centre</th></tr>' + c.corba.map(function (x) { return '<tr><td>' + x.segons + ' s</td><td>' + tant(x.acords) + '</td><td>' + tant(x.centre) + '</td></tr>'; }).join('') + '</table>' : '');
      }

      if (g) so = T.reproductor(feina.firstChild, { gravacio: g, peça: function () { return p; }, graella: function () { return gr; }, menes: [['pols', 'La cançó i la pulsació'], ['canço', 'Només la cançó'], ['tot', 'La cançó i els acords'], ['acords', 'Només els acords']] });
      pinta(); if (vist) { mostra(); if (so) so.tria('tot'); }
      feina.scrollIntoView({ block: 'start' });
    }

    function desa(c, g) {
      var L = M.llista(CLAU).filter(function (x) { return x.id !== c.id; }), x = {}; for (var k in c) x[k] = c[k]; L.push(x); L.sort(function (a, b) { return a.quan < b.quan ? 1 : -1; });
      if (!M.desaLlista(CLAU, L)) alert('Aquest navegador no té espai per desar-ho. Copia el JSON ara.');
      if (g) M.desaAudio(c.id, g).catch(function () { /* sense àudio desat: només no es podrà tornar a analitzar */ }); pintaLlista();
    }
    function json() { var L = M.llista(CLAU); return JSON.stringify({ format: J.FORMAT, copiat: new Date().toISOString(), aparell: aparell(), 'cançons': L.map(J.escriu) }); }

    function pintaLlista() {
      var L = M.llista(CLAU); if (!L.length) { lli.innerHTML = ''; return; }
      lli.innerHTML = '<h2>Cançons resoltes (' + L.length + ')</h2><ul class="llista"></ul><div class="fila"><button type="button" class="gros" data-q="copia">Copia totes les indicacions en un JSON</button><button type="button" data-q="baixa">Baixa el JSON</button><button type="button" data-q="repeteix">Torna a analitzar-les totes</button></div><p class="missatge" role="status"></p><p class="ajuda">Copia el JSON sovint: Safari esborra aquestes dades si passen set dies sense obrir el web. L\'àudio no hi va.</p>';
      var ul = lli.querySelector('ul'), mis = lli.querySelector('.missatge'); if (!T.hiEs('baixa')) lli.querySelector('[data-q=baixa]').hidden = true;
      L.forEach(function (c) {
        var li = T.crea('<li><button type="button" class="nom">' + T.net(c.titol || 'Sense títol') + (c.artista ? ', ' + T.net(c.artista) : '') + '<small>' + G.nomCentre(c.peça.centre[0]) + '. Acords ' + tant(c.punts && c.punts.acords) + ', centre ' + tant(c.punts && c.punts.centre) + '</small></button><button type="button" class="enllac">Esborra</button></li>');
        li.querySelector('.nom').addEventListener('click', function () { M.llegeixAudio(c.id).catch(function () { return null; }).then(function (g) { c.op = c.op || {}; obre(c, g); }); });
        var e = li.querySelector('.enllac'); e.addEventListener('click', function () { if (e.textContent === 'Esborra') { e.textContent = 'Segur?'; setTimeout(function () { e.textContent = 'Esborra'; }, 3000); } else { M.desaLlista(CLAU, M.llista(CLAU).filter(function (x) { return x.id !== c.id; })); M.esborraAudio(c.id).catch(function () { /* no hi era */ }); pintaLlista(); } });
        ul.appendChild(li);
      });
      lli.querySelector('[data-q=copia]').addEventListener('click', function () {
        var t = json(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { mis.textContent = 'Copiat: ' + L.length + (L.length === 1 ? ' cançó' : ' cançons') + ', ' + Math.round(t.length / 1024) + ' kB.'; }).catch(function () { mis.innerHTML = 'No s\'ha pogut copiar sol. Selecciona aquest text i copia\'l:<textarea rows="4" readonly></textarea>'; var a = mis.querySelector('textarea'); a.value = t; a.select(); });
      });
      lli.querySelector('[data-q=baixa]').addEventListener('click', function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json()], { type: 'application/json' })); a.download = 'harmonia-learn-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); });
      // Amb un motor nou: es torna a analitzar l'àudio desat i es compara amb la mateixa resposta
      lli.querySelector('[data-q=repeteix]').addEventListener('click', function () {
        var b = this, abans = 0, ara = 0, n = 0, sense = 0; b.disabled = true;
        L.reduce(function (cua, c, i) {
          return cua.then(function () { mis.textContent = 'Analitzant ' + (i + 1) + ' de ' + L.length + '…'; return M.llegeixAudio(c.id).catch(function () { return null; }); }).then(function (g) {
            if (!g) { sense++; return; }
            return T.analitza(g, c.op || {}).then(function (r) {
              return T.corba(g, c.peça).then(function (R) {
                var vell = c.punts; c.resultat = r; c.corba = R; c.punts = H.analisi.puntua(r, c.peça);
                if (vell && vell.acords !== null && c.punts.acords !== null) { n++; abans += vell.acords; ara += c.punts.acords; } desa(c, null);
              });
            });
          });
        }, Promise.resolve()).then(function () { var m = lli.querySelector('.missatge'); m.textContent = n ? 'Acords encertats: abans, ' + tant(Math.round(10 * abans / n) / 10) + '; ara, ' + tant(Math.round(10 * ara / n) / 10) + '.' + (sense ? ' No s\'ha trobat l\'àudio de ' + sense + '.' : '') : 'Aquest navegador no guarda l\'àudio de cap cançó.'; });
      });
    }
  };
})(window.HARMONIA);
