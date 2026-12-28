'use strict';
const fs = require('node:fs'), path = require('node:path');
const { agrupa, estima } = require('../entrenament/informe.js');
const { mitjana } = require('../mesura.js');

function classes(rows, key) {
  const sub = [];
  for (const f of rows) {
    const x = f.diagnostic.classes[key];
    if (!x || x.segons <= 0) continue;
    const abans = 100 * x.abans / x.segons, ara = 100 * x.ara / x.segons;
    sub.push({ grup: f.grup, valors: { abans, ara, canvi: ara - abans } });
  }
  const grouped = agrupa(sub, ['abans', 'ara', 'canvi']);
  return { abans: mitjana(grouped.map(x => x.abans)), ara: mitjana(grouped.map(x => x.ara)),
    ...estima(grouped.map(x => x.canvi)) };
}
function execucio(dir, nom) {
  const read = suffix => JSON.parse(fs.readFileSync(path.join(dir, nom + suffix + '.json')));
  const test = read('').rondes, report = read('-comparacio');
  const all = test.flatMap(r => r.files).filter(f => !f.exclos);
  const ms = k => test.reduce((v, r) => v + r[k], 0) / all.length;
  const durades = report.durades.map(r => {
    const rows = all.filter(f => f.seg === r.seg);
    const sum = k => rows.reduce((v, f) => v + f.diagnostic[k], 0);
    const xifres = {};
    for (const [k, d] of Object.entries(r.variant.xifres)) {
      const vals = r.variant.grups.map(g => g[k]).filter(Number.isFinite);
      const milloren = vals.filter(x => x > 1e-8).length, baixen = vals.filter(x => x < -1e-8).length;
      const base = r.xifres[k].mitjana;
      xifres[k] = { base, ara: base + d.mitjana, ...d, milloren, baixen, iguals: vals.length - milloren - baixen };
    }
    const hist = {};
    for (const key of [0, 3, 5, 'altre']) hist[key] = classes(rows, key);
    const diag = {};
    for (const k of ['n', 'canvisPes', 'deuPunts', 'acustic', 'viterbi', 'centre']) diag[k] = sum(k);
    for (const k of ['global', 'pes']) diag[k] = sum(k) / diag.n;
    const dubtes = {};
    for (const key of ['n', 'errors', 'marcats', 'trobats']) dubtes[key] = rows.reduce((s, f) => s + f.dubtes[key], 0);
    return { seg: r.seg, xifres, hist, diag, abans: r.dubtes, dubtes };
  });
  return { nom, msBase: ms('ms0'), msVariant: ms('ms1'), durades };
}
if (require.main === module) console.log(JSON.stringify(execucio(process.argv[2], process.argv[3]), null, 2));
module.exports = { classes };
