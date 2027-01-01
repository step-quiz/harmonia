// ════════════════════════════════════════════════════════
// js/capes.js — El que s'obre damunt de la pàgina: una cançó, un full, «Al piano»
//
// En obrir una capa, el focus del teclat hi entra; en tancar-la, torna on era. Si la capa ho tapa tot (modal), el que
// queda al darrere dorm: no s'hi pot arribar ni amb el dit, ni amb el tabulador, ni amb un lector de pantalla (atribut
// «inert»). Un vídeo de YouTube no s'adorm mai: té els seus botons.
//   posa(el, { modal, clau })   clau: el data-clau de qui recupera el focus, si el botó que ha obert la capa ja no hi
//                             és (les llistes es tornen a pintar)
//   modal(el, si)   treu(el)    treu es crida quan l'element ja s'ha tret de la pàgina
//   conserva(zona, pinta, si no)   torna a pintar una zona i hi deixa el focus al mateix botó; si la zona queda buida,
//                             el té «si no»
//   avisa(text, boto, fes)      un avís que es veu a sobre de tot, sigui quina sigui la pantalla
// ════════════════════════════════════════════════════════
(function (H) {
  'use strict';
  var pila = [],
    BOTONS = 'button, a[href], input, select, textarea, summary, [tabindex="0"]';

  function enfoca(el) {
    if (el) el.focus({ preventScroll: true });
  }
  function quina(el) {
    return pila.findIndex(function (x) {
      return x.el === el;
    });
  }
  function adorm() {
    var m = -1;
    pila.forEach(function (x, i) {
      if (x.modal) m = i;
    });
    Array.prototype.forEach.call(document.body.children, function (n) {
      if (/^(SCRIPT|NOSCRIPT)$/.test(n.tagName)) return;
      n.inert = m >= 0 && quina(n) < m && !n.matches('.vela, .video-canço, .avis-fix');
    });
  }

  function posa(el, op) {
    var a = document.activeElement;
    op = op || {};
    pila.push({
      el: el,
      modal: !!op.modal,
      torna: a && a !== document.body ? a : null,
      clau: op.clau || (a && a.dataset && a.dataset.clau)
    });
    adorm();
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    enfoca(el);
  }
  function modal(el, si) {
    var i = quina(el);
    if (i >= 0) {
      pila[i].modal = si;
      adorm();
    }
  }
  function treu(el) {
    var i = quina(el),
      a = document.activeElement,
      x,
      t;
    if (i < 0) return;
    x = pila.splice(i, 1)[0];
    adorm();
    if (a && a !== document.body && a.isConnected && !a.closest('[inert]')) return; // algú altre ja té el focus
    t = x.torna && x.torna.isConnected && !x.torna.closest('[inert]') ? x.torna : null;
    if (!t && x.clau) t = document.querySelector('[data-clau="' + CSS.escape(x.clau) + '"]');
    enfoca(t || (pila.length ? pila[pila.length - 1].el : document.querySelector('main h1')));
  }

  function clau(b) {
    return b.dataset.q || b.getAttribute('aria-label') || b.textContent;
  }
  function vius(zona) {
    return Array.prototype.filter.call(zona.querySelectorAll(BOTONS), function (b) {
      return !b.disabled && b.offsetParent !== null;
    });
  }
  function conserva(zona, pinta, sino) {
    var a = document.activeElement,
      dins = zona !== a && zona.contains(a),
      i = dins ? vius(zona).indexOf(a) : -1,
      nom = dins ? clau(a) : '',
      L;
    pinta();
    if (!dins || zona.contains(document.activeElement)) return;
    L = vius(zona);
    enfoca(
      L.filter(function (b) {
        return clau(b) === nom;
      })[0] ||
        L[Math.max(0, Math.min(i, L.length - 1))] ||
        sino
    );
  }

  function avisa(text, boto, fes) {
    var z = document.querySelector('.avis-fix'),
      b = document.createElement('button');
    if (z) z.remove();
    z = document.createElement('div');
    z.className = 'avis-fix';
    z.setAttribute('role', 'alert');
    z.appendChild(document.createElement('p')).textContent = text;
    b.type = 'button';
    b.textContent = boto || "D'acord";
    b.addEventListener('click', function () {
      z.remove();
      if (fes) fes();
    });
    z.appendChild(b);
    document.body.appendChild(z);
  }

  H.capes = { posa: posa, modal: modal, treu: treu, conserva: conserva, enfoca: enfoca, avisa: avisa };
})((window.HARMONIA = window.HARMONIA || {}));
