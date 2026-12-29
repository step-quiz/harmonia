'use strict';
// Post-hoc timing audit. No edit to the browser frontend. Recompute the whole
// chord and key path including the similarity graph for each altered matrix.
const assert = require('node:assert/strict');
const S = require('../../js/motor/senyal');
const D = require('../../js/motor/descodifica');
const T = require('../../js/motor/taules');
const {engine,capture} = require('./motor');

function average(cr,times,method='native') {
  assert(['native','fractional'].includes(method) && cr.n>0 && cr.dt>0);
  assert(times.length>1 && times.every((t,i)=>Number.isFinite(t) && (!i||t>times[i-1])));
  const X = new Float32Array(24*(times.length-1));
  for (let i=0;i<times.length-1;++i) {
    if (method==='native') {
      S.mitjana(cr,times[i],times[i+1],X,24*i);
      continue;
    }
    // A feature frame represents the cell [f-1/2,f+1/2) in hop units.
    // Extend endpoint values if the grid crosses a capture boundary.
    const a=times[i]/cr.dt, b=times[i+1]/cr.dt;
    const clamp=v=>Math.max(0,Math.min(cr.n-1,v));
    const sum = new Float64Array(24);
    for (let j=clamp(Math.floor(a+.5)); j<=clamp(Math.floor(b+.5)); ++j) {
      const left = j===0 ? a : Math.max(a,j-.5);
      const right = j===cr.n-1 ? b : Math.min(b,j+.5);
      const w = Math.max(0,right-left)/(b-a);
      for (let k=0;k<12;++k) {
        sum[k]+=w*cr.A[12*j+k]; sum[k+12]+=w*cr.G[12*j+k];
      }
    }
    X.set(sum,24*i);
  }
  return X;
}
function fullTrial(prepared) {
  // Run fractional integration also in the tempo, metre and phase search.
  const signal = {...S,mitjana(cr,start,end,out,offset) {
    out.set(average(cr,[start,end],'fractional'),offset);
  }};
  return capture(prepared,signal).result;
}
function decoded(X,r) {
  assert(X.length===24*(r.temps.length-1));
  const z = D.descodifica(X,r.temps.length-1,T,{compassos:[r.compas],fase:r.fase,confiança:false});
  return {acord:Array.from(z.acord),centre:Array.from(z.centre),
    compas:z.compas,fase:z.fase,temps:r.temps};
}
function differences(z,r,span=[]) {
  return {keyChanges:z.centre.reduce((k,v,i)=>k+Number(v!==r.centre[i]),0),
    chordChanges:z.acord.reduce((k,v,i)=>k+Number(v!==r.acord[i]),0),
    outside:z.acord.reduce((k,v,i)=>k+Number(!span.includes(i) && v!==r.acord[i]),0)};
}
function shared(cr,exact) {
  // For normal interior beats of width >= 1 hop, exactly the convention
  // used by senyal.mitjana including its floating point arithmetic.
  return exact.flatMap((time,i)=>{
    const f=time/cr.dt;
    return i>0 && i<exact.length-1 && Number.isInteger(f) && f>0 && f<cr.n-1 &&
      time-exact[i-1]>=cr.dt && exact[i+1]-time>=cr.dt ? [{i,f,time}] : [];
  });
}
function boundary(cr,exact,X,r,row) {
  const {t,a,b,bar} = row;
  assert(row.review!==null && row.review===b);
  const event=shared(cr,exact).find(q=>q.i===t+1);
  if (!event) return {bar,shared:false};
  const {f,time} = event;
  function trial(name,Y) {
    const z=decoded(Y,r);
    const diff=differences(z,r,[t,t+1]);
    const E=engine(Y,z);
    const valid=!diff.keyChanges && !diff.outside;
    return {name,pair:z.acord.slice(t,t+2),...diff,
      margins:valid ? E.margins(E.pooled,t,a,b) : null};
  }
  const trials=[trial('native',X)];
  function bands(label,Y) {
    for (const part of ['both','upper','lower']) {
      const Z=X.slice(), lo=part==='lower'?12:0, hi=part==='upper'?12:24;
      for (let i=t;i<t+2;i++) for (let k=lo;k<hi;k++) Z[24*i+k]=Y[24*i+k];
      trials.push(trial(label+'-'+part,Z));
    }
  }
  // Alter only one endpoint, at the resolution of one frontend sample.
  for (const [label,step] of [['earlier',-1],['later',1]]) {
    const grid=exact.slice();
    grid[t+1]+=step/S.FS;
    bands(label,average(cr,grid));
  }
  // Give this single shared observation half weight on each side.
  // Leave every other frame, even at other boundaries, exactly as observed.
  const halves=X.slice();
  for (const i of [t,t+1]) {
    const start=Math.max(0,Math.ceil(exact[i]/cr.dt));
    const stop=Math.min(cr.n-1,Math.floor(exact[i+1]/cr.dt));
    for (let k=0;k<24;k++) {
      let sum=0;
      const values=k<12 ? cr.A : cr.G;
      for(let j=start;j<=stop;j++) sum+=values[12*j+k%12]*(j===f ? .5 : 1);
      halves[24*i+k]=sum/(stop-start+.5);
    }
  }
  bands('local-half',halves);
  return {bar,shared:true,frame:f,time,display:r.temps[t+1],trials};
}
function stability(cr,exact,X,r,rows=[]) {
  assert.deepEqual(average(cr,exact),X);
  const grids = {exact,display:r.temps,sampleBefore:exact.map(t=>t-1/S.FS),
    sampleAfter:exact.map(t=>t+1/S.FS),earlier50ms:exact.map(t=>t-.05),later50ms:exact.map(t=>t+.05)};
  const variants = {};
  for (const method of ['native','fractional']) {
    const ref=decoded(average(cr,exact,method),r);
    if (method==='native') assert.equal(differences(ref,r).chordChanges+differences(ref,r).keyChanges,0);
    variants[method]=Object.entries(grids).map(([name,times])=>{
      const Z=average(cr,times,method), z=decoded(Z,r);
      return {name,vsControl:differences(z,r),vsOwnExact:differences(z,ref),
        changes:z.acord.flatMap((chord,i)=>chord===r.acord[i]?[]:[{i,chord}])};
    });
  }
  return {hop:cr.dt,shared:shared(cr,exact),variants,
    local:rows.filter(q=>q.review!==null).map(q=>boundary(cr,exact,X,r,q))};
}
module.exports = {fullTrial,average,decoded,shared,stability,boundary};
