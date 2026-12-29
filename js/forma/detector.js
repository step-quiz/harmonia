// Browser port of the 005 feature extractor and two histogram-boosting predictors.
// Inputs are the packed beat chroma and complete bar boundaries. No waveform or labels.
(function(root) {
  'use strict';
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const sum=x=>x.reduce((s,v)=>s+v,0);
  const mean=x=>x.length?sum(x)/x.length:0;
  const max=x=>x.length?Math.max(...x):0;
  function dot(x,y){let s=0; for(let i=0;i<x.length;i++)s+=x[i]*y[i]; return s}
  function norm(x,center){
    const u=center?mean(x):0;
    const z=x.map(v=>v-u),d=Math.max(1e-9,Math.sqrt(dot(z,z)));
    return z.map(v=>v/d);
  }
  function samples(bars,at){
    return bars.map(({b0,b1})=>seq(4,q=>{
      const b=b0+Math.floor((q+.5)*(b1-b0)/4);
      return seq(2,k=>seq(12,j=>at(b,k*12+j)));
    }));
  }
  function packed(bars,croma){
    if(!croma || !/^[a-zA-Z0-9_-]+$/.test(croma) || croma.length%12 || bars.some(c=>c.b1*12>croma.length))
      throw Error('Croma incompatible');
    // Compression already takes square roots and normalizes each band.
    return samples(bars,(i,j)=>{
      const x=alphabet.indexOf(croma[12*i+(j>>1)]);
      return (j%2 ? x&7 : x>>3)/7;
    });
  }
  function features(x){
    const N=x.length;
    const mat=n=>seq(n,()=>new Float64Array(n));
    const bands=seq(2,k=>{
      const z=x.map(v=>v.flatMap(q=>norm(q[k],true))),a=mat(N);
      for(let i=0;i<N;i++)for(let j=0;j<=i;j++)a[i][j]=a[j][i]=dot(z[i],z[j])/4;
      return a;
    });
    const [A,B]=bands,S=mat(N),dp=mat(N+1);
    for(let i=N-1;i>=0;i--)for(let j=N-1;j>=0;j--){
      S[i][j]=.7*A[i][j]+.3*B[i][j];
      dp[i][j]=S[i][j]+dp[i+1][j+1];
    }
    const desc=x.map(v=>v.map(q=>q.map(y=>norm(y,false))));
    const h=desc.map(v=>seq(2,k=>seq(12,j=>mean(v.map(q=>q[k][j])))));
    function block(s,a,b,c,d,skip){
      let z=0,m=0;
      for(let i=a;i<b;i++)for(let j=c;j<d;j++)if(!skip||i!==j){z+=s[i][j];m++}
      return z/(m||1);
    }
    const loc=i=>[i/N,1-i/N,Math.min(i,20),Math.min(N-i,20),N,i%2,i%4,i%8,(N-i)%4];
    function matches(i,n){
      const pre=[],post=[],all=[];
      let best=-1,value=-Infinity;
      for(let j=0;j<=N-n;j++){
        if(Math.abs(i-j)<n)continue;
        const y=(dp[i][j]-dp[i+n][j+n])/n;
        (j<i?pre:post).push(y);all.push(y);
        if(y>value){best=j;value=y}
      }
      return {pre,post,all,best,value};
    }
    function boundary(i){
      const y=loc(i).concat([A[i-1][i],B[i-1][i]]);
      for(let k=0;k<2;k++)y.push(dot(desc[i-1][3][k],desc[i][0][k]),dot(h[i-1][k],h[i][k]),max(h[i][k]));
      for(const w of [2,4,8]){
        const a=Math.max(0,i-w),b=Math.min(N,i+w);
        for(const s of bands)y.push(block(s,a,i,i,b),block(s,a,i,a,i),block(s,i,b,i,b));
        for(const [j,n,left] of [[i,b-i,true],[a,i-a,false]]){
          const {best,value,pre,post,all}=matches(j,n);
          if(best<0){y.push(0,0,0,0,0,0);continue}
          const adjacent=left?best-1:best+n;
          const edge=S[left?i-1:i][adjacent]||0;
          y.push(value,value-edge,max(pre),max(post),Math.abs(best-j)%4,mean(all));
        }
      }
      return y.map(Math.fround);
    }
    function role(i,j){
      const n=j-i,{pre,post,all}=matches(i,n);
      const y=loc(i).concat([j/N,n,N-j,+(i===0),+(j===N),n%4,n%8,max(pre),max(post),max(all),mean(all)]);
      for(const v of [.35,.55,.72])y.push(pre.filter(p=>p>v).length,post.filter(p=>p>v).length);
      for(const s of bands){
        const diag=d=>mean(seq(Math.max(0,n-d),r=>s[i+r][i+r+d]));
        let peaks=0;
        for(let l=0;l<N;l++){
          let peak=-Infinity;
          for(let t=i;t<j;t++)peak=Math.max(peak,s[t][l]);
          peaks+=peak;
        }
        y.push(block(s,i,j,i,j,true),diag(1),diag(2),diag(4),block(s,i,j,0,i),block(s,i,j,j,N),
          max(s[i].subarray(0,i)),max(s[i].subarray(j)),peaks/N);
      }
      for(let k=0;k<2;k++){
        const z=h.slice(i,j).map(row=>row[k]);
        const dev=sum(seq(12,r=>{
          const v=z.map(t=>t[r]),u=mean(v);
          return Math.sqrt(mean(v.map(q=>(q-u)**2)));
        }));
        y.push(mean(z.map(max)),mean(z.map(t=>dot(t,t))),dev);
      }
      return y;
    }
    return {boundary,role,S};
  }
  function predict(tree,x){
    const v=tree.base.slice(),D=tree.data;
    let base=0,t=0;
    for(const n of tree.trees){
      let j=base;
      while(D[j]!==0){
        const tag=D[j];
        j+=x[tag&127]<=D[j+1]?2:2*(tag>>7);
      }
      v[t++%v.length]+=D[j+1]; base+=2*n;
    }
    if(v.length===1)return 1/(1+Math.exp(-v[0]));
    const peak=max(v),w=v.map(q=>Math.exp(q-peak)),total=sum(w);
    return w.map(q=>q/total);
  }
  function cuts(P,th){
    const keep=[];
    for(const k of seq(P.length,i=>i).sort((a,b)=>P[b]-P[a]||a-b)){
      if(P[k]<th)break;
      if(keep.every(j=>Math.abs(k+1-j)>1))keep.push(k+1);
    }
    return keep.sort((a,b)=>a-b);
  }
  function align(starts,S){
    const points=[0,...starts,S.length],pairs=[];
    for(let i=0;i<points.length-2;i++)for(let j=i+1;j<points.length-1;j++){
      const a=points[i],b=points[j],u=points[i+1]-a,v=points[j+1]-b,n=Math.min(u,v);
      if(n<4||n>16||Math.abs(u-v)===1)continue;
      let s=0;
      for(let k=0;k<n;k++)s+=S[a+k][b+k];
      if(s/n>=.68)pairs.push({a,b,u,v,n,s});
    }
    const taken=new Set(),out=starts.slice();
    for(const {a,b,u,v,n} of pairs.sort((x,y)=>y.s-x.s||x.a-y.a||x.b-y.b)){
      if(taken.has(a)||taken.has(b))continue;
      taken.add(a);taken.add(b);
      if(n<u)out.push(a+n);
      if(n<v)out.push(b+n);
    }
    return out.sort((a,b)=>a-b);
  }
  function detect(x,m){
    if(x.length<3)return {raw:x.length?[{a:0,b:x.length}]:[],parts:x.length?[{a:0,b:x.length}]:[],prob:[]};
    const z=features(x),prob=seq(x.length-1,i=>predict(m.boundary,z.boundary(i+1)));
    const est=cuts(prob,m.threshold),cache=new Map();
    function sections(list){
      const ends=[...list,x.length];
      return [0,...list].map((a,i)=>{
        const b=ends[i],key=a+'-'+b;
        if(!cache.has(key)){
          const probs=predict(m.role,z.role(a,b));
          const [k,l]=seq(probs.length,j=>j).sort((u,v)=>probs[v]-probs[u]);
          cache.set(key,{a,b,rol:m.role.labels[k],p:probs[k],segon:m.role.labels[l],q:probs[l]});
        }
        return cache.get(key);
      });
    }
    return {raw:sections(est),parts:sections(align(est,z.S)),prob};
  }
  const api={samples,packed,features,cuts,align,predict,detect};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.HARMONIA.detectorForma=api;
})(globalThis);
