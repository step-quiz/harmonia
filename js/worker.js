// Fa l'anàlisi en un fil a part, perquè la pàgina no s'encalli.
// Entra { id, ordre, … } (vegeu «aten» a motor/analisi.js) i surt { id, progres }, { id, resultat } o { id, error }
importScripts('motor/senyal.js', 'motor/ritme.js', 'motor/entorn.js', 'motor/descodifica.js', 'motor/taules.js', 'motor/taules-entorn.js', 'motor/taules-parts.js', 'motor/parts.js', 'motor/taules-setimes.js', 'motor/setimes.js', 'motor/analisi.js');
onmessage = function (e) {
  var m = e.data;
  try { postMessage({ id: m.id, resultat: self.HARMONIA.analisi.aten(m, function (p) { postMessage({ id: m.id, progres: p }); }) }); }
  catch (x) { postMessage({ id: m.id, error: String(x && x.message || x) }); }
};
postMessage({ id: 0, llest: true });
