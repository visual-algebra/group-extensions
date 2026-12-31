// Horizontal coordinates are relative to the center. Heights correspond to
// distinct subgroup orders, not to the length of one particular series.
function catalogLattice(A,s,D){
  const diagram=s.diagram||A.diagramOnly;
  const groups=A.subgroups.filter(h=>!diagram||h.id===h.rep);
  const rows=[...new Set(groups.map(h=>h.order))];
  const nodes=groups.map((h,i)=>({h,i,row:rows.indexOf(h.order),x:0}));
  const point=new Map(nodes.map(n=>[n.h.id,n]));
  const parents=n=>n.h.over.map(id=>point.get(diagram?A.byId[id].rep:id));
  const byRank=rows.map((_,i)=>nodes.filter(n=>n.row===i));
  let font=32,step=Math.max(76,Math.min(135,485/(rows.length-1)));
  let levels=rows.map((_,i)=>i*step);
  const place=(xs,ys)=>{
    if(xs.length!==nodes.length||ys&&ys.length!==rows.length)throw Error('Layout mismatch '+A.key);
    nodes.forEach((n,i)=>n.x=xs[i]);
    if(ys)levels=ys;
  };
  function spread(row,mid,dx){
    row.forEach((n,i)=>n.x=mid+dx*(i-(row.length-1)/2));
  }
  if(A.shape==='ranked'||A.shape==='divisors'){
    const max=Math.max(...byRank.map(r=>r.length));
    levels=rows.map((_,i)=>i*Math.max(84,Math.min(max*19+80,165,950/(rows.length-1))));
    for(const row of byRank)spread(row,0,Math.max(95,400/row.length));
    if(!diagram&&A.fullLayout)place(A.fullLayout.xs,A.fullLayout.ys);
    else if(A.coordinates)place(A.coordinates,A.heights);
    else if(A.shape==='divisors'){
      // Two chains of prime powers give a grid. Translate every copy
      // by the same vector so opposite edges of each diamond agree.
      const primes=rows.filter(v=>v>1&&!rows.some(d=>d>1&&d<v&&v%d===0)).reverse();
      if(primes.length>2)throw Error('Missing divisor layout '+A.key);
      if(primes.length===2){
        const [p,q]=primes;
        const power=(n,d)=>{let k=0;while(n%d===0){n/=d;k++}return k};
        const dy=Math.log(q)/Math.log(p);
        for(const n of nodes){
          const a=power(n.h.index,p),b=power(n.h.index,q);
          n.x=105*(a-b);
          levels[n.row]=Math.round(105*(a+dy*b));
        }
        const gap=Math.min(...levels.slice(1).map((v,i)=>v-levels[i]));
        if(gap<30)levels=rows.map((_,i)=>i*85);
      }
    }
    // Give tall diagrams room to spread without distorting the type.
    const span=Math.max(...nodes.map(n=>n.x))-Math.min(...nodes.map(n=>n.x));
    if(span&&A.shape==='ranked'){
      const stretch=Math.min(1.8,Math.max(1,levels.at(-1)*.72/span));
      for(const n of nodes)n.x*=stretch;
    }
  }else if(A.shape==='binary'){
    // Follow each branch through its last class, including the two classes
    // of order four and the reflection classes in the dihedral case.
    for(const row of byRank)for(const [i,n] of row.entries()){
      if(i)n.x=parents(n).find(p=>p.x)?.x||(i===1?-185:185);
    }
    levels=rows.map((_,i)=>i*101);
    font=36;
  }else if(A.shape==='heis'){
    const top=byRank[1];
    spread(top,0,84);
    for(const n of top)n.x+=Math.sign(n.x)*28;
    for(const n of byRank[2])n.x=n.h.normal?0:parents(n)[0].x;
    levels=[0,140,340,480];
  }else if(A.shape==='modular'){
    for(const row of byRank.slice(1,-2)){
      const others=row.slice(1,-1);
      row[0].x=-210;row.at(-1).x=210;
      spread(others,0,420/(others.length+1));
      if(others.length>4)font=27;
    }
    const low=byRank.at(-2);
    low[0].x=-210;
    spread(low.slice(1),diagram?210:142,49);
    levels=rows.map((_,i)=>i*146);
  }else if(A.shape==='affine'||A.shape==='tower'){
    // Two copies of the divisor poset of the complement. Translate
    // corresponding columns and match conjugates by actual containment.
    const divisors=rows.filter(v=>A.m%v===0);
    const simple=divisors.length===2;
    const fan=diagram?1:A.p;
    const gap=fan>=10?51:68;
    const shift=diagram?(A.m===16?200:155):Math.max(178,fan*gap/4+65);
    const ramp=divisors.map((_,i)=>i*(simple?190:divisors.length>=5?100:134));
    const offset=A.shape==='affine'?ramp.at(-1)+(simple?72:68):
      A.p===3?155:A.p===5?248:A.p===7?(A.m===81?155:203):331;
    for(const [j,row] of byRank.entries()){
      const v=rows[j],right=v%A.p!==0,i=divisors.indexOf(right?v:v/A.p);
      levels[j]=ramp[i]+(right?offset:0);
      spread(row,right?shift:-shift,gap);
    }
    // In the affine groups with a non-chain complement the second copy
    // is a pure translation, including both sides of every diamond.
    if(diagram&&A.shape==='affine'&&[6,10,12,15,18,22].includes(A.m)){
      const [xs,ys,dx,dy]=A.m===12?[[0,145,-110,290,35,180],[0,95,145,190,240,335],300,405]:
        A.m===18?[[0,155,-130,25,-260,-105],[0,95,145,240,290,385],270,470]:
          [[0,-85,70,-15],[0,100,150,250],410,315];
      place([...xs,...xs.map(x=>x+dx)],[...ys,...ys.map(y=>y+dy)]);
    }
    if(!diagram&&fan>9)font=28;
    if(!diagram&&A.key.startsWith('Dic')){
      nodes[0].x=0;nodes.at(-1).x=0;
      nodes[1].x=nodes[2].x=-320;
      spread(byRank[3],A.p===11?155:205,51);byRank[4][0].x=0;
      levels=[0,125,255,330,480,620];
    }
    if(!diagram&&A.shape==='affine'&&simple){
      nodes[0].x=0;nodes.at(-1).x=-150;nodes[1].x=-285;
      spread(byRank[2],35,51);
      levels=[0,168,242,425];
    }
    if(!diagram&&A.key==='C13rtC4'){
      nodes[0].x=145;nodes[1].x=nodes[2].x=-435;
      spread(byRank[3],175,51);spread(byRank[4],25,51);
      nodes.at(-1).x=-230;levels=[0,145,216,265,507,694];
    }
    if(!diagram&&A.shape==='tower'&&A.p===7){
      spread(byRank[2],205,70);
      byRank[1][0].x=-245;
    }
    if(!diagram&&A.key==='C5rtC32'){
      for(const n of nodes)n.x=n.h.order%5===0?-205:135;
      spread(byRank[3],330,71);spread(byRank[5],195,71);
      levels=[0,90,180,225,270,315,360,405,450,495,585,675];
    }
    // Line up corresponding conjugates instead of depending on enumeration order.
    if(!diagram)for(const row of byRank)if(row.length>1){
      const parent=n=>parents(n).find(p=>p.h.classSize>1);
      if(parent(row[0]))spread(row.slice().sort((a,b)=>parent(a).x-parent(b).x),
        (row[0].x+row.at(-1).x)/2,row[1].x-row[0].x);
    }
  }else{
    // The named groups use different layouts even for equal group orders.
    const layouts={
      PSL2_7:[[-44,-44,118,-241,-92,230,118,-241,-44,118,44,230,-92,44,-92],[0,90,145,210,266,326,392,468,535,606,676]],
      PSL2_8:[[2,-119,153,2,274,-233,-119,153,-233,153,-69,17],[0,96,145,212,257,296,345,394,448,498,560,630]],
      PSL2_11:[[-32,-32,202,-208,93,205,-265,-116,-67,13,93,-208,205,146,-116,-1],[0,88,146,212,265,313,387,457,510,566,639,708]],
      PSL2_13:[[32,-147,-249,-89,242,-301,32,112,242,-147,-39,94,220,-39,94,-39],[0,82,157,213,251,304,358,418,475,545,608,668,740]],
      // Chapter 6, fig6:A6. The two A5 branches are distinct classes.
      A6:[[0,-210,210,-462,0,434,-378,-116,525,210,-350,0,-146,371,175,-525,0,525,-350,371,0,0],
          [0,120,155,190,310,345,380,415,465,535,570,605,705,740,880]],
      SL27:[[34,34,171,-193,-80,269,-283,110,-193,-8,184,110,269,-193,-80,110,-219,110,-45],[0,85,149,214,267,319,373,434,495,549,613,677,732,787,852]],
      // Follow the four branches of the Chapter 6 exercise, separating the
      // two D_43 classes and leaving a lane for the long C_173 cover.
      PSL2_173:[[77,-270,-142,-468,259,-468,-6,369,-183,-63,79,128,-314,128,244,382,55,295,-62,128],
        [0,91,170,224,270,303,343,393,438,500,568,624,665,716,750,783,827,908]],
      V4rtC81:[[0,-159,195,4,-159,195,4,-159,195,4,-159,195,4,195]],
      Q8rtC81:[[-23,-268,105,-93,267,-268,105,-93,267,-268,105,-93,267,-268,105,-93,267,105,267]],
      AGL23:[[-123,-323,-71,429,-263,-71,-414,-13,126,362,-705,599,-31,-263,146,-369,-180,155,554,304,688,-10,-575,230,402,739,-13,-90,-478,-624,-546,44,230,303,551,117,458,-78,-398,-471,458,-43,25,117,-288,-43]]
    };
    place(...layouts[A.key]);
    if(A.key==='AGL23'){font=29;levels=rows.map((_,i)=>i*89)}
    if(A.key==='PSL2_173')font=29;
    if(A.shape==='tetra')levels=rows.map((_,i)=>(i+(i===rows.length-1?1:0))*63);
  }
  // Spread dense ranks without scaling the labels. One linear change for
  // the whole drawing preserves parallel covers and congruent diamonds.
  if(A.key==='A5xD3'){
    for(const n of nodes)n.x*=1.15;
    levels=levels.map(y=>y*.82);
  }else if(A.key==='AGL23'){
    for(const n of nodes)n.x*=1.47;
    font=32;
  }else if(A.shape==='ranked'&&nodes.length>=25){
    const width=Math.max(...nodes.map(n=>n.x))-Math.min(...nodes.map(n=>n.x));
    const height=levels.at(-1);
    if(width<1.28*height){
      const spread=Math.min(1.6,1.36*height/width);
      for(const n of nodes)n.x*=spread;
    }else if(width>1.95*height){
      const pitch=width/(1.88*height);
      levels=levels.map(y=>y*pitch);
    }
  }
  // Reserve clearance for longer subgroup IDs in both label modes.
  const clearance=({A4xC2xC2:1.12,C4rtC4xC2:1.06,Q8xC4:1.06,D4xC4:1.06,
    SG32_46:1.06,SG48_36:1.15,SG48_38:1.15,SG48_43:1.06,C9rtC3xC3:1.06})[A.key];
  if(clearance)for(const n of nodes)n.x*=clearance;
  const scaled=s.order||s.index;
  const top=scaled?79:42;
  const textWidth=str=>[...str.replace(/_\d+\^\d+/g,'_1').replace(/[_^](\d+)/g,(_,x)=>':'.repeat(x.length))].reduce((w,c)=>w+(c===':'?.37:c===' '?.22:'()'.includes(c)?.4:'I1'.includes(c)?.48:.74),0);
  for(const n of nodes){
    const h=n.h,count=diagram?h.classSize:1;
    n.label=(count>1?'_'+count:'')+(s.types?h.type:A.D.name(h));
    n.rx=font*(textWidth(n.label)*.5+.19);
    n.ry=font*.71;
    n.y=top+levels[n.row];
  }
  const lo=Math.min(...nodes.map(n=>n.x-n.rx)),hi=Math.max(...nodes.map(n=>n.x+n.rx));
  const margin=scaled?(A.classOnly?165:105):22;
  const width=Math.ceil(Math.max(570,hi-lo+margin*2));
  const height=Math.ceil(nodes.at(-1).y+44);
  const origin=(width-lo-hi)/2;
  for(const n of nodes)n.x+=origin;
  let edges='',rings='',labels='';
  for(const n of nodes){
    for(const t of new Set(parents(n))){
      const dx=t.x-n.x,dy=t.y-n.y;
      const f=v=>1/Math.hypot(dx/(v.rx+1),dy/(v.ry+1));
      const a=f(n),b=f(t);
      edges+='<line class="cover" data-bottom="'+n.h.id+'" data-top="'+t.h.id+'" x1="'+(n.x+dx*a)+'" y1="'+(n.y+dy*a)+'" x2="'+(t.x-dx*b)+'" y2="'+(t.y-dy*b)+'"/>';
    }
    const {h,x,y,rx,ry,label}=n;
    if(!diagram&&s.subClasses&&h.rep===h.id&&h.classSize>1){
      const points=h.conjugates.map(id=>point.get(id));
      const l=Math.min(...points.map(p=>p.x-p.rx))-3,r=Math.max(...points.map(p=>p.x+p.rx))+3;
      rings+='<rect class="class-ring" data-members="'+h.conjugates.join(' ')+'" x="'+l+'" y="'+(y-ry-4)+'" width="'+(r-l)+'" height="'+(2*ry+8)+'" rx="'+ry+'"/>';
    }
    const aria=(diagram&&h.classSize>1?'Conjugacy class of size '+h.classSize+', ':'')+D.plain(h.type)+', order '+h.order;
    labels+='<g class="subnode '+(!diagram&&s.subClasses&&h.normal?'singleton':'')+'" transform="translate('+x+' '+y+')" data-sub="'+h.id+'" data-group-id="'+h.id+'" tabindex="0" role="button" aria-label="'+aria+'">'+
      '<rect class="target" x="'+(-rx)+'" y="'+(-ry-2)+'" width="'+(rx*2)+'" height="'+(ry*2+4)+'"/><ellipse class="outline" rx="'+rx+'" ry="'+ry+'"/>'+
      '<text class="math" text-anchor="middle" font-size="'+font+'" y="'+font*.28+'">'+D.typeset(label,true)+'</text></g>';
  }
  function axis(label,x,values){
    const size=Math.min(24,...levels.slice(1).map((v,i)=>(v-levels[i])*.73));
    return '<g class="axis scaled" style="--numbers:'+size+'px;--heading:23px"><text x="'+x+'" y="27">'+label+'</text>'+
      values.map((v,i)=>'<text x="'+x+'" y="'+(top+levels[i]+size*.35)+'">'+v+'</text>').join('')+'</g>';
  }
  const inset=A.classOnly?74:44;
  return '<svg class="figure lattice additional-lattice" viewBox="0 0 '+width+' '+height+'" role="group" aria-label="Subgroup '+(diagram?'diagram':'lattice')+' of '+D.plain(A.type)+'"><g>'+
    edges+rings+labels+(s.index?axis('Index',inset,rows.map(n=>A.size/n)):'')+(s.order?axis('Order',width-inset,rows):'')+'</g></svg>';
}
if(typeof module!=='undefined')module.exports=catalogLattice;
