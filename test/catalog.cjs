const S=require('../catalog'),assert=require('node:assert/strict');
const reference=require('../smallgroups.json');
// NumberSmallGroups(1), ..., NumberSmallGroups(63), GAP 4.16.1
const totals=[1,1,1,2,1,2,1,5,2,2,1,5,1,2,1,14,1,5,1,5,2,2,1,15,2,2,5,4,1,4,1,51,1,2,1,14,1,2,2,14,1,6,1,4,2,2,1,52,2,5,1,5,1,15,2,13,2,2,1,13,1,2,4];
for(const [i,total] of totals.entries()){
 const size=i+1;
 const entries=S.entries.filter(e=>e.size===size);
 assert.deepEqual(entries.map(e=>e.gap).sort((a,b)=>a-b),Array.from({length:total},(_,i)=>i+1));
 for(const e of entries){
   const r=reference.find(r=>r.key===e.key);
   assert.deepEqual([e.size,e.gap,e.subgroupCount,e.classCount],[r.size,r.gap,r.subgroups,r.classes],e.key);
 }
}
const added=S.entries.filter(e=>e.additional);
assert.equal(S.entries.length,526);
assert.deepEqual(S.entries.filter(e=>!e.gap).map(e=>e.key),['PSL2_173']);
for(const r of reference)assert.equal(S.catalog.get(r.key).gap,r.gap,r.key);
assert.deepEqual(S.entries.filter(e=>e.family==='Alternating and symmetric groups').map(e=>e.key),['A4','S4','A5','S5','A6']);
assert.equal(S.catalog.get('Q8xC2xC3').type,'Q_8 × C_6');
assert.equal(S.catalog.get('C9rtC3xC3').type,'(C_9 ⋊ C_3) × C_3');
assert.deepEqual(S.entries.filter(e=>e.family==='Heisenberg groups').map(e=>e.size),[27,125,343]);
assert.ok(!S.catalog.get('Heis3').additional);
assert.equal(added.length,389);
assert.equal(S.catalog.size,S.entries.length);
assert.equal(added.filter(e=>!e.diagramOnly).length,123);
assert.equal(S.catalog.get('PSL2_173').subgroupCount,1058074);
assert.equal(S.catalog.get('PSL2_173').classCount,20);
assert.equal(S.catalog.get('A6').subgroupCount,501);
assert.equal(S.catalog.get('A6').classCount,22);
assert.equal(S.catalog.get('AGL23').derivedLength,5);
assert.equal(S.catalog.get('AGL23').type,'AGL_2(ℤ_3)');
assert.equal(S.catalog.get('Q256').nilpotencyClass,7);
let paths=0,sections=0,views=0;
for(const entry of added){
 const {key}=entry,M=S.model(key);
 const {A,G,one,normal,le,subs,normals,derived,upper,lower,chains}=M;
 const reps=subs.filter(h=>h.id===h.rep);
 assert.equal(reps.length,entry.classCount);
 assert.equal(reps.reduce((n,h)=>n+h.classSize,0),entry.subgroupCount);
 assert.equal(M.solvable,entry.solvable);
 assert.equal(M.nilpotent,entry.nilpotent);
 assert.equal(M.solvable?chains.derived.length-1:undefined,entry.derivedLength);
 assert.equal(M.nilpotent?chains.lower.length-1:undefined,entry.nilpotencyClass);
 assert.equal(M.nilpotent,chains.upper.at(-1)===G);
 assert.equal(derived(G),lower(G));
 if(A.sites){
   for(const side of ['left','right']){
     const B=S.model(key,side);
     assert.equal((B.D.cayley(B.settings,B.G).match(/class="vertex/g)||[]).length,A.size,key);
     for(const h of B.subs){
       const actual=B.A.find(h.members);
       assert.equal(actual.id,h.id);
       assert.equal(actual.normalizer,h.normalizer);
       assert.equal(h.members.length,h.order);
       assert.deepEqual(actual.over.slice().sort(),h.over.slice().sort());
     }
   }
 }
 for(const h of subs){
   assert.equal(h.classSize===1,h.normal);
   assert.equal(A.size,h.order*h.index);
   if(!A.classOnly){
     assert.equal(h.classSize,A.byId[h.normalizer].index);
     assert.ok(le(derived(h),h));
   }
   for(const k of h.over)assert.ok(A.byId[k].order>h.order&&A.byId[k].order%h.order===0);
 }
 for(const h of normals)for(const k of normals)if(le(k,h)){
   assert.equal(le(lower(h),k),le(h,upper(k)),key);
   const {built,kernel,project}=M.extension(h,k);
   assert.equal(built.A.size,k.index);
   assert.equal(kernel.index,h.index);
   assert.equal(built.le(kernel,built.A.center),le(lower(h),k));
   assert.equal(built.derived(kernel)===built.one,le(derived(h),k));
   for(const j of subs)if(le(k,j)){
     assert.ok(M.type(j,k));
     assert.equal(project(j).type,M.type(j,k),key);
     sections++;
   }
 }
 for(const kind of ['chief','composition']){
   function visit(H){
     if(H===one){paths++;return []}
     const choices=M.moves(kind,H);
     assert.ok(choices.length,key);
     const lists=choices.map(K=>{
       assert.ok(normal(K,H)&&K!==H);
       assert.ok(!subs.some(L=>L!==H&&L!==K&&le(K,L)&&le(L,H)&&(kind==='chief'?L.normal:normal(L,H))));
       return [M.type(H,K),...visit(K)].sort();
     });
     for(const list of lists)assert.deepEqual(list,lists[0],key);
     return lists[0];
   }
   const before=paths;
   visit(G);
   assert.equal(paths-before,M.count(kind,G));
   assert.equal(M.seriesTypes(kind).reduce((n,r)=>n+r.count,0),paths-before);
 }
 assert.equal(M.count('chief',G),M.count('chiefUp',one));
 for(const diagram of entry.diagramOnly?[true]:[false,true]){
   const svg=M.D.lattice({...M.settings,diagram});
   assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
   const [,width,height]=svg.match(/viewBox="0 0 (\d+) (\d+)"/);
   if(['A5xD3','AGL23','A4xC2xC2','D8xC2','C20xC4'].includes(key))assert.ok(width/height>1.25,key);
   if(['SG48_51','SG48_52'].includes(key))assert.ok(width/height<2,key);
   const nodes=[...svg.matchAll(/translate\(([-.\d]+) ([-.\d]+)\)" data-sub="(\w+)".*?<ellipse class="outline" rx="([.\d]+)" ry="([.\d]+)/g)].map(([,x,y,id,a,b])=>({x:+x,y:+y,id,a:+a,b:+b}));
   const byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
   const edges=[...svg.matchAll(/data-bottom="(\w+)" data-top="(\w+)"/g)].map(([,a,b])=>[byId[a],byId[b]]);
   assert.equal(nodes.length,diagram?entry.classCount:entry.subgroupCount);
   const expected=new Set();
   const node=h=>diagram?h.rep:h.id;
   for(const h of subs)for(const id of h.over)expected.add(node(h)+'/'+node(A.byId[id]));
   for(const [a,b] of edges){
     assert.ok(expected.delete(a.id+'/'+b.id),key);
     assert.ok(a.y-b.y>=30,key);
     for(const n of nodes){
       if(n.y>=a.y||n.y<=b.y)continue;
       // Distance to a cover in units of the actual label ellipse.
       const x=(a.x-b.x)/n.a,y=(a.y-b.y)/n.b;
       const d=Math.abs((n.x-b.x)/n.a*y-(n.y-b.y)/n.b*x)/Math.hypot(x,y);
       assert.ok(d>=1,key+' near '+n.id);
     }
   }
   assert.equal(expected.size,0);
   for(const n of nodes)for(const p of nodes)if(n!==p){
     assert.ok(Math.abs(n.y-p.y)>=n.b+p.b||Math.abs(n.x-p.x)>=n.a+p.a,key);
   }
   const ticks=[...new Set(nodes.map(n=>n.y))];
   assert.ok(ticks.every((v,i)=>!i||v-ticks[i-1]>=30),key);
   views++;
 }
}
console.log({groups:added.length,views,paths,sections});
