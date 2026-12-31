const {chromium}=require('playwright');
const fs=require('fs');
const {pathToFileURL}=require('url'),path=require('path');
const dir=process.env.TEST_ARTIFACTS||path.resolve('test/artifacts');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1380,height:960}});
 page.on('pageerror',e=>console.error(e));
 page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,220))});
 const targets=process.argv.slice(2);
 for(const item of targets){
 const [url,width]=item.split('@');
 await page.setViewportSize({width:+width||1380,height:940});
 await page.goto(pathToFileURL(path.resolve('index.html')).href+'#'+url);
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(120);
 const out=url.split('?')[0].replace('/','-')+(width||'');
 console.log(out,await page.evaluate(()=>[document.documentElement.scrollWidth,...Array.from(document.querySelectorAll('#stage svg.figure')).map(s=>[s.clientWidth,s.clientHeight])]));
 await page.screenshot({path:path.join(dir,out+'.png'),fullPage:!!width});
 }
 }finally{await browser.close()}
})();
