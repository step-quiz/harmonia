'use strict';
// Synthetic charts only. Exercise the live unfurled sheet and the historical replay separately.
const assert=require('node:assert/strict');
const M=require('../js/forma/patrons'),F=require('../js/forma/estat'),R=require('../js/forma/contrast');
const T=require('../js/motor/taules');
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
for(const meter of [3,4]){
  const L=24*meter,N=8*meter;
  const C=list(24,j=>({b0:j*meter,b1:(j+1)*meter,num:j+1}));
  const r={compas:meter,fase:0,temps:list(L+1,j=>j*.5),
    acord:list(L,j=>Math.floor(j/meter)%2?2:9),matis:Array(L).fill(''),baix:Array(L).fill(0),
    centre:Array(L).fill(9),seguretat:Array(L).fill(.42),greus:.5,croma:'AAAAAABBBBBB'.repeat(L)};
  const x=meter+1,y=N+x,n=meter-1;
  r.acord.fill(4,y,y+n);
  const p=structuredClone(r),original=structuredClone(r);
  let f=F.forma(p,null,C);
  f=F.change(f,0,'split',8).form;f=F.change(f,1,'split',16).form;
  f=F.change(f,0,'label','C').form;f=F.change(f,1,'label','V').form;
  const m=F.map(p,C,f),rows=R.spans(p,C,m),q=rows[1][0];
  const bars=M.barres(p,C.map(c=>c.b0));
  assert.equal(m.patrons.length,1);assert.equal(m.cost,8);assert.equal(m.ordre.length,3);
  assert.equal(m.patrons[0].parts.length,1);assert.equal(m.patrons[0].parts[0].voltes,1);
  assert.equal(m.patrons[0].parts[0].bars.length,8);
  assert.deepEqual(F.targets(m).map(t=>t.cell),list(24,j=>j%8));
  assert.deepEqual(M.restaura(m),bars);
  assert(M.resumeix(bars,f.ordre).cost<8);
  assert.equal(rows.flat().length,1);
  assert.deepEqual([q.x,q.y,q.n,q.beat,q.left,q.right],[x,y,n,1,1,9]);
  let v=R.toggle(f,q);
  assert.deepEqual(v.variants,[q.key]);assert.deepEqual(R.toggle(v,q).variants,[]);
  assert.equal(f.variants,undefined);assert.deepEqual(p,original);
  assert.deepEqual(R.prune(JSON.parse(JSON.stringify(v)),rows).variants,[q.key]);
  assert.deepEqual(F.change(v,0,'reset','inicial').form.variants,[]);
  const isolated=F.change(v,1,'single').form;
  assert.deepEqual(R.prune(isolated,R.spans(p,C,F.map(p,C,isolated))).variants,[]);
  for(const field of ['matis','baix','acord']){
    const edit=structuredClone(p);edit[field][y]=field==='matis'?'maj7':3;
    const entries=R.spans(edit,C,F.map(edit,C,v));
    assert.deepEqual(R.prune(v,entries).variants,[]);
    assert.equal(entries[1].length,2);
  }
  const FX=R.evidence(p,r,T);assert.equal(FX.length,24*L);
  assert.equal(R.evidence(p,{...r,croma:'?'.repeat(12*L)},T),null);
  const drift=structuredClone(r);drift.temps[x]+=.005;
  assert.equal(R.evidence(p,drift,T),null);
  const scores=new Float64Array(24*L);
  for(let j=0;j<L;j++)scores[j*24+1]=1;
  assert.equal(R.shared(p,r,scores,q),1);
  assert.equal(R.suggestion(p,r,scores,q),null);
  for(const source of [x,y]){
    const edit=structuredClone(p);edit.acord.fill(1,source,source+n);
    assert.equal(R.suggestion(edit,r,scores,q),null);
    edit.seguretat.fill(1,source,source+n);
    const target=source===x?y:x;
    assert.deepEqual(R.suggestion(edit,r,scores,q),{a:1,source,target});
    const rival=scores.slice();rival[24*target+4]=10;
    assert.equal(R.suggestion(edit,r,rival,q),null);
    assert.equal(R.suggestion(edit,r,null,q),null);
    edit.baix[target]=5;assert.equal(R.suggestion(edit,r,scores,q),null);edit.baix[target]=0;
    edit.matis[target]='7';assert.equal(R.suggestion(edit,r,scores,q),null);edit.matis[target]='';
    edit.seguretat[target]=1;assert.equal(R.suggestion(edit,r,scores,q),null);
    edit.acord.fill(1,target,target+n);
    assert.equal(R.spans(edit,C,F.map(edit,C,v))[1].length,0);
  }
  const onlyBass=structuredClone(p);onlyBass.acord.fill(2,y,y+n);onlyBass.baix.fill(3,y,y+n);
  const bv=R.spans(onlyBass,C,F.map(onlyBass,C,f))[1][0];
  assert.deepEqual(bv.fields,['baix']);assert.equal(R.suggestion(onlyBass,r,scores,bv),null);
  assert.deepEqual(p,original);assert.deepEqual(r,original);
}
console.log('Contrast · frases senceres, passatges locals, canvi de baix, decisions i suggeriments sense propagació');
