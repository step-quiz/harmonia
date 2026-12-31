// Una còpia del motor amb les xarxes d'una meitat de Billboard: serveix per comparar una versió a mig fer amb una altra sense haver d'entrenar amb tot, i amb
// cançons que cap de les dues xarxes no ha sentit. node tools/entrenament/mitja.js MEITAT SORTIDA [MOTOR]
//   MEITAT   /tmp/harmonia-meitat (l'escriuen entrena.py i entorn.py, amb --meitat o --altra), o un taules.json desat, com els de «xarxes/» del kit privat
//   SORTIDA  carpeta nova: hi queda js/motor, i es pot donar com una versió més a avalua-rwc.js (--amb) i a les eines del kit
//   MOTOR    carpeta del repositori d'on es copia el motor (si no es diu, aquest)
// Només canvien les dues xarxes i els pesos del centre i del baix: dubtes, parts i sèptimes són els del motor copiat. Amb Billboard, compara.js ho fa tot sol
const fs = require('fs'), path = require('path'), [meitat, sortida, motor] = process.argv.slice(2);
if (!sortida) { console.log('Ús: node tools/entrenament/mitja.js MEITAT SORTIDA [MOTOR]'); process.exit(1); }
const de = path.resolve(motor || path.join(__dirname, '..', '..'), 'js', 'motor'), a = path.resolve(sortida, 'js', 'motor'), T = JSON.parse(fs.readFileSync(fs.statSync(meitat).isDirectory() ? path.join(meitat, 'taules.json') : meitat)), E = T.entorn; delete T.entorn;
if (!E) { console.log('En aquesta meitat no hi ha la segona xarxa: falta passar entorn.py'); process.exit(1); }
fs.mkdirSync(a, { recursive: true }); for (const f of fs.readdirSync(de)) fs.copyFileSync(path.join(de, f), path.join(a, f));
for (const [f, x] of [['taules.js', T], ['taules-entorn.js', E]]) fs.writeFileSync(path.join(a, f), 'module.exports = ' + JSON.stringify(x) + ';\n'); console.log('fet:', a, require(path.join(a, 'analisi.js')).VERSIO, 'amb', meitat);
