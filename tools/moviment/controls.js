'use strict';
// Controlled signal tests for the shipped NNLS frontend. No music files, no
// recordings in the checkout, no training or interpolation of real song labels.
const assert = require('node:assert/strict');
const S = require('../../js/motor/senyal');
const {average,decoded,shared} = require('./finestres');
const {inspect} = require('./detecta');
const {digest} = require('./motor');
const types = ['stay','third','fourth','together'];
const methods = ['control','maskOnly','withBassCue','review','fractional'];
const t=10; // Third beat of the central bar in an artificial five-bar stimulus.
const hop=1024/S.FS;
function random(seed) {
  let x=seed;
  return () => { x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296; };
}
function signal({root,minor,step,clock},kind) {
  assert(types.includes(kind));
  const A=root+12*minor, B=(root+step)%12+(step===5 ? 12 : 0);
  const partner=(root+2)%12+12;
  const times = Array.from({length:21},(_,i)=>clock==='aligned' ? (.25+6.25*i)*hop : .045+i*60/88);
  const n=Math.ceil((times.at(-1)+.15)*S.FS);
  const upper=new Float32Array(n), lower=new Float32Array(n);
  const rng=random(1000+root+minor*12+step*24);
  for (let i=0;i<n;++i) upper[i]=.018*(rng()-.5);
  function tone(track,index,midi,level,length) {
    const start=Math.round(times[index]*S.FS);
    const count=Math.floor(length*(times[index+1]-times[index])*S.FS);
    const omega=2*Math.PI*440*2**((midi-69)/12)/S.FS;
    for (let j=0;j<count;++j) {
      const ph=omega*j;
      const envelope=Math.min(1,j/80,(count-j)/150)*Math.exp(-1.6*j/count);
      track[start+j]+=level*envelope*(Math.sin(ph)+.39*Math.sin(2*ph+.4)+.17*Math.sin(3*ph+.7));
    }
  }
  const truth=[];
  for(let i=0;i<20;i++) {
    // All non-target notes and all nuisance components are shared within a group.
    const context=[partner,B,A,partner,A][Math.floor(i/4)];
    const h=i===t ? (['third','together'].includes(kind)?B:A) : i===t+1 && kind!=='stay'?B:context;
    const low=i===t+1 || (i===t && kind==='together') ? B : context;
    truth.push(h);
    for(const interval of [0,h>=12?3:4,7]) tone(upper,i,55+(h+interval+5)%12,.10,.9);
    tone(upper,i,67+Math.floor(12*rng()),.085,.54);
    tone(lower,i,36+low%12,.29,.94);
  }
  const x=Float32Array.from(upper,(u,i)=>u+lower[i]);
  return {x,lower,upper,truth,times};
}
function match(v,target) {
  return v[0]===target[0] && v[1]===target[1];
}
function trial(caseId,kind,fixture) {
  const {x,truth,times}=fixture;
  const cr=S.cromagrama(x), r={compas:4,fase:0,temps:times};
  const X=average(cr,times), ctrl=decoded(X,r);
  const row=inspect(X,ctrl).rows.find(q=>q.t===t);
  const target=truth.slice(t,t+2);
  const pair=z=>z.acord.slice(t,t+2);
  const control=pair(ctrl), outcomes={control};
  for (const k of ['maskOnly','withBassCue','review']) {
    const chord=row?.[k];
    outcomes[k]=chord==null ? control : [chord,chord];
  }
  const jitter={};
  for(const name of ['native','fractional']) {
    const ref=name==='native' ? control : pair(decoded(average(cr,times,name),r));
    if (name==='fractional') outcomes.fractional=ref;
    // Count each target once if either direction changes its triad pair.
    jitter[name]=[-1,1].some(d=>{
      const shifted=times.map(s=>s+d/S.FS);
      return !match(pair(decoded(average(cr,shifted,name),r)),ref);
    });
  }
  return {caseId,kind,target,outcomes,jitter,held:!!row?.held,lag:!!row?.lag,
    aligned:!!row?.aligned,shared:shared(cr,times).some(q=>q.i===t+1)};
}
function summarize(rows) {
  const count=fn=>rows.filter(fn).length;
  const accuracy={};
  for (const name of methods) {
    const ok=(q,k)=>match(q.outcomes[k],q.target);
    accuracy[name]={
      both:count(q=>ok(q,name)),changed:count(q=>!match(q.outcomes.control,q.outcomes[name])),
      repaired:count(q=>!ok(q,'control') && ok(q,name)),
      damaged:count(q=>ok(q,'control') && !ok(q,name)),
      wrongAfterChangeOnNegative:count(q=>q.kind!=='third' && q.kind!=='together' &&
        !match(q.outcomes.control,q.outcomes[name]) && !ok(q,name))};
  }
  return {n:rows.length,held:count(q=>q.held),lag:count(q=>q.lag),
    aligned:count(q=>q.aligned),shared:count(q=>q.shared),accuracy,
    jitter:{native:count(q=>q.jitter.native),fractional:count(q=>q.jitter.fractional)}};
}
function run() {
  const rows=[];
  let groups=0;
  for(const root of Array.from({length:12},(_,i)=>i)) for(const minor of [0,1])
    for(const step of [5,7]) for(const clock of ['aligned','free']) {
      const config={root,minor,step,clock};
      let bass,treble;
      const hash=data=>digest(Buffer.from(data.buffer,data.byteOffset,data.byteLength));
      for(const kind of types) {
        const fixture=signal(config,kind);
        if (kind==='stay') bass=hash(fixture.lower);
        if (kind==='third') treble=hash(fixture.upper);
        if (kind!=='together') assert.equal(hash(fixture.lower),bass);
        else assert.equal(hash(fixture.upper),treble);
        rows.push({...trial(groups,kind,fixture),...config});
      }
      groups++;
    }
  const by=key=>Object.fromEntries([...new Set(rows.map(q=>q[key]))]
    .map(v=>[v,summarize(rows.filter(q=>q[key]===v))]));
  return {format:'harmonia-movement-controls/009',groups,overall:summarize(rows),
    kind:by('kind'),clock:by('clock'),step:by('step'),minor:by('minor'),rows};
}
if(require.main===module) console.log(JSON.stringify(run(),null,2));
module.exports = {run,signal,trial,summarize};
