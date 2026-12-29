'use strict';
// Non-destructive projection. Display identity and section function are independent.
(function(root) {
  function barres(r,ix) {
    const n=r.acord.length;
    if(!ix.length || ix[0]!==0 || r.centre.length!==n ||
       [r.matis,r.baix].some(v=>v && v.length!==n)) throw Error('Incompatible chart');
    return ix.map((a,i)=>{
      const b=ix[i+1]??n;
      if(!Number.isInteger(a) || a>=b || a<0 || b>n) throw Error('Invalid downbeat');
      return Array.from({length:b-a},(_,j)=>{
        const k=a+j;
        return [r.acord[k],r.centre[k],r.matis?.[k]??'',r.baix?r.baix[k]:null];
      });
    });
  }
  const igual=(a,b)=>a.length===b.length && a.every((t,i)=>t.every((v,k)=>v===b[i][k]));
  // Minimize the number of printed bars, breaking ties by the number of repeat signs.
  function bucles(seq){
    const n=seq.length, best=Array(n+1); best[n]={cost:0,signs:0};
    for(let i=n-1;i>=0;i--){
      const next=best[i+1];
      let pick={cost:1+next.cost,signs:next.signs,long:1,voltes:1};
      for(let d=1;d<=16 && i+2*d<=n;d++){
        for(let v=2;i+d*v<=n;v++){
          let j=0;
          while(j<d && igual(seq[i+j],seq[i+d*(v-1)+j])) j++;
          if(j!==d)break;
          const tail=best[i+d*v],cost=d+tail.cost,signs=1+tail.signs;
          if(cost<pick.cost || (cost===pick.cost && signs<pick.signs))
            pick={cost,signs,long:d,voltes:v};
        }
      }
      best[i]=pick;
    }
    const parts=[];
    for(let i=0;i<n;){
      const {long,voltes}=best[i],last=parts.at(-1);
      if(voltes===1 && last?.voltes===1)last.bars.push(seq[i]);
      else parts.push({pos:i,bars:seq.slice(i,i+long),voltes});
      i+=long*voltes;
    }
    return {parts,cost:best[0].cost};
  }
  function compara(x,y){
    if(x.length!==y.length) return null;
    const canvis=[]; let n=0,same=0;
    for(let i=0;i<x.length;i++){
      const a=x[i],b=y[i];
      if(a.length!==b.length) return null;
      if(!igual(a,b))canvis.push({pos:i,bar:b});
      for(let j=0;j<a.length;j++){
        if(a[j][1]!==b[j][1])return null;
        n++; same+=+(a[j][0]===b[j][0]);
      }
    }
    if(canvis.length && (x.length<4 || same<.80*n))return null;
    return {canvis,same,n};
  }
  function desplega(motiu) {
    return motiu.parts.flatMap(p=>Array.from({length:p.voltes},()=>p.bars).flat());
  }
  // Historical 006 replay uses bucles. The editor always keeps full phrases.
  function partitura(bars,sections){return group(bars,sections,true)}
  function resumeix(bars,sections){return group(bars,sections,false)}
  function group(bars,sections,explicit){
    const patrons=[],ordre=[],base=[];
    let cost=0,fi=0;
    for(const s of sections){
      const {a,b}=s;
      if(!Number.isInteger(a)||!Number.isInteger(b)||a!==fi||a>=b||b>bars.length)
        throw Error('Sections must partition all bars in order');
      fi=b;
      const seq=bars.slice(a,b);
      const nou=explicit?{cost:seq.length,parts:[{pos:0,bars:seq,voltes:1}]}:bucles(seq);
      let k=-1, canvi;
      if(!s.separat)for(let i=0;i<base.length;i++){
        if(patrons[i].separat)continue;
        const cmp=compara(base[i],seq);
        if(cmp && cmp.canvis.length<nou.cost && (!canvi || cmp.canvis.length<canvi.canvis.length)){
          k=i; canvi=cmp;
        }
      }
      if(k<0){
        k=patrons.length;
        patrons.push({...nou,a,b,separat:!!s.separat});
        base.push(seq); cost+=nou.cost;
        canvi=compara(seq,seq);
      }else if(!explicit)cost+=canvi.canvis.length;
      ordre.push({...s,k,...canvi});
    }
    if(fi!==bars.length)throw Error('Missing trailing bars');
    return {patrons,ordre,cost};
  }
  function restaura(mapa){
    return mapa.ordre.flatMap(s=>{
      const z=desplega(mapa.patrons[s.k]);
      for(const d of s.canvis)z[d.pos]=d.bar;
      // Do not share mutable beat arrays across linked occurrences.
      return z.map(b=>b.map(x=>x.slice()));
    });
  }
  const api={barres,bucles,compara,resumeix,partitura,restaura};
  if(typeof module==='object' && module.exports)module.exports=api;
  else root.HARMONIA.patrons=api;
})(globalThis);
