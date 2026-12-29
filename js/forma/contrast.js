// Comparisons are bound to an exact pair of spans on the current grid.
// A raw acoustic alternative is advisory. Neither it nor a review changes the chart.
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const H=node?{analisi:require('../motor/analisi'),descodifica:require('../motor/descodifica')}:root.HARMONIA;
  const tuple=(p,i)=>[p.acord[i],p.centre[i],p.matis?.[i]||'',p.baix?.[i]||0];
  const eq=(x,y)=>x.every((v,k)=>v===y[k]);
  // Use only bars shared with a prototype. Split on changes of either spelling or voicing.
  function spans(p,C,m){
    return m.ordre.map(s=>{
      const a=m.patrons[s.k].a,rows=[];
      for(const {pos} of s.canvis){
        const left=a+pos,right=s.a+pos,L=C[left],R=C[right];
        if(!L||!R||L.b1-L.b0!==R.b1-R.b0)throw Error('Compassos incompatibles');
        for(let beat=0;beat<L.b1-L.b0;){
          const x=L.b0+beat,y=R.b0+beat,u=tuple(p,x),v=tuple(p,y);
          let n=1;
          while(x+n<L.b1 && eq(u,tuple(p,x+n)) && eq(v,tuple(p,y+n)))n++;
          if(!eq(u,v)){
            const fields=['tríada','centre','matís','baix'].filter((_,j)=>u[j]!==v[j]);
            rows.push({left,right,x,y,beat,n,fields,key:JSON.stringify([x,y,n,u,v])});
          }
          beat+=n;
        }
      }
      return rows;
    });
  }
  function prune(f,rows){
    if(f.variants===undefined)return f;
    const known=new Set(Array.isArray(f.variants)?f.variants:[]);
    return {...f,variants:rows.flat().map(q=>q.key).filter(k=>known.has(k))};
  }
  function toggle(f,q){
    const keys=new Set(f.variants||[]);
    if(keys.has(q.key))keys.delete(q.key);else keys.add(q.key);
    return {...f,editada:true,variants:[...keys]};
  }
  // Score each occurrence independently, before the decoder pools repetitions or applies priors.
  function evidence(p,r,T=H.taules){
    if(!T?.xarxa || !H.analisi || !H.descodifica || !r?.croma || !Number.isFinite(r.greus) ||
       r.greus<0 || r.greus>1 || p.acord.length!==r.acord?.length || p.temps.length!==r.temps?.length ||
       !p.temps.every((v,i)=>Math.abs(v-r.temps[i])<.001) ||
       r.croma.length!==12*p.acord.length || !/^[a-zA-Z0-9_-]+$/.test(r.croma))return null;
    const {X,L}=H.analisi.desempaqueta(r.croma),D=H.descodifica;
    return D.barreja(D.provaAcords(X,L,T.xarxa,false),r.greus,()=>D.provaAcords(X,L,T.xarxa,true));
  }
  function top(F,i,n){
    const scores=new Float64Array(24);
    for(let b=i;b<i+n;b++)for(let j=0;j<24;j++)scores[j]+=F[b*24+j];
    const a=scores.indexOf(Math.max(...scores));
    if(a<0)return null;
    const best=scores[a];scores[a]=-Infinity;
    return best-Math.max(...scores)>=Math.LN2?a:null;
  }
  function shared(p,r,F,q){
    const {x,y,n}=q;
    if(!F || !r || n<1 || x<0 || y<x+n || y+n>p.acord.length || F.length!==24*p.acord.length ||
       p.acord[x]===p.acord[y] || p.centre[x]!==p.centre[y])return null;
    const a=top(F,x,n);
    if(a===null || a!==top(F,y,n))return null;
    for(const start of [x,y])for(let j=start;j<start+n;j++){
      const c=p.acord[j];
      if(!(c>=0 && c<24) || p.centre[j]!==p.centre[x] || p.matis?.[j] || p.baix?.[j])return null;
      // Do not contradict a local edit or an explicitly accepted chord.
      if(c!==a && (c!==r.acord[j] || p.seguretat?.[j]===1))return null;
    }
    return a;
  }
  // Only surface evidence after a correction on one side. A high score alone is not a review.
  function suggestion(p,r,F,q){
    const a=shared(p,r,F,q);
    if(a===null)return null;
    const source=p.acord[q.x]===a?q.x:p.acord[q.y]===a?q.y:-1;
    if(source<0)return null;
    for(let i=source;i<source+q.n;i++){
      if(r.acord[i]===a || p.seguretat?.[i]!==1)return null;
    }
    return {a,source,target:source===q.x?q.y:q.x};
  }
  const api={spans,prune,toggle,evidence,suggestion};
  if(node)api.shared=shared;
  if(node)module.exports=api;else H.contrastForma=api;
})(globalThis);
