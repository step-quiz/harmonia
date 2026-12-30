// The song of test-revisio.js and tools/prova-edicio.js. Beats and chroma are real (corpus/, «Abril»); chords, parts and confidence are made up, so that the
// tests do not depend on the version of the engine: a part of 8 bars whose first time lacks the first beat of the song. 38 doubtful beats in 13 spans.
'use strict';
const A = require('../js/motor/analisi'), row = require('../corpus/2026-12-29.json').cançons.find((x) => x.id === 'pro-abril');
module.exports = function () {
  const r = A.analitza(A.desdetalla(row.detall)), L = r.acord.length, one = [2, 9, 23, 7, 2, 9, 23, 7], P = [];
  if (r.compas !== 4 || r.fase !== 1 || L < 210) throw new Error('El motor ja no sent «Abril» en 4/4 amb la mateixa graella: cal refer aquesta peça');
  const put = (b, c) => c.forEach((x, i) => { r.acord[b + i] = x; });
  r.acord = Array.from({ length: L }, (_, i) => one[((i + 1) >> 2) % 8]);
  put(39, [23, 23, 23, 4]); // bar 11 and, four times later, bar 43
  put(167, [23, 23, 23, 4]);
  put(183, [2, 2, 9, 9]); // bar 47: two chords
  put(55, [7, 7, 0, 0]); // bars 15, 19 and 23: other changes, that nothing else has
  put(71, [23, 23, 5, 5]);
  put(87, [7, 7, 4, 4]);
  r.matis = r.acord.map(() => '');
  r.baix = r.acord.map(() => 0);
  r.centre = r.acord.map(() => 2);
  r.seguretat = r.acord.map(() => 0.95);
  for (const [b, n] of [[42, 1], [57, 2], [73, 2], [87, 2], [103, 4], [119, 4], [135, 4], [151, 4], [170, 1], [185, 2], [191, 4], [195, 4], [199, 4]]) r.seguretat.fill(0.3, b, b + n);
  for (let b = 0, e = 31; b < L; b = e, e = Math.min(L, e + 32)) P.push([b, e, 0, 0].concat(b ? [] : [-1]));
  r.parts = { trossos: P, noms: ['A'], clares: [] };
  r.dubteCentre = [];
  return r;
};
