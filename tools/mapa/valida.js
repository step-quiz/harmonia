'use strict';
// Fold-specific benchmark. Keep the final deployment model out of this script.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const D=require('../../js/forma/detector'),M=require('../../js/forma/patrons'),A=require('../../js/motor/analisi');
const read=f=>JSON.parse(fs.readFileSync(f));
const [out,models,lab,reference]=process.argv.slice(2);
const ref=new Map(read(reference).items.map(s=>[s.id,s])),seen=new Set(),results=[];
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const parts=x=>x.map(s=>[s.a,s.b,s.rol]);
const labels=x=>x.flatMap(s=>Array(s.b-s.a).fill(s.rol));
function f1(a,b,t){
  let j=0,i=0,hits=0;
  while(i<a.length&&j<b.length){
    if(Math.abs(a[i]-b[j])<=t){hits++;i++;j++}
    else if(a[i]<b[j])i++;
    else j++;
  }
  return (a.length+b.length)?2*hits/(a.length+b.length):1;
}
for(let k=0;k<5;k++){
  const m=require(path.resolve(models,'fold-'+k+'.js'));
  const r=path.join(out,'ronda-'+k),data=fs.readFileSync(path.join(r,'croma.f32'));
  const X=new Float32Array(data.buffer,data.byteOffset,data.length/4);
  const items=read(path.join(r,'cancons.json')).filter(s=>s.us==='prova');
  const charts=read(path.join(lab,'peces-'+k+'.json')).files.filter(t=>t.us==='prova');
  assert.deepEqual(charts.map(t=>t.id),items.map(s=>s.id));
  items.forEach((s,i)=>{
    const y=ref.get(s.id),p=charts[i].r,ix=s.b.flatMap((b,j)=>b[2]===0?[j]:[]);
    assert(y.fold===k && y.grup===charts[i].grup && !seen.has(s.id));seen.add(s.id);
    const bars=ix.map((b0,t)=>({b0,b1:ix[t+1]??p.acord.length}));
    assert.equal(bars.length,y.n);
    const tuples=M.barres(p,ix),truth=labels(y.ref),starts=v=>v.slice(1).map(s=>s.a);
    const current=X.subarray(s.off*24,(s.off+s.b.length)*24);
    assert.equal(A.empaqueta(current,s.b.length),p.croma);
    for(const mode of ['float','packed']){
      const x=mode==='packed'?D.packed(bars,p.croma):D.samples(bars,(i,j)=>Math.fround(Math.sqrt(Math.max(0,current[24*i+j]))));
      const detected=D.detect(x,m);
      for(const field of ['raw','parts']){
        const b=detected[field],expected=field==='raw'?y.rawParts:y.parts;
        const actual=labels(b),q=M.resumeix(tuples,b);
        assert.deepEqual(M.restaura(q),tuples);
        const metrics={songs:1,grid:JSON.stringify(parts(b))===JSON.stringify(parts(expected))?1:0,bars:y.n,cells:q.cost,
          positions:actual.filter((r,i)=>r===truth[i]).length/y.n,exact:f1(starts(y.ref),starts(b),0),near:f1(starts(y.ref),starts(b),1)};
        results.push({group:y.grup,kind:mode+'-'+field,...metrics});
      }
    }
  });
  console.error('fold',k,seen.size);
}
assert.equal(seen.size,890);
const report={};
for(const kind of new Set(results.map(x=>x.kind))){
  const entries=results.filter(s=>s.kind===kind);
  const groups=Object.values(Object.groupBy(entries,s=>s.group));assert.equal(groups.length,740);
  const stats={};
  for(const key of ['songs','grid','bars','cells'])stats[key]=entries.reduce((a,b)=>a+b[key],0);
  for(const key of ['positions','exact','near'])stats[key]=mean(groups.map(g=>mean(g.map(x=>x[key]))));
  report[kind]=stats;
}
console.log(JSON.stringify(report,null,2));
