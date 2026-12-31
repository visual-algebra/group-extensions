// Additional groups are self-contained records. Their subgroups are indexed
// individually, even when the visual layer shows only conjugacy classes.
((S,records,render)=>{
  // Visual Algebra, Chapter 6 exercises, fig6:PSL(2,173). This one record
  // is a class poset. Only 1 and G can occur in a subnormal chain in G.
  const prime={
    key:'PSL2_173',size:2588772,type:'PSL_2(ℤ_173)',shape:'named',
    title:'Projective special linear group',family:'Linear and projective groups',
    diagramOnly:true,classOnly:true,simple:true,
    // order, type, multiplicity, immediate superclasses
    data:[
      [2588772,'PSL_2(ℤ_173)',1,[]],
      [14878,'C_173 ⋊ C_86',174,[0]],
      [7439,'C_173 ⋊ C_43',174,[1]],
      [346,'D_173',174,[1]],
      [174,'D_87',14878,[0]],
      [173,'C_173',174,[2,3]],
      [172,'D_86',15051,[0]],
      [87,'C_87',14878,[4]],
      [86,'C_86',15051,[1,6]],
      [86,'D_43',15051,[6]],
      [86,'D_43',15051,[6]],
      [58,'D_29',44634,[4]],
      [43,'C_43',15051,[2,8,9,10]],
      [29,'C_29',14878,[7,11]],
      [12,'A_4',215731,[0]],
      [6,'D_3',431462,[4]],
      [4,'V_4',215731,[6,14]],
      [3,'C_3',14878,[7,14,15]],
      [2,'C_2',15051,[3,8,9,10,11,15,16]],
      [1,'C_1',1,[5,12,13,17,18]]
    ]
  };
  function rings(meta,subgroups){
    const n=meta.size/2,dic=meta.key.startsWith('Dic'),flip=meta.key.startsWith('D')&&!dic;
    const a=meta.key==='SD32'?n/2-1:meta.type==='SA_32'?n/2+1:n-1;
    const mul=(x,y)=>(x%n+(x>=n?a:1)*(y%n)+(dic&&x>=n&&y>=n?n/2:0))%n+
      ((x>=n)!==(y>=n)?n:0);
    const pow=i=>!i?'':i===1?'r':'r^'+i;
    const b=flip?'f':'s';
    const word=(x,t)=>x<n?pow(x)||'1':t==='reverse'?b+pow(x*a%n):pow(x%n)+b;
    const levels=subgroups.map(h=>[h.id,meta.sites[h.i],h.type]);
    return S.finiteGroup({...meta,n,shape:undefined,geometry:'rings',custom:true,dic,gens:[1,n],
      notation:{rs:'Rotation first',reverse:'Rotation last'},word,mul,levels});
  }
  function create(meta,data){
    const id=i=>i===0?'G':i===data.length-1?'e':'h'+i;
    const sets=new Map();
    const subgroups=data.map(([order,type,r,above,n,der,down,up,sections,central],i)=>{
      const rep=id(meta.classOnly?i:r);
      if(!sets.has(rep))sets.set(rep,[]);
      const conjugates=sets.get(rep);
      conjugates.push(id(i));
      return {i,id:id(i),order,index:meta.size/order,type,rep,conjugates,
        normal:meta.classOnly?r===1:n===0,over:above.map(id),normalizer:meta.classOnly?null:id(n),
        der,down,up,sections,central};
    });
    const byId=Object.fromEntries(subgroups.map(h=>[h.id,h])),G=byId.G,one=byId.e;
    const above=[];
    for(const h of subgroups){
      h.classSize=meta.classOnly?data[h.i][2]:h.conjugates.length;
      const parents=new Set([h]);
      for(const k of h.over)for(const j of above[byId[k].i])parents.add(j);
      above.push(parents);
    }
    const le=(K,H)=>above[K.i].has(H);
    const normal=(K,H)=>meta.classOnly?K===H||K===one:le(K,H)&&le(H,byId[K.normalizer]);
    function step(H,field){
      if(meta.classOnly&&H.normal)return H;
      const next=subgroups[H[field]];
      if(!next)throw Error('Unavailable '+field+' step at '+H.id);
      return next;
    }
    const derived=H=>step(H,'der'),lower=H=>step(H,'down'),upper=H=>step(H,'up');
    const centralIn=(K,H)=>K===one||H.central?.includes(K.i);
    const quotient=(H,K)=>K===one?H.type:H===K?'C_1':H.sections[K.i];
    const name=h=>h.id==='G'||h.order===1?h.type:'H_'+h.i;
    const D={typeset:S.Diagrams.typeset,name,typeLabel:type=>type};
    const A={...meta,byId,subgroups,one,center:upper(one),derived:derived(G),D,
      le,isNormal:normal,derivedOf:derived,lower,upper,centralIn,quotient,withAction:side=>({...A,side})};
    D.lattice=settings=>render(A,settings,S.Diagrams);
    if(meta.sites){
      const native=rings(meta,subgroups);
      for(const h of subgroups){
        const k=native.byId[h.id];
        h.members=k.members;h.gens=k.gens;
      }
      A.withAction=side=>{
        const view=native.withAction(side),renderer=S.Diagrams.forGroup(view);
        return {...view,...A,side,defaultNotation:view.defaultNotation,
          D:{...renderer,lattice:D.lattice}};
      };
    }
    return A;
  }
  for(const {data,...info} of [...records,prime]){
    const meta={...info,additional:true,solvable:info.derivedLength!==undefined,
      nilpotent:info.nilpotencyClass!==undefined,
      subgroupCount:info.classOnly?data.reduce((n,r)=>n+r[2],0):data.length,
      classCount:info.classOnly?data.length:data.filter((r,i)=>r[2]===i).length};
    if(S.catalog.has(meta.key))throw Error('Duplicate group '+meta.key);
    const entry={...meta,create:()=>create(meta,data)};
    S.entries.push(entry);
    S.catalog.set(entry.key,entry);
  }
  // Keep original examples in the same families as the additional groups.
  for(const key of ['A4','S4','A5','S5'])S.catalog.get(key).family='Alternating and symmetric groups';
  S.catalog.get('Heis3').family='Heisenberg groups';
  S.entries.sort((a,b)=>a.size-b.size);
})(typeof module==='undefined'?Series:require('./series'),
   typeof module==='undefined'?CatalogData:require('./catalog-data'),
   typeof module==='undefined'?catalogLattice:require('./catalog-layout'));
if(typeof module!=='undefined')module.exports=require('./series');
