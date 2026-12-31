const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
const path=require('path'),fs=require('fs');
const out=process.env.TEST_ARTIFACTS||path.resolve('test/artifacts');
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1350,height:820},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
    page.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(0,200));console.log(errors.at(-1))}});
    page.setDefaultTimeout(4400);
    const loc=s=>page.locator(s);
    const click=async act=>loc('[data-do="'+act+'"]:visible').first().click();
    const count=s=>loc(s).count();
    const text=s=>loc(s).innerText();
    const sub=async id=>loc('#lattice [data-sub="'+id+'"]').click();
    const img=async name=>page.screenshot({path:path.join(out,name+'.png')});
    const goto=async hash=>{await page.goto(url+(hash?'#'+hash:''));if(hash)await page.waitForFunction(h=>location.hash.startsWith('#'+h.split('?')[0]+'?')&&location.hash.includes('types='),hash);
      await page.evaluate(()=>document.fonts.ready)};
    async function save(button){
      const [file]=await Promise.all([page.waitForEvent('download',{timeout:60000}),button.click()]);
      const dest=path.join(out,file.suggestedFilename());
      await file.saveAs(dest);
      console.log(file.suggestedFilename(),fs.statSync(dest).size);
      return dest;
    }
    async function checkCorners(){
      const positions=await loc('[data-do=expand]:visible,[data-do=expand-figure]:visible').evaluateAll(buttons=>buttons.map(button=>{
        const head=button.closest('#bar,.pane-head,.tower-head');
        const box=button.getBoundingClientRect(),bounds=head.getBoundingClientRect();
        const overlap=[...head.querySelectorAll('button')].some(other=>{
          const r=other.getBoundingClientRect();
          return other!==button&&r.right>box.left&&r.left<box.right&&r.bottom>box.top&&r.top<box.bottom;
        });
        return {id:head.closest('[id]').id,top:box.top-bounds.top,right:bounds.right-box.right,overlap};
      }));
      assert.ok(positions.length>=2);
      for(const {top,right,overlap,id} of positions){
        assert.ok(!overlap&&top>=0&&top<=12&&right>=0&&right<=13,JSON.stringify({top,right,overlap,id}));
      }
    }
    let url;
    for(const file of ['index.html','dist/Group extensions & series.html']){
      url=pathToFileURL(path.resolve(file)).href;
      await goto('SL23/chief?graph=1&cosets=1&diagram=0&seq=1');
      await checkCorners();
      assert.equal(await count('#controls [data-do=series-count]'),1);
      assert.equal(await count('#bar [data-do=mode-chief]'),1);
      assert.match(await text('#graph .reading'),/3 right cosets.*C3/);
      await loc('#lattice [data-sub=h8]').hover();
      assert.match(await text('#graph .reading'),/6 right cosets.*not normal/);
      await page.mouse.move(0,0);
      await click('next');
      await checkCorners();
      await page.setViewportSize({width:390,height:820});
      await checkCorners();
      await page.setViewportSize({width:1350,height:820});
      await goto('SL23/build?graph=0&cosets=0');
      await checkCorners();
      await goto('Q8rtC81/composition?path=G.h1.h13&diagram=1');
      await sub('h15');
      assert.match(await text('#dialog'),/same sequences of group types/);
      await loc('#dialog [data-pick=h15]').click();
      assert.match((await text('#sequences .caution')).replace(/\s/g,''),/H15≅C36isnotnormal/);
      const scale=selector=>loc(selector+' .equations').evaluate(svg=>svg.getScreenCTM().a);
      const before=await scale('#sequences');
      await loc('#sequences [data-do=expand-figure]').click();
      assert.ok(await scale('#dialog')>before);
      await page.keyboard.press('Escape');
      await loc('#lattice [data-do=undo]').click();
      assert.ok(page.url().includes('path=G.h1.h13&'));
      await click('groups');
      const choose=k=>loc('#dialog [data-do='+k+']').click();
      await choose('additional');await choose('diagrams');await choose('order');
      const result=loc('#dialog [data-group=C97]');
      await result.scrollIntoViewIfNeeded();
      const scroll=()=>loc('#dialog').evaluate(el=>el.scrollTop);
      const y=await scroll();
      assert.ok(y>0);
      await result.click();await loc('#overview-lattice:visible').waitFor();
      await page.goBack();await result.waitFor();
      assert.equal(await scroll(),y);
      for(const k of ['additional','diagrams','order'])assert.equal(await loc('#dialog [data-do='+k+']').getAttribute('aria-pressed'),'true');
      await choose('names');await choose('family');await choose('clear-filters');await page.keyboard.press('Escape');
      await goto('Q8rtC27/composition?path=G.h1.h6.center.h20.h25.e&diagram=0');
      const offsets=await loc('#sequences .row-bg').evaluateAll(rows=>rows.map((row,i)=>{
        const id=['G','h1','h6','center','h20','h25','e'][i];
        const box=row.getBoundingClientRect();
        return box.top+box.height/2-document.querySelector('#lattice [data-sub="'+id+'"]').getScreenCTM().f;
      }));
      assert.equal(offsets.length,7);
      assert.ok(offsets.every(d=>Math.abs(d)<1),offsets.join(', '));
      await goto('');
      assert.equal(await count('#topics:visible'),0);
      assert.equal(await count('#landing [data-group]'),526);
      assert.equal(await count('#landing .additional-group'),389);
      assert.equal(await count('#landing .additional-group .catalog-mark'),266);
      assert.equal(await count('#landing .catalog-mark:text-is("+")'),0);
      const collection=k=>loc('#directory [data-do='+k+']').click();
      await loc('#directory .group-filter').selectOption('simple');
      assert.equal(await count('#directory [data-group]'),32);
      await collection('nonabelian-only');
      assert.equal(await count('#directory [data-group]'),7);
      assert.equal(await count('#directory [data-group=A5]'),1);
      await collection('clear-filters');
      await collection('cayley');
      assert.match(await text('#directory .browse-key'),/GAP ID \[order, group number\]/);
      assert.equal(await count('#directory [data-group]'),158);
      assert.equal(await count('#directory [data-do=with-cayley]:visible'),0);
      assert.equal(await count('#directory [data-do=gap-ids]:visible'),0);
      assert.equal(await count('#directory [title="GAP SmallGroups ID"]'),158);
      await collection('additional');
      const sd=loc('#directory [data-group=SD32]');
      await sd.scrollIntoViewIfNeeded();
      await sd.locator('svg').waitFor();
      assert.equal(await sd.locator('.vertex').count(),64);
      assert.equal(await sd.locator('svg text').count(),0);
      await sd.click();await loc('#overview-cayley:visible').waitFor();
      await page.goBack();await sd.waitFor();
      assert.equal(await loc('#directory [data-do=cayley]').getAttribute('aria-pressed'),'true');
      await collection('names');await collection('everything');
      await collection('with-cayley');
      assert.equal(await count('#directory [data-group]'),158);
      assert.equal(await count('#directory .catalog-mark'),18);
      assert.match(await text('#directory .browse-key'),/No full lattice/);
      await collection('lattices');
      assert.equal(await count('#directory [data-group]'),140);
      assert.equal(await count('#directory [title="GAP SmallGroups ID"]'),140);
      await collection('additional');
      assert.equal(await count('#directory [data-group]'),3);
      await collection('diagrams');
      assert.equal(await count('#directory [data-group]'),21);
      await collection('nonabelian-only');
      assert.equal(await count('#directory [data-group]'),21);
      await loc('#directory [data-group=SD32]').click();
      await loc('#overview-cayley:visible').waitFor();
      await page.goBack();await loc('#directory:visible').waitFor();
      assert.equal(await loc('#directory [data-do=with-cayley]').getAttribute('aria-checked'),'true');
      await collection('clear-filters');await collection('names');
      assert.equal(await count('#directory [data-group]'),526);
      const groupCard=key=>loc('#directory [data-group="'+key+'"]');
      assert.deepEqual(await loc('#directory .group-list>div').nth(2).locator('a').evaluateAll(links=>links.map(a=>a.dataset.group)),['A4','S4','A5','S5','A6']);
      assert.doesNotMatch(await groupCard('Q8xC2xC3').innerText(),/\[48/);
      assert.match(await groupCard('SG36_7').innerText(),/\[36, 7\]/);
      assert.match(await groupCard('SG36_9').innerText(),/\[36, 9\]/);
      await collection('gap-ids');
      assert.equal(await count('#directory [title="GAP SmallGroups ID"]'),525);
      assert.match(await groupCard('Q8xC2xC3').innerText(),/\[48, 46\]/);
      await collection('order');
      assert.match(await groupCard('A4').innerText(),/\[12, 3\]/);
      await groupCard('Q8xC2xC3').click();
      await loc('#overview-lattice:visible').waitFor();
      assert.match(await text('#group-head'),/\[48, 46\]/);
      assert.doesNotMatch(await text('#group-head'),/Order 48/);
      await click('groups');await loc('#dialog [data-do=gap-ids]').click();await page.keyboard.press('Escape');
      assert.match(await text('#group-head'),/Order 48/);
      await goto('');
      await collection('family');
      await collection('diagrams');await collection('rich');
      const firstGroup=loc('#directory [data-group]').first();
      assert.equal(await firstGroup.getAttribute('data-group'),'PSL2_173');
      assert.match(await firstGroup.textContent(),/Order 2,588,772/);
      assert.equal(await count('#directory [title="GAP SmallGroups ID"]'),525);
      assert.match(await firstGroup.textContent(),/#1.*1,058,074 subgroups/);
      await collection('classes');
      assert.equal(await firstGroup.getAttribute('data-group'),'C2x5');
      await collection('names');
      await collection('nonabelian-only');
      assert.match(await text('#directory [data-do=original]'),/\(80\)/);
      await collection('additional');
      assert.equal(await count('#landing [data-group]'),288);
      await collection('diagrams');
      await collection('classes');
      assert.equal(await loc('#directory [data-group]').first().getAttribute('data-group'),'SG48_51');
      await collection('rich');
      assert.equal(await loc('#directory [data-group]').first().getAttribute('data-group'),'PSL2_173');
      await collection('lattices');
      assert.equal(await count('#landing [data-group]'),22);
      assert.equal(await count('#landing [data-group=A6]'),0);
      await collection('names');await collection('clear-filters');await collection('original');
      assert.equal(await count('#landing [data-group]'),137);
      assert.equal(await count('#landing .concept-preview svg.lattice'),6);
      assert.equal(await count('#landing .moves-central .equations'),2);
      assert.equal(await count('#landing .chapter-preview .equations'),5);
      assert.ok(await loc('#landing .moves-abelian .chapter-preview').evaluate(root=>{
        const x=id=>root.querySelector('[data-sub="'+id+'"]').getScreenCTM().e;
        return Math.abs(x('G')-x('h1'))<1;
      }));
      const cardSelector=kind=>'#landing .moves-'+kind;
      assert.match(await loc(cardSelector('composition')+' .starter-pair a').nth(1).getAttribute('href'),/^#S5\/composition/);
      assert.match(await loc(cardSelector('ladders')+' .concept-preview').getAttribute('href'),/^#V4rtC4\/ladders/);
      assert.equal(await count(cardSelector('compare')+' .ladder-caption'),2);
      const formulas=await loc(cardSelector('ladders')+' .chapter-preview > svg > text').allTextContents();
      assert.deepEqual(formulas,['Z/N = Z(G/N)','L = [G,N]']);
      assert.ok(await loc(cardSelector('compare')+' .chapter-preview').evaluate(root=>{
        const font=t=>parseFloat(getComputedStyle(t).fontSize)*t.getScreenCTM().d;
        const labels=[...root.querySelectorAll(':scope > svg > text.math')];
        return labels[0].textContent.startsWith('Z')&&labels.every(t=>Math.abs(font(t)-font(root.querySelector('.subnode text')))<.1);
      }));
      assert.ok(await count(cardSelector('abelian')+' .equations tspan[dy="-.55em"]'));
      const s5=cardSelector('composition')+' .starter-pair a[href*="S5/composition"] .thumb ';
      assert.equal(await count(s5+'.series-term circle'),3);
      assert.equal(await count(s5+'.cover.traversed'),1);
      assert.ok(await count(s5+'.cover.factor-cover'));
      assert.equal(await count(s5+'.intermediate circle[fill=white]'),7);
      assert.equal(await count(s5+'.outside circle[fill=white]'),9);
      assert.equal(await count('#tools .back-home svg'),1);
      assert.equal(await count('#tools .outline[data-do=groups]'),1);
      assert.ok(await loc(s5+'svg').evaluate(svg=>[...svg.querySelectorAll('.cover')].every(edge=>{
        const x=edge.x1.baseVal.value,y=edge.y1.baseVal.value;
        const u=edge.x2.baseVal.value-x,v=edge.y2.baseVal.value-y;
        return [...svg.querySelectorAll('.subnode')].every(node=>{
          if([edge.dataset.top,edge.dataset.bottom].includes(node.dataset.groupId))return true;
          const {e,f}=node.transform.baseVal.getItem(0).matrix;
          const t=Math.max(0,Math.min(1,((e-x)*u+(f-y)*v)/(u*u+v*v)));
          return Math.hypot(e-x-t*u,f-y-t*v)>node.querySelector('circle').r.baseVal.value*1.2;
        });
      })));
      assert.equal(await count('#landing .starter-pair svg.lattice'),12);
      const seenExamples=new Map();
      for(const kind of ['composition','chiefUp','abelian','up','ladders','compare']){
        const more=loc('details[data-series='+kind+']');
        await more.locator('summary').click();
        await more.locator('.example-set svg.lattice').last().waitFor();
        const total=kind==='up'?32:kind==='ladders'?30:24;
        assert.equal(await more.locator('svg.lattice:has(.series-term)').count(),total);
        const ids=await more.locator('..').locator('.starter').evaluateAll(links=>links.map(a=>a.hash.slice(1).split('/')[0]));
        assert.equal(new Set(ids).size,total+2);
        if(['ladders','compare'].includes(kind)){
          const models=ids.slice(2).map(id=>require('../catalog').model(id));
          const match=({chains:{upper,lower}})=>upper.length===lower.length&&upper.every((h,i)=>h===lower.at(-1-i));
          assert.ok(models.filter(m=>m.nilpotent&&!match(m)).length>=14);
          assert.ok(models.filter(match).length>=3);
          assert.ok(models.slice(-6).every(m=>!m.nilpotent));
          if(kind==='ladders')assert.ok(models.slice(-12,-6).every(match));
        }
        if(kind==='composition')assert.equal(ids[2],'Q8rtC9');
        for(const id of ids){
          seenExamples.set(id,1+(seenExamples.get(id)||0));
          assert.ok(seenExamples.get(id)<=2,id);
          if(kind==='chiefUp'&&id!=='PSL2_8'){
            const model=require('../catalog').model(id);
            function length(k){let n=0,H=model.G;while(H!==model.one){H=model.moves(k,H)[0];n++}return n}
            assert.ok(length('chief')<length('composition'),id);
          }
        }
        await more.locator('summary').click();
      }
      assert.equal(await count('#landing .extra-groups svg.lattice'),158);
      for(const [property,total] of Object.entries({solvable:133,nilpotent:87,nonnilpotent:50,nonsolvable:4})){
        await loc('#directory select.group-filter').selectOption(property);
        assert.equal(await count('#directory [data-group]'),total);
      }
      await click('help');await click('close');await click('groups');await loc('#dialog [data-do=order]').click();
      assert.equal(await count('#dialog [data-group]'),4);
      assert.equal(await count('#dialog [data-group="2I"]'),1);
      await loc('#dialog select.group-filter').selectOption('all');
      assert.equal(await count('#dialog [data-group]'),137);
      assert.equal(await count('#dialog .group-list>div:has(>small:text-is("Order 24")) a'),15);
      await loc('#dialog [data-group=SL23]').click();
      await loc('#construction-menu .route-grid').waitFor();
      assert.equal(await count('#topics button:visible'),7);
      assert.equal(await count('#construction-menu .route-card svg.lattice'),6);
      assert.equal(await count('#overview-cayley .vertex.active'),0);
      await loc('#overview-lattice [data-do=inspect-center]').click();
      assert.equal(await count('#overview-cayley .vertex.active'),2);
      await click('inspect-clear');
      assert.equal(await count('#overview-cayley .vertex.active'),0);
      await loc('#overview-lattice [data-do=view-diagram]').click();
      await loc('#overview-lattice [data-do=view-lattice]').click();
      await click('try-composition');
      await sub('h1');assert.equal(await count('#lattice .eligible'),3);
      assert.ok(await loc('#tower').isVisible());await sub('h6');
      assert.match(await text('#sequences'),/not normal/);
      assert.ok(await loc('#tower').isHidden());
      await sub('center');await sub('e');
      assert.equal(await count('#sequences .sequence'),5);
      await click('pin');await sub('h1');await sub('h7');await sub('center');await sub('e');
      assert.match(await text('#readout'),/Different chains/);
      await page.reload();assert.match(await text('#readout'),/Different chains/);
      await click('other-game');await sub('center');await sub('h1');await sub('G');
      assert.match(await text('#instruction'),/complete/);
      assert.equal(await count('#sequences .sequence'),4);
      assert.equal(await count('#ascending .sequence'),3);
      assert.equal(await count('#sequences .sequence:last-child.terminal'),1);
      assert.equal(await count('#ascending .sequence .sentence'),3);
      assert.equal(await count('#sequences .clause'),3);
      assert.match(await text('#sequences .reading'),/which is/);
      await loc('#sequences .clause').nth(1).click();
      assert.equal(await count('#lattice .spotlight .linked'),2);
      await loc('#sequences .clause').nth(1).click();
      for(const pane of ['lattice','sequences','ascending','quotient-lattices']){
        await loc('#'+pane+' .view-tikz').click();
        assert.match(await loc('#tikz-view textarea').inputValue(),/tikzpicture/);
        await loc('#tikz-view .choose').click();
      }
      const rightRow=loc('#sequences [data-row="1"] .row-bg');
      await rightRow.click();
      assert.equal(await count('#lattice .spotlight .linked'),2);
      assert.ok(await count('#lattice .spotlight .selected-cover'));
      await rightRow.click();
      assert.equal(await count('#lattice .spotlight'),0);
      const sentences=await loc('#ascending .sentence').allTextContents();
      sentences.forEach((s,i)=>assert.ok(s.replaceAll('\u200b','').includes('constructible from C1 with '+(i+1)+(i?' abelian extensions':' central extension')+'.')));
      assert.equal(await count('.strip .sentence'),4);
      assert.equal(await loc('.strip .sentence').first().textContent(),'start here');
      assert.match(await loc('.strip .sentence').nth(1).textContent(),/^extend .* by /);
      await click('captions');assert.equal(await count('.strip .sentence'),0);await click('captions');
      assert.equal(await count('#tower .quotient-cell'),4);
      const tops=await loc('#tower .quotient-cell [data-group-id=G]').evaluateAll(nodes=>nodes.map(n=>n.getScreenCTM().f));
      assert.equal(tops.length,4);assert.ok(Math.max(...tops)-Math.min(...tops)<.5);
      await loc('#tower [data-pair="1"]').click();
      assert.equal(await count('.sequence.lit[data-row="1"]'),2);
      await click('strip-plus');
      assert.ok(await loc('.strip-scroll').evaluate(el=>el.scrollWidth>el.clientWidth));await click('strip-minus');
      await click('quotients');assert.equal(await count('.strip'),0);await click('quotients');
      await click('rebuild');await click('graph');await click('next');await click('next');
      await loc('#graph .view-tikz').click();
      assert.match(await loc('#tikz-view textarea').inputValue(),/tikzpicture/);
      await loc('#tikz-view .choose').click();
      assert.equal(await count('#graph .vertex.active'),4);
      await click('kernel');assert.match(await text('#dialog'),/products differ/);await click('close');
      await click('cosets');await click('next');
      assert.equal(await count('#graph .vertex.active'),2);
      await click('kernel');assert.match(await text('#dialog'),/This is a central extension/);await click('close');
      await click('cosets');await click('graph');
      await click('tab-chief');await click('mode-chief');await sub('h1');await sub('h6');
      assert.match(await text('#feedback'),/not normal/);
      await click('tab-abelian');await click('maximal');await click('next');await click('next');await click('next');
      assert.match(await text('#tower h2'),/iteratively with abelian extensions/);
      await loc('#ascending [data-row="0"] .row-bg').click();
      assert.match(await text('#sequences .reading'),/is an extension of/);
      assert.match(await text('#ascending .reading'),/is an abelian extension of/);
      await loc('#tower [data-pair="2"]').click();
      assert.match(await text('#ascending .reading'),/is an abelian extension of/);
      assert.equal(await text('[data-do=tab-build]'),'Overview');
      assert.ok(await loc('#ascending .sequence').evaluateAll(rows=>rows.every(row=>{
        const colors=[...row.querySelectorAll('text:not(.sentence)')].slice(0,5).map(t=>t.getAttribute('fill'));
        return colors[1]===colors[3]&&colors[1]!==colors[2];
      })));
      await click('tab-build');await click('from-derived');await click('graph');
      for(const n of [1,3,12,24]){
        if(n>1)await click('next');
        assert.equal(await count('#graph .vertex'),n);
      }
      await img('build');
      await click('side');
      assert.match(await text('#dialog'),/Visual Algebra default/);
      assert.match(await text('#dialog'),/function composition/);
      await click('side-left');assert.match(page.url(),/rtl=1/);
      await click('side');assert.equal(await loc('#dialog [data-do=side-left]').getAttribute('aria-pressed'),'true');
      await click('side-right');assert.match(page.url(),/rtl=0/);
      await click('graph');await click('settings');await click('symbols');
      for(const k of ['index','order']){
        const control=loc('#dialog [data-do='+k+']');
        assert.equal(await control.innerText(),'Hide '+k);
        assert.equal(await control.getAttribute('aria-checked'),'false');
        await click(k);assert.equal(await control.getAttribute('aria-checked'),'true');
      }
      assert.equal(await count('#lattice .axis'),0);
      await click('index');await click('close');
      assert.equal(await count('#lattice .axis'),1);
      await click('settings');await click('symbols');await click('order');await click('close');
      await click('tex');await click('file-1');assert.match(await loc('#tikz-view textarea').inputValue(),/tikzpicture/);
      await loc('#tikz-view select').selectOption('va');
      await save(loc('#tikz-view .outlink'));await loc('#tikz-view .choose').click();
      await click('tex');await click('file-3');
      await loc('#tikz-view select').selectOption('generic');
      await save(loc('#tikz-view .outlink'));await loc('#tikz-view .choose').click();
      await click('svg');
      const svg=await save(loc('[data-do=file-all]'));
      assert.match(fs.readFileSync(svg,'utf-8'),/short exact sequences/);
      const pic=await browser.newPage({viewport:{width:1320,height:520}});
      await pic.goto(pathToFileURL(svg).href);await pic.screenshot({path:path.join(out,'svg.png')});await pic.close();
      if(file==='index.html'){
        await loc('#exports [data-clip]').click();await page.waitForTimeout(380);
        await img('export');
        assert.doesNotMatch(await text('dialog #status'),/Could not/);
        await save(loc('button[data-type=gif]'));
        await page.keyboard.press('Escape');
        await loc('#exports [data-clip]').click();await page.waitForTimeout(400);
        if(await loc('button[data-type=mp4]').isVisible())await save(loc('button[data-type=mp4]'));
        await page.keyboard.press('Escape');
      }
      await goto('Q16/up');await sub('center');assert.equal(await count('#lattice .faded'),1);
      await click('maximal');await click('next');await click('next');assert.match(await text('#instruction'),/class 3/);
      assert.match(await text('#tower h2'),/iteratively with central extensions/);
      await loc('#ascending [data-row="2"] .row-bg').click();
      assert.match(await text('#ascending .reading'),/is a central extension of/);
      await click('reset');assert.equal(await count('#lattice .standing[data-sub=e]'),1);
      await click('arrow-upper');assert.equal(await count('.steps g'),7);
      await click('currentOnly');await click('arrow-lower');assert.equal(await count('.steps g'),2);
      await click('mode-down');await click('next');await click('undo');await click('next');
      await click('arrow-upper');await click('arrow-lower');assert.equal(await count('.steps g'),0);
      assert.equal(await count('#lattice .standing[data-sub=h4]'),1);
      await click('tab-ladders');await loc('#normal-pick').waitFor();assert.equal(await count('g[data-from-sub]'),2*await count('#normal-pick option')-2);
      await sub('center');assert.equal(await count('g[data-from-sub]'),2);
      await click('follow-upper');
      await loc('.move-list summary').first().click();
      const descriptions=await text('.ladders');
      await click('arrow-upper');assert.equal(await text('.ladders'),descriptions);assert.equal(await count('g[data-from-sub]'),1);
      await click('arrow-lower');assert.equal(await count('.steps g'),0);
      assert.equal(await text('.ladders'),descriptions);
      await click('reset');assert.match(await text('#sequences'),/Choose any normal subgroup/);
      assert.equal(await count('.ladders section'),2);
      assert.equal(await count('.steps g'),14);await sub('center');
      await click('all');await click('tab-compare');await click('show-derived');await click('show-upper');
      await click('open-lower');assert.match(await text('#instruction'),/class 3/);
      // The outer Q8 arrows curve above their ascending covers and below
      // their descending covers, even when only one direction is visible.
      await goto('Q16/ladders');
      assert.equal(await count('#controls .arrow-switches'),0);
      assert.equal(await count('#lat-place + .legend .arrow-switches [role=switch]'),2);
      for(const which of ['both','upper','lower']){
        if(which==='upper')await click('arrow-lower');
        if(which==='lower'){await click('arrow-upper');await click('arrow-lower')}
        const bends=await page.evaluate(()=>Array.from(document.querySelectorAll('#lattice .steps g'),g=>{
          const {fromSub:from,kind}=g.dataset;
          if(!['h2','h3'].includes(from))return true;
          const path=g.querySelector('path'),p=path.getPointAtLength(path.getTotalLength()/2);
          const start=path.getPointAtLength(0),end=path.getPointAtLength(path.getTotalLength());
          return Math.sign(p.y-(start.y+end.y)/2)===(kind==='upper'?-1:1);
        }));
        assert.ok(bends.length>0&&bends.every(Boolean),which);
      }
      await click('arrow-upper');await sub('h4');
      assert.equal(await count('#lattice .subnode.central-upper'),4);
      assert.equal(await count('#lattice .subnode.central-lower'),1);
      assert.equal(await count('#lattice .cover.central-upper'),6);
      assert.match(await text('.ladders'),/smallest normal subgroup/);
      await loc('.move-list summary').first().click();
      assert.equal(await count('.move-list[open] button'),4);
      for(const move of await loc('.move-list[open] button').all()){
        await move.hover();
        const id=await move.getAttribute('data-term');
        assert.equal(await count('#lattice .proposal[data-sub="'+id+'"]'),1);
      }
      await loc('.move-list[open] [data-term=G]').click();
      assert.equal(await count('#lattice .standing[data-sub=G]'),1);
      await loc('.move-list summary').click();
      assert.equal(await count('.move-list[open] button'),4);
      await loc('.move-list[open] [data-term=h4]').click();
      await click('subClasses');await click('normals');
      assert.equal(await count('#lattice .class-ring'),2);
      assert.equal(await count('#lattice .subnode.normal'),7);
      await click('view-diagram');assert.equal(await count('#lattice .class-ring'),0);
      assert.equal(await count('#lattice .subnode.central-upper'),4);
      await click('highlights');assert.equal(await count('#lattice .subnode.central-upper'),0);
      assert.equal(await count('#lattice .steps g'),2);
      await click('highlights');await click('arrow-upper');
      assert.equal(await count('#lattice .subnode.central-upper'),0);
      assert.equal(await count('#lattice .subnode.central-lower'),1);
      await click('view-lattice');await click('subClasses');await click('normals');
      await goto('S5/composition');assert.equal(await count('#lattice [data-sub]'),19);
      await click('view-lattice');assert.equal(await count('#lattice [data-sub]'),156);
      await page.reload();assert.equal(await count('#lattice [data-sub]'),156);
      await goto('2I/composition');assert.equal(await count('#lattice [data-sub]'),12);
      await sub('center');await sub('e');assert.equal(await count('#ascending .sequence'),2);
      await goto('SL23/composition?diagram=1');await sub('h1');
      assert.equal(await count('#lattice .eligible'),1);await sub('h6');
      assert.equal(await count('#dialog [data-pick]'),3);await loc('#dialog [data-pick=h7]').click();
      assert.match(page.url(),/path=G.h1.h7/);await click('view-lattice');
      assert.equal(await count('#lattice .standing[data-sub=h7]'),1);
      await goto('S5/derived');await click('next');assert.match(await text('#instruction'),/not solvable/);
      await goto('SL23/upper');await click('next');assert.match(await text('#instruction'),/not nilpotent/);
      await goto('A5/composition');await sub('e');assert.match(await text('#instruction'),/complete/);
      await goto('C1/build');assert.match(await text('#construction-menu'),/No extensions/);
      for(const group of ['Q16','Q32','Q64']){
        await goto(group+'/build?diagram=0');
        const xs=await loc('#overview-lattice .subnode').evaluateAll(nodes=>
          Object.fromEntries(nodes.map(n=>[n.dataset.groupId,n.transform.baseVal.getItem(0).matrix.e])));
        const model=require('../series').model(group);
        for(const parent of model.subs.filter(h=>h.type.startsWith('Q_'))){
          const children=model.subs.filter(h=>h.over.includes(parent.id)&&xs[h.id]!==xs.G);
          assert.equal(children.length,2);
          assert.equal(xs[children[0].id]+xs[children[1].id],2*xs[parent.id]);
        }
        await goto(group+'/build?diagram=1');
        const columns=await loc('#overview-lattice .subnode').evaluateAll(nodes=>
          [...new Set(nodes.map(n=>n.transform.baseVal.getItem(0).matrix.e))]);
        assert.equal(columns.length,3,group);
      }
      for(const [kind,direct,intermediate] of [['composition',6,0],['chief',6,0],['abelian',0,10],['central',4,6]]){
        const thumb='#construction-menu .moves-'+kind+' .thumb ';
        assert.equal(await count(thumb+'.cover.traversed'),direct);
        assert.equal(await count(thumb+'.cover.factor-cover'),intermediate);
      }
      assert.match(await text('#group-head'),/Solvable · derived length 2/);
      assert.match(await text('#group-head'),/Nilpotent · class 5/);
      for(const [kind,total,counts] of [['composition',31,[1,2,4,24]],['chief',3,[1,2]]]){
        const card=loc('#construction-menu .moves-'+kind);
        const summary=card.locator('.series-summary summary');
        assert.ok((await summary.innerText()).includes('('+total+' total, '+counts.length+' distinct)'));
        await summary.click();
        assert.deepEqual(await card.locator('li b').allTextContents(),counts.map(n=>'× '+n));
        assert.match(await card.innerText(),/isomorphism and permutation/);
        await summary.click();
        assert.equal(await card.locator('li:visible').count(),0);
      }
      await click('try-composition');await click('series-count');
      assert.match(await text('#dialog'),/31 total, 4 distinct/);
      await click('close');
      await goto('SL23/build');
      const centralCard='#construction-menu .moves-central ';
      assert.match(await text(centralCard+'.row-upper'),/C2 = C2/);
      assert.match(await text(centralCard+'.row-lower'),/Q8 = Q8/);
      assert.equal(await count(centralCard+'.thumb .lower-term.series-term'),2);
      assert.equal(await count(centralCard+'.thumb .series-term:not(.lower-term)'),2);
      for(const [direction,term,maximal] of [['upper','C2',true],['lower','Q8',true],['up','C2',false],['down','Q8',false]]){
        await click('try-'+direction);
        assert.equal(await loc('[data-do=maximal]').getAttribute('aria-checked'),String(maximal));
        if(maximal)await click('next');
        else await loc('#lattice .eligible').first().click();
        assert.ok((await text('#instruction')).includes('stabilizes at '+term));
        await click('construction');
      }
      await goto('S5/build');assert.equal(await count('#construction-menu .route-card'),6);
      assert.match(await text('#group-head'),/Not solvable/);
      assert.match(await text('#group-head'),/Not nilpotent/);
      await click('why-derived');assert.match(await text('#instruction'),/not solvable/);
      await click('construction');await click('why-lower');assert.match(await text('#instruction'),/not nilpotent/);
      await click('construction');await click('sample-chief');await click('rebuild');await click('finish');
      assert.match(await text('#readout'),/2 chief factors/);
      await page.reload();assert.match(await text('#readout'),/2 chief factors/);
      await goto('A4/build');
      assert.equal(await count('#construction-menu .moves-chief .cover.traversed'),1);
      assert.equal(await count('#construction-menu .moves-chief .cover.factor-cover'),6);
      await click('try-abelian');await click('finish');await click('rebuild');
      assert.match(await text('#instruction'),/abelian extensions/);
      await click('construction');await click('sample-composition');assert.match(await text('#readout'),/Composition factors/);
      await goto('C8dotC4/build');
      const routes=await loc('.route-card.moves-central .route-example>div').allTextContents();
      assert.equal(routes.length,2);
      assert.ok(routes.every(r=>r.startsWith('C1 → ')&&r.endsWith('C8.C4')),routes.join(', '));
      assert.notEqual(routes[0],routes[1]);
      await goto('Q16/build');await click('from-upper');await click('finish');assert.match(await text('#instruction'),/Step 3 of 3/);
      await click('construction');await click('from-lower');await click('next');assert.match(await text('#instruction'),/Step 1 of 3/);
      await goto('D4/composition');await click('plus');await click('minus');await click('expand');await page.keyboard.press('Escape');
      await click('seq');assert.equal(await count('#sequences'),0);await click('seq');
      await click('play');await page.waitForTimeout(1700);await click('play');assert.equal(await count('#sequences .sequence:not(.proposed,.terminal)'),1);
      await click('graph');await click('cosets');
      assert.equal(await count('#graph .vertex'),8);
      await click('graph');
      await goto('D4/up');await sub('center');await sub('rot');await sub('G');await click('rebuild');
      await click('next');await click('next');await page.reload();await click('graph');assert.equal(await count('#graph .vertex'),4);
      await click('graph');await click('return-series');assert.equal(await count('#sequences .sequence'),4);
      await goto('SA8/ladders');await img('ladders');
      await click('tex');await loc('#tikz-view select').selectOption('generic');
      await save(loc('#tikz-view .outlink'));await loc('#tikz-view .choose').click();
      await goto('C2x5/composition');await click('plus');
      assert.equal(await count('#lattice .eligible'),31);
      await loc('[data-pick]').first().click();
      assert.equal(await count('#lattice .eligible'),15);
      assert.ok(await loc('#lat-place').evaluate(host=>{
        const a=host.getBoundingClientRect(),b=host.querySelector('.standing').getBoundingClientRect();
        return b.left>a.left&&b.right<a.right&&b.top>a.top&&b.bottom<a.bottom;
      }));
      for(const mode of ['ladders','compare']){
        await goto('C8dotC4/'+mode+'?normals=1&subClasses=1');
        if(mode==='ladders'){
          const result=await page.evaluate(()=>{
            const paths=[...document.querySelectorAll('#lattice .steps g')];
            const poly=g=>{
              const p=g.querySelector('path'),len=p.getTotalLength();
              return Array.from({length:41},(_,i)=>p.getPointAtLength(len*i/40));
            };
            const bend=(id,kind)=>{
              const pts=poly(paths.find(g=>g.dataset.fromSub===id&&g.dataset.kind===kind));
              return pts[20].x-(pts[0].x+pts[40].x)/2;
            };
            const incoming=paths.filter(g=>g.dataset.toSub==='G'&&g.dataset.fromSub!=='G').map(poly);
            const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
            let crossings=0;
            for(const [k,P] of incoming.entries())for(const Q of incoming.slice(k+1))
              for(let i=1;i<P.length;i++)for(let j=1;j<Q.length;j++){
                const a=P[i-1],b=P[i],c=Q[j-1],d=Q[j];
                if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)crossings++;
              }
            return {crossings,red:[bend('h14','lower'),bend('rot','lower')],
              blue:[bend('center','upper'),bend('h3','upper')],jump:bend('h14','upper')};
          });
          assert.equal(result.crossings,0);
          assert.ok(result.red.every(x=>x>0)&&result.blue.every(x=>x<0)&&Math.abs(result.jump)<60,JSON.stringify(result));
        }
        for(const id of mode==='compare'?['h10']:['h10','h14']){
          const left=await loc('#lattice [data-kind=upper][data-from-sub='+id+'] path').evaluate(p=>
            p.getPointAtLength(p.getTotalLength()/2).x < document.querySelector('#lattice [data-sub=G]').transform.baseVal.getItem(0).matrix.e);
          assert.ok(left,mode+' '+id);
        }
      }
      await img('compare');
      await goto('SL23/build');await img('extensions');
      await goto('D6/composition');await img('game');
      assert.deepEqual(errors,[]);
      console.log('UI passed',file);
    }
    if(process.argv.includes('--all')){
      const entries=require('../catalog').entries;
      for(const [i,e] of entries.entries()){
        await goto(e.key+'/ladders?graph=1');
        assert.match(page.url(),/ladders/);
        assert.equal(await count('#graph .vertex'),e.additional&&!e.sites?0:e.size,e.key);
        const invalid=await page.evaluate(()=>/NaN|undefined|Infinity/.test(document.querySelector('#stage').innerHTML));
        if(invalid)throw Error(e.key);
        await goto(e.key+'/build');
        assert.equal(await count('#construction-menu .route-card svg.lattice'),6,e.key);
        assert.equal(await count('#overview-cayley .vertex'),e.additional&&!e.sites?0:e.size,e.key);
        assert.ok(await count('#overview-lattice .subnode'),e.key);
        await goto(e.key+'/build?from=derived&diagram=1&graph=0&seq=1');
        const check=await page.evaluate(()=>{
          const rows=document.querySelectorAll('#ascending [data-row]').length;
          const strip=document.querySelector('#tower .strip');
          if(/NaN|undefined|Infinity/.test(document.querySelector('#paper').innerHTML))return 'invalid values';
          if(rows&&strip?.querySelectorAll('.quotient-cell').length!==rows+1)return 'missing quotient';
          const tops=[...document.querySelectorAll('#tower [data-group-id=G]')].map(n=>n.getScreenCTM().f);
          if(Math.max(...tops)-Math.min(...tops)>.5)return 'misaligned strip';
          if(strip&&[...strip.querySelectorAll('.subnode text')].some(t=>{
            const m=t.getScreenCTM();
            return Math.abs(m.a-m.d)>.001||t.hasAttribute('textLength');
          }))return 'compressed label';
          const cells=[...document.querySelectorAll('#tower .quotient-cell')];
          for(const [i,cell] of cells.entries()){
            const kept=cell.querySelectorAll('.retained');
            if(!kept.length)continue;
            const next=cells[i-1].querySelectorAll('.subnode');
            if(next.length!==kept.length)return 'changed interval';
            for(let j=0;j<next.length;j++){
              const a=kept[j].getScreenCTM(),b=next[j].getScreenCTM();
              if(Math.abs(a.a-b.a)>.001||Math.abs(a.f-b.f)>.1||
                  Math.abs(a.e-kept[0].getScreenCTM().e-b.e+next[0].getScreenCTM().e)>.1)return 'changed scale or position';
            }
          }
          return 'ok';
        });
        assert.equal(check,'ok',e.key);
        if(i%25===0)console.log('Rendered',i,e.key);
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
