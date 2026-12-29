// Shared editor view. All audio and chord edits address the original chart.
(function(H){
  'use strict';
  const F=H.estatForma,R=H.contrastForma;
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
    let rows,reviewed,markers,showVisit,pairNodes,lastResult,lastChart,raw,editorHost,sheets;
    let playing=null,lastBeat=-1,closed=false;
    const number=i=>C[i].num;
    const range=(a,b)=>a+1===b?String(number(a)):number(a)+'–'+number(b-1);
    const limits=s=>range(s.a,s.b);
    const pattern=(s,i)=>'Patró '+(s.k+1)+markers[i];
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
      showVisit[m.ordre[x.i].k](x.i);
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
         !window.confirm('Vols recuperar la proposta automàtica? Es reiniciaran els noms, els límits i les variants que has revisat. Podràs desfer aquest canvi.'))return;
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
      player.atura();
      if(at!==i){
        press(chips[at],false);sheets[m.ordre[at].k].classList.remove('fm-selected');
        at=i;
        press(chips[at],true);sheets[m.ordre[at].k].classList.add('fm-selected');
        editorHost.replaceChildren(editor(m.ordre[at]));
      }
      showVisit[m.ordre[at].k](at);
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
    function cell(i,badge){
      const c=C[i],key=String(c.num),b=button('',()=>hear(c,c),'fm-cell');
      b.setAttribute('aria-label','Escolta el compàs '+key+' · '+description(c)+(badge==='≠'?', diferència pendent':badge?', variant confirmada':''));
      b.appendChild(element('span','fm-num',key+(badge?'  '+badge:'  ▷')));
      const notes=div('fm-notes'),pieces=H.graella.trossos(p,c);
      for(const t of pieces){
        const j=t.b0,a=t.a,k=p.centre[j],next=H.graella.seguent(p,j),bass=p.baix[j],nuance=p.matis[j];
        const grade=H.graus.ambMatis(H.graus.nomGrau(a,k,next),nuance,0);
        const name=H.graus.nomAcord(a,k,nuance,bass);
        const tone=element('span','fm-chord g'+H.graus.numero(a,k,next));
        tone.style.flex=(t.b1-j)+' 1 0%';
        if(pieces.length>1){
          const l=j-c.b0+1,r=t.b1-c.b0;
          tone.append(element('span','fm-onset',l===r?String(l):l+'–'+r));
        }
        if(grade.length>3||name.length>6)notes.classList.add('fm-long');
        tone.append(element('b','',grade+(H.graella.dubtos(p,t)?'?':'')),element('small','',name));
        notes.appendChild(tone);
      }
      if(pieces.length>2||pieces.some(t=>t.b1-t.b0===1))notes.classList.add('fm-dense');
      if(pieces.length>1)notes.classList.add('fm-split');
      b.appendChild(notes);
      if(p.centre[c.b0]!==p.centre[0]||p.centre[c.b1-1]!==p.centre[c.b0])
        b.appendChild(element('small','fm-key',Array.from(new Set(p.centre.slice(c.b0,c.b1))).map(H.graus.nomCentre).join(' → ')));
      return b;
    }
    function description(c){
      return H.graella.trossos(p,c).map(t=>{
        const i=t.b0;
        return H.graus.nomAcord(t.a,p.centre[i],p.matis[i],p.baix[i])+(H.graella.dubtos(p,t)?', dubtós':'');
      }).join(' · ');
    }
    function prepare(){
      m=F.map(p,C,form);labels=F.labels(m.ordre);targets=F.targets(m);
      rows=R.spans(p,C,m);form=R.prune(form,rows);song.forma=form;
      reviewed=new Set(form.variants||[]);
      markers=m.ordre.map((s,i)=>!rows[i].length?'':rows[i].every(q=>reviewed.has(q.key))?'′':' · ≠');
    }
    function acoustic(q){
      const r=song.resultat;
      if(!r || !r.acord || !p.seguretat || ![q.x,q.y].some(j=>p.acord[j]!==r.acord[j] && p.seguretat[j]===1))return null;
      if(lastResult!==r || lastChart!==p || !raw){
        raw=R.evidence(p,r);lastResult=r;lastChart=p;
      }
      return R.suggestion(p,r,raw,q);
    }
    function degree(j){
      const a=p.acord[j],k=p.centre[j];
      return H.graus.ambMatis(H.graus.nomGrau(a,k),p.matis[j],p.baix[j]);
    }
    function differences(i){
      const s=m.ordre[i],delta=div('fm-delta'),first=m.patrons[s.k].a;
      const origin=m.ordre.findIndex(t=>t.a===first);
      const n=rows[i].filter(q=>!reviewed.has(q.key)).length;
      const head=div('fm-between');
      head.append(element('strong','',n?'Diferències per revisar':'Variants confirmades'),
        element('small','',s.same+' de '+s.n+' temps amb la mateixa tríada'));
      delta.append(head,help(op.audio?'Compara els mateixos temps de la gravació. Els botons A i B activen «Només la cançó».':
        'Compara els acords sintetitzats. La gravació original no està disponible.'));
      for(const q of rows[i]){
        const ok=reviewed.has(q.key),pair=element('section','fm-pair'),title=div('fm-between');
        const beats=q.n===1?'Temps '+(q.beat+1):'Temps '+(q.beat+1)+'–'+(q.beat+q.n);
        const what=ok?'Variant confirmada':q.fields.join(' · ');
        title.append(element('strong','',beats),element('small','',what));
        const listen=div('fm-compare'),edit=element('details','fm-review'),actions=div('fm-row');
        const hint=ok?null:acoustic(q);
        const summary=element('summary','',ok?'Reobre o corregeix':'Revisa els acords');
        edit.append(summary);
        if(hint){
          const from=hint.source===q.x?q.left:q.right,to=from===q.left?q.right:q.left;
          const note=help('Has triat '+degree(hint.source)+' al compàs '+number(from)+'. Comprova d’oïda si també encaixa al '+number(to)+'.');
          note.classList.add('fm-suggestion');
          pair.classList.add('fm-guided');
          edit.append(note,button('▶ Escolta '+degree(hint.source),()=>{
            player.atura();H.so.toca(hint.a,'',0);
          },'fm-mini'));
        }
        for(const [letter,j,b] of [['A',q.x,q.left],['B',q.y,q.right]]){
          const num=number(b),desc=degree(j);
          const btn=button('',()=>{
            choose(j===q.x?origin:i);
            if(op.audio)player.tria('canço');
            player.tram(p.temps[j],p.temps[j+q.n],loop);
          },'fm-side');
          btn.append(element('span','','▶ '+letter+' · c. '+num),element('b','',desc));
          btn.setAttribute('aria-label','Escolta '+letter+', compàs '+num+', '+beats.toLowerCase()+', '+desc);
          listen.append(btn);
          const fix=button('Corregeix el '+num,()=>{
            const right=j===q.y;
            at=right?i:origin;
            view(false);
            const modal=op.edit(C[b],{b0:j,b1:j+q.n,a:hint?.a});
            if(modal)modal.enTancar=()=>{
              if(closed||!form)return;
              view(true);
              jump(pairNodes.get(q.key)||body.querySelector('.fm-selected'));
            };
          });
          fix.setAttribute('aria-label','Corregeix el compàs '+num+', '+beats.toLowerCase());
          actions.append(fix);
        }
        const mark=button(ok?'Deixa pendent':'Confirma la variant',()=>{
          history.push({form,at});if(history.length>60)history.shift();
          form=R.toggle(form,q);player.atura();render();
          save(ok?'La diferència queda pendent.':'Variant confirmada. Es conserven els dos acords.');
          jump(pairNodes.get(q.key));
        },'enllac');
        actions.append(mark);
        edit.append(actions);
        if(hint)edit.open=true;
        pair.tabIndex=-1;
        pair.append(title,listen,edit);pairNodes.set(q.key,pair);delta.append(pair);
      }
      return delta;
    }
    function card(patternData,k){
      const index=m.ordre.flatMap((s,i)=>s.k===k?[i]:[]);
      const sheet=element('article','fm-sheet'),head=div('fm-between'),plays=div('fm-row fm-visits');
      const n=patternData.b-patternData.a,grid=div('fm-grid'),buttons=new Map();
      head.append(element('h3','','Patró '+(k+1)),element('small','',n+(n===1?' compàs':' compassos')+' · '+index.length+(index.length===1?' passada':' passades')));
      sheet.tabIndex=-1;sheet.append(head);
      if(m.ordre[at].k===k)sheet.classList.add('fm-selected');
      let shown=-1;
      const badges=new Map();
      for(const i of index)for(const q of rows[i]){
        for(const j of [q.left,q.right]){
          if(badges.get(j)!=='≠')badges.set(j,reviewed.has(q.key)?'′':'≠');
        }
      }
      function show(i){
        if(i===shown)return;
        shown=i;
        for(const [t,b] of buttons)press(b,t===i);
        const s=m.ordre[i];grid.replaceChildren();
        grid.setAttribute('aria-label','Compassos '+limits(s));
        // A single continuous four-column grid. Never fold repetitions within a phrase.
        for(let j=0;j<n;j++){
          const b=s.a+j,el=cell(b,badges.get(b));
          cells[patternData.a+j]=el;
          grid.append(el);
        }
      }
      showVisit[k]=show;
      for(const i of index){
        const s=m.ordre[i];
        const b=button('▶ '+labels[i]+' · '+limits(s)+markers[i],()=>{
          choose(i);hear(C[s.a],C[s.b-1]);
        },'fm-mini');
        b.setAttribute('aria-label','Mostra i escolta els compassos '+limits(s));
        buttons.set(i,b);plays.append(b);
      }
      show(index.includes(at)?at:index[0]);
      sheet.append(plays,grid);
      for(const i of index)if(rows[i].length)sheet.append(differences(i));
      if(m.patrons.length>1){
        const back=button('↑ Torna a les parts',()=>jump(chips[at]),'enllac fm-return');
        sheet.append(back);
      }
      return sheet;
    }
    function render(){
      clear();body.replaceChildren();cells=[];chips=[];
      showVisit=[];pairNodes=new Map();prepare();
      const top=div('fm-between'),order=div('fm-order');
      top.append(element('h2','','Ordre de les parts'),element('small','',C.length+(C.length===1?' compàs sencer':' compassos sencers')));
      body.append(top);
      if(song.retallat)body.append(help('El mapa només cobreix el començament del fitxer que has analitzat.'));
      if(!form.model)body.append(help(C.length<3?'El fragment és curt. Pots posar nom a la part.':'No hi ha una predicció disponible. Pots dividir el mapa a «Ajusta les parts».'));
      for(const [i,s] of m.ordre.entries()){
        const b=button('',()=>choose(i),'fm-token');
        b.setAttribute('aria-label',caption(s)+' · '+pattern(s,i)+' · compassos '+limits(s)+(s.nom?' · revisat':' · pendent'));
        press(b,i===at);
        b.append(element('strong','',labels[i]),element('span','',pattern(s,i)),element('small','',limits(s)));
        chips.push(b);order.appendChild(b);
      }
      editorHost=div('fm-editor');editorHost.appendChild(editor(m.ordre[at]));
      body.append(order,help('Tria una part per revisar-la. ? indica un nom pendent, ≠ una diferència per revisar i ′ una variant confirmada.'),editorHost);
      const sub=div('fm-between');
      sub.append(element('h2','','Acords per patró'));
      body.append(sub,help(m.cost+(m.cost===1?' casella':' caselles')+' per a '+C.length+(C.length===1?' compàs. ':' compassos. ')+'Tria una passada per veure-la i escoltar-la. Toca un compàs per sentir-lo. '+(op.audio?'Tria la mescla al reproductor.':'Aquesta còpia només permet sentir els acords sintetitzats.')));
      sheets=m.patrons.map(card);sheets.forEach(sheet=>body.appendChild(sheet));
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
      if(active)render();else if(form.variants?.length)prepare();
    }
    function hidden(){if(document.hidden&&active&&loop)player.atura()}
    document.addEventListener('visibilitychange',hidden);
    if(!H.analisi&&op.ready)op.ready.then(()=>{
      if(!closed&&active&&form&&H.analisi&&!raw&&song.revisio?.tocada)render();
    });
    if(!H.modelForma&&H.formaCarregada)H.formaCarregada.then(()=>{
      if(closed||!H.modelForma||!form||form.model||form.editada)return;
      refresh();if(form?.model)op.save();
    });
    return {refresh,posa(t){if(active)cursor(t);else op.cursor(t)},grid(){if(active)view(false)},
      close(){closed=true;clear();clock.remove();document.removeEventListener('visibilitychange',hidden)}};
  }
  H.vistaForma={open};
})(window.HARMONIA);
