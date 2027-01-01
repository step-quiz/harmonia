// ════════════════════════════════════════════════════════
// js/editor.js — Una cançó: el motor ja l'ha proposada tota, i l'usuari l'escolta, la confirma i la corregeix
//
// El fan servir ?solution=1 i ?learn=1. La pantalla la pinta js/escena.js: els acords van sortint a mesura que sonen.
// Aquí hi ha què sona, els canvis, desfer-los, i entrar i sortir de la cançó. La resta són peces d'aquesta pantalla:
//   js/editor-dubtes.js      què es pregunta i quan, i la targeta
//   js/editor-acord.js       la targeta d'un acord
//   js/editor-compassos.js   el centre, els compassos i refer la proposta
//   js/editor-fulls.js       «···» i els fulls que no pregunten res
// El que comparteixen és a «pan», un objecte nou per a cada cançó oberta: cada peça hi posa el que les altres li
// demanen.
//
// Una sola pregunta cada vegada, i quan la cançó hi arriba:
//   compassos   només al mode learn: sonen amb la pulsació, i l'usuari diu si quadren
//   centre      al mode learn, sempre; si no, quan el motor en dubta
//   dubte       un acord poc segur: l'usuari tria d'oïda entre els més probables
// La cançó no s'atura mai sola. Els compassos i el centre s'anuncien amb una píndola, que se'n va si ningú no li fa
// cas. Quan s'acosta un dubte, hi ha un botó gros que diu «Atura't aquí»: si es toca, la cançó es queda en aquell tros,
// una vegada i una altra, i surt la targeta; el que s'hi tria es veu i se sent a l'instant. Tocar l'acord que porta «?»
// fa el mateix. «Continua» ho dona per bo, i la cançó segueix des d'allà mateix. En acabar-se, es diu quants dubtes
// queden.
// Tocar un acord sense «?» obre la mateixa targeta, amb tots els acords. El canvi és local si no es trien explícitament
// les altres passades equivalents.
// Tota la resta és darrere de «···» i de «Tota la cançó». Qualsevol canvi es pot desfer.
//
// Cançó: { titol, peça, resultat (el del motor, no es toca mai), primer, revisio, op (les opcions d'analitza que ha
//   triat l'usuari), … }
//   primer: { versio, bpm, compas, fase, centre, tempos } de la primera proposta, abans de cap ajust: diu en què
//   s'equivocava el motor
//   revisio: què n'ha fet l'usuari (js/motor/json.js)
// op: { gravacio (o null), video, desa(canço), tanca() (s'ha sortit de la cançó), titol(), escriuTitol(text)?,
//   buit (el que es diu si no té títol), nomes (true: només per escoltar-la, sense corregir res), repassa (true al mode
//   learn), extra(el, canço, ui)? (el full «Desa la cançó»), compara(canço)? → { acord, centre } del motor per
//   pulsació, o null }
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var A = H.ajustos,
    T = H.taller,
    S = H.estructura,
    R = H.revisio;

  function proposta(r) {
    return completa({
      temps: r.temps.slice(),
      acord: r.acord.slice(),
      centre: r.centre.slice(),
      matis: r.matis && r.matis.slice(),
      baix: r.baix && r.baix.slice(),
      seguretat: r.seguretat.slice(),
      compas: r.compas,
      fase: r.fase,
      parts: r.parts
    });
  }
  function centrePrincipal(p) {
    var v = {},
      m = p.centre[0];
    p.centre.forEach(function (k) {
      v[k] = (v[k] || 0) + 1;
      if (v[k] > v[m]) m = k;
    });
    return m;
  }
  // Les peces desades abans que hi hagués matisos no en porten, i les parts es deien Estrofa, Tornada…
  function completa(p) {
    ['matis', 'baix'].forEach(function (c) {
      if (!p[c])
        p[c] = p.acord.map(function () {
          return c === 'baix' ? 0 : '';
        });
    });
    p.parts = S.copia(p.parts);
    return p;
  }
  // Fins a tres centres que també podrien ser: els següents del motor i, sempre, el relatiu
  function altresCentres(k, r) {
    var rel = k < 12 ? ((k + 9) % 12) + 12 : (k - 9) % 12,
      L = [rel];
    (r ? r.centres : []).forEach(function (c) {
      if (c[0] !== k && L.indexOf(c[0]) < 0) L.push(c[0]);
    });
    return L.slice(0, 3);
  }

  function obre(el, c, op) {
    var pan = {
      c: c,
      op: op,
      baix: baix,
      boto: boto,
      seSent: seSent,
      pintaTitol: pintaTitol,
      obrePiano: obrePiano,
      descarta: descarta,
      ves: ves,
      info: info,
      copiaPeça: copiaPeça,
      desfes: desfes,
      canvia: canvia
    };
    [H.editorDubtes, H.editorAcord, H.editorCompassos, H.editorFulls].forEach(function (f) {
      f(pan);
    });
    pan.g = pan.op.gravacio;
    pan.r = pan.c.resultat;
    pan.so = null;
    var vid = null,
      piano = null;
    pan.esc = null;
    pan.c.peça = completa(pan.c.peça || proposta(pan.r));
    pan.c.op = pan.c.op || {};
    pan.c.revisio = pan.c.revisio || revisioNova();
    pan.p = pan.c.peça;
    pan.k0 = centrePrincipal(pan.p);
    if (!pan.c.primer && pan.r)
      pan.c.primer = {
        versio: pan.r.versio,
        bpm: pan.r.bpm,
        compas: pan.r.compas,
        fase: pan.r.fase,
        centre: centrePrincipal(pan.r),
        tempos: pan.r.ppm ? [pan.r.ppm].concat(pan.r.tempos || []) : null
      };
    // El motor també es carrega a la pàgina (ja és a la memòria cau del navegador): serveix per proposar el baix d'un
    // acord que es canvia
    if (pan.r)
      T.motorAqui().catch(function () {
        /* sense el motor, l'acord nou queda amb la fonamental al baix */
      });
    function baix(b0, b1, a) {
      return R.mateixaGraella(pan.p, pan.r) ? T.baix(pan.p, pan.r, b0, b1, a) : 0;
    }
    function boto(text, classe, fes) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      if (classe) b.className = classe;
      b.addEventListener('click', fes);
      return b;
    }
    // Hi ha manera de sentir la cançó?
    function seSent() {
      return !!pan.g || (!!vid && vid.hiEs());
    }

    // ── Què queda per preguntar ──────────────────────────────
    R.inicia(pan.p, pan.r, pan.c.revisio);

    // ── El que la cançó pregunta mentre sona ─────────────────
    // fites: a quin compàs toca la píndola dels compassos i la del centre · perCompas: el primer dubte de cada compàs
    // avis: el que ara es veu a baix, { q, des (compàs on ha sortit) } · carta: la pregunta que s'està mirant ·
    // revisant: es miren seguides
    pan.C = [];
    pan.fites = {};
    pan.perCompas = [];
    pan.avis = null;
    pan.carta = null;
    pan.revisant = null;

    pan.avisat = null;
    // El motor torna a buscar els acords, amb aquestes opcions. Mentrestant la cançó no es pot tocar: el que s'hi
    // canviés aniria a parar a una altra graella.
    // Si es cancel·la, o si se surt de la cançó, el que arribi després ja no compta
    pan.refent = null;

    function pintaTitol() {
      pan.esc.titol(pan.op.titol() || pan.op.buit || '');
    }
    function obrePiano() {
      pan.esc.posa(null);
      piano = H.piano.obre({
        peça: pan.p,
        seguit: S.seguit(pan.p),
        titol: pan.op.titol() || pan.op.buit || '',
        so: pan.so,
        tanca: function () {
          piano = null;
          pan.esc.posa(pan.so.ara());
        }
      });
    }

    // ── Escoltar ─────────────────────────────────────────────
    // Des del segon t. Si hi havia una targeta oberta, el que s'hi provava no es dona per bo
    function descarta() {
      pan.revisant = null;
      if (pan.carta && pan.carta.full) pan.carta.full.tanca();
      if (pan.carta) {
        if (pan.carta.desfes) pan.carta.desfes();
        pan.carta = null;
        pan.esc.mira(null);
        pan.pintaSota();
      }
    }
    function ves(t, si) {
      descarta();
      pan.avis = null;
      pan.esc.lliure(false);
      pan.pintaSota();
      if (si || pan.so.sona()) pan.so.desDe(t);
      else pan.so.situa(t);
    }
    function engega() {
      if (pan.so.sona()) return pan.so.atura();
      if (pan.carta) return pan.carta.final ? ves(pan.p.temps[0], true) : pan.carta.torna();
      pan.esc.lliure(false);
      pan.so.toca();
    }
    // El tros que es repeteix: la part, o la volta, on hi ha el segon t
    function rang(t) {
      var L = S.seguit(pan.p),
        i = L.length - 1;
      while (i && pan.p.temps[L[i].b0] > t + 0.05) i--;
      return [pan.p.temps[L[i].b0], pan.p.temps[L[i].b1]];
    }

    // ── Canvis ───────────────────────────────────────────────
    function info() {
      var s = pan.c.so && pan.c.so.saturat >= 0.08,
        u = 0,
        i,
        L = pan.r ? pan.r.seguretat.length : 0;
      for (i = 0; i < L; i++) if (pan.r.seguretat[i] < 0.6) u++;
      return {
        centre: A.centre(pan.k0) + (pan.centresDubtosos() ? '?' : ''),
        trams: S.seguit(pan.p).map(function (t) {
          return { b0: t.b0, b1: t.b1, nom: t.volta ? '' : t.nom };
        }),
        text: !seSent()
          ? (pan.op.video ? "No s'ha pogut obrir el vídeo de YouTube." : "D'aquesta cançó no n'hi ha la gravació.") +
            ' Només en pots sentir els acords i la pulsació.'
          : 'Toca ▶ i els acords aniran sortint.' +
            (pan.perCompas.length && !pan.op.nomes
              ? " Els que porten «?» són dubtosos: toca'ls i la cançó s'hi quedarà."
              : '') +
            (s
              ? ' El so ha arribat massa fort: si pots, abaixa el volum i torna-la a gravar.'
              : L && u > 0.35 * L
                ? ' Hi ha molts dubtes, perquè el so no ha arribat prou net.'
                : '')
      };
    }
    // Desfer: de cada canvi es guarda com estava tot abans, fins a 60 vegades. El resultat del motor no canvia mai per
    // dins: n'hi ha prou amb recordar quin era
    pan.pila = [];
    pan.foto = null;
    function copiaPeça(base) {
      var q = Object.assign({}, base, { parts: S.copia(base.parts) });
      ['temps', 'acord', 'centre', 'matis', 'baix', 'seguretat'].forEach(function (k) {
        if (q[k]) q[k] = q[k].slice();
      });
      return q;
    }
    function fotografia() {
      return {
        r: pan.r,
        op: pan.c.op,
        revisio: Object.assign({}, pan.c.revisio),
        peça: copiaPeça(pan.p),
        punts: pan.c.punts
      };
    }
    function desfes() {
      var s = pan.pila.pop(),
        vell = pan.p,
        i;
      if (!s) return;
      pan.so.atura();
      pan.r = pan.c.resultat = s.r;
      pan.c.op = s.op;
      pan.c.revisio = s.revisio;
      pan.p = pan.c.peça = s.peça;
      pan.c.punts = s.punts;
      R.indexa(pan.p, pan.c.revisio);
      pan.foto = null;
      canvia(true);
      for (i = 0; i < pan.p.acord.length; i++)
        if (pan.p.acord[i] !== vell.acord[i] || pan.p.matis[i] !== vell.matis[i] || pan.p.baix[i] !== vell.baix[i]) {
          pan.so.situa(pan.p.temps[i]);
          break;
        } // que es vegi on era
    }
    function desa() {
      if (pan.foto) pan.foto.revisio = Object.assign({}, pan.c.revisio);
      pan.op.desa(pan.c);
    }
    // tot: han canviat els compassos o les parts, i no només els acords
    function canvia(tot) {
      pan.avis = null;
      if (pan.foto) {
        pan.pila.push(pan.foto);
        if (pan.pila.length > 60) pan.pila.shift();
      }
      pan.k0 = centrePrincipal(pan.p);
      if (tot) {
        pan.esc.pinta(pan.p, info());
        if (pan.so.ara() > 0) pan.esc.posa(pan.so.ara());
      } else pan.esc.refes(pan.p, info());
      pan.so.refes();
      pan.foto = fotografia();
      pan.programa();
      desa();
    }

    // ── Entrar i sortir ──────────────────────────────────────
    // La fletxa del sistema tanca el que hi hagi a sobre i, si no hi ha res, torna a les cançons. Si es torna a
    // carregar la pàgina, la cançó es torna a obrir
    function surt() {
      if (history.state && history.state.harmonia) history.back();
      else tanca();
    }
    function enrere() {
      var f = document.querySelector('.full');
      if (piano || f) {
        history.pushState({ harmonia: pan.c.id }, '');
        if (f) f.tanca();
        else piano.tanca();
        return;
      }
      tanca();
    }
    function tanca() {
      jo.treu();
      if (pan.op.tanca) pan.op.tanca();
    }
    function tecla(e) {
      if (piano || pan.refent) return;
      if (e.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(e.target.tagName)) {
        e.preventDefault();
        engega();
      }
      if (e.key === 'Escape' && pan.carta && !pan.carta.final && !document.querySelector('.full')) {
        if (pan.carta.desfes) pan.carta.desfes();
        pan.deixa();
      }
    }
    var jo = {
      titol: function () {
        pintaTitol();
      },
      treu: function () {
        if (!pan.esc) return;
        pan.deixaDeRefer();
        if (pan.carta && pan.carta.desfes) pan.carta.desfes();
        pan.carta = null;
        removeEventListener('popstate', enrere);
        document.removeEventListener('ajustos', torna2);
        document.removeEventListener('keydown', tecla);
        var f = document.querySelector('.full');
        if (f) {
          f.enTancar = null;
          f.tanca();
        }
        if (piano) piano.tanca();
        pan.so.treu();
        pan.esc.treu();
        pan.esc = null;
        var v = document.querySelector('.video-canço');
        if (v) v.remove();
      }
    };
    function torna2() {
      pan.esc.refes(pan.p, info());
      pan.pintaSota();
    }

    if (!pan.g && pan.op.video && T.hiEs('youtube')) {
      var caixa = T.crea('<div class="video-canço"></div>');
      document.body.appendChild(caixa);
      vid = H.video.obre(caixa, pan.op.video, function () {
        vid = null;
        caixa.remove();
        pan.so.senseVideo();
        pan.programa();
        pan.esc.refes(pan.p, info());
      });
    }
    pan.so = H.reproductor.obre({
      gravacio: pan.g,
      video: vid,
      peça: function () {
        return pan.p;
      },
      graella: function () {
        return piano || pan.esc;
      },
      rang: rang,
      final: pan.final
    });
    if (pan.op.nomes && !pan.so.encesa('acords')) pan.so.commuta('acords');
    pan.programa();
    pan.esc = H.escena.obre({
      so: pan.so,
      clau: 'canço-' + pan.c.id,
      torna: surt,
      titol: function () {
        descarta();
        pan.fullTitol();
      },
      mes: function () {
        if (pan.carta && pan.carta.full) descarta();
        pan.menu();
      },
      tota: function () {
        descarta();
        pan.fullTota();
      },
      engega: engega,
      compas: pan.obreCompas,
      arriba: pan.arriba,
      salta: ves,
      sotaCanvia: pan.pintaSota
    });
    pan.so.mira(function () {
      if (pan.esc && !pan.carta) pan.pintaSota();
    });
    pan.esc.pinta(pan.p, info());
    pintaTitol();
    pan.programa();
    pan.foto = fotografia();
    document.addEventListener('ajustos', torna2);
    document.addEventListener('keydown', tecla);
    addEventListener('popstate', enrere);
    history[history.state && history.state.harmonia ? 'replaceState' : 'pushState']({ harmonia: pan.c.id }, '');
    return jo;
  }

  function revisioNova() {
    return { centre: null, compassos: null, dubtes: null, revisats: 0, tocada: false };
  }
  // S'ho ha mirat? No, si l'ha desada tal com ha sortit, amb dubtes pendents i sense tocar res
  function repassada(c) {
    var v = c.revisio;
    return (
      !v ||
      v.tocada ||
      v.revisats > 0 ||
      (v.anterior && v.anterior.revisats > 0) ||
      (v.acords && v.acords.antics && v.acords.antics.length > 0) ||
      (v.historial && v.historial.length > 0) ||
      (['confirmat', 'canviat'].indexOf(v.centre) >= 0 && ['confirmat', 'canviat'].indexOf(v.compassos) >= 0)
    );
  }

  H.editor = {
    revisioNova: revisioNova,
    repassada: repassada,
    obre: obre,
    proposta: proposta,
    centrePrincipal: centrePrincipal,
    completa: completa,
    altresCentres: altresCentres
  };
})((window.HARMONIA = window.HARMONIA || {}));
