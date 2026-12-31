// Certify every proper nonabelian G/N used in a normal tower. The candidate
// generator images must extend to a well-defined bijective homomorphism.
const S=require('../series'),assert=require('node:assert/strict');
function matches(B,q){
  if(B.size!==q.reps.length)return false;
  function tryImages(img){
    if(img.length<B.gens.length){
      const n=B.order(B.gens[img.length]);
      return q.orders.some((o,i)=>o===n&&tryImages([...img,i]));
    }
    const f=[0],queue=[0];
    for(const x of queue)for(const [j,b] of B.gens.entries()){
      const y=B.mul(x,b),z=q.mul(f[x],img[j]);
      if(f[y]===undefined){queue.push(y);f[y]=z}
      else if(f[y]!==z)return false;
    }
    return queue.length===B.size&&new Set(f).size===B.size;
  }
  return tryImages([]);
}
const bySig=new Map(),certified={};
for(const {key} of S.entries){
  const A=S.group(key),sig=S.section(A,A.byId.G,A.find([0])).signature;
  if(!bySig.has(sig))bySig.set(sig,[]);
  bySig.get(sig).push(A);
}
let n=0;
for(const {key} of S.entries){
  const {A,G,one,normals,type}=S.model(key);
  for(const N of normals)if(N!==one&&N!==G){
    const q=S.section(A,G,N);
    const found=bySig.get(q.signature)?.find(B=>matches(B,q));
    if(q.center===q.reps.length){
      if(found)assert.equal(S.abelianType(q.orders),found.type);
      continue;
    }
    assert.ok(found,key+'/'+N.id);
    (certified[key]??={})[N.id]=found.key;
    if(!process.argv.includes('--print'))assert.equal(type(G,N),found.type);
    n++;
  }
}
if(process.argv.includes('--print'))console.log(JSON.stringify(certified,null,2));
else console.log('Verified',n,'nonabelian quotients.');
