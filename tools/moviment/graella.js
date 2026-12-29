'use strict';
// Post-hoc check on the existing fourteen automatic-grid regression fixtures.
const fs = require('node:fs');
const {compileFunction} = require('node:vm');
const assert = require('node:assert/strict');
const {digest,capture} = require('./motor');
const {fullTrial} = require('./finestres');
const {mesura,mitjana} = require('../mesura');
const A = require('../../js/motor/analisi');
const {canço} = require('../../tests/sintetitza');
function fixtures() {
  const read=(file,hash)=>{
    const text=fs.readFileSync(require.resolve(file),'utf8').replace(/\r\n/g,'\n');
    assert.equal(digest(text),hash,'Audit regression fixtures before replay');
    return text;
  };
  read('../../tests/sintetitza','3f2d2c5d181c2f64695a7927c568e1fb552e75421f010033f9245a3cbf4795cf');
  const src=read('../../tests/test-motor','c983602b1c2ced1969d772a38e70a9821338d83704849944d034123a66b1d509');
  const start=src.indexOf('const CASOS ='), end=src.indexOf('let mal = 0;');
  assert(start>=0 && end>start);
  const items=compileFunction(src.slice(start,end)+'\nreturn CASOS;',[])();
  assert.equal(items.length,14);
  return items;
}
function audit() {
  const rows=fixtures().map(([name,options,minA,minC])=>{
    const f=canço(options), p=A.prepara(f.mostres,f.freq);
    const ref=capture(p).result, alt=fullTrial(p);
    function summary(z) {
      const o=Math.log2(z.bpm/(options.bpm||100)), historical=A.puntua(z,f.real);
      const pass=historical.acords>=minA && historical.centre>=minC &&
        z.compas===(options.compas||4) && Math.abs(o-Math.round(o))<.04;
      return {pass,bpm:z.bpm,meter:z.compas,phase:z.fase,metrics:mesura(z,f.real).valors};
    }
    const sameGrid=ref.compas===alt.compas && ref.fase===alt.fase &&
      ref.temps.length===alt.temps.length && ref.temps.every((x,i)=>x===alt.temps[i]);
    return {name,sameGrid,control:summary(ref),fractional:summary(alt)};
  });
  const average=k=>({pass:rows.filter(q=>q[k].pass).length,
    triad:mitjana(rows.map(q=>q[k].metrics.triada)),degree:mitjana(rows.map(q=>q[k].metrics.graus))});
  return {format:'harmonia-movement-grid/009',cases:rows.length,sameGrid:rows.filter(q=>q.sameGrid).length,
    control:average('control'),fractional:average('fractional'),rows};
}
if(require.main===module) console.log(JSON.stringify(audit(),null,2));
module.exports = {audit};
