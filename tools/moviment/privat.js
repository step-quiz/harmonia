'use strict';
// Never save output under the website root. No chart or owner labels are read.
const fs = require('node:fs');
const {endianness} = require('node:os');
const assert = require('node:assert/strict');
const {capture,digest} = require('./motor');
const {inspect} = require('./detecta');
const A = require('../../js/motor/analisi');
const G = require('../../js/motor/graus');
const {stability,fullTrial} = require('./finestres');
const rate = 22050;

function pcm(bytes) {
  assert(endianness()==='LE' && bytes.length%4===0 && bytes.length>=rate*4*A.DURADA_MIN &&
    bytes.length<=rate*4*A.DURADA_MAX,'Use 8–360 seconds of mono float32 LE at 22050 Hz');
  const buf = bytes.byteOffset%4 ? Buffer.from(bytes) : bytes;
  const x = new Float32Array(buf.buffer,buf.byteOffset,buf.byteLength/4);
  assert(x.every(Number.isFinite),'Non-finite samples');
  return x;
}
function queue(report) {
  return report.rows.filter(q=>q.review!==null).map(q=>({
    bar:q.bar,beats:[3,4],bounds:q.times,centre:G.nomCentre(q.key),
    control:G.nomGrau(q.a,q.key),alternative:G.nomGrau(q.review,q.key),status:'pending'
  }));
}
function audit(bytes) {
  const prepared = A.prepara(pcm(bytes),rate);
  const {X,result:r,exact} = capture(prepared), report = inspect(X,r);
  const timing=stability(prepared.croma,exact,X,r,report.rows);
  const alt=fullTrial(prepared);
  const sameGrid=alt.compas===r.compas && alt.fase===r.fase &&
    alt.temps.length===r.temps.length && alt.temps.every((x,i)=>x===r.temps[i]);
  timing.search={sameGrid,bpm:alt.bpm,phase:alt.fase,meter:alt.compas,
    keysChanged:sameGrid ? alt.centre.reduce((s,v,i)=>s+Number(v!==r.centre[i]),0) : null,
    changes:sameGrid ? alt.acord.flatMap((v,i)=>v===r.acord[i]?[]:[{i,chord:v}]) : null};
  return {format:'harmonia-movement/009',version:A.VERSIO,sha256:digest(bytes),
    rate,bpm:r.bpm,queue:queue(report),report,timing};
}
if (require.main===module) {
  const file=process.argv[2];
  assert(file && process.argv.length===3,'Use node tools/moviment/privat.js audio.f32');
  assert(fs.statSync(file).size<=rate*4*A.DURADA_MAX,'Over 360 seconds');
  console.log(JSON.stringify(audit(fs.readFileSync(file)),null,2));
}
module.exports = {audit,pcm,queue};
