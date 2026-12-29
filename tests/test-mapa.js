'use strict';
// Unit coverage for the shipped predictor, harmonic reconstruction and local review.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../js/forma/detector'),M=require('../js/forma/patrons'),F=require('../js/forma/estat');
const model=require('../js/forma/model'),J=require('../js/motor/json'),G=require('../js/motor/graus');
const H={graus:G},ctx=vm.createContext({window:{HARMONIA:H}});
for(const path of ['graella','editor'])vm.runInContext(fs.readFileSync(require.resolve('../js/'+path),'utf8'),ctx);
const full=p=>Array.from(H.graella.compassos(p)).filter(c=>c.b1-c.b0===p.compas);
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
function synthetic(L=48,compas=4,fase=0){
  const acord=row(L,i=>[0,7,5,21][Math.floor(i/compas)%4]);
  return {acord,compas,fase,temps:row(L+1,i=>i/2),centre:row(L,()=>0),matis:row(L,()=>''),baix:row(L,()=>0),
    seguretat:row(L,()=>1),bpm:120,volum:.1,centres:[],croma:row(L,i=>'AFbEgh018-YZ'.slice(0,11)+'abc'[i%3]).join('')};
}
assert.equal(model.version,'forma-1');
const p=synthetic(),C=full(p),x=D.packed(C,p.croma),z=D.features(x);
assert.equal(z.boundary(3).length,71);
assert.equal(z.role(0,4).length,50);
assert(D.detect(x,model).prob.every(q=>q>0&&q<1));
assert.throws(()=>D.packed(C,'?'.repeat(p.croma.length)));
assert.deepEqual(D.cuts([.49,.6,.48,.1,.4],.15),[2,5]);
const S=row(27,i=>row(27,j=>Math.abs(i-j)===18?.8:0));
assert.deepEqual(D.align([18,26],S),[8,18,26]);
assert.deepEqual(D.align([9],row(17,()=>Array(17).fill(.9))),[9]);
for(const [tree,size] of [[model.boundary,71],[model.role,50]]){
  assert.equal(tree.data.length,2*tree.trees.reduce((a,b)=>a+b,0));
  let base=0;
  for(const n of tree.trees){
    for(let i=0;i<n;i++){
      const tag=tree.data[2*(base+i)];assert(Number.isInteger(tag));
      if(tag)assert((tag&127)<size && (tag>>7)>1 && i+(tag>>7)<n);
    }
    base+=n;
  }
}
for(const m of [3,4])for(let phase=0;phase<m;phase++)for(let n=1;n<32;n++){
  const chart=synthetic(n,m,phase),copy=structuredClone(chart),bars=full(chart),f=F.forma(chart,chart,bars,null,model);
  if(!bars.length){assert.equal(f,null);continue}
  assert(F.compatible(f,chart,bars));
  const map=F.map(chart,bars,f);
  const gold=bars.map(c=>row(m,i=>[chart.acord[c.b0+i],0,'',0]));
  assert.deepEqual(M.restaura(map),gold);assert.deepEqual(chart,copy);
  const t=F.targets(map);
  for(let i=0;i<bars.length;i++){
    const visit=map.ordre[t[i].i],sheet=map.patrons[visit.k];
    assert.equal(t[i].cell,sheet.a+i-visit.a);
  }
}
const v=synthetic(144),B=full(v);
const roles=['I','V','C','V','B','C','V','C','O'];
for(const [i,t] of roles.entries())for(let j=0;j<16;j++)v.acord[i*16+j]=({I:0,V:3,C:6,B:9,O:12})[t]+Math.floor(j/4);
let f=F.forma(v,null,B);
for(let i=1;i<roles.length;i++)f=F.change(f,i-1,'split',i*4).form;
for(const [i,t] of roles.entries())f=F.change(f,i,'label',t).form;
const m=F.map(v,B,f);
assert.deepEqual(F.labels(m.ordre),['I','V1','C','V2','B','C','V3','C','O']);
assert.deepEqual(m.ordre.map(a=>a.k),[0,1,2,1,3,2,1,2,4]);assert.equal(m.cost,20);
assert.equal(F.map(v,B,F.change(f,1,'single').form).patrons.length,6);
assert.equal(F.change(f,1,'label','C').form.ordre[3].nom,'V');
assert.throws(()=>F.change(f,1,'move',12));assert.throws(()=>F.change(f,0,'label','Q'));
assert.throws(()=>F.change(f,0,'split',4));assert.throws(()=>F.change(f,8,'join'));
const moved=F.change(f,2,'move',13).form;
assert.equal(moved.ordre[2].nom,undefined);assert.equal(moved.ordre[3].nom,undefined);
assert.equal(moved.ordre[1].nom,'V');assert.equal(F.change(moved,2,'join').form.ordre.length,8);
assert.equal(F.change(moved,2,'reset','inicial').form.ordre.length,1);
for(const [field,value] of [['acord',23],['matis','maj7'],['baix',3]]){
  const edit=structuredClone(v);edit[field][50]=value;
  const alt=F.map(edit,B,f);
  assert.equal(alt.ordre[3].canvis.length,1);assert.equal(F.targets(alt)[12].cell,4);
  assert.deepEqual(M.restaura(alt),M.barres(edit,B.map(c=>c.b0)));
}
const off=structuredClone(v);off.centre[51]=2;
assert.notEqual(F.map(off,B,f).ordre[3].k,m.ordre[1].k);
assert.deepEqual(F.forma(v,null,B,JSON.parse(JSON.stringify(f))),f);
const changed=structuredClone(v);changed.temps[4]+=.2;
assert(!F.compatible(f,changed,B));assert(!F.forma(changed,v,B,f,model).editada);
const song={peça:v,resultat:v,forma:f,durada:72,retallat:true,revisio:H.editor.revisioNova()};
const exported=JSON.parse(JSON.stringify(J.escriu(song)));
assert.deepEqual(J.llegeix(exported).forma,f);
assert.equal(J.llegeix(exported).retallat,true);assert.equal(H.editor.repassada(song),false);
assert(!JSON.stringify(exported.forma).includes('mostres'));
assert.equal(J.llegeix({...exported,forma:undefined}).forma,undefined);
console.log('Mapa · arbres, variants, aprenentatge per patrons, revisió local, compassos parcials, 3/4 i 4/4');
