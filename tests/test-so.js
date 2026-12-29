// El so que arriba: quin micròfon es demana, el color i quantes cançons hi ha. La gravació mateixa necessita un navegador. node tests/test-so.js
global.window = {}; window.HARMONIA = { senyal: require('../js/motor/senyal.js'), graus: require('../js/motor/graus.js') }; require('../js/so.js');
const S = window.HARMONIA.so; let mal = 0;
function d(id, label, kind) { return { deviceId: id, label, kind: kind || 'audioinput' }; }
const ANDROID = [d('default', 'Default'), d('a', 'Speakerphone'), d('b', 'Headset earpiece')];
for (const [que, L, id] of [
  ['Android amb un altaveu Bluetooth: el del mòbil', ANDROID.concat(d('c', 'Bluetooth headset')), 'a'],
  ['Android en català', [d('default', 'Predeterminat')].concat(ANDROID.slice(1), d('c', 'Bluetooth headset')), 'a'],
  ['Android sense Bluetooth: el que hi hagi per defecte', ANDROID, null],
  ['Android amb un micròfon USB: el que hi hagi per defecte', ANDROID.concat(d('u', 'USB audio')), null],
  ['Encara sense permís, els noms són buits', [d('', ''), d('', '', 'audiooutput')], null],
  ['iPhone amb un altaveu Bluetooth', [d('x', 'JBL Flip 5'), d('y', 'Micròfon de l\'iPhone')], 'y'],
  ['iPhone sol', [d('y', 'iPhone Microphone')], null],
  ['Portàtil amb un altaveu Bluetooth', [d('default', 'Default - Headset (JBL Hands-Free AG Audio) (Bluetooth)'), d('h', 'Headset (JBL Hands-Free AG Audio) (Bluetooth)'), d('p', 'Microphone Array (Intel Smart Sound)')], 'p'],
  ['Portàtil amb un micròfon triat per la persona', [d('default', 'Default - Yeti Stereo Microphone'), d('h', 'Headset (JBL Hands-Free AG Audio) (Bluetooth)'), d('p', 'MacBook Pro Microphone (Built-in)')], null]
]) { const r = S.quinMicro(L); if (r.id !== id) { mal++; console.log('MAL', que, r); } }

// Soroll blanc, sencer i filtrat a 3.400 Hz (una trucada): 24 terços d'octava, i res per sobre de 4 kHz en el segon
let v = 7; const n = 8 * S.FREQ, x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n; i++) { v = v * 48271 % 2147483647; x[i] = v / 1073741824 - 1; }
const W = 60, h = []; for (let k = -W; k <= W; k++) { const f = 2 * 3400 / S.FREQ; h.push((k ? Math.sin(Math.PI * f * k) / (Math.PI * k) : f) * (0.5 + 0.5 * Math.cos(Math.PI * k / W))); }
for (let i = 0; i < n; i++) { let s = 0; for (let k = -W; k <= W; k++) s += (x[i - k] || 0) * h[k + W]; y[i] = s; }
const a = S.espectre(x), b = S.espectre(y);
if (a.length !== 24 || Math.max(...a) !== 0 || a.slice(-3).some(q => q < -3)) { mal++; console.log('MAL espectre sencer', a.join(' ')); }
if (b.slice(-3).some(q => q > -40) || b.slice(10, 16).some(q => q < -12)) { mal++; console.log('MAL espectre de trucada', b.join(' ')); }
if (S.espectre(new Float32Array(9000)).some(q => q !== 0)) { mal++; console.log('MAL espectre del silenci'); }
// Quantes cançons hi ha en una gravació. Soroll de fons a −50 dB, com el d'una habitació
const { canço } = require('./sintetitza.js'), A = canço({ centre: 'Fa major', graus: 'I V vi IV', bpm: 100, segons: 50 }).mostres, B = canço({ centre: 'La major', graus: 'I IV V I', bpm: 124, segons: 60, greus: 0 }).mostres, F = S.FREQ;
function munta(...T) { const y = new Float32Array(T.reduce((s, t) => s + (typeof t === 'number' ? Math.round(t * F) : t.length), 0)); let p = 0, w = 5; for (const t of T) { if (typeof t !== 'number') y.set(t, p); p += typeof t === 'number' ? Math.round(t * F) : t.length; } for (let i = 0; i < y.length; i++) { w = w * 48271 % 2147483647; y[i] += 0.0005 * (w / 1073741824 - 1); } return y; }
for (const [que, C, bé] of [
  ['dues cançons, amb 3 s de silenci', [munta(A, 3, B)], [[0, 50], [53, 113]]], ['tres cançons, en estèreo', [munta(A, 3, B, 4, A), munta(A, 3, B, 4, A)], [[0, 50], [53, 113], [117, 167]]], ['dues cançons, amb 1,5 s de silenci', [munta(A, 1.5, B)], [[0, 50], [51.5, 111.5]]],
  ['una cançó que para 1,5 s', [munta(A, 1.5, A)], [[0, 101.5]]], ['una cançó i 20 s d\'una altra', [munta(A, 3, B.slice(0, 20 * F))], [[0, 73]]], ['silenci abans i després', [munta(5, A, 6)], [[0, 61]]], ['tot silenci', [munta(30)], [[0, 30]]], ['mig segon', [munta(0.5)], [[0, 0.5]]]
]) { const T = S.cançons(C, F); if (T.length !== bé.length || T.some((t, i) => Math.abs(t[0] - bé[i][0]) > 0.6 || Math.abs(t[1] - bé[i][1]) > 0.6)) { mal++; console.log('MAL', que, JSON.stringify(T)); } }
const e = S.decimals(S.enters(Float32Array.of(0, 0.5, -1, 2))); if ([0, 0.5, -1, 1].some((q, i) => Math.abs(e[i] - q) > 1e-4)) { mal++; console.log('MAL enters', e); }
console.log(mal ? mal + ' errors' : 'So: bé'); process.exit(mal ? 1 : 0);
