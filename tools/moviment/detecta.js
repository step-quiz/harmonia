'use strict';
const {engine} = require('./motor');

function unique(values) {
  const max = Math.max(...values);
  return values.indexOf(max)===values.lastIndexOf(max) ? values.indexOf(max) : null;
}
function peak(X,t) {
  const row = X.slice(24*t+12,24*t+24);
  return Math.max(...row)>0 ? unique(row) : null;
}
function evidence(X,upper,t,a) {
  const bass = [t-1,t,t+1].map(i=>peak(X,i));
  const lag = bass[0]===a%12 && bass[1]===bass[0] && bass[2]!==null && bass[2]!==bass[1];
  const pair = Array.from({length:24},(_,k)=>upper[24*t+k]+upper[24*(t+1)+k]);
  const b = unique(pair);
  const delta = b===null ? null : [t-1,t,t+1].map(i=>upper[24*i+b]-upper[24*i+a]);
  const early = b!==null && b!==a && delta[0]<0 && delta[2]>0 && 2*delta[1]>delta[0]+delta[2];
  return {bass,lag,b,delta,early,aligned:lag && early && b%12===bass[2]};
}

// A 4/4 bar starts at s. t is its third beat. Array offsets are zero-based.
// Never apply one challenge to another bar. The owner may accept or reject a suggestion.
function inspect(X,r) {
  const E = engine(X,r), {base,upper} = E;
  const rows = [], n = base.acord.length;
  const meta = {meter:r.compas,phase:r.fase,weight:E.g,complete:0,rows};
  if (r.compas!==4) return meta;
  let bar = r.fase===1 ? 2 : 1;
  for (let s=(4-r.fase)%4;s+4<=n;s+=4,bar++) {
    meta.complete++;
    const t = s+2, a = base.acord[s], key = base.centre[s];
    if (base.acord[s+1]!==a || !base.centre.slice(s,s+5).every(k=>k===key)) continue;
    const pair = base.acord.slice(t,t+2);
    const held = pair.every(v=>v===a);
    const signal = evidence(X,upper,t,a), {lag,b,aligned} = signal;
    const row = {bar,t,times:r.temps.slice(t,t+3),key,a,pair,held,...signal,
      confidence:E.confidence[t],review:null,maskOnly:null,withBassCue:null};
    rows.push(row);
    // Competing timings for B are explanatory, never a substitute for decoding.
    const distinct = b!==null && b!==a;
    if (distinct) row.observed = E.margins(E.pooled,t,a,b);
    if (!held) continue;
    const L = E.mask(t);
    if (distinct) row.masked = E.margins(L,t,a,b);
    const z = E.decode(L);
    const keys = z.centre.reduce((k,v,i)=>k+Number(v!==base.centre[i]),0);
    const outside = z.acord.reduce((k,v,i)=>k+Number((i<t||i>t+1)&&v!==base.acord[i]),0);
    const alt = z.acord[t];
    row.challenge = {pair:z.acord.slice(t,t+2),keys,outside};
    if (keys || outside || alt===a || z.acord[t+1]!==alt) continue;
    row.maskOnly = alt;
    if (!lag || alt%12!==signal.bass[2]) continue;
    row.withBassCue = alt;
    if (aligned && alt===b) row.review = alt;
  }
  return meta;
}
module.exports = {unique,peak,evidence,inspect};
