// Use the Small Groups diagrams unchanged as the geometry layer. Decorations
// belong to this view only, and are included in SVG, TeX and movie exports.
const Draw=(()=>{
  const {Diagrams:D}=Series;
  const colors=['#dc302a','#194cd6','#b025ed','#009b2c','#ed7000','#008997','#bc336e'];
  const ink={upper:'#134be0',lower:'#e22c26',derived:'#208234'};
  const math=D.math,plain=D.plain;
  const svgNS='http://www.w3.org/2000/svg';
  // KaTeX's prime glyph is drawn on the baseline for use in a superscript.
  const svgMath=str=>D.typeset(str,true).replace(/′+/g,
    '<tspan font-size="74%" dy="-.55em">$&</tspan><tspan dy=".407em">​</tspan>');
  function parse(source){
    const template=document.createElement('template');
    template.innerHTML=source;
    return template.content.firstElementChild;
  }
  function shape(parent,tag,attrs){
    const el=document.createElementNS(svgNS,tag);
    for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
    parent.append(el);
    return el;
  }
  const num=v=>Math.round(v*100)/100;
  // Compare complete curves, including the final approach to a shared node.
  // Mere proximity at a crossing is less serious than superposed arrowheads.
  function conflict(p,q,w){
    if(p.right+6*w<q.left||q.right+6*w<p.left||p.bottom+6*w<q.top||q.bottom+6*w<p.top)return 0;
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const shared=p.a===q.a||p.a===q.b||p.b===q.a||p.b===q.b;
    let score=0;
    if(shared){
      for(const [a,u] of [[p.a,p.start],[p.b,p.end]])for(const [b,v] of [[q.a,q.start],[q.b,q.end]]){
        if(a!==b)continue;
        const d=Math.hypot(u[0]-v[0],u[1]-v[1])/w;
        const gap=u===p.end&&v===q.end?5:3;
        score+=Math.max(0,gap-d)**2*3;
      }
    }
    const A=p.path,B=q.path;
    for(let i=1;i<A.length;i++){
      const a=A[i-1],b=A[i];
      let near=Infinity;
      for(let j=1;j<B.length;j++){
        const c=B[j-1],d=B[j];
        if(Math.max(a[0],b[0])+3*w<Math.min(c[0],d[0])||Math.max(c[0],d[0])+3*w<Math.min(a[0],b[0])||
           Math.max(a[1],b[1])+3*w<Math.min(c[1],d[1])||Math.max(c[1],d[1])+3*w<Math.min(a[1],b[1]))continue;
        if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0){
          const nearTip=i>=A.length-2||j>=B.length-2;
          return score+(shared?500:nearTip?110:36);
        }
        const x=d[0]-c[0],y=d[1]-c[1],t=Math.max(0,Math.min(1,((b[0]-c[0])*x+(b[1]-c[1])*y)/(x*x+y*y||1)));
        near=Math.min(near,(b[0]-c[0]-x*t)**2+(b[1]-c[1]-y*t)**2);
      }
      if(near<9*w*w)score+=3*(1-near/(9*w*w));
    }
    return score;
  }
  function routes(nodes,w,box,count){
    const jobs=[],dense=count>80;
    const obstacles=[...nodes.values()];
    function register(a,b,choices,paint){
      const margin=Math.max(...choices.map(q=>q.reach));
      const near=obstacles.filter(o=>o!==a&&o!==b&&
        Math.abs(o.x-(a.x+b.x)/2)<Math.abs(a.x-b.x)/2+margin+o.rx+3*w&&
        Math.abs(o.y-(a.y+b.y)/2)<Math.abs(a.y-b.y)/2+margin+o.ry+3*w);
      const steps=dense?10:Math.min(36,Math.max(12,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(6*w))));
      for(const q of choices){
        q.a=a;q.b=b;q.path=[];q.left=q.top=Infinity;q.right=q.bottom=-Infinity;
        for(let i=0;i<=steps;i++){
          const t=i/steps,u=1-t;
          const coord=j=>q.p?u**3*q.start[j]+3*u*u*t*q.p[j]+3*u*t*t*q.c[j]+t**3*q.end[j]:
            u*u*q.start[j]+2*u*t*q.c[j]+t*t*q.end[j];
          const x=coord(0),y=coord(1);
          q.path.push([x,y]);
          q.left=Math.min(q.left,x);q.right=Math.max(q.right,x);
          q.top=Math.min(q.top,y);q.bottom=Math.max(q.bottom,y);
          if(x<box.x+w||y<box.y+w||x>box.x+box.width-w||y>box.y+box.height-w)q.bias+=300;
          for(const o of near){
            const d=((x-o.x)/(o.rx+2*w))**2+((y-o.y)/(o.ry+2*w))**2;
            // Stacked subscripts and superscripts fill the corners of the label.
            if(d<1)q.bias+=o.stacked?260+550*(1-d):60+180*(1-d);
          }
        }
      }
      choices.sort((p,q)=>p.bias-q.bias);
      jobs.push({choices:dense?choices.slice(0,3):choices,selected:choices[0],paint});
    }
    register.finish=()=>{
      // Revisit earlier decisions after neighboring arrows have been placed.
      for(let pass=0;pass<(dense?1:5);pass++){
        let changed=false;
        for(const job of jobs){
          let best=Infinity,win=job.selected;
          for(const p of job.choices){
            let score=p.bias;
            if(score>=best)break;
            for(const other of jobs){
              if(other!==job)score+=conflict(p,other.selected,w);
              if(score>=best)break;
            }
            if(score<best){win=p;best=score}
          }
          if(job.selected!==win){job.selected=win;changed=true}
        }
        if(!changed)break;
      }
      for(const job of jobs)job.paint(job.selected);
    };
    return register;
  }
  function arrow(layer,a,b,color,w,kind,shift,route){
    const choices=[];
    if(a===b){
      const r=Math.max(w*3,Math.min(a.rx*.7,9*w));
      const angle=kind==='upper'?-Math.PI/2:kind==='derived'?Math.PI:Math.PI/2;
      for(const offset of [0,-1,1,-2,2,-3,3,4]){
        const t=angle+offset*Math.PI/4,x=Math.cos(t),y=Math.sin(t);
        const radius=1/Math.hypot(x/a.rx,y/a.ry);
        const point=(u,v)=>[num(a.x+x*(radius+u*r)-y*v*r),num(a.y+y*(radius+u*r)+x*v*r)];
        choices.push({start:point(.08,-.3),end:point(.08,.3),p:point(1.8,-1.1),c:point(1.8,1.1),
          reach:radius+3*r,bias:Math.abs(offset)});
      }
    }else{
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      const bend=shift||Math.min(.19*len,w*16);
      const max=Math.min(.62*len,100*w);
      for(const factor of [1,-1,1.25,-1.25,1.6,-1.6,2.2,-2.2,3,-3,4,-4,6,-6,.65,-.65]){
        const d=Math.sign(factor*bend)*Math.min(max,Math.abs(factor*bend));
        const c=[(a.x+b.x)/2-dy*d/len,(a.y+b.y)/2+dx*d/len];
        const trim=p=>{
          const x=c[0]-p.x,y=c[1]-p.y;
          const f=Math.min(.89,1/Math.hypot(x/(p.rx+w),y/(p.ry+w)));
          return [num(p.x+f*x),num(p.y+f*y)];
        };
        choices.push({start:trim(a),end:trim(b),c,reach:Math.abs(d),bias:(factor<0?10:0)+(Math.abs(factor)<1?5:0)+Math.abs(d)/w*.29});
      }
    }
    route(a,b,choices,({start,end,p,c})=>{
      const pen='M'+start+(p?' C'+p+' ':' Q')+c.map(num)+' '+end;
      const theta=Math.atan2(end[1]-c[1],end[0]-c[0]);
      const side=s=>[num(end[0]-w*4.15*Math.cos(theta+s*.42)),num(end[1]-w*4.15*Math.sin(theta+s*.42))];
      const g=shape(layer,'g',{'data-from-sub':a.id,'data-to-sub':b.id,'data-kind':kind,fill:'none',stroke:color,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'});
      shape(g,'path',{d:pen});
      shape(g,'polyline',{points:[side(-1),end,side(1)].join(' ')});
    });
  }
  // Paint highlighted covers last within the edge layer, below labels and rings.
  function raiseCovers(svg,selector){
    const anchor=svg.querySelector('.cover:last-of-type');
    if(anchor)anchor.after(...svg.querySelectorAll(selector));
  }
  function lattice(M,o){
    const {A,D,le}=M,options={...M.settings,...o.settings};
    const svg=parse(D.lattice(options)),nodes=new Map();
    const box=svg.viewBox.baseVal;
    const unit=Math.min(box.width/540,box.height/395);
    const nominal=+(svg.querySelector('[data-sub] text')?.getAttribute('font-size')||0);
    const w=Math.max(.9,Math.min(nominal?nominal*.083:Infinity,unit*(M.subs.length>80&&!options.diagram?1.2:1.85)));
    const dense=svg.querySelectorAll('[data-sub]').length>=45&&!A.additional;
    const opacity=M.subs.length>250?.075:M.subs.length>95?.24:.48;
    const steps=o.steps||[],choices=o.choices||[],path=o.path||[],arrows=o.arrows||[];
    const inPlay=H=>!o.current||!o.fade||(o.ascending?le(o.current,H):le(H,o.current));
    // Project actual subgroups and covers onto their classes only for display.
    // A path or legal move can use a different conjugate from the catalog rep.
    const members=h=>options.diagram?h.conjugates.map(id=>A.byId[id]):[h];
    const key=h=>options.diagram?h.rep:h.id;
    const relevant=new Set(arrows.flatMap(a=>[a.from,a.to]));
    const central=o.central||new Map();
    for(const h of central.keys())relevant.add(h);
    for(const element of svg.querySelectorAll('[data-sub]')){
      const id=element.dataset.sub,rep=A.byId[id],group=members(rep);
      const H=options.diagram?([o.current,o.focus,...path,...choices].find(h=>h&&h.rep===id)||group.find(inPlay)||rep):rep;
      if(options.diagram){
        element.dataset.member=H.id;
        if(H!==rep){
          const label=D.name(H,options);
          element.setAttribute('aria-label','Conjugacy class of size '+group.length+', '+plain(label)+', '+plain(H.type));
          const text=element.querySelector('text');
          if(!options.types&&text)text.innerHTML=D.typeset('_'+group.length+label,true);
        }
      }
      const t=element.transform.baseVal.getItem(0).matrix;
      const target=element.querySelector('.target');
      const pad=o.arrowPadding||1;
      const rx=pad*(+target.getAttribute('width')/2),ry=pad*(+target.getAttribute('height')/2-2);
      const dot=element.querySelector('.sub-dot');
      if(dot)dot.setAttribute('r',H===o.current||o.choices?.includes(H)?240:75);
      const stacked=!!element.querySelector('text tspan[dx]');
      nodes.set(H,{x:t.e,y:t.f,stacked,rx:dot?+dot.getAttribute('r'):rx,ry:dot?+dot.getAttribute('r'):ry,id});
      const title=document.createElementNS(svgNS,'title');
      title.textContent=element.getAttribute('aria-label')+(H.normal?', normal in G':'');
      element.prepend(title);
      const step=steps.find(r=>group.some(h=>h!==r.lo&&le(r.lo,h)&&le(h,r.hi)));
      const active=path.includes(H),choice=choices.includes(H);
      if(step&&(!o.ascending||inPlay(H)||o.build)){
        element.classList.add('interval-node');
        element.style.setProperty('--tone',step.color);
      }
      if(active)element.classList.add('on-chain');
      if(active&&o.complete)element.classList.add('finished');
      if(H===o.current||H===o.focus)element.classList.add('standing');
      if(choice)element.classList.add('eligible');
      if(central.has(H)){
        const kind=central.get(H);
        element.classList.add('central-'+kind);
        title.textContent+=kind==='upper'?', central ascent':', central descent';
        element.setAttribute('aria-label',title.textContent);
      }
      if(o.normals&&H.normal)element.classList.add('normal');
      if(o.map&&!relevant.has(H)&&H!==o.focus||!o.map&&!choice&&H!==o.current&&
          ((!inPlay(H)&&(!active||o.ascending))||(o.build&&!step&&!active)))element.classList.add('faded');
      if(o.map&&relevant.has(H))element.classList.add('endpoint');
      if(o.preview&&key(o.preview)===id)element.classList.add('proposal');
      if(o.mode==='ladders'&&!H.normal)element.classList.add('nonnormal');
      if(o.mode==='compare'&&H===o.focus)element.classList.add('standing');
      element.setAttribute('aria-pressed',String(H===o.current||H===o.focus));
      element.style.setProperty('--weight',num(w));
      if(choice)element.setAttribute('aria-label',title.textContent+', available move');
    }
    for(const line of svg.querySelectorAll('.cover')){
      const H=A.byId[line.dataset.top],K=A.byId[line.dataset.bottom];
      // A central interval contains every intermediate subgroup and cover.
      if(central.size&&((central.get(H)==='upper'&&(K===o.focus||central.get(K)==='upper'))||
          (central.get(K)==='lower'&&(H===o.focus||central.get(H)==='lower')))){
        line.classList.add('central-'+(H===o.focus?'lower':central.get(H)));
        line.style.strokeWidth=num(1.5*w);
        continue;
      }
      const covers=options.diagram?members(K).flatMap(k=>k.over.map(id=>A.byId[id]).filter(h=>h.rep===H.id).map(h=>[h,k])):[[H,K]];
      const live=covers.some(([h,k])=>inPlay(k)&&inPlay(h));
      const step=steps.find(r=>covers.some(([h,k])=>le(h,r.hi)&&le(r.lo,k)));
      if(step){
        line.dataset.interval=step.i;
        line.style.strokeWidth=num(1.6*w);
      }
      if(step&&(!o.ascending||o.build||inPlay(K))){
        line.style.stroke=step.color;

        if(dense&&step.lo.index/step.hi.index>=16)line.style.opacity=Math.min(.65,2*opacity);
        line.classList.add('traversed');
      }else{
        if(!step)line.style.strokeWidth=num(w*(dense?.57:.73));
        if(dense)line.style.opacity=opacity;
        line.classList.toggle('muted',!!o.map||!!o.build||!live);
      }
    }
    raiseCovers(svg,'.cover.traversed,.cover.central-upper,.cover.central-lower');
    if(arrows.length){
      const layer=document.createElementNS(svgNS,'g');
      layer.setAttribute('class','steps');
      const root=svg.querySelector('[data-sub]').parentNode;
      root.insertBefore(layer,root.querySelector('[data-sub]'));
      const pad=unit*30;
      svg.setAttribute('viewBox',[box.x-pad,box.y-pad,box.width+2*pad,box.height+2*pad].join(' '));
      const route=routes(nodes,w,svg.viewBox.baseVal,arrows.length);
      // Reserve short connections first, then route jumps and finally loops.
      const rank=r=>r.from===r.to?Infinity:Math.abs(nodes.get(r.from).y-nodes.get(r.to).y);
      for(const {from,to,kind} of [...arrows].sort((a,b)=>rank(a)-rank(b))){
        const repeated=arrows.some(a=>a.from===from&&a.to===to&&a.kind!==kind);
        let shift=o.mode==='compare'?(kind==='derived'?-w*20:kind==='lower'&&repeated?w*3:w*15):0;
        // Fan arrows outward, keeping separate arcs for reversible steps.
        if(o.mode==='ladders'&&from!==to){
          const a=nodes.get(from),b=nodes.get(to),dx=b.x-a.x,dy=b.y-a.y;
          const reverse=(kind==='upper'?M.lower(to):M.upper(to))===from;
          if(!reverse&&dx*dy<0)shift=-Math.min(.19*Math.hypot(dx,dy),w*16);
        }
        const a=nodes.get(from),b=nodes.get(to);
        // Jumping a node on the same column requires a wider outside arc.
        if(a!==b&&a.x===b.x&&[...nodes.values()].some(n=>n.x===a.x&&(n.y-a.y)*(n.y-b.y)<0)){
          shift=-w*21;
        }else if(a!==b&&a.x===b.x&&o.mode==='ladders'){
          // Favor the open side of a fan for the short vertical approach.
          const balance=arrows.reduce((v,r)=>r.to===to&&r.kind===kind?v+Math.sign(nodes.get(r.from).x-b.x):v,0);
          if(balance)shift=-Math.sign(balance)*Math.sign(a.y-b.y)*Math.min(.19*Math.abs(a.y-b.y),w*16);
        }
        arrow(layer,a,b,ink[kind],w*(o.mode==='compare'?1.35:1),kind,shift,route);
      }
      route.finish();
    }
    return svg;
  }
  function cayley(M,H,cosets){
    const mode=cosets?M.A.side:'elements';
    const svg=parse(M.D.cayley({...M.settings,mode},H));
    for(const v of svg.querySelectorAll('.vertex')){
      v.removeAttribute('tabindex');v.removeAttribute('role');
      v.setAttribute('aria-label',v.getAttribute('aria-label').replace(' Select its cyclic subgroup.',''));
    }
    return svg;
  }

  function rows(M,chain,tower,symbols=false){
    // Top-down order in both pictures. For a descent the kernel goes to
    // the middle of the next row. In a tower the quotient feeds the row above.
    const ref=i=>{
      if(!symbols)return chain[i].type;
      if(symbols==='derived')return i<4?'G'+'′'.repeat(i):'G^('+i+')';
      if(symbols==='upper')return 'Z_'+(chain.length-1-i);
      if(symbols==='lower')return 'L_'+i;
      if(symbols==='chiefUp')return 'N_'+(chain.length-1-i);
      if(symbols==='up')return 'H_'+(chain.length-1-i);
      if(symbols==='composition')return 'G_'+i;
      return 'H_'+i;
    };
    const ambient=i=>symbols?'G/'+ref(i):M.type(M.G,chain[i]);
    return chain.slice(1).map((lo,i)=>{
      const hi=chain[i],factor=symbols?ref(i)+'/'+ref(i+1):M.type(hi,lo);
      const terms=tower?[factor,ambient(i+1),ambient(i)]:[ref(i+1),ref(i),factor];
      return {hi,lo,tower,terms,color:colors[i%colors.length],i};
    });
  }

  // Each displayed term has a row. The boundary row is an identity
  // sequence, never a choice, extension step, or additional factor.
  function sequence(M,chain,tower,symbols){
    const result=rows(M,chain,tower,symbols);
    if(!chain.length)return result;
    const H=tower?chain[0]:chain.at(-1);
    if(H===(tower?M.G:M.one)){
      const middle=tower?result[0]?.terms[2]:result.at(-1)?.terms[0];
      const end={hi:H,lo:H,terms:['1',middle||'C_1','1'],terminal:true,color:'#172832'};
      if(tower)result.unshift(end);else result.push(end);
    }
    return result;
  }

  // Pass from the interval [H/K, G/K] in each *actual* quotient lattice
  // to the next lattice G/H. Never pick a kernel by isomorphism type alone.
  // Even entries are math, odd entries are prose, including in TeX exports.
  function sentence(parent,parts,x,y,size,width){
    const el=shape(parent,'text',{class:'math sentence',x,y,'text-anchor':'middle','font-size':size,fill:'#19384a'});
    parts.forEach((part,i)=>{
      if(i%2)shape(el,'tspan',{class:'prose'}).textContent=part;
      else if(part)el.insertAdjacentHTML('beforeend',D.typeset(part,true));
    });
    const estimated=measure(parts.join(''))*size/22;
    if(estimated>width)el.setAttribute('font-size',size*width/estimated);
  }
  function quotientStrip(M,chain,settings){
    const svg=parse('<svg class="figure strip" role="group" aria-label="Successive quotient lattices"></svg>');
    if(settings.diagram)svg.setAttribute('aria-label','Successive quotient diagrams');
    const cells=[];
    // Each quotient is the previous highlighted interval, with precisely
    // the same coordinates. Only the subgroup labels and colors change.
    const base=lattice(M,{settings:{index:false,order:false,types:settings.types,diagram:settings.diagram,
      latticeLayout:settings.layout}});
    const top=base.querySelector('[data-sub="G"]').transform.baseVal.getItem(0).matrix.f;
    const height=base.viewBox.baseVal.height-top;
    let scale;
    function add(K,H,label,pair){
      const {built:model,project}=M.extension(H||K,K);
      const color=colors[pair%colors.length]||'#096b60';
      const diagram=base.cloneNode(true);
      const inside=id=>M.le(K,M.A.byId[id]);
      for(const line of diagram.querySelectorAll('.cover'))if(!inside(line.dataset.bottom))line.remove();
      for(const node of diagram.querySelectorAll('[data-sub]')){
        if(!inside(node.dataset.sub)){node.remove();continue}
        if(K===M.one)continue;
        const h=project(M.A.byId[node.dataset.sub]);
        const count=h.classSize||h.conjugates.length;
        const prefix=settings.diagram&&count>1?'_'+count:'';
        const name=prefix+(settings.types?model.D.typeLabel(h.type,model.settings):model.D.name(h,model.settings));
        node.dataset.groupId=h.id;
        node.setAttribute('aria-label',plain(name));
        node.querySelector('title').textContent=plain(name);
        const texts=node.querySelectorAll('text'),text=texts[0];
        if(!text)continue;
        for(const other of [...texts].slice(1))other.remove();
        const font=+text.getAttribute('font-size')||24;
        text.setAttribute('y',font*.28);
        text.innerHTML=D.typeset(name,true);
      }
      // A projected subgroup can have a much longer name than its preimage.
      // Fit to the space between neighbors, preserving the typeface's proportions.
      const levels=new Map(),extents=[];
      for(const node of diagram.querySelectorAll('[data-sub]')){
        const {e:x,f:y}=node.transform.baseVal.getItem(0).matrix;
        if(!levels.has(y))levels.set(y,[]);
        const labels=Array.from(node.querySelectorAll('text'),text=>{
          const font=+text.getAttribute('font-size')||24;
          const width=Array.from(text.childNodes,part=>{
            const size=part.getAttribute?.('font-size')==='71%' ? .71*font : font;
            ctx.font=size+'px '+(part.classList?.contains('mi')?'Letter':'Book')+',serif';
            return ctx.measureText(part.textContent).width;
          }).reduce((a,b)=>a+b,0);
          return {text,font,width};
        });
        levels.get(y).push({node,x,labels,width:Math.max(0,...labels.map(l=>l.width))});
      }
      for(const level of levels.values()){
        level.sort((a,b)=>a.x-b.x);
        level.forEach(({node,x,labels,width:widest},i)=>{
          // Share a gap according to the two labels' natural widths.
          const room=other=>other?1.84*Math.abs(x-other.x)*widest/(widest+other.width||1):Infinity;
          const available=Math.min(room(level[i-1]),room(level[i+1]));
          let r=+node.querySelector('.target').getAttribute('width')/2;
          for(const {text,font,width} of labels){
            if(text.getAttribute('transform')?.startsWith('scale('))text.removeAttribute('transform');
            text.removeAttribute('textLength');
            const fit=width?Math.min(1.13,available/width):1;
            text.setAttribute('font-size',font*fit);
            if(fit!==1)text.setAttribute('y',Number(text.getAttribute('y'))*fit);
            r=Math.max(r,width*fit/2);
          }
          extents.push([x-r,x+r]);
        });
      }
      const left=Math.min(...extents.map(e=>e[0])),right=Math.max(...extents.map(e=>e[1]));
      const widthUsed=right-left;
      scale??=Math.min(207/widthUsed,213/Math.max(height,1),20/(+(diagram.querySelector('.subnode text')?.getAttribute('font-size'))||1));
      const item=shape(svg,'g',{class:'quotient-cell',role:'button',tabindex:0,'data-pair':pair,
        'aria-label':plain(label)+(H?', kernel '+plain(project(H).type):'')});
      shape(item,'rect',{class:'cell-bg',x:1,y:0,width:216,height:269,rx:10});
      // Keep the double head independent of the length of the shaft.
      const [source,target]=label.split(' ↠ ');
      const shaft=31,space=shaft+6;
      const leftWidth=measure(source),rightWidth=target?measure(target):0;
      const size=Math.min(21,22*(206-(target?space:0))/(leftWidth+rightWidth));
      const lw=leftWidth*size/22,rw=rightWidth*size/22;
      const heading=(str,x)=>shape(item,'text',{class:'math',x,y:26,'font-size':size,
        'text-anchor':'middle',fill:color}).innerHTML=D.typeset(str,true);
      if(!target)heading(source,109);
      else{
        heading(source,109-(space+rw)/2);
        heading(target,109+(space+lw)/2);
        const x=109+(lw-rw+shaft)/2,y=26-size*.25;
        let d='M'+(x-shaft)+' '+y+' H'+x;
        for(const tip of [x-5,x])d+=' M'+(tip-4.5)+' '+(y-3.3)+' L'+tip+' '+y+' L'+(tip-4.5)+' '+(y+3.3);
        shape(item,'path',{class:'quotient-arrow',d,fill:'none',stroke:color,'stroke-width':1.55,
          'stroke-linecap':'round','stroke-linejoin':'round'});
      }
      const g=shape(item,'g',{class:diagram.getAttribute('class'),
        transform:'translate(109 66) scale('+scale+') translate('+(-(left+right)/2)+' '+(-top)+')'});
      for(const node of diagram.querySelectorAll('[data-sub]')){
        const h=M.A.byId[node.dataset.sub];
        const kept=!H||M.le(H,h);
        for(const a of ['role','tabindex','aria-pressed','data-sub'])node.removeAttribute(a);
        if(!kept)node.classList.add('faded');
        if(H&&kept){
          node.classList.add('retained');
          for(const text of node.querySelectorAll('text,.sub-dot'))text.style.fill=color;
          if(h===H){
            node.classList.add('kernel');
            const outline=node.querySelector('.outline,.sub-dot');
            if(outline.localName==='ellipse'){
              for(const attr of ['rx','ry'])outline.setAttribute(attr,1.13*Number(outline.getAttribute(attr)));
            }
            outline.style.stroke=color;
            outline.style.strokeWidth=1.55/scale;
          }
        }
      }
      for(const line of diagram.querySelectorAll('.cover')){
        if(H&&!M.le(H,M.A.byId[line.dataset.bottom]))line.classList.add('muted');
        else if(H){
          line.style.stroke=color;
          line.style.strokeWidth=Math.max(+parseFloat(line.style.strokeWidth),1.6/scale);
        }
      }
      if(H)raiseCovers(diagram,'.cover:not(.muted)');
      g.append(...diagram.children);
      const caption=settings.captions;
      const width=Math.max(caption&&H?166:caption?94:66,Math.min(222,Math.max(lw+rw+(target?space:0)+14,widthUsed*scale+15)));
      if(caption){
        const y=66+height*scale;
        const parts=H?['','extend ',M.type(M.G,H),' by ',project(H).type]:['','start here'];
        if(H&&measure(parts.join(''))*14/22>width-10){
          sentence(item,parts.slice(0,3),109,y+21,14,width-10);
          sentence(item,['','by ',parts[4]],109,y+40,14,width-10);
        }else sentence(item,parts,109,y+21,14,width-10);
      }
      cells.push({item,depth:height*scale,width});
    }
    // Measure the largest lattice first to set the common scale.
    for(let i=chain.length-1;i>=1;i--){
      add(chain[i],chain[i-1],M.type(M.G,chain[i])+' ↠ '+M.type(M.G,chain[i-1]),i-1);
    }
    const first=chain[0];
    add(first,null,M.type(M.G,first),-1);
    const h=Math.ceil(66+Math.max(...cells.map(c=>c.depth)))+(settings.captions?(cells.some(c=>c.item.querySelectorAll('.sentence').length>1)?53:32):5);
    let x=0;
    cells.reverse().forEach(({item,width})=>{
      svg.append(item);
      item.setAttribute('transform','translate('+(x+width/2-109)+' 0)');
      const bg=item.querySelector('rect');
      bg.setAttribute('x',112-width/2);
      bg.setAttribute('width',width-6);
      bg.setAttribute('height',h);
      x+=width;
    });
    svg.setAttribute('viewBox','0 0 '+x+' '+h);
    return svg;
  }

  const ctx=document.createElement('canvas').getContext('2d');
  function measure(s){
    ctx.font='22px Book, Times New Roman';
    return Math.ceil(ctx.measureText(s.replace(/[_^](\d+)/g,(_,v)=>v)).width*1.07+7);
  }
  function equations(rows,tower,highlight=-1,alignment=null){
    // Keep each continuation exactly vertical, including long group names.
    const svg=parse('<svg class="figure equations" role="group" aria-label="'+(tower?'Ascending':'Descending')+' short exact sequences"></svg>');
    const n=rows.length,step=tower?66:86,gap=alignment?.gap||43;
    const sizes=rows.map(r=>['1',...r.terms,'1'].map(s=>measure(s)-(alignment?.compactLabels?4:0)));
    const xs=sizes.map((widths,i)=>{
      const x=[0];
      for(let j=1;j<5;j++)x[j]=x[j-1]+(widths[j-1]+widths[j])/2+gap;
      return x;
    });
    for(let i=1;i<n;i++){
      const offset=xs[i-1][tower?2:1]-xs[i][tower?3:2];
      xs[i]=xs[i].map(x=>x+offset);
    }
    const min=Math.min(...xs.map(x=>x[0]))-21,max=Math.max(...xs.map(x=>x[4]))+21;
    const compact=tower&&matchMedia('(max-width:760px)').matches;
    const proseWidth=tower&&!compact?Math.max(...rows.map(r=>measure(r.sentence.join(''))*20/22))+22:0;
    let ys=rows.map((_,i)=>32+i*step),height=step*(n-1)+64;
    if(alignment){
      // Use the same physical y as each subgroup, including unequal jumps.
      // Fit the arrows to the closest pair of levels without moving the rows.
      const minGap=Math.min(...alignment.y.slice(1).map((y,i)=>y-alignment.y[i]));
      const pitch=52;
      const scale=Math.min(1.15,alignment.width/(max-min),alignment.height/(n*pitch),minGap>0?minGap/pitch:.64,
        alignment.y[0]/(alignment.gap?12:17),(alignment.height-alignment.y.at(-1))/(alignment.gap?12:17));
      height=alignment.height/scale;
      ys=alignment.gap?alignment.y.map(y=>y/scale):alignment.y.map((y,i)=>Math.min(height-17-pitch*(n-1-i),Math.max(17,y/scale)));
      for(let i=1;i<n;i++)ys[i]=Math.max(ys[i],ys[i-1]+pitch);
      svg.setAttribute('viewBox',[(min+max-alignment.width/scale)/2,0,alignment.width/scale,height].join(' '));
    }else svg.setAttribute('viewBox',[min,0,max-min+proseWidth,height+(compact?12+42*n:0)].join(' '));
    const line=(g,d,color,extra={})=>shape(g,'path',{d,stroke:color,fill:'none','stroke-width':1.55,'stroke-linecap':'round','stroke-linejoin':'round',...extra});
    rows.forEach((r,i)=>{
      const y=ys[i],x=xs[i],widths=sizes[i],terms=['1',...r.terms,'1'];
      const g=shape(svg,'g',{class:'sequence'+(r.proposed?' proposed':'')+(r.terminal?' terminal':'')+(highlight>=0&&r.i===highlight?' lit':''),
        ...(r.terminal?{'data-terminal':'1'}:{'data-row':r.i,tabindex:0,role:'button'}),'aria-label':plain(terms.join(' → '))});
      shape(g,'rect',{class:'row-bg',x:x[0]-16,y:y-23,width:tower?max+proseWidth-x[0]+12:x[4]-x[0]+32,height:46,rx:9});
      if(tower){
        if(compact){
          const baseline=height+36+i*42;
          shape(g,'rect',{class:'row-bg caption-bg',x:min+2,y:baseline-25,width:max-min-4,height:39,rx:8});
          sentence(g,r.sentence,(max+min)/2,baseline+2,22,max-min-18);
        }else sentence(g,r.sentence,max+proseWidth/2,y+6,20,proseWidth-14);
        g.setAttribute('aria-label',g.getAttribute('aria-label')+'. '+plain(r.sentence.join('')));
      }
      if(i){
        const u=tower?x[3]:x[2],a=ys[i-1]+17,b=y-17;
        const color=tower?'#465965':r.color;
        line(g,'M'+u+' '+a+' L'+u+' '+b,color,{'stroke-dasharray':'4 5'});
        const v=tower?a:b,t=v+(tower?6:-6);
        line(g,'M'+(u-4)+' '+t+' L'+u+' '+v+' L'+(u+4)+' '+t,color);
      }
      terms.forEach((term,j)=>{
        const color=r.terminal?'#172832':tower?(j===1||j===3?r.color:'#142531'):j===2||j===3?r.color:j===1&&i<n-1?rows[i+1].color:'#142531';
        const label=shape(g,'text',{class:'math',x:x[j],y:y+6,'font-size':22,'text-anchor':'middle',fill:color});
        label.innerHTML=svgMath(term).replace(/\^\((\d+)\)/g,
          '<tspan font-size="71%" dy="-.56em">($1)</tspan><tspan dy=".3976em">​</tspan>');
        if(j===4)return;
        const a=x[j]+widths[j]/2+(j===1?6:0),b=x[j+1]-widths[j+1]/2;
        let path='M'+a+' '+y+' L'+b+' '+y;
        if(j===1)path+=' M'+a+' '+y+' C'+[a-5,y,a-5,y-6,a,y-6].join(' ');
        for(let k=0;k<(j===2?2:1);k++){
          const head=b-k*4;
          path+=' M'+(head-5)+' '+(y-4)+' L'+head+' '+y+' L'+(head-5)+' '+(y+4);
        }
        line(g,path,'#253740');
      });
    });
    return svg;
  }
  return {math,plain,svgMath,colors,ink,rows,sequence,equations,lattice,cayley,quotientStrip};
})();
