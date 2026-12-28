// ════════════════════════════════════════════════════════
// js/learn.js — ?learn=1: David confirma, corregeix o matisa la proposta, i en copia el JSON
//
// La proposta surt sola en tenir l'àudio (js/editor.js) i es desa de seguida com a esborrany, amb l'àudio, per no perdre res.
// «Confirma-ho i desa» la dona per bona: llavors es puntua el motor contra la resposta i, en un altre fil, es mesura l'encert amb
// retalls de 10, 15, 20, 30, 45, 60 i 90 s de la mateixa gravació (la «corba»): d'aquí surten la durada mínima i l'òptima.
// Al JSON només hi van les cançons confirmades.
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var G = H.graus, T = H.taller, M = H.magatzem, J = H.json, E = H.editor, CLAU = 'harmonia_learn';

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
  function tant(x) { return x === null || x === undefined ? '—' : String(x).replace('.', ',') + '\u00a0%'; }
  function nom(c) { return (c.titol || 'Sense títol') + (c.artista ? ', ' + c.artista : ''); }

  H.learn = function () {
    var P = H.app.principal, ed = null, oberta = null, obertaSo = null, mesurant = null, saltades = {}; H.app.rotul.textContent = 'Mode learn';
    P.innerHTML = '<h1>Resol una cançó</h1><p>Tria una gravació i el web et farà una proposta sencera: el centre, els compassos i els acords. Tu la confirmes, la corregeixes o la matises. Si dura uns 90 segons, també servirà per mesurar quina durada cal.</p><div id="font"></div><div id="feina"></div><div id="llista"></div>';
    var feina = document.getElementById('feina'), lli = document.getElementById('llista');
    T.font(document.getElementById('font'), { max: 120, bo: 90, te: nova }); pintaLlista(); mesura();

    function nova(g) {
      if (ed) ed.treu(); ed = null; feina.innerHTML = '<p class="ajuda" role="status">Analitzant…</p>';
      T.analitza(g, {}).then(function (r) {
        var c = { id: Date.now().toString(36), titol: g.nom || '', artista: '', notes: '', quan: new Date().toISOString(), origen: g.origen, so: g.ajustos || null, video: g.video || null, durada: r.durada, resultat: r, estat: 'esborrany' };
        obre(c, g); desa(c, g); return T.detall().then(function (d) { c.detall = d; desa(c, null); }).catch(function () { /* el JSON anirà sense detall */ });
      }).catch(function () { feina.innerHTML = '<p class="avis" role="alert">L\'anàlisi ha fallat. Torna-ho a provar amb una altra gravació.</p>'; });
    }

    // c: la cançó que s'edita; g: l'àudio, o null si aquest navegador ja no el té
    function obre(c, g) {
      if (ed) ed.treu(); oberta = c; obertaSo = g;
      ed = E.obre(feina, c, { gravacio: g, desa: function (x) { desa(x, null); }, compara: function (x) { return x.punts ? alinea(x.resultat, x.peça) : null; }, extra: function (el, c, ui) { extra(el, c, ui, g); } });
    }

    function extra(el, c, ui, g) {
      el.innerHTML = '<details class="escriu"><summary>Vols escriure tu una progressió?</summary><form class="prog"><label>Progressió<input name="text" placeholder="I V vi IV" autocapitalize="off" autocorrect="off" spellcheck="false"></label><label>Des del compàs<input name="des" class="curt" type="number" min="1" value="1"></label><label>Fins al compàs<input name="fins" class="curt" type="number" min="1" placeholder="el final"></label><button type="submit">Reparteix-la</button></form><p class="ajuda">Cada acord ocupa un compàs. Si n\'hi ha dos en un compàs, separa els compassos amb barres: I | V | vi | IV V.</p><p class="missatge" role="status"></p></details>' +
        '<h2>Quina cançó és?</h2><div class="dades"><label>Títol<input data-c="titol"></label><label>Artista<input data-c="artista"></label><label>Enllaç de YouTube<input data-c="url" type="url"></label><label>El fragment comença a<input data-c="inici" class="curt" placeholder="0:45"></label><label class="ample">Vols dir-me res més d\'aquesta cançó?<textarea data-c="notes" rows="2"></textarea></label></div><div class="fila"><button type="button" class="gros" data-q="desa">Confirma-ho i desa</button></div><div class="compara"></div>';
      function $(s) { return el.querySelector(s); }
      ['titol', 'artista', 'notes'].forEach(function (k) { $('[data-c=' + k + ']').value = c[k] || ''; $('[data-c=' + k + ']').addEventListener('input', function () { c[k] = this.value; if (c.auto) delete c.auto[k]; desa(c, null); }); });
      $('[data-c=url]').value = c.video ? c.video.url : ''; $('[data-c=inici]').value = c.video && c.video.inici ? H.youtube.rellotge(c.video.inici) : '';
      function video() { var url = $('[data-c=url]').value.trim(), v = H.youtube.llegeix(url), t = $('[data-c=inici]').value, ini = t ? H.youtube.segons(t) : v ? v.inici : 0, vell = c.video; c.video = v ? { url: url, id: v.id, inici: vell && vell.id === v.id && Math.round(vell.inici) === Math.round(ini) ? vell.inici : ini } : null; }
      ['url', 'inici'].forEach(function (k) { $('[data-c=' + k + ']').addEventListener('input', function () { video(); desa(c, null); if (k === 'url') omple(); }); });
      // Títol i artista surten del vídeo. No toca mai el que ha escrit la persona; si canvia l'enllaç, refà el que havia posat el web (c.auto)
      function omple() {
        var id = c.video && c.video.id; if (!id) return;
        H.youtube.dades(id).then(function (d) {
          if (!d || !c.video || c.video.id !== id) return; var fet = false; c.auto = c.auto || {};
          ['titol', 'artista'].forEach(function (k) { if (d[k] && c[k] !== d[k] && (!String(c[k] || '').trim() || c.auto[k] === c[k])) { c[k] = c.auto[k] = d[k]; $('[data-c=' + k + ']').value = d[k]; fet = true; } });
          if (fet) desa(c, null);
        });
      }
      omple();

      $('form').addEventListener('submit', function (e) {
        e.preventDefault(); var p = ui.peça(), mis = $('.missatge'), C = H.graella.compassos(p), des = Math.max(1, +this.des.value || 1), fins = +this.fins.value || Infinity, i0 = 0; while (i0 < C.length && C[i0].num < des) i0++;
        if (i0 >= C.length) { mis.textContent = 'Aquesta gravació només té ' + C[C.length - 1].num + ' compassos.'; return; }
        var r = G.llegeixProgressio(this.text.value, p.centre[C[i0].b0]); if (r.error || !r.compassos.length) { mis.textContent = r.error ? 'No entenc «' + r.error + '». Escriu graus (I, vi, V/V) o noms (Do, La m).' : 'Escriu la progressió, per exemple I V vi IV.'; return; }
        for (var i = i0; i < C.length && C[i].num <= fins; i++) { var A = r.compassos[(i - i0) % r.compassos.length], c0 = C[i], tot = p.compas, d0 = i === 0 ? tot - (c0.b1 - c0.b0) : 0; for (var b = c0.b0; b < c0.b1; b++) { var x = A[Math.min(A.length - 1, Math.floor((b - c0.b0 + d0) * A.length / tot))]; p.acord[b] = x.a; p.matis[b] = x.matis; p.baix[b] = x.baix; p.seguretat[b] = 1; } }
        mis.textContent = ''; ui.canvia();
      });

      $('[data-q=desa]').addEventListener('click', function () {
        video(); var p = ui.peça(); c.estat = 'confirmada'; c.punts = H.analisi.puntua(c.resultat, p); ui.repinta();
        c.corba = null; if (mesurant && mesurant.id === c.id) mesurant.vella = true; mostra(); desa(c, g).then(mesura);
      });
      function mostra() {
        var z = $('.compara'), q = c.punts; if (!q) { z.innerHTML = ''; return; }
        if (!E.repassada(c)) { z.innerHTML = '<p><strong>Desada, però sense repassar.</strong> És la proposta tal com ha sortit, i el JSON no dirà què hi falla. Toca «Repassa la proposta» i torna-la a desar.</p>'; return; }
        z.innerHTML = '<p><strong>Desada.</strong> La proposta encertava l\'acord el ' + tant(q.acords) + ' del temps, i el centre tonal, el ' + tant(q.centre) + '.</p>' + (q.acords < 100 ? '<p class="ajuda">A la graella, sota de cada acord que has canviat hi ha el que deia la proposta.</p>' : '') +
          (c.corba && c.corba.length ? '<table><caption>Encert segons la durada de l\'àudio</caption><tr><th>Durada</th><th>Acords</th><th>Centre</th></tr>' + c.corba.map(function (x) { return '<tr><td>' + x.segons + ' s</td><td>' + tant(x.acords) + '</td><td>' + tant(x.centre) + '</td></tr>'; }).join('') + '</table>' : '');
      }
      c.mostra = mostra; mostra();
    }

    function desa(c, g) {
      var L = M.llista(CLAU).filter(function (x) { return x.id !== c.id; }), x = {}; for (var k in c) if (k !== 'mostra') x[k] = c[k]; L.push(x); L.sort(function (a, b) { return a.quan < b.quan ? 1 : -1; });
      M.desaLlista(CLAU, L); pintaLlista(); return g ? M.desaAudio(c.id, g).catch(function () { /* sense àudio desat: només no es podrà tornar a sentir ni a analitzar */ }) : Promise.resolve();
    }
    // Quina durada calia: es mesura sola amb l'àudio desat, una cançó darrere l'altra. Si la pàgina es tanca a mitges, hi torna el pròxim cop
    function mesura() {
      if (mesurant) return; var c = confirmades().filter(function (c) { return !c.corba && !saltades[c.id] && E.repassada(c); })[0]; if (!c) return;
      var m = mesurant = { id: c.id, nom: nom(c), x: 0 }; pintaMesura();
      (oberta && oberta.id === c.id && obertaSo ? Promise.resolve(obertaSo) : audio(c)).then(function (g) { if (!g) throw new Error('sense àudio'); return T.corba(g, c.peça, function (x) { m.x = x; pintaMesura(); }); }).then(function (R) {
        if (m.vella) return; if (oberta && oberta.id === c.id) oberta.corba = R;
        var L = M.llista(CLAU); L.forEach(function (x) { if (x.id === c.id) x.corba = R; }); M.desaLlista(CLAU, L);
      }).catch(function () { saltades[c.id] = true; }).then(function () { mesurant = null; if (oberta && oberta.id === c.id && oberta.mostra) oberta.mostra(); pintaLlista(); mesura(); });
    }
    function pintaMesura() { var z = lli.querySelector('.mesura'); if (z) z.textContent = mesurant ? 'Mesurant quina durada calia per a «' + mesurant.nom + '»: ' + Math.round(100 * mesurant.x) + ' %. Si copies el JSON abans que acabi, hi faltarà aquesta dada.' : ''; }
    // Les cançons desades amb la primera versió no tenien estat
    function totes() { return M.llista(CLAU).map(function (c) { c.estat = c.estat || (c.punts ? 'confirmada' : 'esborrany'); E.completa(c.peça); return c; }); }
    function confirmades() { return totes().filter(function (c) { return c.estat === 'confirmada'; }); }
    function json() { return JSON.stringify({ format: J.FORMAT, copiat: new Date().toISOString(), aparell: aparell(), 'cançons': confirmades().map(function (c) { c.punts = H.analisi.puntua(c.resultat, c.peça); return J.escriu(c); }) }); }
    function audio(c) { return M.llegeixAudio(c.id).catch(function () { return null; }); }

    function pintaLlista() {
      var L = totes(), n = confirmades().length; if (!L.length) { lli.innerHTML = ''; return; }
      lli.innerHTML = '<h2>Les cançons</h2><ul class="llista"></ul>' + (n ? '<div class="fila"><button type="button" class="gros" data-q="copia">Copia totes les indicacions en un JSON</button><button type="button" data-q="baixa">Baixa el JSON</button><button type="button" data-q="repeteix">Torna a analitzar-les totes</button></div><p class="missatge" role="status"></p><p class="mesura ajuda" role="status"></p><p class="ajuda">Copia el JSON sovint: Safari esborra aquestes dades si passen set dies sense obrir el web. L\'àudio no hi va.</p>' : '<p class="ajuda">Quan en confirmis una, aquí podràs copiar el JSON.</p>');
      L.forEach(function (c) {
        lli.querySelector('ul').appendChild(T.fila(nom(c), c.estat === 'confirmada' && !E.repassada(c) ? 'Desada sense repassar' : c.estat === 'confirmada' ? G.nomCentre(E.centrePrincipal(c.peça)) + '. La proposta encertava: acords, ' + tant(c.punts && c.punts.acords) + '; centre, ' + tant(c.punts && c.punts.centre) : 'Per confirmar', function () { audio(c).then(function (g) { obre(c, g); }); }, function () { if (ed && oberta.id === c.id) { ed.treu(); ed = null; } M.desaLlista(CLAU, M.llista(CLAU).filter(function (x) { return x.id !== c.id; })); M.esborraAudio(c.id).catch(function () { /* no hi era */ }); pintaLlista(); }));
      });
      if (!n) return; pintaMesura(); var mis = lli.querySelector('.missatge'); if (!T.hiEs('baixa')) lli.querySelector('[data-q=baixa]').hidden = true;
      lli.querySelector('[data-q=copia]').addEventListener('click', function () {
        var t = json(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { mis.textContent = 'Copiat: ' + n + (n === 1 ? ' cançó' : ' cançons') + ', ' + Math.round(t.length / 1024) + ' kB.'; }).catch(function () { mis.innerHTML = 'No s\'ha pogut copiar sol. Selecciona aquest text i copia\'l:<textarea rows="4" readonly></textarea>'; var a = mis.querySelector('textarea'); a.value = t; a.select(); });
      });
      lli.querySelector('[data-q=baixa]').addEventListener('click', function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json()], { type: 'application/json' })); a.download = 'harmonia-learn-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); });
      // Amb un motor nou: es torna a analitzar l'àudio desat i es compara amb la mateixa resposta
      lli.querySelector('[data-q=repeteix]').addEventListener('click', function () {
        var C = confirmades(), abans = 0, ara = 0, k = 0, sense = 0, noves = 0; this.disabled = true;
        C.reduce(function (cua, c, i) {
          return cua.then(function () { lli.querySelector('.missatge').textContent = 'Analitzant ' + (i + 1) + ' de ' + C.length + '…'; return audio(c); }).then(function (g) {
            if (!g) { sense++; return; }
            return T.analitza(g, c.op || {}).then(function (r) {
              // si no s'havia repassat, la «resposta» era la proposta vella: ara, la nova
              if (!E.repassada(c)) { noves++; c.peça = E.proposta(r); c.primer = null; c.revisio = E.revisioNova(); }
              return T.detall().then(function (d) { c.detall = d; }).catch(function () { /* sense detall */ }).then(function () { return r; });
            }).then(function (r) { return T.corba(g, c.peça).then(function (R) { var vell = c.punts; c.resultat = r; c.corba = R; c.punts = H.analisi.puntua(r, c.peça); if (E.repassada(c) && vell && vell.acords !== null && c.punts.acords !== null) { k++; abans += vell.acords; ara += c.punts.acords; } desa(c, null); }); });
          });
        }, Promise.resolve()).then(function () { var T1 = []; if (k) T1.push('Acords encertats: abans, ' + tant(Math.round(10 * abans / k) / 10) + '; ara, ' + tant(Math.round(10 * ara / k) / 10) + '.'); if (noves) T1.push(noves === 1 ? 'La cançó sense repassar ja té la proposta nova.' : 'Les ' + noves + ' cançons sense repassar ja tenen la proposta nova.');
          if (sense) T1.push(sense === C.length ? 'Aquest navegador no guarda l\'àudio de cap cançó.' : 'No s\'ha trobat l\'àudio de ' + sense + '.'); lli.querySelector('.missatge').textContent = T1.join(' '); });
      });
    }
  };
})(window.HARMONIA);
