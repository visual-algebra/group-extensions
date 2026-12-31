const assert=require('node:assert/strict'),Series=require('../series');
assert.equal(Series.entries.length,137);
const seenTypes=new Set(Series.entries.map(e=>e.type));
const totals={groups:0,subgroups:0,normals:0,composition:0,chief:0};
for(const {key} of Series.entries){
  const M=Series.model(key);
  const {G,one,A,le,normal,normals,subs,chains,solvable,nilpotent,moves,upper,lower,derived,comm}=M;
  assert.equal(Series.catalog.get(key).solvable,solvable,key);
  assert.equal(Series.catalog.get(key).nilpotent,nilpotent,key);
  assert.equal(Series.catalog.get(key).subgroupCount,subs.length,key);
  assert.equal(Series.catalog.get(key).derivedLength,solvable?chains.derived.length-1:undefined,key);
  assert.equal(Series.catalog.get(key).nilpotencyClass,nilpotent?chains.lower.length-1:undefined,key);
  const label=(...args)=>key+' '+args.map(x=>x.id||x).join(' ');
  assert.equal(upper(one),A.center,key);
  assert.equal(derived(G),lower(G),key);
  assert.equal(derived(G),A.derived,key);
  assert.equal(nilpotent,chains.upper.at(-1)===G,key);
  if(nilpotent){
    assert.ok(solvable);
    assert.equal(chains.upper.length,chains.lower.length,key);
    chains.lower.forEach((h,i)=>assert.ok(le(h,chains.upper.at(-i-1)),label(h,i)));
  }
  for(const H of normals){
    assert.ok(lower(H).normal&&upper(H).normal,label(H));
    const center=A.elements.filter(x=>A.elements.every(y=>H.members.includes(comm(y,x))));
    assert.equal(A.find(center),upper(H),label(H));
    assert.ok(seenTypes.has(M.type(G,H)),label(H));
    for(const K of normals)if(le(K,H)){
      assert.equal(le(lower(H),K),le(H,upper(K)),label(K,H));
      const {built,kernel}=M.extension(H,K);
      assert.ok(kernel?.normal,label(K,H));
      assert.equal(kernel.members.length,H.members.length/K.members.length,label(K,H));
      assert.equal(built.A.size,G.members.length/K.members.length);
      assert.equal(built.le(kernel,built.A.center),le(lower(H),K),label(K,H));
      assert.equal(built.derived(kernel)===built.one,le(derived(H),K),label(K,H));
      if(H!==K){
        assert.equal(moves('down',H).includes(K),moves('up',K).includes(H),label(K,H));
        assert.equal(moves('chief',H).includes(K),moves('chiefUp',K).includes(H),label(K,H));
      }
    }
  }
  for(const H of subs){
    const ab=moves('abelian',H);
    for(const K of ab)assert.ok(normal(K,H),label(K,H));
    const step=moves('composition',H);
    for(const K of step){
      assert.ok(normal(K,H)&&H!==K,label(K,H));
      assert.ok(!subs.some(J=>J!==K&&J!==H&&le(K,J)&&normal(J,H)),label(K,H));
    }
    assert.ok(H===one||step.length>0,label(H));
  }
  for(const k of ['composition','chief']){
    // Every branch has the same multiset of factors. Memoize at subgroups
    // reached along different prefixes to cover all 9,765 chains in C2^5.
    const done=new Map();
    function check(H){
      if(H===one)return [];
      if(done.has(H))return done.get(H);
      const all=moves(k,H).map(K=>{
        const type=M.type(H,K);
        assert.ok(!type.includes('/'),label(H,K,type));
        return [...check(K),type].sort();
      });
      for(const f of all)assert.deepEqual(f,all[0],label(H));
      assert.ok(all[0]?.length);
      done.set(H,all[0]);return all[0];
    }
    const factors=check(G);
    if(k==='composition')assert.equal(factors.every(t=>/^C_\d+$/.test(t)),solvable,key);
    if(k==='chief')assert.equal(M.count('chief',G),M.count('chiefUp',one));
    // Independently enumerate complete chains before grouping by term type.
    const histogram=new Map();
    function visit(H,path){
      const terms=[...path,H.type];
      if(H!==one){for(const K of moves(k,H))visit(K,terms);return}
      const key=JSON.stringify(terms);
      histogram.set(key,(histogram.get(key)||0)+1);
    }
    visit(G,[]);
    const rows=M.seriesTypes(k);
    assert.equal(rows.length,histogram.size,key);
    for(const row of rows)assert.equal(row.count,histogram.get(JSON.stringify(row.terms)),key);
    assert.equal(rows.reduce((n,row)=>n+row.count,0),M.count(k,G),key);
    totals[k]+=M.count(k,G);
  }
  for(const k of Object.keys(chains)){
    const chain=chains[k];
    for(const H of chain)assert.ok(H.normal&&seenTypes.has(M.type(G,H)),label(H));
    assert.deepEqual(moves(k,chain.at(-1)),[]);
  }
  for(const side of ['left','right']){
    const V=Series.model(key,side);
    const diagram=V.D.lattice({...V.settings,diagram:true});
    assert.equal((diagram.match(/data-sub=/g)||[]).length,Series.catalog.get(key).classCount,key);
    const lat=V.D.lattice(V.settings),graph=V.D.cayley(V.settings);
    assert.equal((lat.match(/data-sub=/g)||[]).length,subs.length,key);
    assert.equal((graph.match(/data-v=/g)||[]).length,A.size,key);
    assert.doesNotMatch(lat+graph,/NaN|Infinity|undefined/,key);
  }
  totals.groups++;totals.subgroups+=subs.length;totals.normals+=normals.length;
}
const sl=Series.model('SL23'),q=Series.model('Q8rtC9'),c=Series.model('C8dotC4');
assert.equal(q.count('composition',q.G),12);assert.equal(q.count('chief',q.G),3);
assert.equal(sl.count('composition',sl.G),3);assert.equal(sl.count('chief',sl.G),1);
assert.equal(sl.chains.derived.map(h=>sl.type(sl.G,h)).join(),'C_1,C_3,A_4,SL_2(ℤ_3)');
assert.notEqual(c.chains.lower[1],c.chains.upper[1]);
console.log('Verified catalog',totals);
