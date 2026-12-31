// Render the additional groups as labeled, clickable small multiples for visual review.
const S=require('../catalog'),fs=require('node:fs');
const order=e=>e.size.toLocaleString('en-US');
const groups=S.entries.filter(e=>e.additional).sort((a,b)=>b.classCount-a.classCount||a.size-b.size);
const full=groups.filter(e=>!e.diagramOnly);
function card(e,diagram){
  const M=S.model(e.key);
  const svg=M.D.lattice({...M.settings,diagram}).replaceAll('tabindex="0" role="button"','');
  return '<a href="../../dist/Group%20extensions%20%26%20series.html#'+e.key+'/build?diagram='+Number(diagram)+'">'+
    '<div><b>'+S.Diagrams.math(e.type)+'</b><small>'+([32,48].includes(e.size)?'['+e.size+', '+e.gap+']':'Order '+order(e))+'</small></div>'+
    '<figure>'+svg+'</figure><small>'+e.subgroupCount.toLocaleString('en-US')+' subgroups · '+e.classCount+' classes</small></a>';
}
fs.mkdirSync('test/artifacts',{recursive:true});
fs.writeFileSync('test/artifacts/catalog-review.html',`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Additional groups · Diagram review</title>
<link rel="stylesheet" href="../../style.css">
<style>
main{width:min(96%,1750px);margin:auto;padding:20px 0 40px}
h1{font:32px var(--serif)}p,small{color:var(--soft)}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:16px;margin:12px 0 30px}
section a{background:white;border:1px solid var(--border);border-radius:16px;display:flex;flex-direction:column;justify-content:space-between;padding:16px;text-align:center;color:var(--ink)}
section a:hover{border-color:var(--teal)}
section a div{display:flex;align-items:center;justify-content:space-between;gap:8px}
section b .math{font-size:21px}figure{margin:14px 0;height:clamp(300px,33vw,480px)}
svg{pointer-events:none}
</style>
<main><h1>Additional groups</h1>
<p>Open any drawing to explore the group. Compare <a href="#diagrams">diagrams by conjugacy class</a> or jump to <a href="#lattices">full lattices</a>.</p>
<h2 id="diagrams">Subgroup diagrams · ${groups.length}</h2>
<section>${groups.map(e=>card(e,true)).join('')}</section>
<h2 id="lattices">Subgroup lattices · ${full.length}</h2>
<section>${full.map(e=>card(e,false)).join('')}</section></main></html>`);
