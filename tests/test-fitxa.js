'use strict';
// Exercise the production controller using a minimal DOM and synthetic chart.
// The CSS contract below checks the column definition, not browser text metrics.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const F=require('../js/forma/estat'),R=require('../js/forma/contrast');
const source=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
class Element{
  constructor(tag){
    this.tag=tag;this.className='';this.attrs={};this.label='';this.children=[];this.style={};
    this.classList={
      add:n=>{if(!this.has(n))this.className+=' '+n},
      remove:n=>{this.className=this.className.split(' ').filter(x=>x!==n).join(' ')}
    };
  }
  has(n){return this.className.split(' ').includes(n)}
  get textContent(){return this.label+this.children.map(c=>c.textContent).join('')}
  set textContent(s){this.label=String(s);this.children=[]}
  appendChild(c){this.children.push(c);return c}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(n,v){this.attrs[n]=String(v)}
  all(n){return this.children.flatMap(e=>[...(e.has(n)||e.tag===n?[e]:[]),...e.all(n)])}
  querySelector(q){return this.all(q.replace(/^\./,''))[0]}
  focus(){}
  remove(){}
  scrollIntoView(){}
}
const H={graus:require('../js/motor/graus'),estatForma:F,contrastForma:R,youtube:{rellotge:t=>String(t)}};
const ctx=vm.createContext({window:{HARMONIA:H},document:{createElement:t=>new Element(t),addEventListener(){},removeEventListener(){}}});
for(const f of ['js/graella.js','js/forma/vista.js'])vm.runInContext(source(f),ctx);
const css=source('js/forma/mapa.css');
const rules=Array.from(css.matchAll(/\.fm-grid\s*\{([^}]*grid-template-columns[^}]*)\}/g),m=>m[1]);
assert.equal(rules.length,1);assert.match(rules[0],/repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
for(const compas of [3,4]){
  const n=16*compas,b=8*compas,beat=compas-2;
  const p={compas,fase:0,temps:Array.from({length:n+1},(_,i)=>i/2),acord:Array(n).fill(2),centre:Array(n).fill(2),
    matis:Array(n).fill(''),baix:Array(n).fill(0),seguretat:Array(n).fill(.8)};
  p.acord.fill(9,b+beat,b+compas);
  const el=new Element('div'),so={el:new Element('div'),atura(){},tria(v){this.mix=v},tram(...args){this.call=args}};
  const C=H.graella.compassos(p),song={peça:p,forma:F.change(F.forma(p,null,C),0,'split',8).form};
  const calls=[],snapshot=structuredClone(p);
  const ui=H.vistaForma.open(el,song,{so,grid:{},hint:{},cursor(){},audio:true,save(){},edit(c,t){calls.push([c.num,t.b0,t.b1]);return {}}});
  const get=cls=>el.all(cls),click=text=>get('button').find(t=>t.textContent===text).onclick();
  const numbers=()=>get('fm-num').map(node=>parseInt(node.textContent));
  ui.refresh();assert.equal(get('fm-grid').length,1);assert.equal(get('fm-cell').length,8);
  assert.deepEqual(numbers(),[1,2,3,4,5,6,7,8]);
  assert.equal(get('fm-pair').length,1);assert.equal(get('fm-side').length,2);
  get('fm-side')[1].onclick();assert.equal(so.mix,'canço');
  assert.deepEqual(so.call,[p.temps[b+beat],p.temps[b+compas],false]);
  assert.deepEqual(numbers(),[9,10,11,12,13,14,15,16]);
  assert.equal(get('fm-token')[1].attrs['aria-pressed'],'true');
  ui.posa(p.temps[b+beat]);assert(get('fm-cell')[0].has('fm-playing'));ui.posa(null);
  get('fm-side')[0].onclick();assert.deepEqual(so.call,[p.temps[beat],p.temps[compas],false]);
  click('Confirma la variant');assert.equal(song.forma.variants.length,1);
  assert(get('fm-token')[1].textContent.includes('′'));
  click('Desfés');assert(!song.forma.variants?.length);
  click('Corregeix el 9');assert.deepEqual(calls,[[9,b+beat,b+compas]]);
  assert.deepEqual(p,snapshot);ui.close();
}
console.log('Fitxa · 4 columnes, 8 compassos, A/B, cursor, selecció de temps i revisió independent');
