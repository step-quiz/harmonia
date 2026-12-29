// Cançons de prova fetes amb codi: acords, baix, melodia, bateria i soroll. No imiten cap cançó real.
//   canço({ centre: 'La menor', graus: 'i | VI | III | V', bpm, compas, segons, desafina, soroll, greus, llavor }) → { mostres, freq, real }
// graus pot ser una llista de [centre, progressió, compassos] per fer modulacions. Hi sonen les sèptimes i els suspesos escrits: ii7, V7, Imaj7, Vsus4, V11 (ii7/V). «N»: cap acord, només la bateria
// anticipa: els acords que entren a mig compàs entren aquests temps abans (0.5: una corxera abans, com a «Hello»)
// abans: segons sense música, només soroll, al començament
// piano: a quins temps del compàs (0, 0.75, 1.5…) toca els acords, en comptes de tocar-los a cada temps
const G = require('../js/motor/graus.js'), FS = 22050;
function atzar(l) { return () => { l |= 0; l = l + 0x6D2B79F5 | 0; let t = Math.imul(l ^ l >>> 15, 1 | l); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function nota(y, midi, t0, dur, vol, cents, harm, cau) {
  const f = 440 * 2 ** ((midi + cents / 100 - 69) / 12), a = Math.round(t0 * FS), n = Math.round(dur * FS);
  for (let h = 1; h <= harm; h++) { if (f * h > FS * 0.45) break; const w = 2 * Math.PI * f * h / FS, v = vol * 0.5 ** (h - 1); for (let i = 0; i < n && a + i < y.length; i++) y[a + i] += v * Math.sin(w * i + h) * Math.exp(-cau * i / FS) * Math.min(1, i / 150) * Math.min(1, (n - i) / 300); }
}
function canço(o) {
  const op = Object.assign({ bpm: 100, compas: 4, segons: 40, desafina: 0, soroll: 0.02, greus: 1, melodia: 0.25, bateria: 0.3, llavor: 1 }, o), r = atzar(op.llavor), y = new Float32Array(op.segons * FS), spb = 60 / op.bpm, L = Math.ceil(op.segons / spb);
  const parts = Array.isArray(op.graus) ? op.graus : [[op.centre, op.graus, Infinity]], acord = [], centre = [], matis = []; let b = 0;
  for (const [c, text, quants] of parts) { const k = G.llegeixCentre(c), P = G.llegeixProgressio(text, k); if (P.error) throw new Error('No entenc ' + P.error); for (let q = 0; q < quants && b < L; q++) { const A = P.compassos[q % P.compassos.length]; for (let i = 0; i < op.compas && b < L; i++, b++) { const x = A[Math.min(A.length - 1, Math.floor(i * A.length / op.compas))]; acord.push(x.a); matis.push(x.matis); centre.push(k); } } }
  while (b < L) { acord.push(acord[b - 1]); matis.push(matis[b - 1]); centre.push(centre[b - 1]); b++; }
  const T = [[0, 4, 7], [0, 3, 7], [0, 3, 6]], SETIMA = { 7: [10], maj7: [11] }, SUSPES = { sus4: [0, 5, 7], 11: [10, 2, 5, 7] }, notes = (a, m) => a < 0 ? [] : SUSPES[m] || T[Math.floor(a / 12)].concat(SETIMA[m] || []);
  for (b = 0; b < L; b++) {
    const t = b * spb, a = acord[b], f = a % 12, cap = a < 0, tri = cap ? [] : (SUSPES[matis[b]] || T[Math.floor(a / 12)]).map(x => (f + x) % 12), u = b % op.compas === 0;
    (op.piano ? op.piano.filter(q => Math.floor(q) === b % op.compas).map(q => q - Math.floor(q)) : [0]).forEach(q => { const e = op.anticipa && b + 1 < L && (b + 1) % op.compas && q >= 1 - op.anticipa ? b + 1 : b, c = acord[e]; notes(c, matis[e]).map(x => (c % 12 + x) % 12).forEach(p => nota(y, 55 + (p + 5) % 12, t + q * spb, spb * (op.piano ? 0.7 : 1.1), op.piano ? 0.3 : 0.12, op.desafina, 7, 2)); });
    if (op.greus && !cap) nota(y, 40 + (f + 8) % 12, t, spb * 0.95, 0.28 * op.greus, op.desafina, 5, 1.2);
    if (op.melodia && !cap) for (let k = 0; k < 2; k++) { const esc = centre[b] < 12 ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10], p = r() < 0.65 ? tri[Math.floor(r() * 3)] : (centre[b] + esc[Math.floor(r() * 7)]) % 12; nota(y, 67 + (p + 5) % 12, t + k * spb / 2, spb * 0.5, op.melodia, op.desafina + 12 * (r() - 0.5), 8, 0.8); }
    if (op.bateria) { const n = u ? 1500 : 900; for (let i = 0; i < n; i++) { const j = Math.round(t * FS) + i; if (j < y.length) y[j] += op.bateria * (r() - 0.5) * Math.exp(-i / (u ? 420 : 260)) + (u ? 0.35 * Math.sin(2 * Math.PI * 62 * i / FS) * Math.exp(-i / 700) : 0); } }
  }
  let z = y; const n0 = Math.round((op.abans || 0) * FS); if (n0) { z = new Float32Array(n0 + y.length); z.set(y, n0); let v = 0; for (let i = 0; i < n0; i++) { v += 0.02 * (r() - 0.5 - v); z[i] = 2 * v * (0.6 + 0.4 * Math.sin(i / 3000)); } }
  for (let i = 0; i < z.length; i++) z[i] += op.soroll * (r() - 0.5) * 2;
  const temps = []; for (b = 0; b <= L; b++) temps.push(b * spb + (op.abans || 0));
  return { mostres: z, freq: FS, real: { temps, acord, centre, matis, compas: op.compas, fase: 0 } };
}
module.exports = { canço, FS };
