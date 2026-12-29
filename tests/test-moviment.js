'use strict';
const assert = require('node:assert/strict');
const A = require('../js/motor/analisi');
if (A.VERSIO!=='2026-12-29.2') {
  console.log('Control 009 arxivat. Cal el motor 2026-12-29.2 per repetir la diagnosi.');
  process.exit(0);
}
const {evidence,inspect} = require('../tools/moviment/detecta');
const {engine} = require('../tools/moviment/motor');
const {pcm,queue} = require('../tools/moviment/privat');
const {average,shared,decoded} = require('../tools/moviment/finestres');
const {project,listening,support} = require('../tools/moviment/corpus');
const {signal,trial} = require('../tools/moviment/controls');
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);

// Equal low-register trajectories need distinct decisions. Include a Do-major
// target (code 0), a minor target, ambiguous/absent peaks and exact ties.
for (let a=0;a<24;a++) {
  const b=((a+7)%12)+(a<12?12:0);
  const x=new Float32Array(96), up=new Float64Array(96).fill(-10);
  for (let t=0;t<4;t++) {
    x[24*t+12+(t===3 ? b : a)%12]=1;
    up[24*t+a]=-1;
    up[24*t+b]=[-4,-4,-1,0][t];
  }
  const ok=()=>evidence(x,up,2,a);
  assert(ok().lag && ok().aligned && ok().b===b);
  up[48+b]=-3;
  assert(ok().lag && !ok().aligned);
  up[48+b]=-2;
  assert.equal(ok().b,null);
  up[48+b]=-1;
  x[84+a%12]=1;
  assert.equal(ok().bass[2],null);
  x.fill(0);
  assert(!ok().lag && !ok().aligned);
}

// One shared feature on a native boundary. Fractional integration conserves
// the weight over adjacent intervals including nonintegral and clipped cuts.
const cr={n:5,dt:.25,A:new Float32Array(60),G:new Float32Array(60)};
cr.A[24]=1;cr.G.fill(2);
const u=[0,.5,1], native=average(cr,u), split=average(cr,u,'fractional');
assert.deepEqual(shared(cr,u),[{i:1,f:2,time:.5}]);
close(native[0],1/3); close(native[24],1/3);
close(split[0],.25); close(split[24],.25);
for(const boundary of [.21,.33,.495,.5,.505,.72]) {
  const w=average(cr,[-.1,boundary,1.1],'fractional');
  close(w[0]*(boundary+.1)+w[24]*(1.1-boundary),.25);
  close(w[12],2);close(w[36],2);
}
assert.throws(()=>average(cr,[0,0]));
assert.throws(()=>average(cr,[0,1],'undefined'));
assert.throws(()=>pcm(Buffer.alloc(22)));
const bad=Buffer.alloc(22050*4*8);bad.writeFloatLE(NaN);
assert.throws(()=>pcm(bad));

// Check both ends of a phrase and all possible pickup phases. A constrained
// native DP is an independent oracle for the two local score differences.
for(const phase of [0,1,2,3]) {
  const n=20+(4-phase)%4, X=new Float32Array(n*24);
  for(let i=0;i<n;++i) {
    for(const k of [1,5,8]) X[24*i+k]=1;
    X[24*i+13]=1;
  }
  const initial=X.slice();
  const r=decoded(X,{compas:4,fase:phase,temps:Array.from({length:n+1},(_,i)=>i*.58)});
  const e=engine(X,r), report=inspect(X,r);
  assert.equal(report.complete,5);
  assert.equal(report.rows[0].bar,phase===1?2:1);
  assert.deepEqual(queue(report),[]);
  assert.equal(report.rows.at(-1).t,n-2);
  assert.deepEqual(inspect(X,decoded(X,{...r,compas:3,fase:0})).rows,[]);
  for (const q of [report.rows[0],report.rows.at(-1)]) {
    const {t,a}=q, b=(a+5)%12+12;
    for(const z of [e.pooled,e.mask(t)]) {
      const m=e.margins(z,t,a,b), ref=e.forced(z,t,a,a);
      close(m.at3,e.forced(z,t,b,b)-ref);
      close(m.at4,e.forced(z,t,a,b)-ref);
    }
  }
  assert.throws(()=>e.mask(-1));
  assert.deepEqual(X,initial);
  const silent=X.map((x,i)=>i%24<12 ? x : 0);
  const quiet=engine(silent,decoded(silent,r));
  assert.equal(quiet.g,0); assert.deepEqual(quiet.mask(2),quiet.pooled);
  assert.throws(()=>engine(X,{...r,temps:r.temps.slice(1)}));
}

const bar={bar:4,held:true,lag:true,b:0,maskOnly:0,key:1,t:2,times:[2,3,4],a:7,review:0,challenge:{outside:0,keys:0}};
const r={acord:[7,7,7,7],centre:[1,1,1,1],temps:[0,1,2,3,4]};
const real={acord:[7,0],centre:[1,1],temps:[0,2.25,4]};
assert.deepEqual(project(r,[bar],'review').acord,[7,7,0,0]);
assert.deepEqual(r.acord,[7,7,7,7]);
assert.equal(queue({rows:[bar]})[0].status,'pending');
assert.deepEqual(support([bar],r,real),{usable:1,missed:1,found:1,
  cases:[{bar:4,bassCue:true,upperWinnerMatches:true,maskMatches:true,reviewMatches:true}]});
assert.deepEqual(support([bar],r,{...real,temps:[0,2.5,4]}),{usable:0,missed:0,found:0,cases:[]});
const rank=listening([bar],r,real,'review');
close(rank.proposed.recovered,1.75);close(rank.proposed.damaged,.25);
assert.equal(rank.proposed.seconds,rank.byConfidence.seconds);
assert.throws(()=>project(r,[{...bar,challenge:{keys:0,outside:1}}],'review'));
assert.throws(()=>project(r,[{...bar,challenge:{keys:1,outside:0}}],'review'));
const cfg={root:3,minor:1,step:5,clock:'aligned'};
const cases=['stay','third','fourth','together'].map(q=>signal(cfg,q));
assert.deepEqual(cases[0].lower,cases[1].lower);
assert.deepEqual(cases[1].lower,cases[2].lower);
assert.deepEqual(cases[1].upper,cases[3].upper);
assert.notDeepEqual(cases[1].lower,cases[3].lower);
assert.deepEqual(cases.map(q=>q.truth.slice(10,12)),[[15,15],[20,20],[15,20],[20,20]]);
assert(trial(0,'third',cases[1]).shared);
console.log('Moviment · 24 transposicions i modes, silencis, finestres, fases, camins i revisió independent');
