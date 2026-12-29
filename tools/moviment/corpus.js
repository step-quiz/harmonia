'use strict';
// Exact overlap on existing external chart contrasts. Never pool private listening
// decisions with chart labels, and never reconstruct frame features from beat means.
const path = require('node:path');
const assert = require('node:assert/strict');
const A = require('../../js/motor/analisi');
const T = require('../../js/motor/taules');
const J = require('../../js/motor/json');
const V = require('../avalua-corpus');
const {mesura,baixos,solapaments} = require('../mesura');
const {capture} = require('./motor');
const {inspect} = require('./detecta');
const {average,decoded,stability,fullTrial} = require('./finestres');

const variants=['control','maskOnly','withBassCue','review'];
function project(r,rows,name) {
  const acord=Array.from(r.acord);
  if (name!=='control') for (const q of rows) if (q[name]!==null) {
    assert(q.held && q.challenge.keys===0 && q.challenge.outside===0);
    acord.fill(q[name],q.t,q.t+2);
  }
  return {...r,acord};
}
function listening(held,r,real,name) {
  const target=held.filter(q=>q[name]!==null);
  const confidence=held.slice().sort((x,y)=>x.confidence-y.confidence||x.t-y.t).slice(0,target.length);
  const spans=Array.from(solapaments(r,real));
  function score(list,proposal) {
    let seconds=0,missed=0,recovered=0,damaged=0;
    for (const q of list) for(const {i,j,inici,fi} of spans) {
      const chord = real.acord[j];
      if (i<q.t || i>q.t+1 || !Number.isInteger(chord) || chord<0 || chord>23) continue;
      const dt=fi-inici;
      seconds+=dt;
      if (chord!==q.a) missed+=dt;
      if (!proposal) continue;
      if (chord===q[name]) recovered+=dt;
      if (chord===q.a) damaged+=dt;
    }
    return {bars:list.map(q=>q.bar),seconds,missed,...(proposal ? {recovered,damaged} : {})};
  }
  return {count:target.length,proposed:score(target,true),byConfidence:score(confidence,false)};
}
// Secondary descriptive count, distinct from the duration-weighted score.
// A reference must cover a strict majority of each *prediction* beat.
function support(held,r,real) {
  const overlap=Array.from(r.acord,()=>new Float64Array(24));
  for (const {i,j,inici,fi} of solapaments(r,real)) {
    const chord=real.acord[j];
    if (Number.isInteger(chord) && chord>=0 && chord<24) overlap[i][chord]+=fi-inici;
  }
  const truth=overlap.map((a,i)=>a.findIndex(v=>v>(r.temps[i+1]-r.temps[i])/2+1e-9));
  const usable=held.filter(q=>truth.slice(q.t-2,q.t+2).every(chord=>chord!==-1));
  const missed=usable.filter(({t,a})=>truth[t-2]===a && truth[t-1]===a &&
      truth[t]!==a && truth[t]===truth[t+1]);
  return {usable:usable.length,missed:missed.length,found:missed.filter(q=>q.review===truth[q.t]).length,
    cases:missed.map(q=>({bar:q.bar,bassCue:q.lag,upperWinnerMatches:q.b===truth[q.t],
      maskMatches:q.maskOnly===truth[q.t],reviewMatches:q.review===truth[q.t]}))};
}
function corpus() {
  const corpus=V.carrega(path.resolve(__dirname,'../../corpus'));
  const close=corpus.filter(x=>V.evidencia(x).contrast);
  const captures=[], runs=Object.fromEntries(variants.map(k=>[k,[]]));
  for (const c of close) {
    const {real,motor}=J.llegeix(c);
    const baseline=V.prediu(c,motor), prepared=c.detall && A.desdetalla(c.detall);
    const {X,result:r,exact}=prepared ? capture(prepared) : {X:A.desempaqueta(c.croma).X,result:baseline};
    const report=inspect(X,r), held=report.rows.filter(q=>q.held);
    const entry={id:c.id,titol:c.titol,artista:c.artista};
    const item={...entry,complete:report.complete,held:held.length,
      support:support(held,r,real),lag:held.filter(q=>q.lag).length,aligned:held.filter(q=>q.aligned).length,
      excludedCollateral:held.filter(q=>q.challenge.keys || q.challenge.outside).length,
      confidence:held.filter(q=>q.confidence<.60).length,listen:{},metrics:{}};
    for (const k of variants) {
      const p=project(r,held,k);
      p.baix=baixos(X,p,T);
      const actual=mesura(p,real);
      if (k==='control') assert.deepEqual(actual,mesura(baseline,real));
      else item.listen[k]=listening(held,r,real,k);
      runs[k].push({...entry,actual});
      item.metrics[k]=actual.valors;
    }
    if (prepared) {
      const Y=average(prepared.croma,exact,'fractional'), fixed=decoded(Y,r);
      fixed.baix=baixos(Y,fixed,T);
      const free=fullTrial(prepared);
      item.timing={...stability(prepared.croma,exact,X,r,report.rows),
        fixed:mesura(fixed,real).valors,search:mesura(free,real).valors,
        bpm:free.bpm,meter:free.compas,phase:free.fase,
        sameGrid:r.compas===free.compas && r.fase===free.fase &&
          free.temps.length===r.temps.length && free.temps.every((x,i)=>x===r.temps[i])};
    }
    captures.push(item);
  }
  const scores=Object.fromEntries(variants.map(k=>[k,V.perCanço(runs[k])]));
  return {format:'harmonia-movement-contrast/009',version:A.VERSIO,
    reviewed:corpus.filter(x=>V.evidencia(x).revisada).length,scores,captures};
}
if (require.main===module) console.log(JSON.stringify(corpus(),null,2));
module.exports = {project,listening,support,corpus};
