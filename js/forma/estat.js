// Song form is an independent layer. Boundaries index complete bars, not beats.
// Only nom is a human label. rol and its score remain machine suggestions.
(function(root) {
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const H=node?{patrons:require('./patrons'),detectorForma:require('./detector')}:root.HARMONIA;
  const names={I:'Introducció',V:'Estrofa',C:'Tornada',B:'Pont',P:'Pretornada',O:'Final',X:'Altra'};
  const valid=k=>Object.prototype.hasOwnProperty.call(names,k);
  function clean(s){
    const row={a:s.a,b:s.b};
    if(valid(s.rol) && typeof s.p==='number' && s.p>=0 && s.p<=1){
      row.rol=s.rol;row.p=Math.round(s.p*10000)/10000;
      if(valid(s.segon))row.segon=s.segon;
    }
    if(valid(s.nom))row.nom=s.nom;
    if(s.separat===true)row.separat=true;
    return row;
  }
  function partition(rows,n){
    return Array.isArray(rows)&&rows.length>0&&rows.length<=n&&rows.every((s,i)=>
      s && s.a===(i?rows[i-1].b:0) && Number.isInteger(s.b) && s.b>s.a && s.b<=n) && rows.at(-1).b===n;
  }
  function key(p,C){
    return [p.compas,p.fase,p.acord.length,...C.map(c=>Math.round(p.temps[c.b0]*1000)),
      Math.round(p.temps[p.acord.length]*1000)].join('.');
  }
  function compatible(f,p,C){
    return !!(f && f.versio===1 && f.graella===key(p,C) &&
      ['repeticions','inicial','ordre'].every(k=>partition(f[k],C.length)));
  }
  function coincideix(p,r){
    return r && r.croma && p.temps.length===r.temps.length &&
      p.temps.every((v,i)=>Math.abs(v-r.temps[i])<.001);
  }
  function forma(p,r,C,old,model){
    if(!C.length)return null;
    const can=!!(model && C.length>=3 && coincideix(p,r));
    if(compatible(old,p,C) && (old.editada || old.model || !can)){
      return {...old,inicial:old.inicial.map(clean),repeticions:old.repeticions.map(clean),ordre:old.ordre.map(clean)};
    }
    let raw=[{a:0,b:C.length}],parts=raw,applied=null;
    if(can){
      const D=H.detectorForma;
      try{
        const detected=D.detect(D.packed(C,r.croma),model);
        raw=detected.raw;parts=detected.parts;applied=model.version;
      }catch(e){ /* A missing or unreadable older chroma still leaves an editable chart. */ }
    }
    return {versio:1,graella:key(p,C),model:applied,mode:'repeticions',editada:false,
      inicial:raw.map(clean),repeticions:parts.map(clean),ordre:parts.map(clean)};
  }
  function change(f,at,op,v){
    const s=f.ordre[at],rows=f.ordre.map(clean);
    if(!s)throw Error('Part desconeguda');
    let idx=at,mode=f.mode;
    if(op==='label'){
      if(v!==''&&!valid(v))throw Error('Nom desconegut');
      rows[at].nom=v;
    }else if(op==='single'){
      rows[at].separat=!s.separat;
    }else if(op==='split'){
      if(!Number.isInteger(v)||v<=s.a||v>=s.b)throw Error('Tall fora de la part');
      rows.splice(at,1,{a:s.a,b:v},{a:v,b:s.b});idx++;
    }else if(op==='join'){
      if(!rows[at+1])throw Error('No hi ha cap part a continuació');
      rows.splice(at,2,{a:s.a,b:rows[at+1].b});
    }else if(op==='move'){
      const right=rows[at+1];
      if(!right||!Number.isInteger(v)||v<=s.a||v>=right.b)throw Error('Límit fora de les parts');
      if(v!==s.b)rows.splice(at,2,{a:s.a,b:v},{a:v,b:right.b});
    }else if(op==='reset'){
      if(v!=='inicial'&&v!=='repeticions')throw Error('Vista desconeguda');
      mode=v;rows.splice(0,rows.length,...f[v].map(clean));
      idx=rows.findIndex(o=>o.a<=s.a&&s.a<o.b);
    }else throw Error('Acció desconeguda');
    return {form:{...f,ordre:rows.map(clean),mode,editada:op!=='reset'},idx};
  }
  function map(p,C,f){
    const ix=C.map(c=>c.b0);
    if(ix[0]!==0)ix.unshift(0);
    if(C.at(-1).b1<p.acord.length)ix.push(C.at(-1).b1);
    const first=C[0].b0?1:0;
    const bars=H.patrons.barres(p,ix).slice(first,first+C.length);
    return H.patrons.resumeix(bars,f.ordre);
  }
  function title(s){
    const role=s.nom||((s.p||0)>=.4 && s.rol!=='X'?s.rol:'');
    return valid(role)?role:'';
  }
  function labels(rows){
    let verse=0;
    return rows.map(s=>{
      const role=title(s);
      return (role==='V'?'V'+(++verse):role)+(s.nom?'':'?');
    });
  }
  // Returns the displayed cell for each actual bar, including variants and inner repeats.
  function targets(m){
    const t=[];
    for(const [i,s] of m.ordre.entries()){
      const card=m.patrons[s.k];
      for(const part of card.parts){
        const d=part.bars.length;
        for(let j=0;j<part.voltes*d;j++)t[s.a+part.pos+j]={i,cell:card.a+part.pos+j%d};
      }
      for(const c of s.canvis)t[s.a+c.pos]={i,cell:s.a+c.pos};
    }
    return t;
  }
  const api={names,forma,compatible,change,map,labels,title,targets};
  if(node)module.exports=api;else H.estatForma=api;
})(globalThis);
