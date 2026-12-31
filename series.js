// Strict moves on actual subgroups. Equalities at a stable term are drawn as loops.
const Series=(()=>{
  const sg=typeof module==='undefined'?SmallGroups:require('./layouts');
  const {Catalogue,Algebra,Diagrams,groupGeometry}=sg;
  const entries=[
    ...[3,4,5,6].map(n=>({key:'D'+n,type:'D_'+n,size:2*n,gap:({3:1,4:3,5:1,6:4})[n],family:'Dihedral groups'})),
    {key:'Q8',type:'Q_8',size:8,gap:4,family:'Dicyclic groups'},
    {key:'Dic6',type:'Dic_6',size:12,gap:1,family:'Dicyclic groups'},
    ...Catalogue.entries.map(e=>({...e}))
  ].sort((a,b)=>a.size-b.size);
  // Indexed by length/class so browsing never requires constructing every group.
  // test/series.cjs verifies these values against all computed chains.
  const metrics={
  "derivedLength": {
    "0": ["C1"],
    "1": ["C2","C3","C4","V4","C5","C6","C7","C8","C4xC2","C2x3","C9","C3xC3","C10","C11","C12","C6xC2","C13","C14","C15","C16","C8xC2","C4xC4","C4xV4","C2x4","C17","C18","C6xC3","C19","C20","C10xC2","C21","C22","C23","C24","C12xC2","C6xV4","C25","C5xC5","C26","C27","C9xC3","C3x3","C28","C14xC2","C29","C30","C31","C32","C16xC2","C8xC4","C8xV4","C4xC4xC2","C4xC2x3","C2x5","C16xC4","C9xC9"],
    "2": ["D3","D4","Q8","D5","D6","Dic6","A4","D7","D8","SD8","SA8","DQ8","Q16","C4rtC4","D4xC2","Q8xC2","V4rtC4","D9","D3xC3","C3rtD3","D10","Dic10","AGL15","C7rtC3","D11","D12","C3rtC8","C3rtD4","Dic6xC2","D4xC3","Q8xC3","D3xC4","D3xV4","Dic12","A4xC2","D13","Heis3","C9rtC3","D14","Dic14","D15","D3xC5","D5xC3","Eplus","Eminus","W4","WV","C8rt5C4","D16","SD16","SA16","DQ16","C8dotC4","Q32","A4xC3","V4rtC9","C5rtC8","C7rtC6","C3rtC16","C3rtDQ8","AGL18","C7rtC9","C16rt5C4","C16rt9C4","Q64","C5rtC16","C9rt4C9","C3rtC32","V4rtC27"],
    "3": ["S4","SL23","S4xC2","Q8rtC9","Q8rtC27"],
    "4": ["GL23","2O"]
  },
  "nilpotencyClass": {
    "0": ["C1"],
    "1": ["C2","C3","C4","V4","C5","C6","C7","C8","C4xC2","C2x3","C9","C3xC3","C10","C11","C12","C6xC2","C13","C14","C15","C16","C8xC2","C4xC4","C4xV4","C2x4","C17","C18","C6xC3","C19","C20","C10xC2","C21","C22","C23","C24","C12xC2","C6xV4","C25","C5xC5","C26","C27","C9xC3","C3x3","C28","C14xC2","C29","C30","C31","C32","C16xC2","C8xC4","C8xV4","C4xC4xC2","C4xC2x3","C2x5","C16xC4","C9xC9"],
    "2": ["D4","Q8","SA8","DQ8","C4rtC4","D4xC2","Q8xC2","V4rtC4","D4xC3","Q8xC3","Heis3","C9rtC3","Eplus","Eminus","WV","C8rt5C4","SA16","C16rt5C4","C16rt9C4","C9rt4C9"],
    "3": ["D8","SD8","Q16","W4","DQ16","C8dotC4"],
    "4": ["D16","SD16","Q32"],
    "5": ["Q64"]
  }
};
  const classCounts={"C1":1,"C2":2,"C3":2,"C4":3,"V4":5,"C5":2,"D3":4,"C6":4,"C7":2,"D4":8,"Q8":6,"C8":4,"C4xC2":8,"C2x3":16,"C9":3,"C3xC3":6,"D5":4,"C10":4,"C11":2,"D6":10,"Dic6":6,"C12":6,"C6xC2":10,"A4":5,"C13":2,"C14":4,"D7":4,"C15":4,"C16":5,"C8xC2":11,"C4xC4":15,"C4xV4":27,"C2x4":67,"D8":11,"SD8":10,"SA8":10,"DQ8":20,"Q16":9,"C4rtC4":13,"D4xC2":27,"Q8xC2":19,"V4rtC4":17,"C17":2,"C18":6,"C6xC3":12,"D9":6,"D3xC3":9,"C3rtD3":12,"C19":2,"C20":6,"C10xC2":10,"D10":10,"Dic10":6,"AGL15":6,"C21":4,"C7rtC3":4,"C22":4,"D11":4,"C23":2,"C24":8,"C12xC2":16,"C6xV4":32,"D12":16,"C3rtC8":8,"C3rtD4":16,"Dic6xC2":16,"D4xC3":16,"Q8xC3":12,"D3xC4":16,"D3xV4":32,"Dic12":12,"S4":11,"A4xC2":12,"SL23":7,"C25":3,"C5xC5":8,"C26":4,"D13":4,"C27":4,"C9xC3":10,"C3x3":28,"Heis3":11,"C9rtC3":8,"C28":6,"C14xC2":10,"D14":10,"Dic14":6,"C29":2,"C30":8,"D15":8,"D3xC5":8,"D5xC3":8,"C31":2,"Eplus":83,"Eminus":73,"W4":22,"WV":65,"C32":6,"C16xC2":14,"C8xC4":22,"C8rt5C4":20,"C8xV4":38,"C4xC4xC2":54,"C4xC2x3":118,"C2x5":374,"D16":14,"SD16":13,"SA16":13,"DQ16":31,"C8dotC4":15,"Q32":12,"A4xC3":14,"V4rtC9":8,"C5rtC8":8,"C7rtC6":8,"S4xC2":33,"C3rtC16":10,"GL23":16,"C3rtDQ8":40,"2O":13,"AGL18":6,"A5":9,"C7rtC9":6,"C16xC4":29,"C16rt5C4":23,"C16rt9C4":27,"Q64":15,"Q8rtC9":11,"C5rtC16":10,"C9xC9":23,"C9rt4C9":17,"C3rtC32":12,"V4rtC27":11,"S5":19,"A5xC2":22,"2I":12,"Q8rtC27":15};
  const subgroupCounts={"C1":1,"C2":2,"C3":2,"C4":3,"V4":5,"C5":2,"D3":6,"C6":4,"C7":2,"D4":10,"Q8":6,"C8":4,"C4xC2":8,"C2x3":16,"C9":3,"C3xC3":6,"D5":8,"C10":4,"C11":2,"D6":16,"Dic6":8,"C12":6,"C6xC2":10,"A4":10,"C13":2,"C14":4,"D7":10,"C15":4,"C16":5,"C8xC2":11,"C4xC4":15,"C4xV4":27,"C2x4":67,"D8":19,"SD8":15,"SA8":11,"DQ8":23,"Q16":11,"C4rtC4":15,"D4xC2":35,"Q8xC2":19,"V4rtC4":23,"C17":2,"C18":6,"C6xC3":12,"D9":16,"D3xC3":14,"C3rtD3":28,"C19":2,"C20":6,"C10xC2":10,"D10":22,"Dic10":10,"AGL15":14,"C21":4,"C7rtC3":10,"C22":4,"D11":14,"C23":2,"C24":8,"C12xC2":16,"C6xV4":32,"D12":34,"C3rtC8":10,"C3rtD4":30,"Dic6xC2":22,"D4xC3":20,"Q8xC3":12,"D3xC4":26,"D3xV4":54,"Dic12":18,"S4":30,"A4xC2":26,"SL23":15,"C25":3,"C5xC5":8,"C26":4,"D13":16,"C27":4,"C9xC3":10,"C3x3":28,"Heis3":19,"C9rtC3":10,"C28":6,"C14xC2":10,"D14":28,"Dic14":12,"C29":2,"C30":8,"D15":28,"D3xC5":12,"D5xC3":16,"C31":2,"Eplus":110,"Eminus":78,"W4":34,"WV":106,"C32":6,"C16xC2":14,"C8xC4":22,"C8rt5C4":22,"C8xV4":38,"C4xC4xC2":54,"C4xC2x3":118,"C2x5":374,"D16":36,"SD16":28,"SA16":14,"DQ16":46,"C8dotC4":18,"Q32":20,"A4xC3":30,"V4rtC9":15,"C5rtC8":16,"C7rtC6":26,"S4xC2":98,"C3rtC16":12,"GL23":55,"C3rtDQ8":80,"2O":35,"AGL18":25,"A5":59,"C7rtC9":12,"C16xC4":29,"C16rt5C4":29,"C16rt9C4":29,"Q64":37,"Q8rtC9":21,"C5rtC16":18,"C9xC9":23,"C9rt4C9":23,"C3rtC32":14,"V4rtC27":20,"S5":156,"A5xC2":164,"2I":76,"Q8rtC27":27};
  const catalog=new Map(entries.map(e=>[e.key,e]));
  for(const [field,buckets] of Object.entries(metrics)){
    for(const [n,keys] of Object.entries(buckets))for(const key of keys)catalog.get(key)[field]=Number(n);
  }
  for(const e of entries){
    e.classCount=classCounts[e.key];
    e.subgroupCount=subgroupCounts[e.key];
    e.solvable=e.derivedLength!==undefined;
    e.nilpotent=e.nilpotencyClass!==undefined;
  }
  const cache=new Map();
  function group(key){
    if(!catalog.has(key))throw Error('Unknown group');
    if(!cache.has(key))cache.set(key,catalog.get(key).additional?catalog.get(key).create():key==='Q8'?Algebra.dicyclic(4):key==='Dic6'?Algebra.dicyclic(6):
      /^D[3-6]$/.test(key)?Algebra.dihedral(+key.slice(1)):Catalogue.create(key));
    return cache.get(key);
  }

  // Coset representatives and element orders in H/K, even when K is only normal in H.
  function section(A,H,K){
    const reps=[],of=[];
    for(const x of H.members)if(of[x]===undefined){
      for(const y of K.members)of[A.mul(x,y)]=reps.length;
      reps.push(x);
    }
    const mul=(i,j)=>of[A.mul(reps[i],reps[j])];
    const orders=reps.map((_,i)=>{
      let n=1;
      for(let a=i;a!==0;a=mul(a,i))n++;
      return n;
    });
    const center=orders.filter((_,i)=>orders.every((_,j)=>mul(i,j)===mul(j,i))).length;
    const hist={};
    for(const o of orders)hist[o]=(hist[o]||0)+1;
    return {reps,mul,orders,center,signature:center+'|'+Object.entries(hist).map(e=>e.join(':')).join(',')};
  }
  // Each p-primary component is recovered from the sizes of its p^i-torsion groups.
  function abelianType(orders){
    let n=orders.length;
    const factors=[];
    for(let p=2;p<=n;p++){
      if(n%p)continue;
      let k=1,previous=1;
      while(n%p===0){n/=p;k*=p}
      for(let q=p;q<=k;q*=p){
        const count=orders.filter(o=>q%o===0).length;
        for(let r=count/previous,i=0;r>1;r/=p,i++)factors[i]=(factors[i]||1)*p;
        previous=count;
      }
    }
    if(!factors.length)return 'C_1';
    if(factors.join()==='2,2')return 'V_4';
    return [...new Set(factors)].map(f=>{
      const count=factors.filter(v=>v===f).length;
      return 'C_'+f+(count>1?'^'+count:'');
    }).join(' × ');
  }
  // A quotient has no preferred set of coordinates. Find a genuine isomorphism
  // from the catalog copy, so that the shaded kernel is the image of H/K.
  function coordinates(B,q){
    if(B.size!==q.reps.length)return;
    function visit(images){
      if(images.length<B.gens.length){
        const order=B.order(B.gens[images.length]);
        for(let i=0;i<B.size;i++)if(q.orders[i]===order&&!images.includes(i)){
          const found=visit([...images,i]);
          if(found)return found;
        }
        return;
      }
      const f=[0],queue=[0],seen=new Set([0]);
      for(const x of queue)for(let i=0;i<B.gens.length;i++){
        const y=B.mul(x,B.gens[i]),z=q.mul(f[x],images[i]);
        if(f[y]!==undefined){if(f[y]!==z)return}
        else{
          if(seen.has(z))return;
          seen.add(z);queue.push(y);f[y]=z;
        }
      }
      if(seen.size===B.size)return f;
    }
    return visit([]);
  }
  function model(key,side='right'){
    const A=group(key).withAction(side),D=A.D||Diagrams.forGroup(A),subs=A.subgroups,G=A.byId.G,one=A.one||A.find([0]);
    const normals=subs.filter(H=>H.normal),{mul,inverse}=A;
    const le=A.le||((K,H)=>K===H||(K.members.length<H.members.length&&A.contains(H.members,K.members)));
    const normal=A.isNormal||((K,H)=>le(K,H)&&le(H,A.byId[K.normalizer]));
    const memo=new Map();
    function stored(k,fn){
      if(!memo.has(k))memo.set(k,fn());
      return memo.get(k);
    }
    const comm=(x,y)=>mul(mul(x,y),inverse(mul(y,x)));
    const bracket=(H,K)=>stored('b:'+H.id+':'+K.id,()=>{
      const out=new Set();
      for(const x of H.members)for(const y of K.members)out.add(comm(x,y));
      return A.generated([...out]);
    });
    const derived=A.derivedOf|| (H=>bracket(H,H));
    const lower=A.lower|| (N=>bracket(G,N));
    const upper=A.upper|| (N=>stored('u:'+N.id,()=>{
      if(!N.normal)throw Error('The center of G/N needs a normal subgroup');
      const set=new Set(N.members);
      return A.find(A.elements.filter(x=>A.gens.every(g=>set.has(comm(g,x)))));
    }));
    const step={derived,lower,upper};
    function chain(kind){
      const path=[kind==='upper'?one:G];
      while(true){
        const H=path.at(-1),K=step[kind](H);
        if(K===H)return path;
        path.push(K);
      }
    }
    const chains={derived:chain('derived'),lower:chain('lower'),upper:chain('upper')};
    const solvable=chains.derived.at(-1)===one,nilpotent=chains.lower.at(-1)===one;
    const moves=(kind,H)=>stored(kind+':'+H.id,()=>{
      if(step[kind]){
        const next=step[kind](H);
        return next===H?[]:[next];
      }
      if(kind==='abelian')return subs.filter(K=>K!==H&&le(K,H)&&le(derived(H),K));
      if(kind==='down')return normals.filter(K=>K!==H&&le(K,H)&&le(lower(H),K));
      if(kind==='up')return normals.filter(K=>K!==H&&le(H,K)&&le(K,upper(H)));
      if(kind==='chiefUp'){
        const choices=normals.filter(K=>K!==H&&le(H,K));
        return choices.filter(K=>!choices.some(J=>K!==J&&le(J,K)));
      }
      const choices=kind==='chief'?normals.filter(K=>K!==H&&le(K,H)):subs.filter(K=>K!==H&&normal(K,H));
      return choices.filter(K=>!choices.some(J=>K!==J&&le(K,J)));
    });
    const count=(kind,H)=>stored('count:'+kind+':'+H.id,()=>{
      const options=moves(kind,H);
      return options.length?options.reduce((n,K)=>n+count(kind,K),0):1;
    });
    // Merge paths only after distinguishing the actual subgroup choices.
    // The same suffix can occur beneath several different prefixes.
    const seriesTypes=(kind,H=G)=>stored('seriesTypes:'+kind+':'+H.id,()=>{
      if(H===one)return [{terms:[H.type],count:1}];
      const groups=new Map();
      for(const K of moves(kind,H))for(const suffix of seriesTypes(kind,K)){
        const terms=[H.type,...suffix.terms],key=JSON.stringify(terms);
        const row=groups.get(key);
        if(row)row.count+=suffix.count;
        else groups.set(key,{terms,count:suffix.count});
      }
      return [...groups.values()];
    });
    const type=(H,K)=>stored('q:'+H.id+':'+K.id,()=>{
      if(!normal(K,H))throw Error('Undefined quotient '+H.id+'/'+K.id);
      if(K===one)return H.type;
      if(K===H)return 'C_1';
      if(A.additional)return A.quotient(H,K);
      const q=section(A,H,K);
      if(q.center===q.orders.length)return abelianType(q.orders);
      const match=H===G && catalog.get(nonabelian[key]?.[K.id]);
      return match?match.type:'('+H.type+')/('+K.type+')';
    });
    function extension(H,K){
      if(!H.normal||!K.normal||!le(K,H))throw Error('Expected normal terms K ≤ H');
      if(K===one)return {built:api,kernel:H,project:J=>J};
      if(A.additional&&!A.sites){
        // The correspondence theorem gives the quotient lattice directly.
        // Project subgroup IDs, never just their isomorphism types.
        const {built,project}=stored('interval:'+K.id,()=>{
          const project=J=>stored('project:'+K.id+':'+J.id,()=>{
            if(!le(K,J))throw Error('Subgroup outside quotient interval');
            return {...J,type:type(J,K),order:J.order/K.order,preimage:J};
          });
          const built={one:project(K),D,settings,A:{additional:true,type:type(G,K),size:K.index,center:project(upper(K))},
            le:(L,J)=>le(L.preimage,J.preimage),
            derived:J=>{
              const d=derived(J.preimage);
              // (J/K)′ = J′K/K. Subgroups are ordered by decreasing size.
              return project(subs.findLast(L=>le(d,L)&&le(K,L)));
            }};
          return {built,project};
        });
        return {built,project,kernel:project(H)};
      }
      const {built,map}=stored('model:'+K.id,()=>{
        const entry=entries.find(e=>e.type===type(G,K));
        const built=model(entry.key,side);
        const q=section(A,G,K),f=coordinates(built.A,q);
        if(!f)throw Error('No isomorphism for '+key+'/'+K.id);
        return {built,map:f.map(i=>q.reps[i])};
      });
      // Use the same identification for every subgroup in the interval [K,G].
      const project=J=>stored('image:'+K.id+':'+J.id,()=>{
        if(!le(K,J))throw Error('Subgroup must contain the kernel');
        return built.A.find(built.A.elements.filter(x=>J.members.includes(map[x])));
      });
      return {built,kernel:project(H),project};
    }
    const settings={mode:'elements',layout:'auto',notation:A.defaultNotation,headSize:'Medium',atTip:true,
      gens:key==='DQ16'?A.alternate:A.graphGens||A.gens,latticeLayout:groupGeometry.latticeLayouts(key)[0],
      types:true,index:true,order:true,zoom:false,element:null,classMember:null};
    const api={A,D,G,one,subs,normals,settings,le,normal,comm,derived,lower,upper,chains,solvable,nilpotent,moves,count,seriesTypes,type,extension};
    return api;
  }
  // Names of proper nonabelian sections used in this catalog. The tests verify
  // these identifications by constructing isomorphisms, not just comparing orders.
  const nonabelian={
    "D6":{"center": "D3"},
    "Dic6":{"center": "D3"},
    "D8":{"center": "D4"},
    "SD8":{"center": "D4"},
    "Q16":{"center": "D4"},
    "C4rtC4":{"h12": "D4", "h13": "Q8"},
    "D4xC2":{"h28": "D4", "h29": "D4"},
    "Q8xC2":{"h16": "Q8", "h17": "Q8"},
    "V4rtC4":{"h18": "D4", "h21": "D4"},
    "D9":{"h5": "D3"},
    "D3xC3":{"center": "D3"},
    "C3rtD3":{"rot": "D3", "h15": "D3", "h16": "D3", "h17": "D3"},
    "D10":{"center": "D5"},
    "Dic10":{"center": "D5"},
    "D12":{"h12": "D3", "h19": "D4", "center": "D6"},
    "C3rtC8":{"center": "D3", "h8": "Dic6"},
    "C3rtD4":{"h15": "D3", "rot": "D4", "center": "D6"},
    "Dic6xC2":{"center": "D3", "h18": "D6", "h19": "Dic6", "h20": "Dic6"},
    "D4xC3":{"h13": "D4"},
    "Q8xC3":{"h9": "Q8"},
    "D3xC4":{"center": "D3", "h21": "D6"},
    "D3xV4":{"center": "D3", "h41": "D6", "h45": "D6", "h49": "D6"},
    "Dic12":{"h8": "D3", "h15": "Q8", "center": "D6"},
    "S4":{"h12": "D3"},
    "A4xC2":{"center": "A4"},
    "SL23":{"center": "A4"},
    "D14":{"center": "D7"},
    "Dic14":{"center": "D7"},
    "D15":{"h10": "D3", "h11": "D5"},
    "D3xC5":{"center": "D3"},
    "D5xC3":{"center": "D5"},
    "W4":{"center": "D4", "h23": "D4", "h28": "V4rtC4"},
    "WV":{"h46": "D4", "h54": "D4", "h62": "D4", "h71": "D4", "h75": "D4", "h80": "D4", "h90": "D4xC2", "h95": "D4xC2", "h100": "D4xC2"},
    "C8rt5C4":{"h19": "SA8", "h20": "SA8"},
    "D16":{"h9": "D4", "center": "D8"},
    "SD16":{"h9": "D4", "center": "D8"},
    "DQ16":{"center": "D4", "h33": "D4", "h34": "D4xC2"},
    "C8dotC4":{"center": "D4", "h13": "Q8", "h14": "C4rtC4"},
    "Q32":{"h9": "D4", "center": "D8"},
    "A4xC3":{"center": "A4"},
    "V4rtC9":{"center": "A4"},
    "C5rtC8":{"center": "AGL15"},
    "S4xC2":{"h27": "D3", "h49": "D6", "center": "S4"},
    "C3rtC16":{"center": "D3", "h8": "Dic6", "h10": "C3rtC8"},
    "GL23":{"h13": "D3", "center": "S4"},
    "C3rtDQ8":{"h18": "D3", "h44": "D6", "h45": "D6", "h46": "D6", "h59": "DQ8", "center": "D3xV4"},
    "2O":{"h13": "D3", "center": "S4"},
    "C7rtC9":{"center": "C7rtC3"},
    "C16rt5C4":{"h23": "SA8", "h24": "SA8", "h25": "C8rt5C4"},
    "C16rt9C4":{"h26": "SA16", "h27": "SA16"},
    "Q64":{"h9": "D4", "h18": "D8", "center": "D16"},
    "Q8rtC9":{"center": "A4", "h18": "SL23", "h19": "V4rtC9"},
    "C5rtC16":{"center": "AGL15", "h16": "C5rtC8"},
    "C9rt4C9":{"h19": "C9rtC3", "h20": "C9rtC3", "h21": "C9rtC3"},
    "C3rtC32":{"center": "D3", "h8": "Dic6", "h10": "C3rtC8", "h12": "C3rtC16"},
    "V4rtC27":{"center": "A4", "h15": "V4rtC9"},
    "A5xC2":{"center": "A5"},
    "2I":{"center": "A5"},
    "Q8rtC27":{"center": "A4", "h18": "SL23", "h20": "V4rtC9", "h24": "Q8rtC9", "h25": "V4rtC27"}
  };
  return {entries,catalog,group,model,finiteGroup:Algebra.finiteGroup,section,coordinates,abelianType,Diagrams,groupGeometry,nonabelian};
})();
if(typeof module!=='undefined')module.exports=Series;
