'use strict';
// Private, offline instrumentation. No mutation of the loaded browser modules.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { compileFunction } = require('node:vm');
const { createRequire } = require('node:module');
const { createHash } = require('node:crypto');
const A = require('../../js/motor/analisi');
const T = require('../../js/motor/taules');
const D = require('../../js/motor/descodifica');
const p = D.PER_DEFECTE;
const digest = data => createHash('sha256').update(data).digest('hex');
const pins = {
  analisi: 'fe6f86bdb9da54f915bf5e499ab5acee969cfa66bceedc2701b9a1dae284e6b5',
  descodifica: 'fd56bb9a676cd633cd7d24ccb387804b73b9f54d2bdb11a10e62007758465464',
  taules: '59a0a5202f101cf4f32f49e8bd2adf4ccfd6f1f61f29c3ff99cbe37b904f6bb7',
  senyal: '55682d6b6c0643615598cc62c4d8c2a63e4a54a3023a285c14dd20689ba6978b',
  ritme: '036cee302c25a1172e098b4d9cee6e522c43a8c2e321fa2074614cf944bdb19b'
};
const files = {};
for (const [name, hash] of Object.entries(pins)) {
  const filename = require.resolve('../../js/motor/' + name);
  const code = fs.readFileSync(filename, 'utf8').replace(/\r\n/g, '\n');
  assert.equal(digest(code), hash, '009 needs the reviewed control source for ' + name);
  files[name] = {filename, code};
}
function load({filename, code}, decoder, signal) {
  const local = createRequire(filename), m = {exports:{}};
  compileFunction(code, ['module','require'], {filename})(m, id =>
    decoder && id === './descodifica.js' ? decoder :
    signal && id === './senyal.js' ? signal : local(id));
  return m.exports;
}
// Only fixed, hash-pinned repository source is compiled. No file input is code.
const anchor = 'var API = { encaix:';
assert.equal(files.descodifica.code.split(anchor).length, 2);
const lab = load({...files.descodifica, code:files.descodifica.code.replace(anchor,
  'var API = { plega, provaCentres, preparaTaules, viterbi, encaix:')});
const tables = lab.preparaTaules(T.graus, p.sensible);
function capture(prepared,signal) {
  let X;
  const trace = {...D, descodifica(...args) {
    const z = D.descodifica(...args);
    if (z.probabilitats) X = args[0];
    return z;
  }};
  // The UI stores milliseconds. Preserve the exact averaging endpoints as well.
  const source = files.analisi, marker = 'temps: t.map(function (v)';
  assert.equal(source.code.split(marker).length,2);
  const {exact,...result} = load({...source,code:source.code.replace(marker,
    'exact:t.slice(), '+marker)},trace,signal).analitza(prepared);
  assert.deepEqual(exact.map(v=>Math.round(v*1000)/1000),result.temps);
  assert(X && A.empaqueta(X,result.acord.length) === result.croma);
  return {X,result,exact};
}

function engine(X,r) {
  const n = r.acord.length;
  assert([3,4].includes(r.compas) && Number.isInteger(r.fase) && r.fase >= 0 && r.fase < r.compas);
  assert(n && r.centre.length === n && r.temps.length === n+1 &&
    r.temps.every((t,i) => Number.isFinite(t) && (!i || t > r.temps[i-1])));
  assert(X.length === 24*n && X.every(v => Number.isFinite(v) && v >= 0));
  const opt = {compassos:[r.compas], fase:r.fase};
  const ctrl = D.descodifica(X,n,T,opt);
  for (const k of ['acord','centre']) assert.deepEqual(Array.from(ctrl[k]),Array.from(r[k]));
  const upper = D.provaAcords(X,n,T.xarxa,true);
  const K = D.barreja(lab.provaCentres(X,n,T.centre,8),ctrl.greus,() => lab.provaCentres(X,n,T.centreSG,8));
  const pooled = lab.plega(X,ctrl.prova,n,p);
  const best = (L,k) => lab.viterbi(L,k,n,tables,p,r.compas,r.fase);
  function decode(L) {
    const v = best(L,K), acord = Array(n), centre = Array(n);
    let s = v.fi;
    for (let t=n-1;t>=0;t--) {
      acord[t] = s%24;
      centre[t] = Math.floor(s/24);
      if (t) s = v.back[576*t+s];
    }
    return {acord,centre,score:v.punts - (r.compas===3 ? p.cost3 : 0)};
  }
  const base = decode(pooled);
  assert(Math.abs(base.score-ctrl.punts)<1e-8);
  for (const k of ['acord','centre']) assert.deepEqual(base[k],Array.from(r[k]));
  function mask(t) {
    assert(Number.isInteger(t) && t>=0 && t<n);
    const raw = ctrl.prova.slice();
    raw.set(upper.subarray(24*t,24*(t+1)),24*t);
    return lab.plega(X,raw,n,p);
  }

  // Exact score difference of two paths relative to A A on [t,t+2).
  // Both boundaries count. The first-phrase bonus precedes t. A key change
  // inside the compared transitions is out of scope.
  function margins(L,t,a,b) {
    assert(r.compas===4 && t>=2 && t+2<=n && (t+r.fase)%4===2);
    const key = base.centre[t];
    assert(base.centre.slice(t-1,t+3).every(k => k===key) && base.acord[t-1]===a);
    const edge = (i,x,y) => {
      const rate = p.canvi4[(i+r.fase)%4];
      return x===y ? Math.log(1-rate) : Math.log(rate)+p.pesTrans*tables.tr[key*576+x*24+y];
    };
    const score = (x,y) => p.alfa*(L[24*t+x]+L[24*(t+1)+y]) +
      edge(t,a,x)+edge(t+1,x,y)+(t+2<n ? edge(t+2,y,base.acord[t+2]) : 0);
    const held = score(a,a);
    return {at3:score(b,b)-held, at4:score(a,b)-held};
  }
  // Test oracle to check the closed form against the native constrained DP.
  function forced(L,t,x,y) {
    const chord = new Float64Array(24*n).fill(-1e8), key = new Float64Array(24*n).fill(-1e8);
    for (let i=0;i<n;++i) {
      const j=24*i+(i===t?x:i===t+1?y:base.acord[i]), k=24*i+base.centre[i];
      chord[j]=L[j]; key[k]=K[k];
    }
    return best(chord,key).punts;
  }
  return {base,upper,pooled,decode,mask,margins,forced,confidence:ctrl.seguretat,g:ctrl.greus};
}
module.exports = {engine,capture,digest};
