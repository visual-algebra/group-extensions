// Offline calculator for the additional catalog. No downloads or CAS needed.
// Construct groups by their operations, then enumerate subgroups and sections.
const assert=require('node:assert/strict'),fs=require('node:fs');
const Series=require('./series');
const range=n=>Array.from({length:n},(_,i)=>i);
const list=[];
function add(key,type,family,shape,spec,options={}){
  list.push({key,type,family,shape,...spec,...options});
}
function cyclicByCyclic(n,m,r,carry=0){
  const powers=[1];
  for(let i=1;i<=m;i++)powers.push(powers[i-1]*r%n);
  assert.equal(powers[m],1);assert.equal(carry*(r-1)%n,0);
  return {size:n*m,gens:[1,n],mul:(a,b)=>
    (a%n+powers[Math.floor(a/n)]*(b%n)+(Math.floor(a/n)+Math.floor(b/n)>=m?carry:0))%n+
    (a-a%n+b-b%n)%(n*m)};
}
function action(p,n){
  for(let a=2;a<p;a++){
    let i=1,x=a;
    while(x!==1){i++;x=x*a%p}
    if(i===n)return a;
  }
  throw Error('No action of order '+n);
}
for(const [p,ms] of [[11,[5,10]],[13,[3,4,6,12]],[17,[4,8,16]],[19,[3,6,9,18]],[23,[11,22]],[31,[5,15]]]){
  for(const m of ms)add('C'+p+'rtC'+m,'C_'+p+' ⋊ C_'+m,'Affine and Frobenius groups','affine',
    cyclicByCyclic(p,m,action(p,m)),{p,m,diagramOnly:p>13||m===12||m===6||m===10,title:m===p-1?'Affine general linear group on '+p+' points':'Frobenius group'});
}
for(const [p,m,q] of [[3,64,2],[5,32,4],[7,27,3],[7,81,3]])
  add('C'+p+'rtC'+m,'C_'+p+' ⋊ C_'+m,'Other semidirect products','tower',cyclicByCyclic(p,m,action(p,q)),{p,m,q});
for(const p of [11,13,17,19])
  add('Dic'+2*p,'Dic_'+2*p,'Dicyclic groups','tower',cyclicByCyclic(p,4,p-1),{p,m:4,q:2,diagramOnly:p>13});
for(const n of [32,64]){
  const opts={diagramOnly:true};
  add('D'+n,'D_'+n,'Dihedral groups','binary',cyclicByCyclic(n,2,n-1),opts);
  add('SD'+n,'SD_'+n,'Other semidirect products','binary',cyclicByCyclic(n,2,n/2-1),opts);
}
for(const n of [64,128])
  add('Q'+2*n,'Q_'+2*n,'Dicyclic groups','binary',cyclicByCyclic(n,2,n-1,n/2),{title:'Generalized quaternion group',diagramOnly:true});
for(const [p,n] of [[2,32],[3,27],[5,25],[7,49]]){
  add('C'+n+'rtC'+p,p===2?'SA_32':'C_'+n+' ⋊ C_'+p,'Other semidirect products','modular',cyclicByCyclic(n,p,1+n/p),{p});
}
for(const p of [5,7]){
  const i=a=>a%p,j=a=>Math.floor(a/p)%p,k=a=>Math.floor(a/p/p);
  add('Heis'+p,'Heis_'+p,'Heisenberg groups','heis',
    {size:p**3,gens:[1,p],mul:(a,b)=>(i(a)+i(b))%p+p*((j(a)+j(b))%p)+p*p*((k(a)+k(b)+i(a)*j(b))%p)},
    {p,diagramOnly:true,title:'Heisenberg group over the field of '+p+' elements'});
}
// Lift the order-three action on the Klein four and quaternion groups
// along C_81 -> C_27, using the existing normal forms.
for(const [n,key,type] of [[4,'V4','V_4'],[8,'Q8','Q_8']]){
  const B=Series.group(key+'rtC27');
  const mul=(x,y)=>((x-x%n+y-y%n)%(n*81))+B.mul(x%B.size,y%B.size)%n;
  add(key+'rtC81',type+' ⋊ C_81','Other semidirect products','tetra',{size:81*n,mul},{diagramOnly:true});
}
// Matrix groups. The field of order 8 uses X^3 + X + 1.
function matrices(p,kind){
  const field=range(p),affine=kind==='AGL',projective=kind==='PSL';
  const plus=p===8?(a,b)=>a^b:(a,b)=>(a+b)%p;
  const times=p===8?(a,b)=>{
    let c=0;
    for(;b;b>>=1){if(b&1)c^=a;a<<=1;if(a&8)a^=11}
    return c;
  }:(a,b)=>a*b%p;
  const dot=(a,b,x,y)=>plus(times(a,x),times(b,y));
  const all=[],ids=new Map(),index=t=>t.reduce((a,b)=>p*a+b,0);
  function put(t){
    if(ids.has(index(t)))return;
    ids.set(index(t),all.length);
    if(projective&&p!==8)ids.set(index(t.map(x=>(p-x)%p)),all.length);
    all.push(t);
  }
  put(affine?[1,0,0,1,0,0]:[1,0,0,1]);
  for(const a of field)for(const b of field)for(const c of field)for(const d of field){
    const det=plus(times(a,d),times(b,p===8?c:(p-c)%p));
    if(affine&&det){for(const x of field)for(const y of field)put([a,b,c,d,x,y])}
    else if(!affine&&det===1)put([a,b,c,d]);
  }
  function mul(i,j){
    const [a,b,c,d,u,v]=all[i],[x,y,z,w,s,t]=all[j];
    const prod=[dot(a,b,x,z),dot(a,b,y,w),dot(c,d,x,z),dot(c,d,y,w)];
    if(affine)prod.push(plus(u,dot(a,b,s,t)),plus(v,dot(c,d,s,t)));
    return ids.get(index(prod));
  }
  return {size:all.length,mul};
}
function permutations(n,even){
  const all=[],ids=new Map();
  function visit(a,b,sign){
    if(!b.length&&(!even||!sign)){ids.set(a.join(''),all.length);all.push(a)}
    b.forEach((x,i)=>visit([...a,x],b.filter(y=>y!==x),sign^(i%2)));
  }
  visit([],range(n),0);
  return {size:all.length,mul:(a,b)=>ids.get(all[b].map(i=>all[a][i]).join(''))};
}
const linear='Linear and projective groups';
for(const p of [7,8,11,13])
  add('PSL2_'+p,'PSL_2('+(p===8?'𝔽':'ℤ')+'_'+p+')',linear,'named',matrices(p,'PSL'),{simple:true,diagramOnly:true,title:'Projective special linear group'});
add('A6','A_6','Alternating and symmetric groups','named',permutations(6,true),{diagramOnly:true,simple:true,gap:118,title:'Alternating group on six letters'});
add('SL27','SL_2(ℤ_7)',linear,'named',matrices(7,'SL'),{diagramOnly:true,title:'Special linear group'});
add('AGL23','AGL_2(ℤ_3)',linear,'named',matrices(3,'AGL'),{diagramOnly:true,title:'Affine general linear group'});
// Two-digit cyclic groups and two-generator abelian groups in invariant factors.
const prime=n=>n>=2&&!range(Math.floor(Math.sqrt(n))+1).some(d=>d>=2&&n%d===0);
for(let n=33;n<100;n++){
  add('C'+n,'C_'+n,'Cyclic','divisors',{size:n,gens:[1],mul:(a,b)=>(a+b)%n});
  for(let m=2;m*m<=n;m++)if(n%(m*m)===0&&![64,81].includes(n)){
    const a=n/m;
    add('C'+a+'xC'+m,a===m?'C_'+m+'^2':'C_'+a+' × C_'+m,'Abelian','ranked',cyclicByCyclic(a,m,1));
  }
}
for(let n=17;n<=49;n++){
  if(n!==32)add('D'+n,'D_'+n,'Dihedral groups',prime(n)?'affine':'ranked',
    cyclicByCyclic(n,2,n-1),{p:n,m:2,diagramOnly:true});
  if(n%2===0&&![22,26,32,34,38].includes(n))add('Dic'+n,'Dic_'+n,'Dicyclic groups','ranked',
    cyclicByCyclic(n,2,n-1,n/2),{diagramOnly:true});
}
for(let p=29;p<=157;p++)if(prime(p)){
  for(const m of [3,4,5,6,7,8,9,10,11,12,13,16,17,18,19,22]){
    if((p-1)%m||p*m>820||list.some(e=>e.key==='C'+p+'rtC'+m))continue;
    add('C'+p+'rtC'+m,'C_'+p+' ⋊ C_'+m,'Affine and Frobenius groups','affine',
      cyclicByCyclic(p,m,action(p,m)),{p,m,diagramOnly:true,title:'Frobenius group'});
  }
}
function product(B,C){
  const n=B.size;
  return {size:n*C.size,gens:[...B.gens,...C.gens.map(i=>i*n)],
    mul:(x,y)=>B.mul(x%n,y%n)+n*C.mul(Math.floor(x/n),Math.floor(y/n))};
}
const products={
  C2:['D8','Q16','SD8','SA8','DQ8','V4rtC4','C4rtC4','D4xC2','Q8xC2','SL23','C3rtC8','C3rtD4','Dic12','A4xC2'],
  C3:['A5','D8','Q16','SD8','SA8','DQ8','V4rtC4','C4rtC4','D4xC2','Q8xC2','A4xC2','S4','SL23','Heis3','C9rtC3'],
  C4:['Q8','D4','Dic6','A4','D3','SL23','S4'],C8:['D3'],D3:['A5','D3','Q8','D4','A4','Dic6'],
  C5:['D3','Q8','D4','A4','Dic6','D8','Q16'],C7:['A5','Q8','D4','D3','A4'],C11:['D3','Q8','D4'],C13:['D3']
};
for(const [right,lefts] of Object.entries(products))for(const left of lefts){
  const B=Series.group(left),C=Series.group(right);
  if(Series.catalog.has(left+'x'+right)||['SL23xC4','S4xC4','Dic6xD3','DQ8xC2','V4rtC4xC2','D4xC2xC2','Q8xC2xC2','C3rtD4xC2','D4xC2xC3','D4xD3','Heis3xC3'].includes(left+'x'+right))continue;
  // Parenthesize the semidirect factor before adjoining a direct factor.
  const factor=B.type.includes(' ⋊ ')?'('+B.type+')':B.type;
  const type=left===right?'D_3^2':(factor+' × '+C.type)
    .replace(' × C_2 × C_3',' × C_6').replace(' × C_2 × C_2',' × V_4');
  add(left+'x'+right,type,'Other direct products','ranked',product(B,C),{diagramOnly:type!=='Q_8 × C_6'});
}

// GAP SmallGrp right regular generators. A permutation stored at y maps
// every x to xy. Reconstruct the table by multiplying on the right.
const small=require('./smallgroups.json');
for(const {key,size,gap,type,generators,classes,subgroups} of small){
  if(!generators){
    const spec=list.find(s=>s.key===key);
    if(spec)spec.gap=gap;
    else assert.equal(Series.catalog.get(key).gap,gap,key);
    continue;
  }
  const columns=[range(size)],queue=[0];
  for(const y of queue)for(const perm of generators){
    const z=perm[y];
    if(!columns[z]){
      columns[z]=columns[y].map(x=>perm[x]);
      queue.push(z);
    }
  }
  assert.equal(queue.length,size);
  const gens=generators.map(p=>p[0]);
  const mul=(x,y)=>columns[y][x];
  for(const x of queue)for(const y of queue)for(const g of gens)
    assert.equal(mul(x,mul(y,g)),mul(mul(x,y),g));
  const family=generators.every(p=>generators.every(q=>p[q[0]]===q[p[0]]))?'Abelian':
    type.includes('.')?'Other named groups':type.lastIndexOf('⋊')>type.lastIndexOf('×')?'Other semidirect products':'Other direct products';
  add(key,type,family,'ranked',{size,gens,mul},{gap,diagramOnly:classes!==subgroups});
}

// Construct <H,x> for one H per conjugacy class. Conjugating every result
// supplies all overgroups of every conjugate of H. One x per right coset suffices.
function compute(spec){
  const {size,mul}=spec,els=range(size),table=els.map(i=>Uint16Array.from(els,j=>mul(i,j)));
  const inv=els.map(i=>table[i].indexOf(0));
  assert(inv.every(x=>x>=0));
  function closure(gens){
    const set=[0],seen=new Uint8Array(size);seen[0]=1;
    for(const i of set)for(const g of gens){
      const j=table[i][g];
      if(!seen[j]){seen[j]=1;set.push(j)}
    }
    return set.sort((a,b)=>a-b);
  }
  const generators=spec.gens||[];
  let current=closure(generators);
  while(current.length<size){generators.push(els.find(i=>!current.includes(i)));current=closure(generators)}
  const conj=els.map(g=>Uint16Array.from(els,x=>table[table[g][x]][inv[g]]));
  const subs=new Map(),classes=[];
  const lookup=xs=>subs.get(xs.join());
  function orbit(gens){
    const group=[{gens,xs:closure(gens)}];
    if(lookup(group[0].xs))return;
    classes.push(group);
    subs.set(group[0].xs.join(),group[0]);
    for(const H of group){
      H.group=group;H.set=new Set(H.xs);
      for(const g of generators){
        const xs=H.xs.map(x=>conj[g][x]).sort((a,b)=>a-b);
        if(lookup(xs))continue;
        const K={gens:H.gens.map(x=>conj[g][x]),xs};
        group.push(K);subs.set(xs.join(),K);
      }
    }
  }
  orbit([]);
  for(const [H] of classes){
    const seen=new Set(H.xs);
    for(const x of els)if(!seen.has(x)){
      orbit([...H.gens,x]);
      for(const y of H.xs)seen.add(table[y][x]);
    }
  }
  classes.sort(([a],[b])=>b.xs.length-a.xs.length);
  const sub=classes.flat(),G=sub[0],one=sub.at(-1);
  const le=(H,K)=>H.gens.every(x=>K.set.has(x));
  for(const [i,H] of sub.entries()){
    H.i=i;H.order=H.xs.length;
    H.normalizer=lookup(els.filter(g=>H.gens.every(x=>H.set.has(conj[g][x]))));
    assert.equal(H.normalizer.xs.length*H.group.length,size);
    const over=[];
    for(let j=i-1;j>=0;j--){const K=sub[j];if(le(H,K)&&!over.some(L=>le(L,K)))over.push(K)}
    H.over=over;
  }
  const comm=(x,y)=>table[conj[x][y]][inv[y]];
  function bracket(H,K){
    // Close generator commutators under conjugation by H and K.
    const gens=new Set(H.gens.flatMap(x=>K.gens.map(y=>comm(x,y))));
    for(const x of gens)for(const g of [...H.gens,...K.gens])gens.add(conj[g][x]);
    return lookup(closure(gens));
  }
  const normal=(K,H)=>le(K,H)&&le(H,K.normalizer);
  for(const H of sub){
    H.der=bracket(H,H);
    if(H.normalizer===G){
      H.down=bracket(G,H);
      H.up=lookup(els.filter(x=>generators.every(g=>H.set.has(comm(x,g)))));
    }
  }
  assert.equal(!!spec.simple||prime(size),sub.filter(H=>H.group.length===1).length===2);
  const A={size,gens:generators,mul:(x,y)=>table[x][y]};
  return {sub,classes,G,one,normal,le,A,table};
}
// Classify nonabelian sections by an explicit bijective homomorphism.
// The histogram is a prefilter, never an identification.
const candidates=new Map();
function register(A){
  const elements=range(A.size);
  const orders=elements.map(x=>{let n=1;for(let y=x;y;y=A.mul(y,x))n++;return n});
  const key=orders.slice().sort((a,b)=>a-b).join();
  if(!candidates.has(key))candidates.set(key,[]);
  candidates.get(key).push({...A,order:x=>orders[x]});
}
for(const e of Series.entries)if(!e.additional&&!(e.derivedLength<=1))register(Series.group(e.key));
for(const spec of list)if(spec.gens)register(spec);
for(const p of range(158).filter(p=>prime(p)&&p>=53))register({type:'D_'+p,...cyclicByCyclic(p,2,p-1)});
for(const [p,m] of [[19,3],[31,3],[7,6]])register({type:'C_'+p+' ⋊ C_'+m,...cyclicByCyclic(p,m,action(p,m))});
for(const m of [8,16])register({type:'C_5 ⋊ C_'+m,...cyclicByCyclic(5,m,4)});
register({type:'C_14 ⋊ C_3',...cyclicByCyclic(14,3,9)});
const q8=Series.group("Q8");
for(const n of [9,27])register({type:"Q_8 × C_"+n,size:8*n,gens:[...q8.gens,8],mul:(x,y)=>q8.mul(x%8,y%8)+(x-x%8+y-y%8)%(8*n)});
const d3=Series.group('D3');
register({type:'D_3^2',size:36,gens:[...d3.gens,...d3.gens.map(x=>6*x)],
  mul:(x,y)=>d3.mul(x%6,y%6)+6*d3.mul(Math.floor(x/6),Math.floor(y/6))});
// Order-four action (x,y) -> (-y,x) on the translation plane.
register({type:'C_3^2 ⋊ C_4',size:36,gens:[1,9],mul:(a,b)=>{
  let x=b%3,y=Math.floor(b/3)%3;
  for(let i=0;i<Math.floor(a/9);i++)[x,y]=[(3-y)%3,x];
  return (a+x)%3+3*((Math.floor(a/3)+y)%3)+(a-a%9+b-b%9)%36;
}});
function classify(A,H,K){
  if(H===K)return 'C_1';
  const q=Series.section(A,{members:H.xs},{members:K.xs});
  if(q.center===q.orders.length)return Series.abelianType(q.orders);
  const key=q.orders.slice().sort((a,b)=>a-b).join();
  const found=candidates.get(key)?.find(b=>Series.coordinates(b,q));
  if(found)return found.type;
  const hist={};for(const n of q.orders)hist[n]=(hist[n]||0)+1;
  return '?'+q.orders.length+' '+JSON.stringify(hist);
}
for(const a of ['A4','D5','D3','V4','C5','C3','C2'])for(const b of ['C7','C3','D3','C2']){
 const x=Series.group(a),y=Series.group(b);
 register({type:x.type+' × '+y.type,...product(x,y)});
}
const results=[],unknown=new Set();
for(const spec of list){
 if(process.argv[2]&&!new RegExp(process.argv[2]).test(spec.key))continue;
 const {classes,sub,one,G,A,le,normal,table}=compute(spec);
 if(!spec.gens)register({...spec,gens:A.gens});
 const {gens,mul,...meta}=spec;
 const positions=require('./catalog-positions.json');
 if(meta.shape==='ranked'&&!positions[meta.key]){
   assert(!meta.key.startsWith('SG'),'Missing diagram for '+meta.key);
   continue;
 }
 const check=small.find(e=>e.key===spec.key);
 if(check?.classes){
   assert.equal(classes.length,check.classes,spec.key);
   assert.equal(sub.length,check.subgroups,spec.key);
 }
 const layout=positions[meta.key];
 if(layout){
   meta.coordinates=layout.xs||layout;
   if(layout.ys)meta.heights=layout.ys;
   if(layout.lattice){
     meta.fullLayout=layout.lattice;
     meta.diagramOnly=false;
   }
 }
 if(/^D(1[7-9]|2[0-9]|3[01])$/.test(spec.key)||spec.key==='Dic24'||['D32','Dic22','Dic26','SD32','C32rtC2'].includes(spec.key)){
   // Record a generating set for each node in the two-ring coordinates.
   // For Dic(2p), a^i b^j ↦ r^(2i) s^j, where s² = r^p.
   const p=spec.p;
   const site=spec.key.startsWith("Dic")&&p?x=>(2*(x%p)+p*Math.floor(x/(2*p)))%(2*p)+2*p*(Math.floor(x/p)%2):x=>x;
   meta.sites=sub.map(h=>h.gens.map(site));
 }
 const histogram={};
 for(let x=0;x<A.size;x++){
   let n=1;for(let y=x;y;y=table[y][x])n++;
   histogram[n]=(histogram[n]||0)+1;
 }
 for(const group of classes){
   const [H]=group;
   let type=H===G?spec.type:classify(A,H,one);
   if(type.startsWith('?')&&spec.key==='AGL23'){
     // A subgroup containing all translations splits over the origin stabilizer.
     const V=sub.find(v=>v.order===9&&v.normalizer===G);
     assert(le(V,H));
     const complement=classify(A,H,V);
     type=H.order===216?'ASL_2(𝔽_3)':'C_3^2 ⋊ '+complement;
     if(H.order===54&&H.der.order===27){
       assert.equal(classify(A,H.der,one),'Heis(ℤ_3)');
       type='Heis(ℤ_3) ⋊ C_2';
     }
     const ids=H.xs,idx=new Map(ids.map((x,i)=>[x,i]));
     register({type,size:ids.length,gens:H.gens.map(x=>idx.get(x)),mul:(a,b)=>idx.get(table[ids[a]][ids[b]])});
   }
   for(const h of group)h.type=type;
   if(type.startsWith('?'))unknown.add(spec.key+' '+type);
 }
 const data=sub.map(H=>{
   const sections={},central=[];
   for(const K of sub)if(K!==one&&K!==H&&normal(K,H)){
     const t=classify(A,H,K);
     if(t.startsWith('?'))unknown.add(spec.key+' quotient '+H.type+'/'+K.type+' '+t);
     sections[K.i]=t;
     if(K.gens.every(x=>H.gens.every(y=>table[x][y]===table[y][x])))central.push(K.i);
   }
   return [H.order,H.type,H.group[0].i,H.over.map(K=>K.i),H.normalizer.i,H.der.i,H.down?.i,H.up?.i,sections,central];
 });
 function length(field){
   let H=G,i=0;
   while(H!==one){if(H===H[field])return;i++;H=H[field]}
   return i;
 }
 results.push({...meta,derivedLength:length('der'),nilpotencyClass:length('down'),histogram,data});
}
console.log([...unknown].join('\n'));
assert.equal(unknown.size,0);
if(!process.argv[2])fs.writeFileSync('catalog-data.js',
  '// Generated by node catalog-build.cjs\nconst CatalogData=[\n'+results.map(r=>JSON.stringify(r)).join(',\n')+'\n];\nif(typeof module!=="undefined")module.exports=CatalogData;\n');
