// Fa l'anàlisi en un fil a part, perquè la pàgina no s'encalli.
// Entra { id, ordre, … } (vegeu «aten» a motor/analisi.js) i surt { id, progres }, { id, resultat } o { id, error }.
// Abans de baixar el motor, diu que viu: amb mala connexió, la pàgina l'espera (js/taller.js). Un fitxer que no arriba
// es torna a demanar dues vegades.
postMessage({ id: 0, viu: true });
[
  'senyal',
  'ritme',
  'entorn',
  'descodifica',
  'taules',
  'taules-entorn',
  'taules-parts',
  'parts',
  'taules-setimes',
  'setimes',
  'analisi'
].forEach(function (n) {
  for (var i = 0; ; i++) {
    try {
      importScripts('motor/' + n + '.js');
      return;
    } catch (e) {
      if (i > 1 || !e || e.name !== 'NetworkError') throw e;
    }
  }
});
onmessage = function (e) {
  var m = e.data;
  try {
    postMessage({
      id: m.id,
      resultat: self.HARMONIA.analisi.aten(m, function (p) {
        postMessage({ id: m.id, progres: p });
      })
    });
  } catch (x) {
    postMessage({ id: m.id, error: String((x && x.message) || x) });
  }
};
postMessage({ id: 0, llest: true });
