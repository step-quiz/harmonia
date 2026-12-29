// Shared editor view. All audio and chord edits address the original chart.
(function(H){
  'use strict';
  const F=H.estatForma;
  function element(tag,cls,text){
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!==undefined)e.textContent=text;
    return e;
  }
  const div=cls=>element('div',cls);
  const help=text=>element('p','ajuda',text);
  function button(text,action,cls){
    const b=element('button',cls,text);b.type='button';b.onclick=action;return b;
  }
  function select(title,items,value,change){
    const s=element('select');
    s.setAttribute('aria-label',title);
    items.forEach(([key,name])=>{
      const o=element('option','',name);o.value=String(key);s.appendChild(o);
    });
    s.value=String(value);
    if(change)s.onchange=()=>change(s.value);
    return s;
  }
  const press=(b,active)=>b.setAttribute('aria-pressed',String(active));
  const when=s=>H.youtube.rellotge(s);
  function open(el,song,op){
    const player=op.so,clock=element('span','fm-beat');
    clock.hidden=true;player.el.appendChild(clock);
    const tabs=div('fm-tabs'),body=div('fm-body'),history=[];
    const mapTab=button('Mapa de parts',()=>view(true)),gridTab=button('Tots els compassos',()=>view(false));
    const status=element('p','fm-status');status.setAttribute('role','status');
    tabs.append(mapTab,gridTab);el.append(tabs,body,status);
    let p,all,C,form,m,labels,targets,chips,cells,active,at=0,editOpen=false,loop=false;
    let playing=null,lastBeat=-1,closed=false;
    const number=i=>C[i].num;
    const range=(a,b)=>a+1===b?String(number(a)):number(a)+'–'+number(b-1);
    const limits=s=>range(s.a,s.b);
    const pattern=s=>'Patró '+(s.k+1)+(s.canvis.length?'′':'');
    const caption=s=>F.names[F.title(s)]||'Pendent';
    function clear(){
      if(playing){
        playing.cell?.classList.remove('fm-playing');
        playing.chip?.classList.remove('fm-live');
      }
      clock.hidden=true;playing=null;lastBeat=-1;
    }
    function cursor(t){
      if(!active||t===null||t<p.temps[0]||t>=p.temps.at(-1)){clear();return}
      let l=0,h=p.acord.length;
      while(l+1<h){const mid=(l+h)>>1;if(p.temps[mid]<=t)l=mid;else h=mid}
      if(l===lastBeat)return;
      clear();lastBeat=l;
      const b=all.find(c=>c.b0<=l&&l<c.b1);
      if(!b)return;
      const i=C.indexOf(b),beat=1+(p.fase+l)%p.compas;
      clock.textContent=(b.num?'Compàs '+b.num:'Anacrusi')+' · Temps '+beat+' de '+p.compas;
      clock.hidden=false;
      if(i<0)return;
      const x=targets[i];
      playing={cell:cells[x.cell],chip:chips[x.i]};
      playing.cell?.classList.add('fm-playing');playing.chip?.classList.add('fm-live');
    }
    function view(v){
      if(!form)return;
      player.atura();clear();
      active=v;body.hidden=!v;op.grid.hidden=v;op.hint.hidden=v;status.hidden=!v;
      press(mapTab,v);press(gridTab,!v);
      if(active)render();
    }
    function hear(left,right){
      player.tram(p.temps[left.b0],p.temps[right.b1],loop);
    }
    function clip(a,b,label,cls){
      const o=button('▶ '+label,()=>hear(C[a],C[b-1]),cls);
      o.setAttribute('aria-label','Escolta '+(a+1===b?'el compàs ':'els compassos ')+range(a,b));
      return o;
    }
    function save(message){
      song.forma=form;op.save();
      status.textContent=message;
    }
    function apply(action,value){
      if(action==='reset'&&form.editada&&
         !window.confirm('Vols recuperar la proposta automàtica? Se substituiran els noms i els límits que has editat. Podràs desfer aquest canvi.'))return;
      const next=F.change(form,at,action,value);
      history.push({form,at});if(history.length>60)history.shift();
      form=next.form;at=next.idx;
      player.atura();render();save('Canvi fet. Pots desfer-lo.');
      if(action==='label')body.querySelector('.fm-name select').focus({preventScroll:true});
    }
    function undo(){
      if(!history.length)return;
      ({form,at}=history.pop());player.atura();render();save('Canvi desfet.');
    }
    function choose(i){
      if(at!==i){at=i;player.atura();render();chips[i].focus({preventScroll:true})}
      status.textContent='';
    }
    function editBar(c){
      view(false);op.edit(c);
    }
    function bounds(s){
      const box=element('details','fm-edit');
      box.open=editOpen;box.ontoggle=()=>{if(box.isConnected)editOpen=box.open};
      box.appendChild(element('summary','','Ajusta les parts'));
      const right=m.ordre[at+1];
      if(s.b-s.a>1||right)box.appendChild(help('Si canvies un límit, revisa els noms de les parts afectades. Els acords es conserven.'));
      function choices(a,b,prefix){
        return Array.from({length:b-a},(_,j)=>[a+j,prefix+number(a+j)]);
      }
      if(s.b-s.a>1){
        const row=div('fm-row'),cut=select('Comença una part abans del compàs',choices(s.a+1,s.b,'Abans del '),s.a+1);
        row.append(cut,button('Divideix',()=>apply('split',+cut.value)));box.append(row);
      }
      if(right){
        const row=div('fm-row'),edge=select('Últim compàs de la part',choices(s.a,right.b-1,'Acaba al '),s.b-1);
        const move=button('Mou el límit',()=>apply('move',+edge.value+1));
        move.disabled=true;edge.onchange=()=>{move.disabled=+edge.value===s.b-1};
        row.append(edge,move);box.append(row);
      }
      const actions=div('fm-row');
      if(right)actions.appendChild(button('Uneix amb la següent',()=>apply('join')));
      actions.appendChild(button(s.separat?'Permet agrupar':'Fitxa pròpia',()=>apply('single')));
      box.append(actions);
      if(form.model){
        const row=div('fm-row');
        row.append(button('Recupera els talls inicials',()=>apply('reset','inicial'),'enllac'),
          button('Ajusta per repeticions',()=>apply('reset','repeticions'),'enllac'));
        box.append(row);
      }
      return box;
    }
    function jump(e){
      if(!e)return;
      e.scrollIntoView({block:'start'});e.focus({preventScroll:true});
    }
    function editor(s){
      const panel=div('fm-panel'),head=div('fm-between'),row=div('fm-row fm-name');
      const name=element('div');
      name.append(element('strong','',caption(s)+(s.nom||!F.title(s)?'':'?')),
        element('small','','c. '+limits(s)+' · '+when(p.temps[C[s.a].b0])+' – '+when(p.temps[C[s.b-1].b1])));
      head.append(name,clip(s.a,s.b,'Escolta la part','gros'));
      const sel=select('Funció d’aquesta part',[['','Pendent de revisió'],...Object.entries(F.names).map(([k,v])=>[k,k+' · '+v])],s.nom||'',v=>apply('label',v));
      row.append(sel);
      if(!s.nom && F.title(s))row.append(button('Confirma '+F.title(s),()=>apply('label',F.title(s))));
      const back=button('Desfés',undo,'enllac');back.disabled=!history.length;
      row.append(back);panel.append(head,row);
      if(s.rol){
        const guess=F.names[s.rol].toLowerCase();
        panel.append(help('Proposta del detector · '+guess+(s.segon&&s.segon!=='X'?' o '+F.names[s.segon].toLowerCase():'')+'.'));
      }
      const tools=div('fm-between'),check=element('label','commuta'),toggle=element('input');
      toggle.type='checkbox';toggle.checked=loop;
      toggle.onchange=()=>{loop=toggle.checked;player.atura()};
      check.append(toggle,element('span','','En bucle'));
      tools.append(button('Ves a la fitxa ↓',()=>jump(body.querySelector('.fm-selected')),'enllac'),check);
      panel.append(tools);
      const edit=div('fm-row'),bar=select('Compàs que vols corregir',
        Array.from({length:s.b-s.a},(_,i)=>[s.a+i,'Compàs '+number(s.a+i)]),s.a);
      edit.append(bar,button('Corregeix l’acord',()=>editBar(C[+bar.value])));
      const listen=div('fm-row fm-beats');
      listen.appendChild(button('▶ Tot el compàs',()=>{const c=C[+bar.value];hear(c,c)}));
      const d=p.compas===4?2:1;
      for(let j=0;j<p.compas;j+=d){
        const beat=button('▶ '+(d===2?(j+1)+'–'+(j+2):String(j+1)),()=>{
          const a=C[+bar.value].b0+j; player.tram(p.temps[a],p.temps[a+d],loop);
        });
        beat.setAttribute('aria-label',d===2?'Escolta els temps '+(j+1)+' i '+(j+2):'Escolta el temps '+(j+1));
        listen.appendChild(beat);
      }
      panel.append(edit,listen,bounds(s));
      return panel;
    }
    function cell(i){
      const c=C[i],key=String(c.num),b=button('',()=>hear(c,c),'fm-cell');
      b.setAttribute('aria-label','Escolta el compàs '+key+' · '+description(c));
      b.appendChild(element('span','fm-num',key+'  ▷'));
      const notes=div('fm-notes'),pieces=H.graella.trossos(p,c);
      for(const t of pieces){
        const j=t.b0,a=t.a,k=p.centre[j],next=H.graella.seguent(p,j),bass=p.baix[j],nuance=p.matis[j];
        const grade=H.graus.ambMatis(H.graus.nomGrau(a,k,next),nuance,0);
        const name=H.graus.nomAcord(a,k,nuance,bass);
        const tone=element('span','fm-chord g'+H.graus.numero(a,k,next));
        tone.style.flex=(t.b1-j)+' 1 0%';
        tone.append(element('b','',grade+(H.graella.dubtos(p,t)?'?':'')),element('small','',name));
        notes.appendChild(tone);
      }
      if(pieces.length>2)notes.classList.add('fm-dense');
      b.appendChild(notes);
      if(p.centre[c.b0]!==p.centre[0]||p.centre[c.b1-1]!==p.centre[c.b0])
        b.appendChild(element('small','fm-key',Array.from(new Set(p.centre.slice(c.b0,c.b1))).map(H.graus.nomCentre).join(' → ')));
      cells[i]=b;return b;
    }
    function description(c){
      return H.graella.trossos(p,c).map(t=>{
        const i=t.b0;
        return H.graus.nomAcord(t.a,p.centre[i],p.matis[i],p.baix[i])+(H.graella.dubtos(p,t)?', dubtós':'');
      }).join(' · ');
    }
    function card(patternData,k){
      const index=m.ordre.flatMap((s,i)=>s.k===k?[i]:[]);
      const sheet=element('article','fm-sheet'),head=div('fm-between'),plays=div('fm-row');
      const n=patternData.b-patternData.a;
      head.append(element('h3','','Patró '+(k+1)),element('small','',n+(n===1?' compàs':' compassos')+' · '+index.length+(index.length===1?' passada':' passades')));
      sheet.tabIndex=-1;sheet.append(head);
      if(m.ordre[at].k===k)sheet.classList.add('fm-selected');
      for(const i of index){
        const s=m.ordre[i];
        const b=clip(s.a,s.b,labels[i]+' · '+limits(s)+(s.canvis.length?' ′':''),'fm-mini');
        plays.append(b);
      }
      sheet.append(plays);
      for(const part of patternData.parts){
        const a=patternData.a+part.pos,d=part.bars.length,grid=div('fm-grid');
        for(let j=0;j<d;j++)grid.appendChild(cell(a+j));
        sheet.appendChild(grid);
        if(part.voltes>1){
          const times=div('fm-row fm-repeats');
          times.appendChild(element('strong','','×'+part.voltes));
          if(part.voltes<6){
            for(let j=0;j<part.voltes;j++){
              const i=a+d*j;times.appendChild(clip(i,i+d,range(i,i+d),'fm-mini'));
            }
          }else{
            const turns=select('Tria una volta',Array.from({length:part.voltes},(_,i)=>[a+d*i,'Volta '+(i+1)+' · '+range(a+d*i,a+d*(i+1))]),a);
            times.append(turns,button('▶ Volta',()=>hear(C[+turns.value],C[+turns.value+d-1])));
          }
          sheet.appendChild(times);
        }
      }
      for(const i of index){
        const s=m.ordre[i];
        if(!s.canvis.length)continue;
        const delta=div('fm-delta');
        delta.append(element('strong','','Variant · compassos '+limits(s)),help('Coincideixen '+s.same+' de '+s.n+' temps en la tríada. Compara els canvis amb la primera passada.'));
        for(const x of s.canvis){
          const a=patternData.a+x.pos,b=s.a+x.pos,pair=div('fm-pair');
          const origin=clip(a,a,number(a)+' · '+description(C[a]),'fm-origin');
          pair.append(origin,element('span','','→'),cell(b));delta.appendChild(pair);
        }
        sheet.appendChild(delta);
      }
      if(m.patrons.length>1){
        const back=button('↑ Torna a les parts',()=>jump(chips[at]),'enllac fm-return');
        sheet.append(back);
      }
      return sheet;
    }
    function render(){
      clear();body.replaceChildren();cells=[];chips=[];
      m=F.map(p,C,form);labels=F.labels(m.ordre);targets=F.targets(m);
      const top=div('fm-between'),order=div('fm-order');
      top.append(element('h2','','Ordre de les parts'),element('small','',C.length+(C.length===1?' compàs sencer':' compassos sencers')));
      body.append(top);
      if(song.retallat)body.append(help('El mapa només cobreix el començament del fitxer que has analitzat.'));
      if(!form.model)body.append(help(C.length<3?'El fragment és curt. Pots posar nom a la part.':'No hi ha una predicció disponible. Pots dividir el mapa a «Ajusta les parts».'));
      for(const [i,s] of m.ordre.entries()){
        const b=button('',()=>choose(i),'fm-token');
        b.setAttribute('aria-label',caption(s)+' · '+pattern(s)+' · compassos '+limits(s)+(s.nom?' · revisat':' · pendent'));
        press(b,i===at);
        b.append(element('strong','',labels[i]),element('span','',pattern(s)),element('small','',limits(s)));
        chips.push(b);order.appendChild(b);
      }
      body.append(order,help('Tria una part per revisar-la. El signe ? indica un nom pendent. El signe ′ marca una variant dels acords.'),editor(m.ordre[at]));
      const sub=div('fm-between');
      sub.append(element('h2','','Acords per patró'));
      body.append(sub,help(m.cost+(m.cost===1?' casella':' caselles')+' per a '+C.length+(C.length===1?' compàs. ':' compassos. ')+'Toca una casella per sentir-la. '+(op.audio?'Tria la mescla al reproductor.':'Aquesta còpia només permet sentir els acords sintetitzats.')));
      m.patrons.forEach((v,k)=>body.appendChild(card(v,k)));
      const edges=all.filter(b=>b.b1-b.b0!==p.compas);
      if(edges.length){
        const row=div('fm-row fm-edges');
        row.appendChild(element('strong','','Compassos parcials'));
        for(const c of edges)row.append(button('▶ '+(c.num?'Compàs '+c.num:'Anacrusi'),()=>hear(c,c),'fm-mini'));
        body.append(row);
      }
    }
    function refresh(){
      p=song.peça;all=H.graella.compassos(p);C=all.filter(c=>c.b1-c.b0===p.compas);
      const old=song.forma;
      form=F.forma(p,song.resultat,C,old,H.modelForma);
      if(!form){
        active=false;el.hidden=true;op.grid.hidden=op.hint.hidden=false;delete song.forma;
        history.length=0;clear();return;
      }
      if(!old||old.graella!==form.graella){
        history.length=0;
        at=Math.max(0,form.ordre.findIndex(s=>s.b-s.a>=4));
        status.textContent=old?'He recalculat les parts amb els nous compassos.':'';
      }
      song.forma=form;el.hidden=false;at=Math.min(at,form.ordre.length-1);
      if(active===undefined)active=C.length>=3;
      op.grid.hidden=op.hint.hidden=active;body.hidden=status.hidden=!active;
      press(mapTab,active);press(gridTab,!active);
      if(active)render();
    }
    function hidden(){if(document.hidden&&active&&loop)player.atura()}
    document.addEventListener('visibilitychange',hidden);
    if(!H.modelForma&&H.formaCarregada)H.formaCarregada.then(()=>{
      if(closed||!H.modelForma||!form||form.model||form.editada)return;
      refresh();if(form?.model)op.save();
    });
    return {refresh,posa(t){if(active)cursor(t);else op.cursor(t)},grid(){if(active)view(false)},
      close(){closed=true;clear();clock.remove();document.removeEventListener('visibilitychange',hidden)}};
  }
  H.vistaForma={open};
})(window.HARMONIA);
