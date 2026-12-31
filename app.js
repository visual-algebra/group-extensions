(()=>{
  'use strict';
  const {math:m,plain,ink}=Draw;
  const $=id=>document.getElementById(id);
  const shapes={
    home:'M3 10 12 2l9 8v11h-6v-8H9v8H3z',next:'M4 12h16m-6-6 6 6-6 6',
    help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4 2.82c-1 .5-1 1-1 2M12 17h.01',
    reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',play:'M6 3v18l14-9z',pause:'M7 4v16M17 4v16',
    expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
    down:'m6 9 6 6 6-6',x:'M6 6l12 12M18 6 6 18',swap:'M3 8h18l-5-5M21 16H3l5 5',
    undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',forward:'M5 5v14L16 12ZM19 5v14',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    link:'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
    more:'M2 6h6m4 0h10M2 18h10m4 0h6M8 3h4v6H8zM12 15h4v6h-4z',
    plus:'M5 12h14M12 5v14',minus:'M5 12h14',groups:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12'
  };
  const icon=(key,n=17)=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="'+(key==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="'+shapes[key]+'"/></svg>';
  const btn=(action,body,cls='',attr='')=>'<button data-do="'+action+'" class="'+cls+'" '+attr+'>'+body+'</button>';
  const tool=(action,glyph,label,disabled=false)=>btn(action,icon(glyph),'icon-only','title="'+label+'" aria-label="'+label+'"'+(disabled?' disabled':''));
  const toggle=(key,label,value)=>btn(key,'<span class="track"></span>'+label,'toggle','role="switch" aria-checked="'+value+'"');
  const switcher=(options,value)=>'<div class="switch">'+Object.entries(options).map(([key,label])=>btn(key,label,'','aria-pressed="'+(value===key)+'"')).join('')+'</div>';
  const plural=(n,s)=>n+' '+s+(n===1?'':'s');
  const topics={build:'Overview',composition:'Composition',chief:'Chief',abelian:'Abelian',central:'Central',ladders:'Chutes & ladders',compare:'Compare series'};
  const modes={composition:['composition'],chief:['chiefUp','chief'],abelian:['abelian','derived'],central:['up','upper','down','lower'],ladders:['ladders'],compare:['compare'],build:['build']};
  const labels={composition:'Composition series',chiefUp:'Chief series',chief:'Chief series',abelian:'Abelian series',derived:'Derived series',down:'Central descents',up:'Central ascents',upper:'Ascending central series',lower:'Descending central series'};
  const affineProduct='C_2^3 ⋊ C_7';
  const starters={composition:'D6',chief:'SL23',abelian:'S4',central:'Q16',ladders:'SA8',compare:'C8dotC4',build:'SL23'};
  const tracks=['upper','lower','derived'];
  const up=k=>['upper','up','chiefUp'].includes(k);
  const topic=k=>Object.keys(modes).find(t=>modes[t].includes(k));
  const term=(k,i)=>k==='derived'?(i<4?m('G'+'′'.repeat(i)):m('G')+'<sup>('+i+')</sup>'):m(k==='upper'?'Z_'+i:'L_'+i);
  const examples=[
    ['D6','composition','Composition series','Descend through maximal normal subgroups to find simple factors.'],
    ['SL23','chiefUp','Chief series','Climb the subgroup lattice by choosing a minimal normal subgroup, then repeat in the quotient.'],
    ['S4','abelian','Abelian extensions','Follow the derived series to see how abelian kernels build a solvable group.'],
    ['Q16','up','Central extensions','Build a nilpotent group using either its ascending or its descending central series.'],
    ['V4rtC4','ladders','Chutes & ladders diagram','This diagram shows <b>maximal central ascents</b> and <b>maximal central descents</b> from any normal subgroup. Both central series arise as special cases.'],
    ['C8dotC4','compare','Compare series','Trace the derived and both central series on the same lattice.']
  ];
  let side='right',sort='family',M,S,timer=null,pinned=null,notice='',hover=null,activeRow=-1;
  try{side=localStorage.getItem('group-extensions.side')==='left'?'left':'right'}catch{}
  const prefs={diagram:false,subClasses:false,highlights:true,currentOnly:false,types:true,index:true,order:true,normals:false,fade:true,graph:false,seq:true,quotients:true,captions:true,cosets:false,symbols:false};
  const defaultDiagram=model=>model.A.diagramOnly||model.subs.length>=35&&
    3*model.subs.filter(h=>h.rep===h.id).length<=2*model.subs.length;
  const nodeId=H=>prefs.diagram?H.rep:H.id;
  const name=H=>M.D.name(H,M.settings);
  const named=H=>H===M.G||H===M.one?m(H.type):m(name(H))+' ≅ '+m(H.type);
  const types=chain=>chain.map(H=>m(H.type)).join(' <span class="relation">⊵</span> ');
  const factors=chain=>chain.slice(1).map((H,i)=>M.type(chain[i],H));
  const asTop=(path,kind)=>up(kind)?path.slice().reverse():path;
  const pathLabel=p=>p.map(H=>H.id).join('.');
  const byId=id=>Object.hasOwn(M.A.byId,id)?M.A.byId[id]:null;
  const modeStart=kind=>up(kind)?M.one:M.G;
  function href(key,kind,extra={}){
    const q=new URLSearchParams(extra);
    if(side==='left')q.set('rtl','1');
    return '#'+key+'/'+kind+(q.size?'?'+q:'');
  }
  function serial(){
    const q={};
    if(S.menu)q.menu=1;
    if(S.guided)q.guided=1;
    if(S.path.length>1)q.path=pathLabel(S.path);
    if(S.topic==='build'){
      q.from=S.from;
      if(S.custom)q.series=pathLabel(S.custom);
    }
    if(S.topic==='build'||S.topic==='compare')q.n=S.n;
    if(S.topic==='compare')q.show=S.show.join('.');
    if(S.focus)q.focus=S.focus.id;
    if(S.layout)q.layout=S.layout;
    if(S.zoom!==1)q.zoom=S.zoom;
    if(S.topic==='ladders'||S.topic==='central')q.arrows=S.arrows;
    if(pinned&&pinned.topic===S.topic)q.kept=pathLabel(pinned.path);
    for(const [k,v] of Object.entries(prefs))q[k]=+v;
    q.rtl=+(side==='left');
    return href(M.A.key,S.kind,q);
  }
  function save(){history.replaceState(null,'',serial())}
  function stop(){clearInterval(timer);timer=null}
  function start(key,kind,q=new URLSearchParams()){
    stop();hover=null;notice='';activeRow=-1;
    const rtl=q.get('rtl');
    if(rtl!==null)side=rtl==='1'?'left':'right';
    if(!M||M.A.key!==key||M.A.side!==side){
      if(M?.A.key!==key)pinned=null;
      M=Series.model(key,side);
    }
    if(!S||S.group!==key)prefs.diagram=defaultDiagram(M);
    const t=topic(kind);
    const from=[...tracks,'chief'].includes(q.get('from'))?q.get('from'):'derived';
    let custom=null;
    if(t==='build'&&q.has('series')){
      const chain=q.get('series').split('.').map(byId);
      const rule=from==='chief'?'chief':from==='derived'?'abelian':'down';
      if(chain[0]===M.G&&chain.at(-1)===M.one&&chain.slice(1).every((K,i)=>K?.normal&&M.moves(rule,chain[i]).includes(K)))custom=chain;
    }
    if(t==='build'&&from==='chief'&&!custom)custom=exampleSeries('chief');
    const limit=t==='build'?(custom||M.chains[from]).length-1:Math.max(...tracks.map(k=>M.chains[k].length-1));
    const layouts=Series.groupGeometry.latticeLayouts(key);
    S={group:key,kind,topic:t,custom,menu:t==='build'&&(q.has('menu')||(!q.has('from')&&!q.has('series')&&!q.has('n'))),guided:q.has('guided'),path:[modeStart(kind)],redo:[],from,limit,zoom:Math.max(1,Math.min(12,Number(q.get('zoom'))||1)),
      layout:layouts.includes(q.get('layout'))?q.get('layout'):layouts[0],
      n:q.has('n')?Math.max(0,Math.min(limit,parseInt(q.get('n'))||0)):limit,
      show:tracks.filter(k=>!q.has('show')||q.get('show').split('.').includes(k)),
      focus:byId(q.get('focus')),arrows:['upper','lower','both','none'].includes(q.get('arrows'))?q.get('arrows'):t==='central'?'none':'both'};
    if(!S.show.length)S.show=[...tracks];
    if(t==='ladders'&&!S.focus?.normal)S.focus=null;
    for(const k of Object.keys(prefs))if(q.has(k))prefs[k]=q.get(k)==='1';
    if(M.A.diagramOnly)prefs.diagram=true;
    if(isGame())for(const id of (q.get('path')||'').split('.').slice(1)){
      const next=byId(id);
      if(!seriesMoves(kind,S.path.at(-1)).includes(next))break;
      S.path.push(next);
    }
    if(q.has('kept')&&['composition','chief'].includes(t)){
      const kept=q.get('kept').split('.').map(byId);
      if(kept[0]===M.G&&kept.at(-1)===M.one&&kept.slice(1).every((h,i)=>M.moves(t,kept[i]).includes(h))){
        pinned={path:kept,factors:factors(kept),topic:t};
      }
    }
    document.title=plain(M.G.type)+' · '+(labels[kind]||topics[t])+' · Visual Algebra';
    $('landing').hidden=true;$('landing').replaceChildren();$('explorer').hidden=false;
    header();render();
    const selected=$('topics').querySelector('[aria-pressed=true]');
    if(selected)$('topics').scrollLeft=selected.offsetLeft-$('topics').offsetLeft-15;
  }
  function route(){
    const saved=history.state?.chooser;
    if(saved){
      ({collection,nonabelianOnly,withCayley,groupFilter,browseView,visualSort,graphSort,nameSort,sort}=saved);
      Object.assign(filters,saved.filters);
    }
    routePage();
    if(saved){
      history.replaceState(null,'',location.href);
      if(saved.modal)action('groups');
      const host=saved.modal?$('dialog'):$('directory');
      host.querySelector('[data-group="'+saved.key+'"]')?.focus({preventScroll:true});
      if(saved.modal)host.scrollTop=saved.y;
      else window.scrollTo(0,saved.y);
    }
  }
  function routePage(){
    const [path,params]=location.hash.slice(1).split('?'),[key,kind]=path.split('/');
    $('dialog').close();document.body.classList.remove('expanded');
    if(!Series.catalog.has(key)){home();return}
    start(key,topic(kind)?kind:'composition',new URLSearchParams(params));
    window.scrollTo(0,0);
  }
  function navigate(key,kind,extra={}){
    const url=href(key,kind,extra);
    if(location.hash===url)route();else location.hash=url;
  }
  const relatedLink=(slug,label,route='')=>'<a href="https://visual-algebra.github.io/'+slug+'/'+route+'" target="_blank" rel="noopener noreferrer" aria-label="'+label+' (opens in a new window)">'+label+' <span aria-hidden="true">↗</span></a>';
  const explorerLink=relatedLink('small-groups','Small Group Explorer');
  function relatedApps(){
    const key=S&&!M.A.additional?M.A.key:null;
    const groupLinks=[],homes=[];
    function add(slug,label,route){
      if(key&&route)groupLinks.push(relatedLink(slug,label,'#'+route));
      else homes.push(relatedLink(slug,label));
    }
    add('small-groups','Small Group Explorer',key+(side==='left'?'/rtl':''));
    add('example-actions','Group Action Explorer',key&&(!M.solvable||M.chains.derived.length>2)&&key+'/subgroups'+(side==='left'?'/left':''));
    add('split-exact','Split Exact Sequences',key&&M.normals.length>2&&'extensions/'+key);
    const label=groupLinks.length?'This group in…':'Related apps';
    const heading=groupLinks.length?'<strong>Explore '+m(M.G.type)+' in</strong>':'';
    return '<details id="related"><summary>'+label+icon('down',15)+'</summary><div>'+heading+groupLinks.join('')+
      (homes.length&&S?'<strong>App home pages</strong>':'')+homes.join('')+'</div></details>';
  }
  function header(){
    $('group-head').hidden=!S;
    $('group-head').innerHTML=S?groupHeading():'';
    $('topics').hidden=!S;
    $('topics').innerHTML=S?Object.entries(topics).map(([k,text])=>btn('tab-'+k,text,'','aria-pressed="'+(S.topic===k)+'"')).join(''):'';
    $('tools').innerHTML='<a class="back-home" href="#home">'+icon('home')+'Home</a>'+
      btn('groups',icon('groups')+'Groups','outline')+
      btn('side',(side==='right'?'Left-to-right':'Right-to-left')+icon('down',15),'outline','aria-haspopup="dialog" title="How to read products"')+
      btn('help',icon('help')+'How to use','quiet')+
      relatedApps();
  }
  const simplicity=new Map();
  function isSimple(e){
    // A finite solvable simple group is cyclic of prime order.
    if(e.solvable)return e.subgroupCount===2;
    if(!simplicity.has(e.key))simplicity.set(e.key,Series.model(e.key,side).normals.length===2);
    return simplicity.get(e.key);
  }
  const groupFilters={
    all:['All groups',()=>true],
    simple:['Simple',isSimple],
    solvable:['Solvable groups',e=>e.solvable],
    nonsolvable:['Non-solvable groups',e=>!e.solvable],
    nilpotent:['Nilpotent groups',e=>e.nilpotent],
    nonnilpotent:['Non-nilpotent groups',e=>!e.nilpotent]
  };
  const collections={everything:'All groups',original:'Small Group Explorer',additional:'Additional groups'};
  let collection='everything',showGapIds=false;
  try{showGapIds=localStorage.getItem('group-extensions.gap-ids')==='1'}catch{}
  // Always disambiguate repeated product names and dot extensions.
  const nameCounts=new Map();
  for(const {type} of Series.entries)nameCounts.set(type,(nameCounts.get(type)||0)+1);
  const catalogNumber=(e,thumbnail=false)=>e.gap&&(thumbnail||showGapIds||nameCounts.get(e.type)>1||e.type.includes('.'))
    ?'['+e.size+', '+e.gap+']':'';

  let nonabelianOnly=false,withCayley=false,groupFilter='all',browseView='names',visualSort='rich',graphSort='order',nameSort='family';
  const filters={derivedLength:'',nilpotencyClass:''};
  function metricSelect(field,label){
    const values=[...new Set(Series.entries.map(e=>e[field]).filter(Number.isInteger))].sort((a,b)=>a-b);
    return '<select aria-label="'+label+'" data-metric="'+field+'"><option value="">'+label+' · Any</option>'+
      values.map(n=>'<option value="'+n+'"'+(filters[field]===String(n)?' selected':'')+'>'+label+' = '+n+'</option>').join('')+'</select>';
  }
  // Draw only the visible previews. Join node centers because full-size covers
  // end at the boundaries of text labels, which are absent at this scale.
  const previewObserver=new IntersectionObserver(changes=>{
    for(const {target,isIntersecting} of changes){
      if(!isIntersecting||!target.isConnected)continue;
      previewObserver.unobserve(target);
      const key=target.closest('a').dataset.group,model=Series.model(key,side);
      if(target.dataset.preview==='cayley'){
        const graph=Draw.cayley(model,null,false);
        graph.setAttribute('aria-hidden','true');
        graph.removeAttribute('role');
        graph.querySelectorAll('text,.halo').forEach(node=>node.remove());
        // Keep arrow direction legible on long chords. Opposite actions
        // can give the same undirected star, as in SD_32 and SA_32.
        const {width,height}=graph.viewBox.baseVal;
        const unit=Math.max(width/180,height/139);
        for(const tip of graph.querySelectorAll('.link path[transform]')){
          const scale=Array.from(tip.transform.baseVal).find(t=>t.type===SVGTransform.SVG_TRANSFORM_SCALE);
          const line=tip.previousElementSibling;
          if(!scale||!line?.getTotalLength)continue;
          const length=Math.min(6*unit,line.getTotalLength()*.5);
          if(length>scale.matrix.a)scale.setScale(length,length);
        }
        target.prepend(graph);
        continue;
      }
      const diagram=target.dataset.preview==='diagrams';
      const source=document.createElement('template');
      source.innerHTML=model.D.lattice({...model.settings,diagram,index:false,order:false,types:true,subClasses:false});
      const svg=source.content.querySelector('svg'),points=new Map();
      for(const node of svg.querySelectorAll('[data-sub]')){
        const {e:x,f:y}=node.transform.baseVal.getItem(0).matrix;
        points.set(node.dataset.sub,{x,y});
      }
      const {width,height}=svg.viewBox.baseVal,unit=Math.max(width/210,height/140);
      const r=unit*(points.size>100?1.6:points.size>40?2.6:points.size>20?3.5:4.6);
      let lines='',dots='';
      for(const edge of svg.querySelectorAll('.cover')){
        const a=points.get(edge.dataset.bottom),b=points.get(edge.dataset.top);
        lines+='M'+a.x+' '+a.y+'L'+b.x+' '+b.y;
      }
      for(const [id,{x,y}] of points){
        const h=model.A.byId[id];
        dots+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(h.normal?'#168473':'white')+'" stroke="#23575a" stroke-width="'+Math.min(r*.4,unit*1.3)+'"/>';
      }
      target.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 '+width+' '+height+'" aria-hidden="true"><path d="'+lines+'" fill="none" stroke="#80979e" stroke-width="'+unit*(points.size>80?.65:1.35)+'"/>'+dots+'</svg>');
    }
  },{rootMargin:'200px'});
  function refreshDirectories(){
    document.querySelectorAll('.directory-head').forEach(head=>fillList(head.parentNode));
  }
  function directory(){
    const options=Object.entries(groupFilters).map(([key,[label]])=>
      '<option value="'+key+'"'+(key===groupFilter?' selected':'')+'>'+(key==='all'?'Any property':label)+'</option>').join('');
    return '<div class="directory-head"><h2>Explore a group</h2>'+
      switcher({names:'Names',lattices:'Lattices',diagrams:'Diagrams',cayley:'Cayley graphs'},browseView)+switcher({family:'By family',order:'By order',rich:'Most subgroups',classes:'Most classes'},sort)+
      '<div class="collection-row"><b>Collection</b>'+switcher(collections,collection)+'<span class="open-explorer">Open '+explorerLink+'</span></div>'+
      '<div class="browse-filters"><select class="group-filter" aria-label="Filter groups by property">'+options+'</select>'+
      metricSelect('derivedLength','Derived length')+metricSelect('nilpotencyClass','Nilpotency class')+
      toggle('nonabelian-only','Nonabelian only',nonabelianOnly)+
      toggle('with-cayley','With Cayley graphs',withCayley)+toggle('gap-ids','Show all GAP IDs',showGapIds)+
      btn('clear-filters','Clear filters','text-button')+'<small role="status"></small></div><div class="browse-key"></div></div><div class="group-list"></div>';
  }
  function fillList(host){
    const head=host.querySelector('.directory-head'),list=host.querySelector('.group-list'),visual=browseView!=='names',graphs=browseView==='cayley';
    head.querySelector('.group-filter').value=groupFilter;
    head.querySelectorAll('[data-metric]').forEach(el=>el.value=filters[el.dataset.metric]);
    head.querySelectorAll('.switch button').forEach(b=>b.setAttribute('aria-pressed',[sort,browseView,collection].includes(b.dataset.do)));
    head.querySelector('[data-do=nonabelian-only]').setAttribute('aria-checked',String(nonabelianOnly));
    head.querySelector('[data-do=with-cayley]').hidden=graphs;
    head.querySelector('[data-do=with-cayley]').setAttribute('aria-checked',String(withCayley));
    head.querySelector('[data-do=gap-ids]').hidden=visual;
    head.querySelector('[data-do=gap-ids]').setAttribute('aria-checked',String(showGapIds));
    head.querySelector('[data-do=clear-filters]').hidden=collection==='everything'&&!nonabelianOnly&&!withCayley&&groupFilter==='all'&&!Object.values(filters).some(Boolean);
    const filtered=Series.entries.filter(e=>(!(withCayley||graphs)||hasGraph(e))&&(!nonabelianOnly||!e.solvable||e.derivedLength>1)&&groupFilters[groupFilter][1](e)&&Object.entries(filters).every(([k,v])=>!v||e[k]===Number(v)));
    const inCollection=(e,k)=>k==='everything'||!!e.additional===(k==='additional');
    const available=filtered.filter(e=>browseView!=='lattices'||!e.diagramOnly);
    for(const [k,label] of Object.entries(collections)){
      head.querySelector('[data-do='+k+']').textContent=label+' ('+available.filter(e=>inCollection(e,k)).length+')';
    }
    const matches=available.filter(e=>inCollection(e,collection));
    const omitted=filtered.filter(e=>e.diagramOnly&&inCollection(e,collection)).length;
    const note=head.querySelector('.browse-key');
    note.innerHTML=(visual||showGapIds?'<span>GAP ID [order, group number]</span>':'')+(visual&&!graphs?'<span><b>●</b> Normal subgroup</span>':'')+(matches.some(e=>e.additional)?'<span class="additional-key">Not in Small Group Explorer</span>':'')+
      (!omitted?'':browseView==='lattices'?btn('see-diagrams','See '+plural(omitted,'group')+' without full lattices →','text-button'):'<span><b>◇</b> No full lattice · one node per conjugacy class</span>');
    head.querySelector('[role=status]').textContent=plural(matches.length,'group');
    const metric={rich:'subgroupCount',classes:'classCount'}[sort];
    const number=n=>n.toLocaleString('en-US');
    const ranks=new Map();
    if(sort==='order')matches.sort((a,b)=>a.size-b.size||a.gap-b.gap);
    if(metric){
      matches.sort((a,b)=>b[metric]-a[metric]);
      let rank=1;
      matches.forEach((e,i)=>{
        if(i&&matches[i-1][metric]!==e[metric])rank=i+1;
        ranks.set(e.key,rank);
      });
      const first=Series.entries.reduce((a,b)=>b[metric]>a[metric]?b:a);
      if(browseView==='diagrams'&&matches[0]?.[metric]!==first[metric]){
        note.insertAdjacentHTML('beforeend','<span>Filters exclude '+m(first.type)+' ('+number(first[metric])+(sort==='rich'?' subgroups':' classes')+').</span>');
      }
    }
    const preview=e=>'<span class="browse-preview" data-preview="'+browseView+'"><small>'+
      number(e.subgroupCount)+(e.subgroupCount===1?' subgroup':' subgroups')+' · '+
      number(e.classCount)+(e.classCount===1?' class':' classes')+'</small></span>';
    const families=new Set(['Cyclic','Abelian','Alternating and symmetric groups','Dihedral groups','Dicyclic groups','Affine and Frobenius groups','Linear and projective groups','Heisenberg groups','Other named groups','Other direct products','Other semidirect products']);
    for(const e of matches)families.add(e.family);
    const keys=metric?[sort==='rich'?'Most subgroups':'Most conjugacy classes of subgroups']:
      sort==='family'?[...families]:[...new Set(matches.map(e=>e.size))];
    const link=e=>{
      const id=catalogNumber(e,visual);
      return '<a '+(e.additional?'class="additional-group" ':'')+'data-group="'+e.key+'"'+(M?.A.key===e.key&&S?' aria-current="true"':'')+' href="'+href(e.key,'build',visual&&!graphs?{diagram:+(browseView==='diagrams')}:{})+'" title="'+(e.title||plain(e.type))+(id?' '+id:' · Order '+e.size)+(e.additional?' · Not in Small Group Explorer':'')+(e.diagramOnly?' · No full lattice':'')+'">'+
      (visual&&metric?'<span class="browse-rank">#'+ranks.get(e.key)+'</span>':'')+
      (visual?preview(e):'')+
      m(e.key==='D3'?'D_3 ≅ S_3':e.key==='2I'?'2I ≅ SL_2(ℤ_5)':e.type)+(id?'<small title="GAP SmallGroups ID">'+id+'</small>':'')+
      (metric&&!visual?'<small>'+number(e[metric])+'</small>':!id&&(visual||sort!=='order'&&e.family!=='Cyclic')?'<small>'+(visual?'Order ':'')+number(e.size)+'</small>':'')+
      (e.diagramOnly?'<span class="catalog-mark" aria-hidden="true">◇</span>':'')+
      (e.additional?'<span class="collection-description">Not in Small Group Explorer'+(e.diagramOnly?', no full lattice':'')+'</span>':'')+'</a>';
    };
    list.querySelectorAll('[data-preview]').forEach(el=>previewObserver.unobserve(el));
    list.classList.toggle('visual-groups',visual);
    list.innerHTML=keys.map(k=>{
      const entries=metric?matches:matches.filter(e=>(sort==='family'?e.family:e.size)===k);
      return entries.length?'<div><small>'+(sort==='order'?'Order '+k:({Cyclic:'Cyclic groups',Abelian:'Other abelian groups'})[k]||k)+'</small>'+entries.map(link).join('')+'</div>':'';
    }).join('')||'<p>No groups match these filters. Try another combination or clear the filters.</p>';
    list.querySelectorAll('[data-preview]').forEach(el=>previewObserver.observe(el));
  }
  function miniature(key,kind){
    const model=M?.A.key===key&&S?M:Series.model(key,side);
    const path=[model.G],arrows=[];
    const chain=kind==='composition'||kind==='chief';
    if(chain)while(path.at(-1)!==model.one)path.push(model.moves(kind,path.at(-1))[0]);
    // When neither central series reaches its goal, show both stable ends.
    const bothCentral=kind==='central'&&!model.nilpotent;
    const runs={abelian:['derived'],central:bothCentral?['upper','lower']:['upper'],compare:tracks};
    for(const k of runs[kind]||[]){
      const terms=model.chains[k];
      terms.forEach((H,i)=>{
        if(i)arrows.push({kind:k,from:terms[i-1],to:H});
        else if(terms.length===1)arrows.push({kind:k,from:H,to:H});
      });
    }
    if(kind==='ladders')for(const H of model.normals)for(const k of ['upper','lower'])arrows.push({kind:k,from:H,to:model[k](H)});
    // Extension thumbnails show only covers. A series step can skip several levels.
    const intervals=kind==='abelian'||kind==='central';
    const steps=chain?Draw.rows(model,path,false):intervals?arrows.map(({from,to,kind},i)=>({
      i,lo:kind==='upper'?from:to,hi:kind==='upper'?to:from,
      color:'var(--move-edge)'
    })):[];
    const svg=Draw.lattice(model,{path,arrows:intervals?[]:arrows,steps,settings:{index:false,order:false,diagram:defaultDiagram(model),subClasses:false}});
    svg.setAttribute('aria-hidden','true');
    svg.querySelectorAll('text,title,rect,.class-ring').forEach(g=>g.remove());
    const box=svg.viewBox.baseVal,r=Math.min(box.width,box.height)/31;
    const nodeRadius=r*.7,termRadius=nodeRadius*(chain||intervals?1.48:1.26);
    const fill=kind==='ladders'?'#858d96':'var(--move-edge)';
    const terms=new Set(arrows.flatMap(a=>[a.from.id,a.to.id]));
    const descending=bothCentral&&new Set(model.chains.lower.map(H=>H.id));
    for(const node of svg.querySelectorAll('.subnode')){
      if(descending&&descending.has(node.dataset.sub))node.classList.add('lower-term');
      const active=chain?node.classList.contains('on-chain'):terms.has(node.dataset.sub);
      const inside=node.classList.contains('interval-node');
      node.classList.add(active?'series-term':inside?'intermediate':'outside');
      node.removeAttribute('tabindex');
      node.removeAttribute('data-sub');
      node.innerHTML='<circle r="'+(active?termRadius:nodeRadius)+'" fill="'+(active?fill:'white')+'" stroke="'+(active?'white':inside?(chain?'#455e70':'#909fa9'):'#c2cdd3')+'" stroke-width="'+nodeRadius*(active?.27:inside?.46:.34)+'"/>';
    }
    // Test the actual subgroups, even when the diagram collapses conjugacy classes.
    for(const edge of svg.querySelectorAll('.cover.traversed')){
      const {lo,hi}=steps[edge.dataset.interval];
      if(descending&&descending.has(hi.id))edge.classList.add('lower-term');
      if(!lo.over.includes(hi.id))edge.classList.replace('traversed','factor-cover');
    }
    svg.style.setProperty('--heavy',r*(kind==='ladders'?.68:.49));
    return '<span class="thumb">'+svg.outerHTML+'</span>';
  }
  // The right halves of the two map previews illustrate the same moves as the lattice.
  function mapSketch(model,ladders,level,size){
    const red=ink.lower,blue=ink.upper;
    const label=(x,y,s,c='#19353c')=>'<text class="math" text-anchor="middle" font-size="'+size+'" x="'+x+'" y="'+y+'" fill="'+c+'">'+Draw.svgMath(s)+'</text>';
    const line=(x,y,u,v)=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="#9aaeb6" fill="none"/>';
    function jump(x,y,end,c,bend=0){
      const mid=(y+end)/2,angle=Math.atan2(end-mid,-bend);
      const side=d=>[x-6*Math.cos(angle+d),end-6*Math.sin(angle+d)];
      return '<path d="M'+[x,y]+' Q'+[x+bend,mid]+' '+[x,end]+' M'+side(-.5)+' L'+[x,end]+' '+side(.5)+'" fill="none" stroke="'+c+'" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    if(ladders){
      return '<g transform="translate(-47 29)"><ellipse cx="389" cy="92" rx="37" ry="56" fill="#dceaff"/><ellipse cx="389" cy="119" rx="25" ry="37" fill="#ffd3cf"/>'+
        line(389,21,389,38)+line(389,56,389,88)+line(389,109,389,138)+line(389,158,389,184)+
        label(389,16,'G')+label(389,52,'Z',blue)+label(389,103,'N')+label(389,152,'L',red)+label(389,198,'1')+
        jump(377,97,48,blue,-57)+jump(401,99,148,red,57)+'</g>'+
        label(458,105,'Z/N = Z(G/N)',blue)+label(458,158,'L = [G,N]',red);
    }
    // Align the three paths with the orders in the actual lattice.
    const {upper,lower,derived}=model.chains,n=lower.length-1;
    const z=308,l=370,g=503;
    const caption=(x,y,word,c)=>'<text class="ladder-caption" x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle">max’l central<tspan x="'+x+'" dy="1.2em">'+word+'</tspan></text>';
    let art=caption(z-48,level(model.G)+35,'ascents',blue)+caption(l+44,level(model.G)+49,'descents',red);
    for(let i=1;i<n;i++)art+=line(z+13,level(upper[n-i]),l-13,level(lower[i]));
    for(const [list,x,c,ref] of [[upper,z,blue,i=>'Z_'+i],[lower,l,red,i=>'L_'+i],[derived,g,ink.derived,i=>'G'+'′'.repeat(i)]]){
      list.forEach((H,i)=>{
        const dy=list===upper?-11:11;
        if(i)art+=jump(x,level(list[i-1])+dy,level(H)-dy,c);
        art+=label(x,level(H)+4,ref(i),c);
      });
    }
    return art+label((z+l)/2,level(model.G)+4,'= G =')+label((z+l)/2,level(model.one)+4,'= 1 =');
  }
  // Spread a crowded row of unmarked cyclic subgroups into the empty margin.
  // Keep each cover attached to its own label. Highlighted series stay fixed.
  function spreadPreviewRow(lat,nodes,scale,spacing,inset=0){
    const x=node=>node.transform.baseVal.getItem(0).matrix.e;
    nodes.sort((a,b)=>x(a)-x(b));
    const right=x(nodes.at(-1))-inset/scale,offsets=new Map();
    nodes.forEach((node,i)=>{
      const dx=right-(nodes.length-1-i)*spacing/scale-x(node);
      offsets.set(node.dataset.sub,dx);
      node.transform.baseVal.getItem(0).matrix.e+=dx;
    });
    for(const edge of lat.querySelectorAll('.cover')){
      edge.x1.baseVal.value+=offsets.get(edge.dataset.bottom)||0;
      edge.x2.baseVal.value+=offsets.get(edge.dataset.top)||0;
    }
  }
  function chapterPreview(key,kind){
    const model=Series.model(key,side),G=model.G;
    const arrows=[],path=[G],central=kind==='up',compare=kind==='compare',ladders=kind==='ladders';
    if(ladders){
      for(const H of model.normals)for(const k of ['upper','lower'])arrows.push({kind:k,from:H,to:model[k](H)});
    }else if(compare){
      for(const k of tracks)model.chains[k].slice(1).forEach((to,i)=>arrows.push({kind:k,from:model.chains[k][i],to}));
    }else if(!central){
      const move={chiefUp:'chief',abelian:'derived'}[kind]||kind;
      while(path.at(-1)!==model.one)path.push(model.moves(move,path.at(-1))[0]);
    }
    const lat=Draw.lattice(model,{mode:kind,path,arrows,arrowPadding:compare?1.12:ladders?1.15:1,steps:Draw.rows(model,path,false),map:ladders||compare,settings:{index:false,order:false,diagram:false,types:true,subClasses:false}});
    const frame=document.createElementNS(lat.namespaceURI,'svg');
    const nodes=[...lat.querySelectorAll('[data-sub]')];
    const pos=node=>node.transform.baseVal.getItem(0).matrix;
    if(central){
      // Use the full height of the space between the two sequences.
      for(const n of nodes)pos(n).f*=1.17;
      for(const edge of lat.querySelectorAll('.cover')){
        edge.y1.baseVal.value*=1.17;
        edge.y2.baseVal.value*=1.17;
      }
    }
    const X=nodes.map(n=>pos(n).e),Y=nodes.map(n=>pos(n).f);
    const fs=+lat.querySelector('[data-sub] text').getAttribute('font-size');
    const abelian=kind==='abelian';
    const width=central?198:compare?238:ladders?301:abelian?247:243,height=ladders?260:compare?222:202;
    // Remove axis margins. Allow extra room above and below for self-loops.
    const px=fs*(arrows.length?1.65:1.2),py=fs*(ladders?3.3:compare?1.65:abelian?1.5:1);
    lat.setAttribute('viewBox',[Math.min(...X)-px,Math.min(...Y)-py,Math.max(...X)-Math.min(...X)+2*px,Math.max(...Y)-Math.min(...Y)+2*py].join(' '));
    const {y,width:w,height:h}=lat.viewBox.baseVal;
    const scale=Math.min(width/w,height/h);
    const top=(height-h*scale)/2;
    // Keep highlighted paths distinct from the fine gray covers at card scale.
    for(const edge of lat.querySelectorAll('.cover.traversed'))edge.style.strokeWidth=1.55/scale;
    for(const arrow of lat.querySelectorAll('.steps g'))arrow.style.strokeWidth=1.45/scale;
    const size=compare||central?14:abelian?11.3:ladders?15:0;
    if(compare)spreadPreviewRow(lat,nodes.filter(n=>model.A.byId[n.dataset.sub].type==='C_8'&&pos(n).e<pos(lat.querySelector('[data-sub=G]')).e),scale,25,7);
    function sizeLabels(size){
      for(const node of nodes){
        const text=node.querySelector('text');
        text.setAttribute('font-size',size/scale);
        text.setAttribute('y',size*.28/scale);
        text.removeAttribute('transform');
        if(compare||ladders)text.innerHTML=text.innerHTML.replace(/ × /g,'×');
        text.style.paintOrder='stroke';
        text.style.stroke='white';
        text.style.strokeWidth=2/scale;
      }
    }
    if(size)sizeLabels(size);
    function place(svg,x,width){
      svg.setAttribute('x',x);svg.setAttribute('width',width);svg.setAttribute('height',height);
      svg.classList.remove('figure');frame.append(svg);
    }
    place(lat,central?170:0,width);
    const node=H=>lat.querySelector('[data-sub="'+H.id+'"]');
    const level=H=>top+(pos(node(H)).f-y)*scale;
    function sequences(chain,symbols,x,width,color){
      const rows=Draw.sequence(model,chain,false,symbols);
      for(const r of rows){
        if(color)r.color=color;
        if(symbols&&!r.terminal)r.terms[2]=model.type(r.hi,r.lo);
      }
      const levels=rows.map(r=>level(r.hi));
      const eq=Draw.equations(rows,false,-1,{width,height,y:levels,gap:central?21:30,compactLabels:central});
      if(!size)sizeLabels(+eq.querySelector('text.math').getAttribute('font-size')*height/eq.viewBox.baseVal.height);
      place(eq,x,width);
    }
    if(central){
      const {lower,upper}=model.chains;
      sequences(lower,'lower',7,225,ink.lower);
      sequences(asTop(upper,'upper'),'upper',318,212,ink.upper);
      for(const k of ['upper','lower']){
        const H=model.chains[k][1];
        node(H).querySelector('text').style.fill=ink[k];
      }
    }else if(abelian)sequences(path,'derived',231,299);
    else if(!arrows.length)sequences(path,false,187,343);
    else frame.insertAdjacentHTML('beforeend',mapSketch(model,ladders,level,ladders?15:size));
    frame.setAttribute('viewBox',compare?'0 -19 530 260':'0 0 530 '+height);
    frame.setAttribute('aria-hidden','true');
    frame.querySelectorAll('[tabindex]').forEach(g=>g.removeAttribute('tabindex'));
    return '<span class="chapter-preview">'+frame.outerHTML+'</span>';
  }
  // Each entry pairs a real catalog key with a question for this particular series.
  const collectionsBySeries={
    composition:[
      ['Where normality changes',[
        ['Q8rtC9','Try two of the 12 paths. Which term first fails to be normal in the whole group?'],
        ['Q8','Why do all three paths stay normal in the quaternion group itself?'],
        ['D6','Find two different first steps. Can you change the order of the factors?'],
        ['D4','Go through the rotations, then try a Klein four-group.'],
        ['AGL18','Refine the translation subgroup of order eight into three steps.'],
        ['V4rtC9','Can you reach a cyclic subgroup of order six?']
      ]],
      ['Different paths, same factors',[
        ['D15','Descend through the rotations. Which prime comes next?'],
        ['D3xC3','Start at order nine, then try the dihedral subgroup of order six.'],
        ['D3xD3','Find a path through the product of the two rotation groups.'],
        ['C3rtD4','Can you descend through a dicyclic group?'],
        ['Heis3','There are 16 paths. How many go through the center?'],
        ['Q8xC2','Try reaching the same order-four subgroup from two different parents.']
      ]],
      ['Longer chains and more choices',[
        ['SD8','Compare first steps through a dihedral and a quaternion subgroup.'],
        ['DQ8','Find a path through the quaternion group.'],
        ['W4','Start with the abelian base of the wreath product.'],
        ['Eplus','How can 909 different chains all have the same five factors?'],
        ['Q8rtC27','Which descents can have index three?'],
        ['Q8rtC81','Try a descent through a cyclic subgroup of order 36.']
      ]],
      ['Nonabelian simple factors',[
        ['A5','Why does every proper nontrivial subgroup get skipped?'],
        ['A5xC2','Find both orders of the two simple factors.'],
        ['2I','Compare with the direct product above. Can the factors still switch places?'],
        ['SL27','Identify the simple quotient by the center.'],
        ['A6','Compare the many subgroups with the single composition step.'],
        ['PSL2_173','Over a million subgroups. How long is a composition series?']
      ]]
    ],
    chiefUp:[
      ['Factors that cannot be refined normally',[
        ['A4','Why are the three subgroups of order two unavailable?'],
        ['S4','Find the minimal normal subgroup, then identify the quotient of order six.'],
        ['V4rtC9','Start at order three or four. Where does the Klein four-group appear?'],
        ['Q8rtC9','Which two composition steps merge into one chief step?'],
        ['GL23','Which subgroup gives a Klein four quotient when you divide by the center?'],
        ['2O','Compare the chief factors with those of the general linear group above.']
      ]],
      ['Choosing a minimal normal subgroup',[
        ['A4xC2','Start with the center, then try the Klein four-group first.'],
        ['A4xC3','How many paths start at the trivial subgroup and climb first to a subgroup of order four?'],
        ['A4xC4','Can an ascent of index four come between two ascents of index two?'],
        ['A4xC5','At which steps can the quotient of successive subgroups have order five?'],
        ['A4xC7','Can you save the ascent of index seven for last?'],
        ['A4xC2xC2','Find the three different first steps of order two.']
      ]],
      ['Interleaving factors in a product',[
        ['S4xC2','Can you take two consecutive steps of index two?'],
        ['S4xC3','Of the two steps of index three, which one adds the central subgroup of order three?'],
        ['SL23xC2','Which central subgroup leaves the binary tetrahedral group as quotient?'],
        ['SL23xC3','Find a path through the entire center of order six.'],
        ['A4xD3','Can you climb first to a subgroup of order three, then to one of order twelve?'],
        ['A4xC2xC3','Try two of the 20 paths and compare the successive indices.']
      ]],
      ['Longer series and a contrast',[
        ['V4rtC27','How early can the quotient of successive terms be a Klein four-group?'],
        ['V4rtC81','Find all four positions for the ascent of index four.'],
        ['Q8rtC27','Which step of index two must precede the Klein four quotient?'],
        ['Q8rtC81','There are ten paths. What must all ten have in common?'],
        ['AGL23','Seven composition factors become five. Find both factors that split.'],
        ['PSL2_8','A contrast. Why is the whole group the first minimal normal subgroup?']
      ]]
    ],
    abelian:[
      ['Finding the largest abelian quotient',[
        ['D3','Build the triangle group from the quotient of order two.'],
        ['D6','Compare the quotient by the rotations with the abelianization.'],
        ['Dic6','Compare its abelianization with that of the dihedral group of order 12.'],
        ['D9','Can one abelian descent replace two descents of index three?'],
        ['D3xV4','Identify the elementary abelian quotient of order eight.'],
        ['D3xD3','Find the kernel of order nine and the quotient of order four.']
      ]],
      ['Cyclic kernels and affine actions',[
        ['C7rtC3','Which cyclic group is the kernel in the last extension?'],
        ['AGL15','Quotient out the translations. Which group remains?'],
        ['C7rtC6','Compare the affine action with the order-21 example.'],
        ['C13rtC12','How many composition steps does the cyclic quotient replace?'],
        ['C5rtC8','Identify the part of the cyclic complement acting trivially.'],
        ['C7rtC27','Compare the center of order nine with the derived subgroup.']
      ]],
      ['More than two derived steps',[
        ['S4xC2','When does the central subgroup of order two enter the construction?'],
        ['S4xC3','Compare the first quotient with that of the symmetric group.'],
        ['SL23xC2','Follow the quaternion subgroup down to its center.'],
        ['GL23','Trace the four successive abelian kernels.'],
        ['2O','Compare the derived series with the general linear group of order 48.'],
        ['AGL23','Build a solvable group of derived length five.']
      ]],
      ['Stalled derived series',[
        ['A5xC2','Build the quotient of order two. Why can’t you extend it by the remaining kernel?'],
        ['S5','Same order, same derived subgroup, same quotient. Does the extension split as a direct product?'],
        ['A5xC3','Which quotient can you build before the series stalls at the alternating group?'],
        ['A5xC7','Try a larger cyclic direct factor. Does the derived subgroup change?'],
        ['A5xD3','Build the triangle group in two steps. What prevents a third abelian extension?'],
        ['2I','A contrast. The center has order two, but is there even a first strict descent?']
      ]]
    ],
    up:[
      ['Central kernels of small order',[
        ['D4','Quotient by the half-turn. Which group remains?'],
        ['Q8','Compare its central kernel and quotient with the square group.'],
        ['C4rtC4','Can you use a proper subgroup of the center for the first step?'],
        ['Heis3','Recover the order-nine quotient by the center.'],
        ['C9rtC3','Compare the two nonabelian groups of order 27.'],
        ['Heis5','How does the central kernel change when the prime is five?']
      ]],
      ['When the two central series differ',[
        ['D4xC2','Compare the center with the commutator subgroup.'],
        ['Q8xC2','Do the series share any terms besides their endpoints?'],
        ['DQ8','Compare a cyclic center of order four with the subgroup of order two.'],
        ['C8rt5C4','The center has order eight. How far does the first descent go?'],
        ['W4','Do the two cyclic terms of order four represent the same subgroup?'],
        ['Q16xC2','Compare the first ascent and the last nontrivial descending term.']
      ]],
      ['Comparing actions and central products',[
        ['C16rt5C4','Find the common intermediate term of the two series.'],
        ['C16rt9C4','Change the action. What happens to the center?'],
        ['C9rt4C9','Climb through an elementary abelian center of order nine.'],
        ['Eplus','Identify the quotient of order 16 by the shared center.'],
        ['Eminus','What stays the same when a quaternion group replaces one dihedral group?'],
        ['WV','Compare the kernel here with that of the cyclic wreath product.']
      ]],
      ['Long climbs',[
        ['Q16','Trace the successive centers in a quaternion group.'],
        ['SD16','Compare the ascending and descending terms at order eight.'],
        ['Q64','Build the group in five central extensions.'],
        ['Q256','Follow all seven steps in the subgroup diagram.'],
        ['D32','Compare the five steps with those of the quaternion group of order 64.'],
        ['SD64','Identify the six successive quotients in this semidihedral group.']
      ]],
      ['Stalled central series',[
        ['D12','The center grows twice. Why does the climb stop at order four?'],
        ['C3rtC8','Start at each end. Can either central series reach the opposite end?'],
        ['D48','Follow four strict steps from each end. Why don’t the paths meet?'],
        ['Dic24','Find the last strict ascent to order eight and the last descent to order three.'],
        ['C7rtC27','Compare the center of order nine with the stable term of order seven.'],
        ['A5xC3','Which direct factor survives each central series?'],
        ['A5xD3','Why can you descend once but never climb above the trivial subgroup?'],
        ['PSL2_11','Neither series moves. What do the center and commutator subgroup tell you?']
      ]]
    ],
    ladders:[
      ['Where the arrows part ways',[
        ['SA8','Follow blue from the bottom and red from the top. Which jump is longer?'],
        ['C4rtC4','Start at the Klein four center. Where does its red arrow end?'],
        ['D4xC2','Start at '+m('1 × C_2')+'. Does one blue arrow reach the top?'],
        ['C8rt5C4','Find the eight-element center with a single blue arrow.'],
        ['SA16','Compare the jump to the center with the jump down to order two.'],
        ['C9rt4C9','Start at the center of order nine. Can you reach both ends in one move each?']
      ]],
      ['Try starting in the middle',[
        ['Q8xC3','Start at the subgroup of order three. Why does the blue arrow stop at order six?'],
        ['D4xC5','Start at the order-five subgroup and follow both colors.'],
        ['SA8xC3','Which subgroups send a red arrow straight to the bottom?'],
        ['Q8xC7','Compare the blue arrows out of the subgroups of orders two and seven.'],
        ['C27rtC3','Start at the commutator subgroup of order three. How high can you climb?'],
        ['C32rtC2','Find a blue arrow that skips three powers of two.']
      ]],
      ['Three steps in each direction',[
        ['D8xC2','One path uses a Klein four-group. Find the other path’s cyclic group of order four.'],
        ['SD8xC2','Trace the red arrows through orders four and two. Reverse course at order two.'],
        ['Q16xC3','Climb through orders six and twelve. Does the descent retrace either step?'],
        ['D8xC3','Start at the center. How many blue arrows are still needed?'],
        ['SD8xC3','Follow red down from the top. Which descent first loses the subgroup of order three?'],
        ['D8xC5','Find the ladder through orders ten and twenty. Then follow the chutes.']
      ]],
      ['Coinciding ascending and descending central series',[
        ['D8','Follow the central series up, then retrace it in red.'],
        ['Heis5','Why do both colors lead to the same subgroup of order five from opposite ends?'],
        ['C25rtC5','Compare the two groups of order 125. Where do the arrows from opposite ends meet?'],
        ['WV','Find the Klein four-group that is both the center and the commutator subgroup.'],
        ['Q32','Count the blue steps. Can you reverse every one in red?'],
        ['D64','Trace six ascents. Which subgroup lies halfway along both paths?']
      ]],
      ['Non-nilpotent groups',[
        ['D3','Why does the blue arrow at the bottom loop back immediately?'],
        ['C7rtC9','Start from opposite ends. Which path stops at order three and which at order seven?'],
        ['Dic12','Find the blue loop at order four and the red loop at order three.'],
        ['C3rtD4','Follow blue to a Klein four-group. Why can’t you climb higher?'],
        ['D24','Trace three jumps from each end. Where do the arrows loop?'],
        ['A5xC7','Why do the two paths stop at the two direct factors?']
      ]]
    ],
    compare:[
      ['Same order, different subgroup?',[
        ['DQ16','Both first steps reach a cyclic group of order four. Are they the same subgroup?'],
        ['D8xC2','Compare the two terms of order four. Which one is the derived subgroup?'],
        ['Q16xC2','Find the two different types of order-four subgroups on the paths.'],
        ['SD8xC2','Which series skips the subgroup of order two?'],
        ['SD8','Do all three series pass through the very same cyclic group of order four?'],
        ['C16rt5C4','All three intermediate terms have order four. Check whether they coincide.']
      ]],
      ['A larger center than commutator subgroup',[
        ['D4xC3','Why does the center contain the subgroup of order three while the derived subgroup does not?'],
        ['Q8xC5','Compare a center of order ten with a derived subgroup of order two.'],
        ['SA8xC2','Which two series agree despite the eight-element center?'],
        ['C16rt9C4','Compare the order of the center with the index of the derived subgroup.'],
        ['C27rtC3','Find the cyclic center of order nine and its subgroup of order three.'],
        ['C9rtC3xC3','Compare this center of order nine with the cyclic one.']
      ]],
      ['Two derived steps, longer central series',[
        ['Q16xC3','Why do the descending series agree at order four and then separate?'],
        ['D8xC3','Compare the two ascending terms with the two descending terms.'],
        ['SD8xC3','Which series contains a term of order twelve? Which contains one of order two?'],
        ['Q16xC5','Locate the two terms divisible by five between the endpoints.'],
        ['SD32','The central paths coincide. How many of their terms does the derived series skip?'],
        ['Q128','Compare six central steps with just two derived steps.']
      ]],
      ['Non-nilpotent groups',[
        ['D3xC4','Compare the stable terms of orders four and three. Which series reaches the bottom?'],
        ['A4xC2','Why does the derived series leave the Klein four-group while the red path stays there?'],
        ['D3xV4','Compare the Klein four center with the cyclic center in the first example.'],
        ['D24','The central series each take three strict steps. Why don’t they meet?'],
        ['A4xD3','Can the derived series finish even when the first ascent goes nowhere?'],
        ['PSL2_7','A simple group. Why do all three series stay at their starting points?']
      ]]
    ]
  };
  function home(){
    const paired=location.hash!=='#compact';
    $('landing').classList.toggle('paired',paired);
    stop();S=null;header();$('construction-menu').replaceChildren();
    $('landing').hidden=false;$('explorer').hidden=true;
    document.title='Group extensions & series · Visual Algebra';
    const startersBySeries={
      composition:[['SL23','Descend through the quaternion group.'],['S5','The composition factor '+m('A_5')+' is nonabelian.']],
      chiefUp:[['SL23','Start with the center of order two.'],['AGL18','Four composition factors, but only two chief factors.']],
      abelian:[['S4','Take three derived steps.'],['A4','Build through the tetrahedral group.']],
      up:[['SA8','Compare the two central series.'],['C8dotC4','Compare the two central constructions.']],
      ladders:[['V4rtC4','Follow the arrows from the center.'],['Q16','Trace a ladder from the bottom.']],
      compare:[['C8dotC4','Compare the intermediate terms.'],['D12','Which series reaches the bottom?']]
    };
    const row=([,kind,title,desc])=>{
      const pair=startersBySeries[kind],key=pair[0][0];
      const sections=collectionsBySeries[kind];
      const count=sections.reduce((n,[,rows])=>n+rows.length,0);
      const preview=miniature(key,topic(kind));
      const link=([id,prompt],lazy=false)=>'<a class="starter" href="'+href(id,kind)+'">'+
        (lazy?'<span class="thumb" data-mini="'+id+'"></span>':id===key?preview:miniature(id,topic(kind)))+
        '<span>'+m(id==='AGL18'?affineProduct:Series.catalog.get(id).type)+'<small>'+prompt+'</small></span>'+icon('next',16)+'</a>';
      const more=sections.map(([label,rows])=>'<h4>'+label+'</h4><div class="example-set">'+rows.map(entry=>link(entry,true)).join('')+'</div>').join('');
      return '<article class="route-card moves-'+topic(kind)+'"><h3>'+title+'</h3><p>'+desc+'</p>'+
        '<a class="concept-preview" href="'+href(key,kind)+'" aria-label="Explore '+title+' with '+plain(Series.catalog.get(key).type)+'">'+(paired?chapterPreview(key,kind):preview)+'</a>'+
        '<h4>Starter examples</h4><div class="starter-pair">'+pair.map(entry=>link(entry)).join('')+'</div>'+
        '<details data-series="'+kind+'"><summary>More <small>('+count+')</small></summary><div class="extra-groups">'+more+'</div></details></article>';
    };
    $('landing').innerHTML='<h2>Explore a concept</h2><div class="route-grid">'+examples.map(row).join('')+'</div>'+
      '<section id="directory">'+directory()+'</section>';
    for(const details of $('landing').querySelectorAll('details[data-series]')){
      const kind=details.dataset.series;
      details.open=history.state?.examples?.open.includes(kind)||false;
      details.addEventListener('toggle',()=>{
        if(details.open)for(const el of details.querySelectorAll('[data-mini]')){
          el.outerHTML=miniature(el.dataset.mini,topic(kind));
        }
      });
    }
    fillList($('directory'));window.scrollTo(0,history.state?.examples?.y||0);
  }
  function dialog(title,body,wide=false){
    const d=$('dialog');
    d.classList.toggle('wide',wide);
    d.innerHTML='<div class="heading"><h2 id="dialog-title">'+title+'</h2>'+tool('close','x','Close')+'</div><div class="dialog-content">'+body+'</div>';
    if(!d.open)d.showModal();
  }
  function help(){
    dialog('How to use',`
      <h3>Build a series</h3><p>Click a highlighted option on the lattice, or its button below the diagram. Hover or focus to preview the next exact sequence. Use Undo to try another branch. Play follows one possible path. Each color marks an interval, including every cover inside it.</p>
      <p><b>Composition.</b> Take a simple descent to a maximal proper normal subgroup of the current group. An intermediate subgroup may still exist. It need not be normal. Finish a chain and keep it to compare the factors of a second one.</p>
      <p><b>Chief.</b> Start at the bottom. Each step chooses a minimal nontrivial normal subgroup of the current quotient. From the top, keep only terms normal in the original group.</p>
      <p><b>Abelian.</b> Descend from ${m('H')} to any proper subgroup containing ${m('[H,H]')}. Maximal jumps give the derived series.</p>
      <p><b>Central.</b> Ascend from ${m('N')} to ${m('H')} when ${m('H/N ≤ Z(G/N)')}. From ${m('H')} descend to ${m('N')} when ${m('[G,H] ≤ N')}. Both terms are normal in ${m('G')}.</p>
      <p><b>Additional groups</b> use subgroup IDs for compact labels. Browse <b>Cayley graphs</b> by thumbnail, or choose <b>With Cayley graphs</b> in the other views to see groups that have a graph in this app. A diamond marks groups with a subgroup diagram but no full lattice. The Lattices view lists groups with a full lattice. Collection counts follow the active filters.</p>
      <p>Thumbnail previews show the GAP SmallGroups ID [order, number] whenever available. In <b>Names</b>, turn on <b>Show all GAP IDs</b> to include them in the list and group heading. We keep IDs visible for extensions written with a dot and for groups that share a label. For example, [36, 7] and [36, 9] are both written ${m('C_3^2 ⋊ C_4')} but use different actions.</p>
      <p>In the subgroup panel, <b>Diagram</b> groups conjugate subgroups into a single node. The left subscript counts the subgroups in the class. When several legal moves share a node, click it to choose a specific subgroup. Choose <b>Lattice</b> to see individual subgroups. Turn on <b>Conjugacy classes</b> to outline each class or <b>Normal subgroups</b> to shade normal subgroups gray. A dashed border remains when an available step takes the color of its activity.</p>
      <p>In <b>Central</b>, Reset restarts the series. Switch on Ascents or Descents to overlay maximal steps. Current only shows arrows from the current term. In <b>Chutes &amp; ladders</b>, Clear selection preserves the direction switches. Reset restores both directions. Select a normal subgroup. Blue shading marks every central ascent and red shading marks every central descent. The arrows mark the largest upward jump and the largest downward jump. Expand the count of possible steps and hover over a subgroup to locate it. Select it to follow that step. Turn off <b>Highlight all central steps</b> to keep just the arrows.</p>
      <h3>Read the sequences</h3><p>Each row ${m('1 → N ↪ E ↠ Q → 1')} says that ${m('E')} is an extension of ${m('Q')} by ${m('N')}. Beside the lattice, read down through the kernels. Each kernel becomes the middle group in the row below. When the chain reaches 1, the final row is trivial.</p>
      <p>When every term is normal in ${m('G')}, a second diagram below reads up through successive quotients. Each quotient becomes the middle group one row higher. Each highlighted interval above a circled kernel reproduces the preceding lattice. Select a row or a quotient lattice to match the two readings.</p>
      <p>After choosing a construction in <b>Overview</b>, reset to the starting group and add a kernel at each step. Choose <b>Check kernel</b> to test whether it is central. The optional Cayley graph shows that kernel inside the newly constructed group. Switch on <b>Cosets</b> to see which vertices project to each element of the previous group. When tracing a series, hover over a subgroup to see its cosets in the full group. A subgroup can be normal in the preceding term without being normal in the full group. In <b>Compare series</b>, the labels ${m('Z_i')}, ${m('L_i')} and the primes on ${m('G')} follow Chapter 6 of <i>Visual Algebra</i>. A loop marks a stable term.</p>
      <h3>Share a view</h3><p>Copy a link, save an SVG, or use View TeX for editable TikZ. Export previews a replay and saves a GIF or, where supported, an MP4. On large lattices use the zoom buttons and scroll to inspect individual subgroups.</p>`);
  }
  function isGame(){return !!S&&modes[S.topic]&&!!labels[S.kind]}
  function context(){
    const {kind,topic:t}=S,game=isGame(),build=t==='build',map=t==='compare'||t==='ladders';
    const current=game?S.path.at(-1):null,ascending=up(kind);
    const goal=ascending?M.G:M.one,choices=game?seriesMoves(kind,current):[];
    const proposal=choices.includes(hover)?hover:choices[0];
    const chain=build?(S.custom||asTop(M.chains[S.from],S.from)):game?asTop(S.path,kind):[];
    const validTower=chain.every(H=>H.normal);
    const rowList=Draw.rows(M,chain,build);
    const demo=proposal?asTop([...S.path,proposal],kind):chain;
    const symbols=prefs.symbols&&(build?S.custom?'custom':S.from:kind);
    const rows=Draw.sequence(M,demo,false,symbols);
    if(proposal){
      // A proposed descent is not yet a completed series.
      if(!ascending&&rows.at(-1).terminal)rows.pop();
      const preview=ascending?rows[0]:rows.at(-1);
      preview.proposed=true;
      if(ascending){
        // Inserting a preview at the top must not renumber committed steps.
        preview.i=-1;
        preview.color=Draw.colors[rowList.length%Draw.colors.length];
        rows.splice(1,rows.length-1,...Draw.sequence(M,chain,false,symbols));
      }
    }
    const complete=game&&current===goal;
    const blocked=game&&!complete&&!choices.length;
    const focus=map?(hover||S.focus):build?chain[S.n]:current;
    return {kind,t,game,build,map,current,ascending,goal,choices,proposal,chain,symbols,validTower,rowList,rows,complete,blocked,focus};
  }
  const arrowOn=k=>S.arrows==='both'||S.arrows===k;
  function arrowSwitches(){
    return '<div class="arrow-switches" role="group" aria-label="Maximal central arrows">'+
      toggle('arrow-upper','↑ Ascents',arrowOn('upper'))+toggle('arrow-lower','↓ Descents',arrowOn('lower'))+'</div>';
  }
  let hideOverviewGraph=false;
  function groupName(){
    const {A}=M,alias=({AGL18:affineProduct,'2I':'SL_2(ℤ_5)',SL23:'2T',D3:'S_3'})[A.key];
    return m(M.G.type)+(alias?' '+m('≅ '+alias):'');
  }
  function lmfdb(){
    if(!M.A.gap)return '';
    const id=M.A.size+'.'+M.A.gap;
    return '<a href="https://www.lmfdb.org/Groups/Abstract/'+id+'" class="db-link" target="_blank" rel="noopener noreferrer" title="Open '+id+' in the LMFDB">LMFDB ↗</a>';
  }
  function groupHeading(){
    const property=(holds,text)=>'<span class="badge'+(holds?'':' warn')+'">'+text+'</span>';
    return '<div class="pair">'+btn('groups','Explore '+groupName()+icon('down',16),'group-select','title="Choose a group"')+
      (M.A.title?'<span class="group-description">'+M.A.title+'</span>':'')+'</div>'+
      '<div class="pair">'+(catalogNumber(M.A)?'<span class="badge" title="GAP SmallGroups ID">'+catalogNumber(M.A)+'</span>':'<span class="badge">Order '+M.A.size+'</span>')+
      property(M.solvable,M.solvable?'Solvable · derived length '+(M.chains.derived.length-1):'Not solvable')+
      property(M.nilpotent,M.nilpotent?'Nilpotent · class '+(M.chains.lower.length-1):'Not nilpotent')+'</div>'+
      '<div class="actions">'+lmfdb()+btn('properties','Group properties','outline')+'</div>';
  }
  function groupProperties(){
    const {A,G}=M;
    const row=(key,value)=>'<dt>'+key+'</dt><dd>'+value+'</dd>';
    const orders=new Map(Object.entries(A.histogram||{}).map(([k,v])=>[Number(k),v]));
    for(const x of A.elements||[]){
      const n=A.order(x);
      orders.set(n,(orders.get(n)||0)+1);
    }
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    const exponent=[...orders.keys()].reduce((a,b)=>a*b/gcd(a,b),1);
    dialog('Group properties','<h3>'+groupName()+'</h3><dl class="group-facts">'+
      row('Group',A.title||Series.catalog.get(A.key).family)+
      (A.gap?row('GAP SmallGroup ID','['+A.size+', '+A.gap+'] '+lmfdb()):'')+
      row('Collection',A.additional?'Additional groups':'Small Group Explorer')+
      row('Order',A.size)+(orders.size?row('Exponent',exponent):'')+
      row('Center '+m('Z(G)'),m(A.center.type))+
      row('Commutator subgroup',m(A.derived.type))+
      row('Abelianization',m(M.type(G,A.derived)))+
      row('Subgroups',M.normals.length+' normal out of '+Series.catalog.get(A.key).subgroupCount)+row('Subgroup classes',Series.catalog.get(A.key).classCount)+
      row('Derived length',M.solvable?M.chains.derived.length-1:'Not solvable')+
      row('Nilpotency class',M.nilpotent?M.chains.lower.length-1:'Not nilpotent')+
      row('Composition series',seriesCount('composition'))+row('Chief series',seriesCount('chief'))+
      (orders.size?row('Element orders',[...orders].sort(([a],[b])=>a-b).map(([n,count])=>count+' of order '+n).join(' · ')):'')+'</dl>');
  }
  function seriesMoves(kind,H,guided=S.guided){
    const moves=M.moves(kind,H);
    return guided&&kind==='abelian'?moves.filter(K=>K.normal):moves;
  }
  function exampleSeries(kind){
    const path=[M.G];
    while(path.at(-1)!==M.one)path.push(M.moves(kind,path.at(-1))[0]);
    return path;
  }
  const hasGraph=(entry=M.A)=>!entry.additional||!!entry.sites;
  const showGraph=()=>hasGraph()&&prefs.graph;
  const viewChoice=()=>M.A.diagramOnly?'<h3>Subgroup diagram</h3>':switcher({'view-lattice':'Lattice','view-diagram':'Diagram'},prefs.diagram?'view-diagram':'view-lattice');
  // A wide diagram should scroll horizontally before its labels shrink.
  // Keep the entire vertical axis visible to align the sequence panel.
  function fitDiagram(container,svg,anchor,overview){
    if(!M.A.additional||hasGraph()||S.zoom>1&&!overview)return;
    const box=svg.viewBox.baseVal;
    const width=container.clientWidth-(overview?14:10);
    const minScale=(overview?16:14)/32;
    if(width<=0)return;
    const wide=width<minScale*box.width*.96;
    const scale=Math.min(overview ? .67 : .61,Math.max(width/box.width,wide&&!S.fitAll?minScale:0));
    const height=Math.max(overview?310:350,Math.ceil(box.height*scale)+16);
    if(overview)container.style.height=height+'px';
    else $('stage').style.setProperty('--height',height+'px');
    if(!wide)return;
    const panel=container.closest('.pane');
    panel.querySelector(overview?'[data-do=diagram-tex]':'.sub-options').insertAdjacentHTML(overview?'beforebegin':'beforeend',
      btn('fit-diagram',S.fitAll?'Enlarge labels':'Fit diagram','text-button','aria-pressed="'+!!S.fitAll+'"'));
    if(!S.fitAll){
      svg.style.width=Math.ceil(box.width*scale)+'px';
      const node=svg.querySelector('[data-group-id="'+nodeId(anchor)+'"]');
      container.scrollLeft=(node?.getScreenCTM().e||0)-container.getBoundingClientRect().left-container.clientWidth/2;
    }
  }
  function overviewFigures(){
    const host=$('overview-figures');
    host.classList.toggle('lattice-only',hideOverviewGraph||!hasGraph());
    host.style.setProperty('--solo-height',Math.min(610,325+M.subs.length*7)+'px');
    host.classList.toggle('tall-diagram',M.A.key==='Q64'&&prefs.diagram||!!M.A.sites);
    host.innerHTML='<section class="pane" id="overview-cayley"><div class="pane-head"><h3>Cayley graph</h3><div class="actions">'+btn('overview-graph','Hide','text-button','aria-label="Hide Cayley graph"')+diagramTeX('the Cayley graph')+'</div></div><div class="overview-image"></div></section>'+
      '<section class="pane" id="overview-lattice"><div class="pane-head">'+viewChoice()+(hasGraph()&&hideOverviewGraph?btn('overview-graph','Show Cayley graph','outline'):'')+diagramTeX('the subgroup lattice')+'</div><div class="overview-image"></div></section>'+
      '<div class="overview-hint" aria-live="polite"></div>';
    const svg=Draw.lattice(M,{settings:{...prefs,latticeLayout:S.layout},normals:prefs.normals});
    for(const node of svg.querySelectorAll('[data-sub]')){
      node.dataset.do='inspect-'+(node.dataset.member||node.dataset.sub);
      node.removeAttribute('data-sub');
    }
    if(M.A.additional&&!hasGraph()){
      const box=svg.viewBox.baseVal;
      host.style.setProperty('--solo-height',Math.max(345,Math.round(.67*box.height))+'px');
      host.classList.add('additional-overview');
    }
    const image=host.querySelector('#overview-lattice .overview-image');
    image.append(svg);
    fitDiagram(image,svg,M.G,true);
    inspectOverview(null);
  }
  function inspectOverview(H){
    const host=$('overview-figures');
    S.inspected=H;
    for(const node of host.querySelectorAll('.subnode')){
      const selected=!!H&&node.dataset.do==='inspect-'+H.id;
      node.classList.toggle('standing',selected);
      node.setAttribute('aria-pressed',String(selected));
    }
    if(!hasGraph()||hideOverviewGraph){
      const entry=Series.catalog.get(M.A.key);
      const hint=hasGraph()?'':entry.subgroupCount.toLocaleString('en-US')+' subgroups · '+entry.classCount+' conjugacy classes'+(M.A.diagramOnly?' · No full lattice':'')+(prefs.diagram?' · Left subscript = class size':'');
      host.querySelector('.overview-hint').innerHTML=H?'Selected '+named(H)+' · order '+M.A.size/H.index+(prefs.diagram?' · class size '+(H.classSize||H.conjugates.length):'')+btn('inspect-clear','Clear','text-button'):hint;
      return;
    }
    host.querySelector('#overview-cayley .overview-image').replaceChildren(Draw.cayley(M,H,false));
    host.querySelector('.overview-hint').innerHTML=H?
      'Showing '+named(H)+(prefs.diagram&&!H.normal?' (one representative of the class)':'')+btn('inspect-clear','Clear','text-button'):
      (prefs.diagram?'Select a conjugacy class to highlight a representative subgroup':'Select a subgroup to highlight its elements')+' in the Cayley graph.';
  }
  function seriesCount(kind){
    return M.count(kind,M.G).toLocaleString('en-US')+' total, '+M.seriesTypes(kind).length+' distinct';
  }
  function seriesInfo(kind,ascending=kind==='chief'){
    const name=kind==='chief'?'Chief':'Composition',rows=M.seriesTypes(kind);
    const sequence=items=>(ascending?[...items].reverse():items).map(t=>m(t)).join(ascending?' ⊴ ':' ⊵ ');
    const invariant='All '+kind+' series of this group have the same factors up to isomorphism and permutation, including multiplicities.';
    const breakdown='<p>The total counts every subgroup chain. Chains that look the same when written with group names count as one distinct series. The number on the right tells how many chains read that way.</p>'+
      '<ul>'+rows.map(row=>'<li><span>'+sequence(row.terms)+'</span><b>× '+row.count.toLocaleString('en-US')+'</b></li>').join('')+'</ul>'+
      '<p>'+invariant+'</p>';
    return {name,count:seriesCount(kind),breakdown,invariant,sample:sequence(rows[0].terms)};
  }
  function characterization(topic){
    const abelian=topic==='abelian';
    return 'A finite group is <b>'+(abelian?'solvable':'nilpotent')+'</b> if and only if it can be built from '+m('C_1')+' by iterated <b>'+(abelian?'abelian':'central')+' extensions</b>.';
  }
  function constructionMenu(){
    const G=m(M.G.type),one=m('C_1');
    const action=(key,label)=>btn(key,label+icon('next',15),'route-choice');
    const example=(label,items,sep=' → ',suffix='',tone='')=>
      '<div class="route-example '+tone+'"><small>'+label+'</small><div>'+items.map(x=>m(x)).join(sep)+suffix+'</div></div>';
    const card=(kind,title,body,sample,links)=>'<section class="route-card moves-'+kind+'"><div class="concept-head">'+miniature(M.A.key,kind)+'<h3><button class="route-title">'+title+'</button></h3></div><p>'+body+'</p>'+sample+'<div class="route-links">'+links+'</div></section>';
    function seriesSummary(kind){
      const {name,count,breakdown,invariant,sample}=seriesInfo(kind);
      const list=factors(exampleSeries(kind));
      if(kind==='chief')list.reverse();
      const showFactors=list.length?example('<span title="'+invariant+'">'+name+' factors</span>',list,', &nbsp;'):'';
      return '<div class="route-example series-summary"><details>'+
        '<summary><span><span class="when-closed">One '+kind+' series</span><span class="when-open">'+name+' series</span></span>'+
        '<span class="series-total">('+count+') '+icon('down',14)+'</span></summary>'+
        breakdown+'</details><div>'+sample+'</div></div>'+showFactors;
    }
    const pivot=M.normals.find(H=>M.upper(H)!==H&&M.lower(H)!==H)
      ||M.normals.find(H=>M.upper(H)!==H||M.lower(H)!==H)||M.G;
    const centralAction=(key,direction)=>btn('from-'+key,'<span>Use '+direction+'<span class="central-word"> central</span> series</span>','route-choice');
    const route=(chain,label,tone)=>example(label,chain.map(H=>M.type(M.G,H)),' → ','',tone);
    const ownCentral='<div class="own-central" role="group" aria-label="Try your own central series">'+
      '<span>Try your own central series</span><div class="trace-pair">'+
      action('try-up','Start at the bottom')+action('try-down','Start at the top')+'</div></div>';
    const seriesRow=(kind,label)=>{
      const chain=M.chains[kind];
      const up=kind==='upper',last=chain.at(-1);
      const suffix=last===(up?M.G:M.one)?'':' = '+m(last.type);
      return example(label,chain.map(H=>H.type),up?' ⊴ ':' ⊵ ',suffix,'row-'+kind);
    };
    const failure=(kind,property,word)=>{
      const central=kind==='lower';
      const rows=central?
        seriesRow('upper','Ascending central series')+seriesRow('lower','Descending central series'):
        seriesRow('derived','Derived series');
      const traces=central?
        '<div class="trace-pair">'+action('try-upper','<span>Trace ascending<span class="trace-detail"> series</span></span>')+action('try-lower','<span>Trace descending<span class="trace-detail"> series</span></span>')+'</div>'+ownCentral:
        action('try-derived','Trace the derived series')+action('try-abelian','Try your own abelian series');
      return card(central?'central':'abelian',word+' extensions',
        G+' is <b>not '+property+'</b>. No sequence of '+word.toLowerCase()+' extensions starting at '+one+' reaches '+G+'. '+
        (central?'The repeated terms show where the two central series stabilize.':'The repeated term shows where the derived series stabilizes.'),
        rows,action('why-'+kind,'Why isn’t '+G+' '+property+'?')+traces);
    };
    const {upper,lower,derived}=M.chains;
    let comparison='Trace the derived series and both central series on one lattice. See where their terms coincide or stabilize.';
    if(!M.solvable&&lower.length===derived.length&&lower.every((H,i)=>H===derived[i])){
      comparison='Trace all three series on one lattice. The derived and descending central series '+
        (lower.length===1?'both stay at '+G+' because '+m('[G,G] = G')+'.':'coincide and stabilize at '+m(lower.at(-1).type)+'.')+
        (upper.length===1?' The ascending central series stays at '+one+' because the center is trivial.':' The ascending central series stops at '+m(upper.at(-1).type)+'.');
    }
    $('construction-menu').innerHTML='<div id="overview-details"><div id="overview-figures"></div></div>'+
      (M.G===M.one?'<p>The starting group is already the goal. No extensions are needed.</p>':
      '<h2>Choose a series or build '+G+' from '+one+' via iterated extensions.</h2>')+
      '<div class="overview-theorems"><p>'+characterization('abelian')+'</p><p>'+characterization('central')+'</p></div>'+
      '<div class="route-grid">'+
      card('composition','Composition series','Climb down the subgroup lattice of '+G+' by choosing a <b>maximal normal subgroup</b> of the current group at each step. Each quotient is simple.',
        seriesSummary('composition'),action('sample-composition','Show a composition series')+action('try-composition','Construct your own'))+
      card('chief','Chief series','Climb up the subgroup lattice of '+G+' from '+one+'. At each step, choose a <b>minimal normal subgroup</b> of the current quotient and lift it back to '+G+'.',
        seriesSummary('chief'),action('sample-chief','Show a chief series')+action('try-chiefUp','Construct your own'))+
      (M.solvable?card('abelian','Abelian extensions',G+' is <b>solvable</b>. Use the derived series to build '+G+' from '+one+' via abelian extensions. At each step, the kernel is abelian.',
        example('Derived series',M.chains.derived.map(H=>H.type),' ⊵ ')+route(M.chains.derived,'Construction via the derived series'),action('from-derived','Use derived series')+action('try-abelian','<span>Construct your own<span class="route-detail"> abelian series</span></span>')):
        failure('derived','solvable','Abelian'))+
      (M.nilpotent?card('central','Central extensions',G+' is <b>nilpotent</b>. Use either central series to build '+G+' from '+one+' via central extensions. At each step, the kernel lies in the center of the new group.',
        route(asTop(M.chains.upper,'upper'),'Via the ascending central series','row-upper')+route(M.chains.lower,'Via the descending central series','row-lower'),centralAction('upper','ascending')+centralAction('lower','descending')+ownCentral):
        failure('lower','nilpotent','Central'))+
      card('ladders','Chutes & ladders diagram','This diagram shows <b>maximal central ascents</b> and <b>maximal central descents</b> from any normal subgroup. Follow the blue arrows from '+one+' to trace the ascending central series, or the red arrows from '+G+' to trace the descending central series.',
        example('Normal subgroups',[String(M.normals.length)],'','','row-normal')+
        example('Maximal central ascent',['Z/N = Z(G/N)'],'','','row-upper')+
        example('Maximal central descent',['L = [G,N]'],'','','row-lower'),
        action('exploreLadders-'+pivot.id,'Explore the diagram'))+
      card('compare','Compare series',comparison,
        seriesRow('upper','Ascending central series')+
        seriesRow('lower','Descending central series')+
        seriesRow('derived','Derived series'),action('tab-compare','Compare all three series'))+'</div>';
    for(const card of $('construction-menu').querySelectorAll('.route-card')){
      card.querySelector('.route-title').dataset.do=card.querySelector('.route-links button').dataset.do;
    }
    overviewFigures();
  }
  function controls(c){
    const {kind,t,game,build}=c;

    let options='';
    if(t==='chief')options=switcher({'mode-chiefUp':'↑ Ascend','mode-chief':'↓ Descend'},'mode-'+kind);
    if(t==='central')options=switcher({'mode-up':'↑ Ascend','mode-down':'↓ Descend'},'mode-'+(up(kind)?'up':'down'));
    if(t==='central'||t==='abelian')options+=toggle('maximal','Maximal only',tracks.includes(kind));
    if(build)options='<span class="caption">'+(S.from==='chief'?'Chief series':S.custom?'Your series':{derived:'Derived series',upper:'Ascending central series',lower:'Descending central series'}[S.from])+'</span>';
    if(build||S.guided)options+=btn('construction','Change construction','outline');
    if((build&&S.n<S.limit)||(S.guided&&game&&c.choices.length))options+=btn('finish','Show full series','outline');
    const end=game?!c.choices.length:S.n===S.limit;
    const first=game?S.path.length===1:!S.n;
    const clear=btn('all',icon('x',14)+'Clear selection','outline',S.focus?'':'disabled');
    const restart=disabled=>btn('reset',icon('reset',15)+'Reset','outline',disabled?'disabled':'');
    const playback=t==='ladders'?clear+restart(!S.focus&&S.arrows==='both'):
      (t==='compare'&&S.focus?clear:'')+restart(first&&!S.focus)+(game?'':tool('undo','undo','Previous step',first))+
      btn('play',icon(timer?'pause':'play',15)+(timer?'Pause':end?'Replay':'Play'),'outline',!game&&!S.limit||game&&end&&first?'disabled':'')+
      btn('next',icon('forward',15)+'Step','primary',end?'disabled':'');
    $('controls').querySelector('.actions').innerHTML=playback;
    $('bar').innerHTML=(options?'<div class="maps">'+options+'</div>':'')+'<div class="options">'+(c.map?'':toggle('seq','Exact sequences',prefs.seq))+
      (hasGraph()?toggle('graph','Cayley graph',prefs.graph):'')+btn('settings',icon('more')+'Display','quiet')+'</div>'+
      '<div class="actions" id="exports">'+btn('tex','View TeX','view-tikz')+tool('svg','download','Download SVG')+tool('copy','link','Copy link to this view')+'</div>';
    if(t==='ladders'||(game?(S.path.length>1||c.choices.length):S.limit))AnimationExport.bind($('exports'),movie);
    $('bar').insertAdjacentHTML('beforeend',tool('expand',document.body.classList.contains('expanded')?'shrink':'expand','Toggle full screen'));
  }
  function instruction(c){
    const {kind,t,current:H,game,choices,complete,blocked}=c;
    let title='',body='',count='';
    if(game){
      count=t==='composition'||t==='chief'?btn('series-count',seriesCount(t)+icon('down',14),'text-button','aria-haspopup="dialog"'):'Step '+(S.path.length-1);
      if(complete){
        title=labels[kind]+' complete';
        body=S.path.length===1?'The trivial group needs no steps.':'You reached '+m(H.type)+' in '+plural(S.path.length-1,'step')+'.';
        if(t==='central')body+=' The group is nilpotent of class '+(M.chains.upper.length-1)+'.';
        if(t==='abelian')body+=' The group is solvable of derived length '+(M.chains.derived.length-1)+'.';
      }else if(blocked){
        title='The series stabilizes at '+m(H.type);
        if(t==='abelian')body=m('[H,H] = H')+' here. No further abelian descent is possible, so '+m('G')+' is not solvable.';
        else body=(up(kind)?m('Z(G/N) = 1')+' here.':m('[G,H] = H')+' here.')+' No further central step is possible, so '+m('G')+' is not nilpotent.';
      }else{
        title=({composition:'Choose a maximal normal subgroup',chiefUp:'Choose a minimal normal subgroup of the quotient',chief:'Choose a maximal proper term normal in G',
          abelian:'Take an abelian descent',derived:'Take the maximal abelian descent',up:'Take a central ascent',upper:'Take the maximal central ascent',down:'Take a central descent',lower:'Take the maximal central descent'})[kind];
        const facts={
          composition:'From '+m('H ≅ '+H.type)+', choose '+m('K')+' so that '+m('H/K')+' is simple.',
          chiefUp:'Above '+m('N ≅ '+H.type)+', choose the next subgroup normal in '+m('G')+'.',
          chief:'Below '+m('H ≅ '+H.type)+', skip any subgroup that fails normality in '+m('G')+'.',
          abelian:'Choose '+m('K')+' with '+m('[H,H] ≤ K < H')+'. Then '+m('H/K')+' is abelian.',
          derived:'Jump from '+m('H ≅ '+H.type)+' to '+m('[H,H]')+'.',
          up:'Choose '+m('H')+' above '+m('N ≅ '+H.type)+' with '+m('H/N ≤ Z(G/N)')+'.',
          upper:'Find '+m('H')+' above '+m('N ≅ '+H.type)+' with '+m('H/N = Z(G/N)')+'.',
          down:'Choose '+m('N')+' with '+m('[G,H] ≤ N < H')+'. Then '+m('H/N ≤ Z(G/N)')+'.',
          lower:'Jump from '+m('H ≅ '+H.type)+' to '+m('[G,H]')+'.'
        };
        body=facts[kind];
        if(S.guided&&kind==='abelian')body+=' Keep each term normal in '+m(M.G.type)+' to build with quotients.';
      }
    }else if(c.build){
      const chief=S.from==='chief',a=S.from==='derived',good=chief||(a?M.solvable:M.nilpotent),word=a?'abelian':'central';
      title=good?'Build '+m(M.G.type)+' from '+m('C_1')+' with '+(chief?'chief factors':word+' extensions'):'Why the construction stops';
      count='Step '+S.n+' of '+S.limit;
      if(good){
        const kernel=chief?'a minimal normal subgroup':a?'abelian':'central';
        body=S.limit?'Each kernel is '+kernel+'. '+(S.n===S.limit?'Select a step to inspect its kernel.':'Choose Step to add one extension or Show full series to see them all.'):'The starting group is already the goal.';
      }else{
        const H=M.chains[S.from].at(-1);
        const reason=S.from==='upper'?'The quotient by '+m(H.type)+' has trivial center.':
          'At '+m('H ≅ '+H.type)+', '+m(a?'[H,H] = H':'[G,H] = H')+'. Every further step returns to '+m(H.type)+'.';
        body=m(M.G.type)+' is '+(a?'not solvable. ':'not nilpotent. ')+reason;
      }
    }else if(t==='compare'){
      title='Compare the three series';body='Select a term to locate it on the lattice. A loop marks a stable term.';
      count='Step '+S.n+' of '+S.limit;
    }else{
      title='Chutes & ladders diagram';
      body=S.arrows==='none'?'Arrows are hidden. Turn on Ascents or Descents to show maximal central steps.':S.focus?'Arrows show maximal steps. '+(prefs.highlights?'Shading shows every strict central step in the displayed directions. ':'')+'A loop means no strict step is possible.':
        'Select a normal subgroup to see its central steps. Each arrow shows a maximal step. A loop marks a stable term.';
      count=plural(M.normals.length,'normal subgroup');
    }
    $('prompt').innerHTML='<h2>'+title+'</h2><p>'+body+'</p>';
    $('controls').querySelector('.counter').innerHTML=count;
  }
  function transitions(c){
    const arrows=[];
    if(c.t==='ladders'||c.t==='central'){
      const selected=c.t==='central'?(prefs.currentOnly?c.current:null):S.focus;
      for(const H of selected?[selected]:M.normals)for(const kind of ['upper','lower']){
        if(arrowOn(kind))arrows.push({kind,from:H,to:M[kind](H)});
      }
    }else if(c.t==='compare')for(const kind of S.show){
      const p=M.chains[kind];
      for(let i=0;i<Math.min(S.n,p.length-1);i++)arrows.push({kind,from:p[i],to:p[i+1]});
      if(S.n>=p.length-1)arrows.push({kind,from:p.at(-1),to:p.at(-1)});
    }
    return arrows;
  }
  function lattice(c){
    const arrows=transitions(c);
    const steps=c.build?c.rowList.slice(0,S.n):c.rowList;
    const central=new Map();
    if(c.t==='ladders'&&S.focus&&prefs.highlights){
      for(const {kind} of arrows)for(const h of M.moves(kind==='upper'?'up':'down',S.focus))central.set(h,kind);
    }
    const options={central,mode:c.t==='central'?'ladders':S.kind,map:c.map&&(c.t!=='ladders'||S.arrows!=='none'),current:c.current,focus:c.map?S.focus:c.build?c.focus:null,ascending:c.ascending&&!c.complete,
      complete:c.complete,choices:c.choices,preview:hover,path:c.build?c.chain.slice(0,S.n+1):S.path,steps,arrows,build:c.build,
      normals:prefs.normals,fade:prefs.fade&&!(c.complete&&c.ascending),settings:{...prefs,normal:prefs.normals,latticeLayout:S.layout,zoom:S.zoom>1}};
    return Draw.lattice(M,options);
  }
  function extensionKind({hi,lo,tower}){
    // Above, the kernel is lo in hi. Below, it is hi/lo in G/lo.
    const abelian=tower?M.le(M.derived(hi),lo):M.derived(lo)===M.one;
    if(!abelian)return '';
    if(S.topic==='abelian'||(S.topic==='build'&&S.from==='derived'))return 'abelian';
    const central=tower?M.le(M.lower(hi),lo):M.A.additional?M.A.centralIn(lo,hi):lo.members.every(x=>hi.members.every(y=>M.one.members.includes(M.comm(x,y))));
    return central?'central':'abelian';
  }
  function quotientText(r){
    const [k,e,q]=r.terms;
    const phrase={central:'a central extension',abelian:'an abelian extension','':'an extension'}[extensionKind(r)];
    return m(e)+' is '+phrase+' of '+m(q)+' by <strong style="color:'+r.color+'">'+m(k)+'</strong>.';
  }
  function selectedStep(c){
    return activeRow>=0?activeRow:c.build?S.n-1:-1;
  }
  function showDescent(c){
    const host=$('sequences').querySelector('.eq-place');
    const {rows}=c;
    if(!host||!rows.length)return;
    let alignment=null;
    const r=host.getBoundingClientRect();
    if(S.zoom===1&&r.width>100&&r.height>100&&matchMedia('(min-width:761px)').matches){
      const y=rows.map(row=>{
        const node=$('lattice').querySelector('[data-sub="'+nodeId(row.hi)+'"]');
        const center=node.getScreenCTM();
        return center?center.f-r.top-5:NaN;
      });
      if(y.every(v=>v>0&&v<r.height-10))alignment={y,width:r.width-10,height:r.height-10};
    }
    const svg=Draw.equations(rows,false,selectedStep(c),alignment);
    if(c.build)for(const g of svg.querySelectorAll('[data-row]'))g.classList.toggle('future',+g.dataset.row>=S.n);
    host.replaceChildren(svg);
  }
  function diagramTeX(label){
    return btn('diagram-tex','View TeX','view-tikz','aria-label="View TeX for '+label+'"')+tool('expand-figure','expand','Expand '+label);
  }
  function descentReading(c){
    const steps=c.rows.filter(r=>!r.terminal);
    return steps.map((r,i)=>{
      const kind=extensionKind(r);
      const phrase=kind==='central'?'a central extension':kind==='abelian'?'an abelian extension':'an extension';
      const next=steps[i+1],color=next?.color||'#142531';
      const subject=i?'<strong style="color:'+r.color+'">which</strong>':m(r.hi.type);
      const line=subject+' is '+phrase+' of '+m(M.type(r.hi,r.lo))+' by <strong style="color:'+color+'">'+m(r.lo.type)+'</strong>'+(next?',':'.');
      return '<button data-row="'+r.i+'" class="clause'+(r.proposed?' proposed':'')+(r.i===selectedStep(c)&&r.i>=0?' lit':'')+'">'+
        (r.proposed?'<span class="preview-note">Preview</span>':'')+line+'</button>';
    }).join('');
  }
  function sequencePanel(c){
    const {chain,validTower,rows,build}=c;
    const side=$('sequences');
    side.innerHTML='<div class="pane-head"><h3>Building '+m(rows[0]?.hi.type||chain[0].type)+' iteratively down the series</h3>'+(rows.length?diagramTeX('descending sequences'):'')+'</div><div class="eq-place"></div><div class="reading"></div>';
    const place=side.querySelector('.eq-place');
    if(!rows.length){
      const reason=build?S.from:c.kind;
      const fix=up(reason)?'Z(G/N) = 1':(reason==='abelian'||reason==='derived')?'[H,H] = H':'[G,H] = H';
      place.innerHTML='<div class="empty">'+m(fix)+'<p>No strict step from '+m(chain[0].type)+'.</p></div>';
    }
    const primary=descentReading(c)||'<p>'+(M.G===M.one?'The trivial group needs no steps.':'This chain has no strict steps.')+'</p>';
    const issue=!validTower&&chain.find(h=>!h.normal);
    side.querySelector('.reading').innerHTML=primary+(issue?'<p class="caution">'+named(issue)+' is not normal in '+m('G')+', so the ascending quotient diagram is unavailable.</p>':'');
    showDescent(c);
  }
  function fitCaptions(){
    const strip=$('tower').querySelector('.strip'),row=$('tower').querySelector('.equations .sentence');
    if(!strip||!row)return;
    const limit=parseFloat(getComputedStyle(row).fontSize)*row.getScreenCTM().a/strip.getScreenCTM().a;
    for(const text of strip.querySelectorAll('.sentence')){
      text.style.fontSize=Math.min(+text.getAttribute('font-size'),limit)+'px';
    }
  }
  function quotientPanel(c){
    const panel=$('tower');
    panel.hidden=c.map||!prefs.seq||!c.validTower||c.chain.length<2;
    if(panel.hidden){panel.replaceChildren();return}
    const previous=panel.querySelector('.strip-scroll')?.scrollLeft||0;
    const steps=Draw.rows(M,c.chain,true);
    const kinds=steps.map(extensionKind);
    const adjective=kinds.every(k=>k==='central')?'central ':kinds.every(Boolean)?'abelian ':'';
    const target=M.type(M.G,c.chain.at(-1));
    const title='Building '+m(target)+(steps.length===1?' with '+(adjective==='central '?'a ':'an ')+adjective+'extension':' iteratively with '+adjective+'extensions');
    const diagrams=prefs.diagram?'Quotient diagrams':'Quotient lattices';
    panel.innerHTML='<div class="tower-grid"><div class="pane" id="ascending">'+
      '<div class="tower-head"><div><h2>'+title+'</h2><p>Follow each quotient up to the next row.</p></div>'+
      '<div class="zoom">'+toggle('quotients',diagrams,prefs.quotients)+diagramTeX('the ascending sequences')+'</div></div>'+
      '<div class="asc-place"></div><div class="reading"></div></div>'+
      (prefs.quotients?'<div class="pane" id="quotient-lattices"><div class="tower-head"><p>Read the diagrams from left to right.</p>'+
      '<div class="zoom">'+toggle('captions','Captions',prefs.captions)+tool('strip-minus','minus','Shrink quotient diagrams',!S.largeStrip)+
      tool('strip-plus','plus','Enlarge quotient diagrams',S.largeStrip)+diagramTeX('the quotient lattices')+'</div></div>'+
      '<div class="strip-scroll"></div></div>':'')+'</div>';
    const rows=Draw.rows(M,c.chain,true,c.symbols);
    const origin=M.type(M.G,c.chain[0]);
    rows.forEach((row,i)=>{
      const n=i+1,part=kinds.slice(0,n);
      const kind=part.every(k=>k==='central')?'central ':part.every(Boolean)?'abelian ':'';
      row.sentence=[steps[i].terms[1],' is constructible from ',origin,' with '+n+' '+kind+'extension'+(n===1?'':'s')+'.'];
    });
    const index=selectedStep(c),eq=Draw.equations(rows,true,index);
    if(c.build)for(const g of eq.querySelectorAll('[data-row]'))g.classList.toggle('future',+g.dataset.row>=S.n);
    $('ascending').querySelector('.asc-place').append(eq);
    const i=c.build?S.n-1:activeRow>=0?activeRow:c.chain.length-2;
    eq.setAttribute('aria-label',panel.querySelector('h2').textContent);
    const r=steps[i];
    $('ascending').querySelector('.reading').innerHTML='<p>'+(r?quotientText(r):'Start with '+m(M.type(M.G,c.chain[0]))+'.')+'</p>';
    if(!prefs.quotients)return;
    const strip=Draw.quotientStrip(M,c.chain,{captions:prefs.captions,types:prefs.types,layout:S.layout,diagram:prefs.diagram});
    const slot=panel.querySelector('.strip-scroll');
    strip.style.minWidth=(strip.viewBox.baseVal.width*(S.largeStrip?2.4:.89))+'px';
    if(S.largeStrip)strip.style.maxHeight='none';
    slot.append(strip);
    fitCaptions();
    slot.scrollLeft=previous;
    for(const cell of strip.querySelectorAll('[data-pair]')){
      const i=+cell.dataset.pair;
      if(i<0&&!c.build){
        for(const key of ['tabindex','role','data-pair'])cell.removeAttribute(key);
      }else cell.classList.toggle('lit',i===index&&(index>=0||c.build));
    }
  }
  function termButton(H,body,extra=''){
    return '<button data-term="'+H.id+'" class="term '+extra+'" title="'+plain(name(H))+' · order '+M.A.size/H.index+'">'+body+'</button>';
  }
  function comparePanel(){
    return '<div class="pane-head"><h3>Series</h3><span class="caption">Show on lattice</span></div><div class="track-list">'+tracks.map(k=>{
      const p=M.chains[k],done=S.n>=p.length-1;
      const desc=done?(k==='derived'?M.solvable?'Derived length '+(p.length-1):'Not solvable':M.nilpotent?'Class '+(p.length-1):'Not nilpotent'):'';
      return '<section style="--tone:'+ink[k]+'"><div class="track-head"><b>'+labels[k]+'</b>'+toggle('show-'+k,'',S.show.includes(k)).replace('<button','<button aria-label="Show '+labels[k]+'"')+'</div>'+
        '<div class="terms">'+p.map((H,i)=>termButton(H,term(k,i)+'<span>'+m(H.type)+'</span>',(i>S.n?'future ':'')+(S.focus===H?'matched':''))).join(up(k)?' ⊴ ':' ⊵ ')+'</div>'+
        '<div class="track-foot"><span>'+desc+'</span>'+btn('open-'+k,'Explore '+icon('next',14),'text-button')+'</div></section>';
    }).join('')+'</div>';
  }
  function ladderPanel(){
    const H=S.focus;
    if(!H)return '<div class="pane-head"><h3>Choose any normal subgroup '+m('N')+'</h3></div>'+
      '<div class="track-list ladders">'+
      '<section style="--tone:'+ink.upper+'"><h4>↑ Maximal central ascent</h4><div class="formula">'+m('Z/N = Z(G/N)')+'</div>'+
      '<p>Take the center of '+m('G/N')+' and lift it back to '+m('G')+'. Its preimage '+m('Z')+' is the highest subgroup you can reach from '+m('N')+' in one central step.</p></section>'+
      '<section style="--tone:'+ink.lower+'"><h4>↓ Maximal central descent</h4><div class="formula">'+m('L = [G,N]')+'</div>'+
      '<p>Take the subgroup generated by commutators of elements of '+m('G')+' with elements of '+m('N')+'. This is the smallest normal subgroup '+m('L')+' for which '+m('N/L')+' lies in the center of '+m('G/L')+'.</p></section></div>';
    const U=M.upper(H),L=M.lower(H);
    const G=m(M.G.type),quot=m(M.G.type+'/N'),center=m(M.type(U,H));
    const upText=U===H?'The center of '+quot+' is trivial. No larger subgroup gives a central ascent.':
      U===M.G?'The quotient '+quot+' is abelian, so its center is the entire quotient '+center+'. Its preimage is all of '+G+'.':
      'The center of '+quot+' is isomorphic to '+center+'. Its preimage in '+G+' is '+named(U)+', the largest possible ascent.';
    const downText=L===H?'The commutators already generate '+m('N')+'. No proper subgroup of '+m('N')+' gives a central descent.':
      L===M.one?m('N')+' already lies in the center of '+G+', so we can descend all the way to '+m('1')+'.':
      'Take '+m('K = '+name(L)+' ≅ '+L.type)+'. This is the smallest normal subgroup of '+G+' for which '+m('N/K')+' lies in the center of '+m(M.G.type+'/K')+'.';
    const row=(k,to,label,rule,extra)=>{
      const moves=M.moves(k==='upper'?'up':'down',H),count=moves.length;
      const list=S.focus&&count?'<details class="move-list"><summary>'+plural(count,k==='upper'?'possible ascent':'possible descent')+'</summary><div>'+
        moves.map(h=>'<button class="move" data-term="'+h.id+'"><span>'+named(h)+'</span>'+(h===to?'<small>Maximal</small>':'')+'</button>').join('')+'</div></details>':'';
      return '<section style="--tone:'+ink[k]+'"><h4>'+label+'</h4><div class="formula">'+m(rule)+'</div><p>'+extra+'</p>'+
        (H===to?'<span class="loop">↻ Stable at '+m(H.type)+'</span>':'<div class="step-links">'+btn('follow-'+k,'Follow to '+m(to.type)+icon('next'),'outline')+
          list+'</div>')+'</section>';
    };
    return '<div class="pane-head"><h3>Selected subgroup</h3>'+btn('focus-'+H.id,m('N = '+name(H)+(H!==M.G&&H!==M.one?' ≅ '+H.type:'')),'outline')+'</div>'+
      (S.focus&&S.arrows!=='none'?toggle('highlights','Highlight all central steps',prefs.highlights):'')+
      '<div class="track-list ladders">'+
      row('upper',U,'↑ Maximal central ascent','Z/N = Z(G/N) ≅ '+M.type(U,H),upText)+
      row('lower',L,'↓ Maximal central descent','L = [G,N] ≅ '+L.type,downText)+'</div>';
  }
  function explainKernel(){
    const {chain,rowList}=context(),r=rowList[S.n-1];
    if(!r)return;
    const {built,kernel}=M.extension(r.hi,r.lo),{A,D}=built;
    const word=x=>m(D.word(x,built.settings.notation));
    const central=built.le(kernel,A.center);
    const abelian=built.derived(kernel)===built.one;
    let proof='<p>'+quotientText(r)+'</p>'+
      '<p>Write '+m('E = '+A.type)+' and let '+m('N ≅ '+kernel.type)+' be the kernel. In this copy of '+m('E')+', the kernel is '+m(D.name(kernel,built.settings))+'.</p>';
    if(abelian)proof+='<h3>Abelian kernel</h3><p>Every pair of elements in '+m('N')+' commutes, so '+m('[N,N] = 1')+'. This is an abelian extension.</p>';
    if(central){
      proof+='<h3>Central kernel</h3><p>Every element in '+m('N')+' also commutes with every element in '+m('E')+'. In fact, '+m('N '+(kernel===A.center?'=':'<')+' Z(E) ≅ '+A.center.type)+'. This is a central extension.</p>';
    }else if(A.additional){
      proof+='<h3>Why the extension is not central</h3><p>The center of '+m('E')+' is isomorphic to '+m(A.center.type)+'. The kernel is not contained in it. In the original group, '+m('[G,H]')+' is not contained in '+m('K')+'.</p>';
    }else{
      const x=kernel.members.find(x=>!A.center.members.includes(x));
      const y=A.elements.find(y=>A.mul(x,y)!==A.mul(y,x));
      proof+='<h3>Why the extension is not central</h3><p>Take '+m('x = ')+word(x)+' in the kernel and '+m('y = ')+word(y)+' in '+m('E')+'. Their products differ.</p>'+
        '<div class="products">'+m('xy = ')+word(A.mul(x,y))+'<span>≠</span>'+word(A.mul(y,x))+m(' = yx')+'</div>'+
        '<p>Thus '+m('[E,N] ≠ 1')+'. Commuting within the kernel is a weaker condition than commuting with the whole group.</p>';
    }
    proof+='<p>In the original lattice this step goes from '+m('G/H')+' to '+m('G/K')+', with kernel '+m('H/K')+'. The two tests are '+m('[H,H] ≤ K')+' for an abelian extension and '+m('[G,H] ≤ K')+' for a central extension.</p>';
    dialog('Check the kernel',proof);
  }
  function graphPanel(c,H=hover,row=null){
    const host=$('graph');if(!host)return;
    if(S.topic==='build'){
      // The exact sequence is 1 → H/K → G/K → G/H → 1. Draw the new
      // middle group in its own Small Groups coordinates, including at K=G.
      const K=c.chain[S.n],type=M.type(M.G,K);
      const {built,kernel}=M.extension(c.chain[Math.max(0,S.n-1)],K);
      const description=!S.n?'Starting group':prefs.cosets?plural(kernel.index,'coset')+' of the kernel '+m(kernel.type)+'. Each maps to one element of '+m(M.type(M.G,c.chain[S.n-1]))+'.':'Kernel '+m(kernel.type)+' highlighted';
      host.innerHTML='<div class="pane-head"><h3>Cayley graph</h3>'+(S.n?toggle('cosets','Cosets',prefs.cosets):'')+diagramTeX('the Cayley graph')+'</div><div class="graph-place"></div><div class="reading"><p>'+m(type)+' · '+description+'</p></div>';
      const svg=Draw.cayley(built,S.n?kernel:null,prefs.cosets);
      svg.classList.add('constructed');
      host.querySelector('.graph-place').append(svg);
      return;
    }
    // The graph is always G here. For K normal in H, only the cosets
    // inside H represent H/K, even when K is not normal in G.
    if(!row&&prefs.cosets&&prefs.seq&&c.game){
      row=c.rows.find(r=>!r.terminal&&r.proposed&&(!H||H===r.lo));
      if(!row&&!H)row=c.rows.find(r=>!r.terminal&&r.lo===c.focus);
    }
    const selected=row?.lo||H||c.focus||M.G;
    let caption='Showing '+named(selected);
    if(prefs.cosets){
      const direction=side==='left'?'left':'right';
      const sets=plural(selected.index,direction+' coset')+' of '+named(selected);
      if(row&&row.hi!==M.G){
        caption='Of the '+sets+', the '+row.hi.order/selected.order+' inside '+m(row.hi.type)+' represent the elements of '+m(M.type(row.hi,selected))+'.';
        if(!selected.normal)caption+=' The kernel is normal in '+m(row.hi.type)+' but not in '+m('G')+'.';
      }else if(selected===M.G){
        caption='The whole group has just one coset. Hover over a subgroup to see its cosets.';
      }else if(selected.normal){
        caption='The '+sets+' correspond to the elements of '+m(M.type(M.G,selected))+', the quotient group.';
      }else{
        caption='The '+sets+' partition '+m(M.G.type)+'. They do not form a quotient group because the subgroup is not normal in '+m('G')+'.';
      }
    }
    host.innerHTML='<div class="pane-head"><h3>Cayley graph</h3>'+toggle('cosets','Cosets',prefs.cosets)+diagramTeX('the Cayley graph')+'</div><div class="graph-place"></div><div class="reading"><p>'+caption+'</p></div>';
    host.querySelector('.graph-place').append(Draw.cayley(M,selected,prefs.cosets));
  }
  function diagram(c){
    const stage=$('stage'),had=$('lat-place'),scroll=had?[had.scrollLeft,had.scrollTop]:[0,0];
    const anchor=S.focus||c.current||(c.build?c.focus:null)||M.G;
    const position=[M.A.key,S.kind,anchor.id,S.zoom,prefs.graph,prefs.seq,prefs.diagram,S.layout,!!S.fitAll].join('/');
    const panel=c.map||prefs.seq;
    stage.className=(panel?'with-side ':'')+(showGraph()?'with-graph':'');
    stage.classList.toggle('tall-diagram',M.A.key==='Q64'&&prefs.diagram);
    const moveLabel={composition:'Simple descent',chief:c.ascending?'Chief ascent':'Chief descent',abelian:'Abelian descent',central:c.ascending?'Central ascent':'Central descent'}[c.t];
    $('paper').className='paper moves-'+c.t+(c.t==='central'&&!c.ascending?' descending':'');
    stage.innerHTML='<div class="pane" id="lattice"><div class="pane-head">'+viewChoice()+btn('types','<span>Show </span>'+(prefs.types?(M.A.additional?'IDs':'generators'):'types'),'text-button')+'<div class="zoom">'+tool('minus','minus','Zoom out',S.zoom===1)+tool('plus','plus','Zoom in',S.zoom>=12)+diagramTeX('the subgroup lattice')+'</div></div>'+
       '<div class="sub-options">'+toggle('normals','Normal subgroups',prefs.normals)+
       (prefs.diagram?'':toggle('subClasses','Conjugacy classes',prefs.subClasses))+
       (isGame()?btn('undo',icon('undo',15)+'Undo','outline',S.path.length===1?'disabled':''):'')+'</div>'+
       '<div id="lat-place"></div>'+
       '<div class="legend">'+(c.t==='ladders'?arrowSwitches():c.t==='compare'?tracks.filter(k=>S.show.includes(k)).map(k=>'<span style="color:'+ink[k]+'">'+(k==='upper'?'↗ Ascent':k==='lower'?'↘ Descent':'↘ Derived')+'</span>').join(''):
       c.build?(prefs.seq?'Select a row to match the two readings.':'Select a term to inspect the corresponding quotient.'):c.complete?'<span class="finished-key">Completed series</span>':'<span class="current-key">Current</span>'+(c.choices.length?'<span class="choice-key">'+moveLabel+'</span>':''))+'</div>'+
       (c.t==='central'?'<div class="sub-options overlays">'+arrowSwitches()+(S.arrows!=='none'?toggle('currentOnly','Current only',prefs.currentOnly):'')+'</div>':'')+'</div>'+
       (panel?'<div class="pane" id="sequences"></div>':'')+(showGraph()?'<div class="pane" id="graph"></div>':'');
    if(prefs.diagram&&M.subs.some(h=>!h.normal)){
      $('lattice').querySelector('.legend').insertAdjacentHTML('beforeend','<span>Left subscript = class size</span>');
    }
    const lat=$('lat-place'),svg=lattice(c);
    if((c.build&&S.from==='derived')||(c.t==='abelian'&&c.current===M.G)){
      const commutator=M.derived(M.G);
      for(const node of svg.querySelectorAll('.subnode')){
        const N=byId(node.dataset.member||node.dataset.sub);
        node.dataset.quotient=!N.normal?'nonnormal':M.le(commutator,N)?'abelian':'nonabelian';
      }
    }
    lat.dataset.position=position;
    if(M.A.additional){
      const box=svg.viewBox.baseVal;
      // Keep the sequence pane aligned to the visible height of the diagram.
      const fit=Math.min(.61,(lat.clientWidth-10)/box.width);
      stage.style.setProperty('--height',Math.max(350,Math.round(box.height*fit)+10)+'px');
    }else stage.style.removeProperty('--height');
    lat.append(svg);
    if(c.t==='ladders'&&S.zoom===1){
      // Fit the arrow loops as well as the nodes, with a small clear margin.
      const b=svg.getBBox(),pad=Math.min(b.width,b.height)*.045;
      if(pad>0){
        const width=b.width+2*pad,height=b.height+2*pad;
        svg.setAttribute('viewBox',[b.x-pad,b.y-pad,width,height].join(' '));
        lat.style.setProperty('--fit-height',100*height/width+'cqw');
      }
    }
    fitDiagram(lat,svg,anchor,false);
    if(had?.dataset.position===position&&S.zoom===1&&M.A.additional&&!S.fitAll)lat.scrollLeft=scroll[0];
    if(c.map)$('sequences').innerHTML=c.t==='compare'?comparePanel():ladderPanel();
    else if(panel)sequencePanel(c);
    if(showGraph())graphPanel(c);
    quotientPanel(c);
    if(S.zoom>1){
      // The detailed Small Groups layout can be much wider than the overview.
      // Size to readable lettering first, then center the new term in the scroll area.
      const box=svg.viewBox.baseVal;
      const size=Number(svg.querySelector('[data-sub] text')?.getAttribute('font-size'))||26;
      const vw=lat.clientWidth-10,vh=lat.clientHeight-10;
      const scale=Math.max(S.zoom*Math.min(vw/box.width,vh/box.height),Math.min(46,9*S.zoom)/size);
      svg.style.width=Math.max(vw,box.width*scale)+'px';
      svg.style.height=Math.max(vh,box.height*scale)+'px';
      if(had?.dataset.position===position){
        [lat.scrollLeft,lat.scrollTop]=scroll;
      }else{
        const node=svg.querySelector('[data-sub="'+nodeId(anchor)+'"]');
        const r=node.getBoundingClientRect(),v=lat.getBoundingClientRect();
        lat.scrollLeft=r.left-v.left+(r.width-v.width)/2;
        lat.scrollTop=r.top-v.top+(r.height-v.height)/2;
      }
    }
  }
  function reading(c){
    const {t,game,complete,blocked,choices,chain,build}=c;
    let read='',notes='';
    if(game){
      if(choices.length)read='<div class="choices"><b>'+plural(choices.length,'choice')+'</b>'+choices.map(H=>
        '<button class="option" data-pick="'+H.id+'">'+named(H)+'</button>').join('')+'</div>';
      const track='<div class="trail"><b>Your series</b><span>'+(pinned&&pinned.topic===t?chain.map(H=>m(name(H))).join(' ⊵ '):types(chain))+'</span></div>';
      read+=track;
      const factorLabel=t==='chief'?'Chief factors':t==='composition'?'Composition factors':'Factors';
      if(chain.length>1)read+='<div class="trail"><b>'+factorLabel+'</b><span>'+factors(chain).map((f,i)=>'<span style="color:'+Draw.colors[i]+'">'+m(f)+'</span>').join(' , &nbsp;')+'</span></div>';
      if((t==='composition'||t==='chief')&&complete&&chain.length>1)read+=btn('pin','Keep & try another','outline');
      if(pinned&&pinned.topic===t){
        read+='<div class="kept"><b>Kept series</b><span>'+pinned.path.map(H=>m(name(H))).join(' ⊵ ')+'</span><b>'+factorLabel+'</b><span>'+pinned.factors.map(m).join(', ')+'</span>'+btn('unpin','Clear','text-button')+'</div>';
        if(complete)read+='<p>'+(pathLabel(pinned.path)===pathLabel(chain)?'You found the same chain. Try changing a choice.':'Different chains, the same factors up to order and isomorphism.')+'</p>';
      }
      const fact={composition:'Maximal normal means there is no larger proper subgroup normal in the current group. The step can cross several lattice edges.',
        chief:'Every term must be normal in the original group. A chief factor need not be simple.',
        abelian:'A descent from '+m('H')+' to '+m('N')+' has abelian quotient '+m('H/N')+' exactly when '+m('[H,H] ≤ N')+'. The derived series takes '+m('N = [H,H]')+' at each step.',
        central:'For a central step, every element of '+m('H/N')+' must commute with every element of '+m('G/N')+'. '+
          'So '+m('N')+' must contain '+m('[G,H]')+', generated by commutators '+m('ghg')+'<sup>−1</sup>'+m('h')+'<sup>−1</sup>'+' with '+m('g ∈ G')+' and '+m('h ∈ H')+'. '+
          'For an abelian step, both elements come from '+m('H')+', so it suffices that '+m('[H,H] ≤ N')+'.'}[t];
      const extensionTab=t==='abelian'||t==='central';
      notes=extensionTab?'<div class="route-theorems"><p>'+characterization(t)+'</p><p>'+fact+'</p></div>':'<p>'+fact+'</p>';
      const rebuild=complete&&chain.length>1&&c.validTower&&(t==='chief'||chain.slice(1).every((K,i)=>M.le(M.derived(chain[i]),K)));
      if(rebuild)read+=btn('rebuild','Build from this series','primary');
      if(t==='composition'||t==='chief')notes+=btn('other-game',t==='composition'?'Try a chief series':'Try a composition series','outline');
      else if(!rebuild){
        if((t==='abelian'?M.solvable:M.nilpotent)&&M.G!==M.one)notes+=btn('build-this','See the extensions','outline');
        else if(M.G!==M.one)notes+=btn('tab-compare','Compare series','outline');
      }
    }else if(build){
      const chief=S.from==='chief',a=S.from==='derived',good=chief||(a?M.solvable:M.nilpotent);
      const residue=S.from==='upper'?M.type(M.G,chain[0]):chain.at(-1).type;
      const current=M.type(M.G,chain[S.n]);
      read='<div class="trail"><b>Construction</b><span>'+chain.map((H,i)=>btn('step-'+i,m(M.type(M.G,H)),i===S.n?'now':i>S.n?'future':'')).join(' → ')+'</span></div>';
      if(!good&&!S.limit){
        read='<p class="caution">'+(a?'The group is perfect. Its commutator subgroup is the whole group, so the only abelian quotient is trivial.':S.from==='upper'?'The center is trivial. No nontrivial central ascent is possible.':'Every central descent is also an abelian descent. Here the commutator subgroup is the whole group, so neither descent is possible.')+'</p>';
      }else if(!good)read+='<p class="caution">'+(S.from==='upper'?'The remaining quotient '+m(residue)+' has trivial center. This route would have to start there instead of at 1.':'The series stabilizes at '+m(residue)+'. The construction reaches only '+m(M.type(M.G,chain.at(-1)))+', a quotient of '+m('G')+'.')+'</p>';
      else read+='<p>'+m(current)+' '+(S.n?'has been built with '+S.n+' '+(chief?'chief factor':(a?'abelian':'central')+' extension')+(S.n===1?'':'s')+'.':'is the starting group.')+'</p>';
      if(S.n)read+=btn('kernel','Check kernel','outline');
      notes=(!prefs.seq&&c.rowList.length?'<div><h3>Read the extensions in order</h3>'+c.rowList.slice().reverse().map(r=>'<p>'+quotientText(r)+'</p>').join('')+'</div>':'')+
        (!good?btn('tab-compare','Compare series','outline'):S.custom?btn('return-series','Trace your series','outline'):btn('open-'+S.from,'Trace the series','outline'));
    }else if(t==='compare'){
      const H=S.focus;
      read=H?'<div class="trail"><b>Selected</b>'+named(H)+'<span>'+tracks.flatMap(k=>M.chains[k].flatMap((h,i)=>h===H?[term(k,i)]:[])).join(' · ')+'</span>'+'</div>':
        '<p>'+m(M.G.type)+(M.solvable?' is solvable':' is not solvable')+(M.nilpotent?' and nilpotent.':M.solvable?' but not nilpotent.':' and is not nilpotent.')+'</p>';
      if(M.nilpotent){
        const n=M.chains.upper.length-1;
        notes='<div><h3>Crooked ladder theorem</h3><p>At class '+n+', the two central series have equal length. Match opposite ends to see the inclusions.</p><div class="relations">'+M.chains.lower.map((H,i)=>termButton(H,m('L_'+i+(H===M.chains.upper[n-i]?' = ':' < ')+'Z_'+(n-i)))).join('')+'</div></div>';
      }else notes='<p>The two central series can stabilize after different numbers of steps. Neither reaches the opposite end.</p>';
      notes+=btn('tab-ladders','Chutes & ladders','outline');
    }else{
      read='<div class="trail"><b>Inspect</b><select id="normal-pick" aria-label="Inspect a normal subgroup"><option value="">All normal subgroups</option>'+M.normals.map(H=>'<option value="'+H.id+'" '+(S.focus===H?'selected':'')+'>'+plain(name(H))+' · '+plain(H.type)+'</option>').join('')+'</select></div>';
      notes='<p>For normal subgroups '+m('N ≤ H')+', a central step in either direction is possible exactly when '+m('[G,H] ≤ N')+'. Equivalently, '+m('H/N ≤ Z(G/N)')+'.</p>'+btn('tab-compare','Compare series','outline');
    }
    $('readout').innerHTML='<p id="feedback" role="status" '+(notice?'':'hidden')+'>'+notice+'</p>'+read;
    $('notes').innerHTML=notes;
  }
  function render(){
    $('construction-menu').hidden=!S.menu;
    $('paper').hidden=$('notes').hidden=S.menu;
    if(S.menu){constructionMenu();save();return}
    $('construction-menu').replaceChildren();
    const c=context();
    controls(c);instruction(c);diagram(c);reading(c);
    save();
  }
  function feedback(text){
    notice=text;
    $('feedback').hidden=!text;$('feedback').innerHTML=text;
  }
  function quotientFeedback(N){
    const group=m(M.G.type),sub=m('N ≅ '+N.type);
    if(!N.normal)return sub+' is not normal in '+group+', so '+m('G/N')+' is not a quotient group.';
    const D=M.derived(M.G),quot=m('G/N ≅ '+M.type(M.G,N));
    const intro='For '+sub+', '+quot;
    if(!M.le(D,N))return intro+' is nonabelian because '+m('N')+' does not contain the commutator subgroup '+m('G′ ≅ '+D.type)+'.';
    if(N===D)return intro+' is the largest abelian quotient of '+group+'.';
    return intro+' is abelian. The derived series uses the smaller kernel '+m('G′ ≅ '+D.type)+' to give the largest abelian quotient '+m('G/G′ ≅ '+M.type(M.G,D))+'.';
  }
  function choose(H){
    const c=context();
    if(c.t==='ladders'||c.t==='compare'){
      if(c.t==='ladders'&&!H.normal){feedback('This subgroup is not normal in '+m('G')+'. The central steps are defined at normal subgroups.');return}
      S.focus=S.focus===H?null:H;
    }else if(c.build){
      const i=c.chain.indexOf(H);
      if(i<0){feedback(S.from==='derived'?quotientFeedback(H):'This subgroup is outside the selected series. Choose a term in the construction below.');return}
      S.n=i;
    }else if(c.choices.includes(H)){
      S.path.push(H);S.redo=[];
    }else{
      const K=c.current;
      let message;
      if(c.complete||c.blocked)message='Use Undo or Reset to try another path.';
      else if(H===K)message='You are here. Choose a highlighted subgroup for a strict step.';
      else if(!(c.ascending?M.le(K,H):M.le(H,K)))message='The next term must lie '+(c.ascending?'above':'below')+' the current subgroup.';
      else if(c.t==='composition')message=M.normal(H,K)?'There is an intermediate proper normal subgroup. The quotient would not be simple.':'This subgroup is not normal in the current group.';
      else if(c.t==='chief')message=H.normal?'Another subgroup normal in G lies strictly between these terms.':'This subgroup is not normal in the original group.';
      else if(c.t==='abelian'&&K===M.G)message=quotientFeedback(H);
      else if(S.guided&&c.t==='abelian'&&!H.normal)message='Choose a subgroup normal in the original group so the quotient is defined.';
      else if(c.t==='abelian')message=M.le(M.derived(K),H)?'This abelian descent is not maximal. Turn off Maximal only to take it.':'This subgroup does not contain the commutator subgroup.';
      else if(!H.normal)message='A central step requires a subgroup normal in G.';
      else if(M.moves(c.ascending?'up':'down',K).includes(H))message='This central step is not maximal. Turn off Maximal only to take it.';
      else message='This factor is not central in the required quotient.';
      feedback(message);return;
    }
    render();
  }
  function reset(){S.path=[modeStart(S.kind)];S.redo=[];S.n=0;S.focus=null}
  function next(){
    if(!isGame()){if(S.n<S.limit)S.n++;return S.n===S.limit}
    const H=S.path.at(-1),options=seriesMoves(S.kind,H);
    if(!options.length)return true;
    const preferred=S.redo.pop()||({abelian:M.derived,down:M.lower,up:M.upper}[S.kind]?.(H));
    const K=options.includes(preferred)?preferred:options[0];
    S.path.push(K);
    return seriesMoves(S.kind,K).length===0;
  }
  function replay(){
    if(timer){stop();render();return}
    if(isGame()&&!seriesMoves(S.kind,S.path.at(-1)).length){
      S.redo=S.path.slice(1).reverse();S.path=S.path.slice(0,1);
    }else if(!isGame()&&S.n===S.limit)reset();
    timer=setInterval(()=>{
      hover=null;activeRow=-1;
      if(next())stop();
      render();
    },1450);
    render();
  }
  const optionChecked=k=>k==='index'||k==='order'?!prefs[k]:prefs[k];
  function settings(){
    const layouts=Series.groupGeometry.latticeLayouts(M.A.key);
    dialog('Display options','<div class="settings">'+
      [['types','Label subgroups by type'],['fade','Fade the part of the lattice left behind'],['index','Hide index'],['order','Hide order'],['symbols','Symbolic labels in exact sequences']].map(([k,label])=>toggle(k,label,optionChecked(k))).join('')+
      (layouts.length>1?'<label>Layout <select id="layout">'+layouts.map(l=>'<option value="'+l+'" '+(S.layout===l?'selected':'')+'>'+l+'</option>').join('')+'</select></label>':'')+'</div>'+
      '<p>Symbolic labels use primes for the derived series, '+m('Z_i')+' and '+m('L_i')+' for the two central series, and indexed terms for other chains.</p>'+btn('close','Done','primary'));
  }
  function exportFile(tex){
    const svgs=[...$('paper').querySelectorAll('svg.figure')];
    const run=index=>{
      const svg=svgs[index],name=M.A.key+'-'+S.kind+'-'+(svg?svg.closest('.pane').id:'all');
      if(tex){viewTikZ(svg,name);return}
      const link=document.createElement('a');
      const frame=AnimationExport.snapshot(index<0?svgs:[svg]);
      const body='<svg xmlns="http://www.w3.org/2000/svg" width="'+frame.w+'" height="'+frame.h+'" viewBox="0 0 '+frame.w+' '+frame.h+'"><style><![CDATA['+animationStyles+' svg:root{background:transparent}]]></style>'+frame.body+'</svg>';
      link.href=URL.createObjectURL(new Blob([body],{type:'image/svg+xml'}));
      link.download=name+'.svg';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    if(svgs.length===1){run(0);return}
    dialog(tex?'View TeX':'Download SVG','<div id="file-options">'+(tex?'':btn('file-all','All diagrams','outline'))+svgs.map((svg,i)=>btn('file-'+i,svg.getAttribute('aria-label'),'outline')).join('')+'</div>');
    $('file-options').onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      $('dialog').close();run(b.dataset.do==='file-all'?-1:+b.dataset.do.slice(5));
    };
  }
  function movie(){
    stop();
    const prior=S,frames=[];
    hover=null;activeRow=-1;
    try{
      S={...S,redo:S.path.slice(1).reverse(),path:S.path.slice(0,1),n:0,focus:null,zoom:1};
      const ladder=S.topic==='ladders';
      const steps=ladder?2:isGame()?prior.path.length-1:S.limit;
      for(let i=0;i<=M.A.size+2;i++){
        if(ladder){S.arrows=['lower','upper','both'][i];S.focus=prior.focus}
        const c=context();
        diagram(c);
        frames.push(AnimationExport.snapshot($('paper').querySelectorAll('svg.figure'),$('paper').querySelectorAll('.track-list .terms,.track-list .track-head b,.reading p')));
        if(i>=steps&&(steps||!c.game||!c.choices.length))break;
        next();
      }
    }finally{S=prior;render()}
    return {name:M.A.key+'-'+S.kind,duration:Math.max(1,frames.length-1)*1300,frame:t=>frames[Math.round(t*(frames.length-1))]};
  }
  async function copy(){
    const link=location.href;
    try{await navigator.clipboard.writeText(link);feedback('Link copied.')}
    catch{dialog('Copy link','<input class="copy" aria-label="Link to this view" readonly>');const el=$('dialog').querySelector('input');el.value=link;el.select()}
  }
  function switchMode(kind,extra={}){
    if(S.guided&&topic(kind)===S.topic)extra.guided=1;
    if(S.topic==='central'&&topic(kind)==='central')extra.arrows=S.arrows;
    start(M.A.key,kind,new URLSearchParams(extra));
  }
  function action(act,trigger){
    if(act==='play'){replay();return}
    stop();
    if(act!=='expand-figure'){hover=null;notice='';activeRow=-1}
    if(act==='close'){$('dialog').close();return}
    if(act==='expand-figure'){
      const panel=trigger.closest('.pane');
      if(!panel)return;
      const source=panel.querySelector('svg.figure');
      if(!source)return;
      const svg=panel.id==='sequences'&&source.matches('.equations')?
        Draw.equations(context().rows,false,selectedStep(context())):source.cloneNode(true);
      const box=svg.viewBox.baseVal;
      const label=svg.querySelector('.subnode text,.sequence text,text');
      const font=Number(label?.getAttribute('font-size'))||22;
      const fit=Math.min((innerWidth*.96-60)/box.width,(innerHeight*.96-130)/box.height);
      const scale=Math.max(source.getScreenCTM().a*1.25,22/font,Math.min(32/font,fit));
      svg.style.width=Math.ceil(box.width*scale)+'px';
      svg.style.height=Math.ceil(box.height*scale)+'px';
      for(const n of svg.querySelectorAll('[tabindex],[role=button]')){
        n.removeAttribute('role');n.removeAttribute('tabindex');
      }
      const title=panel.querySelector('h2,h3')?.innerHTML||({
        'quotient-lattices':'Quotient diagrams','overview-cayley':'Cayley graph'
      })[panel.id]||'Subgroup '+(prefs.diagram?'diagram':'lattice')+' of '+m(M.G.type);
      dialog(title,'<div class="expanded-figure" tabindex="0">'+svg.outerHTML+'</div>',true);
      const scroller=$('dialog').querySelector('.expanded-figure');
      if(svg.matches('.lattice'))scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)/2;
      if(panel.id==='sequences')scroller.scrollLeft=scroller.scrollWidth;
      return;
    }
    if(act==='fit-diagram'){
      S.fitAll=!S.fitAll;
      if(S.menu)overviewFigures();else render();
      return;
    }
    if(act==='properties'){groupProperties();return}
    if(act==='overview-graph'){
      const selected=S.inspected;
      hideOverviewGraph=!hideOverviewGraph;
      overviewFigures();
      if(selected)inspectOverview(selected);
      return;
    }
    if(act==='series-count'){
      const info=seriesInfo(S.topic,S.kind==='chiefUp');
      dialog(info.name+' series of '+m(M.G.type),'<div class="series-summary"><b>'+info.count+'</b>'+info.breakdown+'</div>');return;
    }
    if(act==='help'){help();return}
    if(act==='groups'){dialog('Groups',directory(),true);fillList($('dialog'));$('dialog').querySelector('.group-filter').focus();return}
    if(['family','order','rich','classes'].includes(act)&&(!$('dialog').open||$('dialog').querySelector('.directory-head'))){
      sort=act;
      if(browseView==='names'){
        nameSort=act;
        if(act==='rich'||act==='classes')visualSort=act;
      }else if(browseView==='cayley')graphSort=act;
      else visualSort=act;
      refreshDirectories();return;
    }
    if(act==='see-diagrams')act='diagrams';
    if(['names','lattices','diagrams','cayley'].includes(act)){
      browseView=act;
      sort=act==='names'?nameSort:act==='cayley'?graphSort:visualSort;
      refreshDirectories();return;
    }
    if(Object.hasOwn(collections,act)){collection=act;refreshDirectories();return}
    if(act==='gap-ids'){
      showGapIds=!showGapIds;
      try{localStorage.setItem('group-extensions.gap-ids',showGapIds?'1':'0')}catch{}
      refreshDirectories();
      if(S)$('group-head').innerHTML=groupHeading();
      return;
    }
    if(act==='with-cayley'){withCayley=!withCayley;refreshDirectories();return}
    if(act==='nonabelian-only'){nonabelianOnly=!nonabelianOnly;refreshDirectories();return}
    if(act==='clear-filters'){
      collection='everything';nonabelianOnly=false;withCayley=false;
      groupFilter='all';filters.derivedLength=filters.nilpotencyClass='';refreshDirectories();return;
    }
    if(act==='side'){
      const option=(hand,title,note,first,result,step,coset)=>btn('side-'+hand,
        '<strong>'+title+'</strong><span>'+note+'</span>'+
        '<span>Apply '+m(first)+' first, so '+m('(123)(23) = '+result)+'.</span>'+
        '<span>Cayley graph '+m(step)+'</span><span>Cosets '+m(coset)+'</span>',
        'outline product-order','aria-pressed="'+(side===hand)+'"');
      dialog('How to read products',
        option('right','Left-to-right','The <em>Visual Algebra</em> default. Apply the leftmost factor first.',
          '(123)','(13)','x ↦ xg','Hx ↦ Hxg')+
        option('left','Right-to-left','The usual convention for function composition. Apply the rightmost factor first.',
          '(23)','(12)','x ↦ gx','xH ↦ gxH'));
      return;
    }
    const [key,arg]=act.split('-');
    if(key==='side'){
      $('dialog').close();side=arg;
      try{localStorage.setItem('group-extensions.side',side)}catch{}
      if(S)start(M.A.key,S.kind,new URLSearchParams(serial().split('?')[1]));else home();return
    }
    if(key==='exploreLadders'){navigate(M.A.key,'ladders',{focus:arg});return}
    if(key==='tab'){
      const kind=modes[arg][0];
      if(S&&arg===S.topic&&arg!=='build')return;
      navigate(S?M.A.key:starters[arg],kind);return
    }
    if(!S)return;
    if(key==='inspect'&&S.menu){
      const H=byId(arg);
      inspectOverview(H===S.inspected?null:H);return;
    }
    if(key==='view')prefs.diagram=M.A.diagramOnly||arg==='diagram';
    if(key==='view'&&S.menu){overviewFigures();save();return}
    if(key==='mode'){
      if(S.topic==='central'&&tracks.includes(S.kind))switchMode(arg==='up'?'upper':'lower');
      else if(arg!==S.kind)switchMode(arg);
      return;
    }
    if(act==='construction'){window.scrollTo(0,0);switchMode('build',{menu:1});return}
    if(act==='finish'){
      if(isGame()){while(context().choices.length)next()}
      else S.n=S.limit;
      render();return;
    }
    if(['from','why','try','sample'].includes(key)){
      prefs.seq=true;window.scrollTo(0,0);
      if(key==='try')switchMode(arg,{guided:1});
      else if(key==='sample')switchMode(arg,{guided:1,path:pathLabel(exampleSeries(arg))});
      else switchMode('build',key==='why'?{from:arg}:{from:arg,n:0});
      return;
    }
    if(key==='open'){switchMode(arg,{path:pathLabel(M.chains[arg])});return}
    if(key==='show'){
      if(S.show.includes(arg)&&S.show.length===1){feedback('Keep at least one series visible.');return}
      S.show=S.show.includes(arg)?S.show.filter(k=>k!==arg):S.show.concat(arg);
    }
    if(key==='step')S.n=+arg;
    if(key==='arrow'){
      const expanded=[...document.querySelectorAll('.move-list')].map(d=>d.open);
      const other=arg==='upper'?'lower':'upper';
      S.arrows=arrowOn(arg)?(arrowOn(other)?other:'none'):(arrowOn(other)?'both':arg);
      render();
      document.querySelectorAll('.move-list').forEach((d,i)=>d.open=!!expanded[i]);
      return;
    }
    if(key==='focus')S.focus=byId(arg);
    if(key==='follow'&&S.focus)S.focus=M[arg](S.focus);
    if(key==='file')return;
    if(Object.hasOwn(prefs,act)){
      prefs[act]=!prefs[act];
      if($('dialog').open)$('dialog').querySelector('[data-do="'+act+'"]').setAttribute('aria-checked',optionChecked(act));
    }
    switch(act){
      case 'maximal':{
        const nextKind=({up:'upper',upper:'up',down:'lower',lower:'down',abelian:'derived',derived:'abelian'})[S.kind];
        const oldLength=S.path.length;
        switchMode(nextKind,{path:pathLabel(S.path)});
        if(S.path.length<oldLength)feedback('Returned to the last term reached entirely by maximal steps.');
        return;
      }
      case 'other-game':switchMode(S.topic==='composition'?'chiefUp':'composition');return;
      case 'rebuild':{
        const chain=context().chain;
        const central=chain.slice(1).every((K,i)=>M.le(M.lower(chain[i]),K));
        switchMode('build',{from:S.topic==='chief'?'chief':S.topic!=='abelian'&&central?'lower':'derived',series:pathLabel(chain),n:0});return;
      }
      case 'return-series':switchMode(S.from==='chief'?'chief':S.from==='derived'?'abelian':'down',{path:pathLabel(S.custom)});return;
      case 'build-this':switchMode('build',{from:S.topic==='abelian'?'derived':up(S.kind)?'upper':'lower'});return;
      case 'all':S.focus=null;break;
      case 'next':next();break;
      case 'undo':if(isGame()&&S.path.length>1)S.redo.push(S.path.pop());else if(!isGame())S.n=Math.max(0,S.n-1);break;
      case 'pin':{const {chain,t}=context();pinned={path:chain.slice(),factors:factors(chain),topic:t};reset();break}
      case 'unpin':pinned=null;break;
      case 'reset':reset();if(S.topic==='ladders')S.arrows='both';break;
      case 'strip-plus':case 'strip-minus':{
        S.largeStrip=act==='strip-plus';
        quotientPanel(context());
        return;
      }
      case 'plus':S.zoom=Math.min(12,S.zoom*1.6);break;
      case 'minus':S.zoom=Math.max(1,S.zoom/1.6);break;
      case 'expand':document.body.classList.toggle('expanded');break;
      case 'tex':case 'svg':exportFile(act==='tex');return;
      case 'settings':settings();return;
      case 'kernel':explainKernel();return;
      case 'copy':copy();return;
    }
    render();
  }
  function preview(H){
    if(hover===H||$('lattice').querySelector('.spotlight'))return;
    hover=H;
    const c=context();
    document.querySelectorAll('#lattice [data-sub],.option').forEach(g=>g.classList.toggle('proposal',!!H&&(g.dataset.sub===nodeId(H)||g.dataset.pick===H.id)));
    if(prefs.seq&&c.game){
      const clear=activeRow>=0;
      activeRow=-1;
      sequencePanel(c);
      if(clear)quotientPanel(c);
      for(const node of $('lattice').querySelectorAll('.linked'))node.classList.remove('linked');
    }
    if(showGraph()&&!c.build)graphPanel(c,H);
  }
  function markRow(index){
    activeRow=index;
    const c=context(),row=c.rows.find(r=>r.i===index);
    if(!row||row.proposed)return;
    for(const g of $('paper').querySelectorAll('[data-row],[data-pair]')){
      g.classList.toggle('lit',+(g.dataset.row??g.dataset.pair)===index);
    }
    for(const g of $('lattice').querySelectorAll('[data-sub]'))g.classList.toggle('linked',[nodeId(row.hi),nodeId(row.lo)].includes(g.dataset.sub));
    const host=$('ascending');
    if(host){
      const real=Draw.rows(M,[row.hi,row.lo],true)[0];
      host.querySelector('.reading p').innerHTML=quotientText({...real,color:row.color});
    }
    const cell=$('tower').querySelector('.quotient-cell.lit');
    if(cell){
      const slot=cell.closest('.strip-scroll'),box=slot.getBoundingClientRect(),r=cell.getBoundingClientRect();
      if(r.left<box.left||r.right>box.right)slot.scrollLeft+=r.left-box.left+(r.width-box.width)/2;
    }
    if(showGraph()&&!c.build)graphPanel(c,row.lo,row.terminal?null:row);
  }
  document.addEventListener('focusin',e=>{
    if(!e.target.closest('#related'))$('related').open=false;
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('#related summary'))$('related').open=false;
    const target=e.target.closest('[data-do],[data-sub],[data-term],[data-pick],[data-row],[data-pair],a[href^="#"]');
    if(!target||target.closest('.thumb'))return;
    if(target.matches('a')){
      if(target.closest('#landing .starter')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
        const open=[...$('landing').querySelectorAll('details[open]')].map(el=>el.dataset.series);
        history.replaceState({examples:{open,y:window.scrollY}},'',location.href);
      }
      if(target.dataset.group&&browseView==='cayley'&&!e.metaKey&&!e.ctrlKey)hideOverviewGraph=false;
      if(target.dataset.group&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&target.hash!==location.hash){
        const modal=$('dialog').open;
        history.replaceState({chooser:{collection,nonabelianOnly,withCayley,groupFilter,browseView,visualSort,graphSort,nameSort,sort,
          filters,modal,key:target.dataset.group,y:modal?$('dialog').scrollTop:window.scrollY}},'',location.href);
      }
      if($('dialog').open)$('dialog').close();
      if(target.hash===location.hash){e.preventDefault();route()}
      return;
    }
    if(target.dataset.do==='diagram-tex'){
      stop();
      const pane=target.closest('.pane');
      viewTikZ(pane.querySelector('svg.figure'),M.A.key+'-'+S.kind+'-'+pane.id);
      return;
    }
    if(target.dataset.do){
      const running=!!timer;
      action(target.dataset.do,target);
      if(running&&!timer&&S&&$('controls').querySelector('[data-do="play"]')?.textContent==='Pause')controls(context());
      return;
    }
    if(!S)return;
    const previousRow=activeRow;
    stop();notice='';hover=null;activeRow=-1;
    if(target.dataset.row!==undefined||target.dataset.pair!==undefined){
      const c=context(),i=+(target.dataset.row??target.dataset.pair);
      const spotlight=!!target.closest('#sequences');
      const svg=$('lat-place').querySelector('svg.figure');
      const restore=spotlight&&previousRow===i&&svg?.classList.contains('spotlight');
      svg?.classList.remove('spotlight');
      if(target.classList.contains('proposed'))choose(c.proposal);
      else if(restore)render();
      else if(i<0){
        if(c.build)S.n=0;
        render();
      }else{
        if(c.build){S.n=i+1;render()}
        markRow(i);
        if(spotlight){
          const diagram=$('lat-place').querySelector('svg.figure');
          diagram.classList.add('spotlight');
          for(const edge of diagram.querySelectorAll('.cover')){
            edge.classList.toggle('selected-cover',edge.dataset.interval===String(i));
          }
        }
      }
    }else if(target.dataset.sub&&prefs.diagram){
      const legal=context().choices.filter(h=>h.rep===target.dataset.sub);
      if(legal.length>1){
        const current=context().current;
        let explanation='This node represents a conjugacy class. Choose one of the '+legal.length+' available copies of '+m(legal[0].type)+'.</p>';
        if(S.kind==='composition'){
          const next=[...new Set(M.moves('composition',legal[0]).map(h=>h.type))].map(t=>m(t));
          explanation+='<p>Each is maximal normal in '+named(current)+' and gives quotient '+m(M.type(current,legal[0]))+'. '+
            (M.A.key==='Q8rtC81'&&current.id==='h13'?'Each uses a different '+m('C_4')+' inside '+m('Q_8')+'. ':'')+
            'You choose the actual subgroup. Conjugation matches the possible continuations, so the same sequences of group types are possible from each choice.'+
            (next.length?' The next subgroup can be '+next.join(' or ')+'.':'')+'</p>';
        }
        dialog('Choose a subgroup','<p>'+explanation+'<div class="choices">'+
          legal.map(h=>'<button class="option" data-pick="'+h.id+'">'+named(h)+'</button>').join('')+'</div>');
      }else choose(byId(target.dataset.member));
    }else{
      if(target.closest('#dialog'))$('dialog').close();
      choose(byId(target.dataset.pick||target.dataset.sub||target.dataset.term));
    }
  });
  for(const event of ['pointerover','focusin','pointerout','focusout'])document.addEventListener(event,e=>{
    if(!S||timer||e.pointerType==='touch'||!e.target.closest)return;
    const item=e.target.closest('#explorer [data-pick],#explorer [data-sub],#explorer [data-term]');
    if(!item||item.contains(e.relatedTarget))return;
    const entering=event==='pointerover'||event==='focusin';
    preview(entering?byId(item.dataset.pick||item.dataset.member||item.dataset.sub||item.dataset.term):null);
  });
  document.addEventListener('change',e=>{
    if(e.target.matches('.group-filter')){groupFilter=e.target.value;refreshDirectories()}
    if(e.target.dataset.metric){filters[e.target.dataset.metric]=e.target.value;refreshDirectories()}
    if(e.target.id==='normal-pick'){S.focus=byId(e.target.value);render()}
    if(e.target.id==='layout'){S.layout=e.target.value;render()}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&$('related').open){
      $('related').open=false;$('related').querySelector('summary').focus();return;
    }
    if(e.key==='Escape'&&document.body.classList.contains('expanded')&&!document.querySelector('dialog[open]'))action('expand');
    if(['Enter',' '].includes(e.key)&&e.target.matches('g[role="button"]')){
      e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      if(!S?.menu&&!$('explorer').hidden&&!$('dialog').open)$('explorer').querySelector('.eligible,[data-do="reset"]:enabled')?.focus();
    }
  });
  $('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))$('dialog').close()});
  window.addEventListener('hashchange',route);
  route();
  const refreshAlignment=()=>{
    if(S&&!S.menu&&!$('tower').hidden)fitCaptions();
    if(S&&!S.menu&&prefs.seq&&!context().map)showDescent(context());
  };
  matchMedia('(max-width:760px)').addEventListener('change',()=>{
    if(S&&!S.menu&&!$('tower').hidden)quotientPanel(context());
  });
  new ResizeObserver(refreshAlignment).observe($('stage'));
  window.addEventListener('resize',refreshAlignment);
  document.fonts.ready.then(()=>{
    if(S&&!S.menu&&prefs.seq&&!context().map){sequencePanel(context());quotientPanel(context())}
  });
})();
