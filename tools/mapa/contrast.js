'use strict';
// Evaluate the exact browser path with held-out classifiers and acoustic weights.
// Inputs and generated results must remain outside the checkout.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const D=require('../../js/forma/detector'),M=require('../../js/forma/patrons'),A=require('../../js/motor/analisi');
const R=require('../../js/forma/contrast');
const read=f=>JSON.parse(fs.readFileSync(f));
const [out,models,lab]=process.argv.slice(2);
const groups=new Set(),seen=new Set(),warn=new Set();
const total={songs:0,bars:0,printed:0,sections:0,sheets:0,changedBars:0,spans:0,triads:0};
const blank=()=>({offers:0,exact:0,unknown:0,misses:0,previouslyCorrect:0});
const all=blank(),third=blank(),post=blank(),postGroups=new Set();
const valid=z=>Number.isInteger(z)&&z>=0&&z<24;
function score(t,x,y,n,a,p,real){
  t.offers++;
  const beats=Array.from({length:2*n},(_,j)=>(j<n?x:y)+j%n);
  if(!beats.every(j=>valid(real[j])))t.unknown++;
  else if(beats.every(j=>real[j]===a))t.exact++;
  else{
    t.misses++;
    if(beats.some(j=>real[j]===p.acord[j] && real[j]!==a))t.previouslyCorrect++;
  }
}
for(let k=0;k<5;k++){
  const model=require(path.resolve(models,'fold-'+k+'.js'));
  const r=path.join(out,'ronda-'+k),T=read(path.join(r,'taules.json')),buf=fs.readFileSync(path.join(r,'croma.f32'));
  const X=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
  const items=read(path.join(r,'cancons.json')).filter(s=>s.us==='prova');
  const charts=read(path.join(lab,'peces-'+k+'.json')).files.filter(t=>t.us==='prova');
  assert.deepEqual(charts.map(t=>t.id),items.map(s=>s.id));
  items.forEach((s,i)=>{
    const c=charts[i],p=c.r,ix=s.b.flatMap((b,j)=>b[2]===0?[j]:[]);
    assert(!seen.has(s.id));seen.add(s.id);groups.add(c.grup);
    assert.equal(A.empaqueta(X.subarray(s.off*24,(s.off+s.b.length)*24),s.b.length),p.croma);
    const C=ix.map((b0,t)=>({b0,b1:ix[t+1]??p.acord.length}));
    const tuples=M.barres(p,ix),parts=D.detect(D.packed(C,p.croma),model).parts;
    const m=M.partitura(tuples,parts),rows=R.spans(p,C,m).flat();
    assert.deepEqual(M.restaura(m),tuples);
    assert(m.patrons.every(u=>u.parts.length===1 && u.parts[0].voltes===1 && u.cost===u.b-u.a));
    total.songs++;total.bars+=C.length;total.printed+=m.cost;total.sheets+=m.patrons.length;
    total.sections+=m.ordre.length;total.changedBars+=m.ordre.reduce((z,t)=>z+t.canvis.length,0);
    total.spans+=rows.length;
    const F=rows.length?R.evidence(p,p,T):null;
    if(rows.length)assert(F);
    for(const q of rows){
      const {x,y,n}=q;
      if(p.acord[x]!==p.acord[y])total.triads++;
      // Conditional replay. Reveal the source annotation only, then recompute matching.
      assert.equal(R.suggestion(p,p,F,q),null);
      for(const src of [x,y]){
        const v=c.real[src];
        if(!valid(v) || v===p.acord[src] || !c.real.slice(src,src+n).every(t=>t===v))continue;
        const edited={...p,acord:p.acord.slice(),seguretat:p.seguretat.slice(),baix:p.baix.slice()};
        edited.acord.fill(v,src,src+n);edited.seguretat.fill(1,src,src+n);edited.baix.fill(0,src,src+n);
        const em=M.partitura(M.barres(edited,ix),parts);
        const u=R.spans(edited,C,em).flat().find(t=>t.x===x && t.y===y && t.n===n);
        if(!u)continue;
        const offer=R.suggestion(edited,p,F,u);
        if(!offer)continue;
        assert.equal(offer.source,src);postGroups.add(c.grup);
        score(post,x,y,n,offer.a,edited,c.real);
      }
      const a=R.shared(p,p,F,q);
      if(a===null)continue;
      warn.add(c.grup);
      score(all,x,y,n,a,p,c.real);
      if(a!==p.acord[x]&&a!==p.acord[y])score(third,x,y,n,a,p,c.real);
    }
  });
  console.error('fold',k,seen.size);
}
assert.equal(seen.size,890);assert.equal(groups.size,740);
console.log(JSON.stringify({total,groups:groups.size,withOffers:warn.size,all,third,post,postGroups:postGroups.size},null,2));
