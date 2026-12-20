import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, cp, mkdtemp, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../',import.meta.url));
const { chromium }=await import(pathToFileURL(join(process.env.PLAYWRIGHT_ROOT,'index.mjs')).href);
const fixture=await mkdtemp(join(tmpdir(),'ci-browser-'));
let browser,server;
try {
  const rendered=await access(join(root,'src/render/page.mjs')).then(()=>true,()=>false);
  const inputs=['scripts','schemas','node_modules/katex','node_modules/marked','node_modules/commander'];
  if(rendered)inputs.push('src/render','public/assets/reader.css','public/assets/reader.js');
  for(const p of inputs){
    await mkdir(dirname(join(fixture,p)),{recursive:true});
    await cp(join(root,p),join(fixture,p),{recursive:true});
  }
  assert.equal(spawnSync('git',['init','-q',fixture]).status,0);
  const files={};
  async function put(p,v,approve=true){
    const s=typeof v==='string'?v:JSON.stringify(v);
    await mkdir(dirname(join(fixture,p)),{recursive:true});await writeFile(join(fixture,p),s);
    if(approve)files[p]=createHash('sha256').update(s).digest('hex');
  }
  await put('content/lessons/01/meta.json',{id:'LEC-01',title:'合成教材',summary:'試験',prerequisites:[],objectives:['検証'],legacyRefs:[],sourceIds:[],status:'draft',revision:1});
  await put('content/lessons/01/index.md','## モデル {#model}\n\n$x^2$\n\n[節](#model)\n');
  await put('content/exercises/01.json',{lessonId:'LEC-01',status:'draft',revision:1,sourceIds:[],items:[{id:'EX-01-01',questionSection:'q1',answerSection:'a1',basisSection:'model',legacyRefs:[],kind:'calculation'}]});
  await put('content/exercises/01.md','## 問題 {#q1}\n\n問題\n\n## 解答 {#a1}\n\n解答\n');
  await put('content/cards/01.json',{lessonId:'LEC-01',status:'draft',revision:1,sourceIds:[],items:[{id:'CARD-01-01',question:'問い',answer:'答え',basisSection:'model'}]});
  await put('content/index.json',{schemaVersion:1,files,sourceIds:[]},false);
  const build=spawnSync(process.execPath,[join(fixture,'scripts/build.mjs')],{cwd:fixture,encoding:'utf8'});
  assert.equal(build.status,0,build.stderr);
  server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      const base=url.pathname.startsWith('/fixture/')?join(fixture,'dist'):join(root,'dist');
      const rel=url.pathname.replace(/^\/(?:fixture|site)\//,'');
      const p=resolve(base,rel.endsWith('/')||!rel?rel+'index.html':rel);
      if(!p.startsWith(base+'/'))throw Error('path');
      const types={html:'text/html; charset=utf-8',css:'text/css',js:'application/javascript',mjs:'application/javascript',woff2:'font/woff2',woff:'font/woff',ttf:'font/ttf',json:'application/json'};
      res.setHeader('content-type',types[p.split('.').at(-1)]??'application/octet-stream');
      res.end(await readFile(p));
    }catch{res.statusCode=404;res.end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true});
  async function verifyMathFits(page,scope='main'){
    const inspect=scope=>{
      const root=document.querySelector(scope);if(!root)return [{missing:scope}];
      return [...root.querySelectorAll('.katex')].filter(n=>!n.closest('[hidden],details:not([open])')&&n.getClientRects().length).flatMap(n=>{
        const block=n.closest('.math-scroll');
        const host=block||n.closest('p,li,td,th,dd,dt,h1,h2,h3,h4,h5,h6,summary')||n.parentElement;
        const style=getComputedStyle(host),rect=host.getBoundingClientRect();
        const left=rect.left+host.clientLeft+parseFloat(style.paddingLeft);
        const right=rect.left+host.clientLeft+host.clientWidth-parseFloat(style.paddingRight);
        const groups=[...n.querySelectorAll('.katex-base,.base,.katex-tag,.tag')].filter(g=>!g.parentElement.closest('.katex-base,.base,.katex-tag,.tag'));
        const bad=groups.map(g=>{const r=g.getBoundingClientRect();return {left:r.left,right:r.right};}).filter(r=>r.left<left-2||r.right>right+2);
        const fitted=n.classList.contains('math-fitted'),overflow=getComputedStyle(block||n).overflowX;
        const tex=n.querySelector('annotation')?.textContent??n.textContent.slice(0,100);
        const scale=Number(n.style.getPropertyValue('--math-scale')||1);
        // Single symbols, including a simple roman subscript, must keep natural size.
        const short=/^(?:[A-Za-z]|[A-Za-z]_\{\\mathrm\{[A-Za-z]+\}\})$/.test(tex.trim());
        const tooSmall=short&&scale<.999&&right-left>=64;
        return fitted&&groups.length>0&&overflow==='visible'&&!bad.length&&!tooSmall?[]:[{tex,fitted,overflow,groups:groups.length,left,right,bad,scale,tooSmall}];
      });
    };
    try{
      const deadline=Date.now()+10000;
      while(true){
        const failures=await page.evaluate(inspect,scope);
        if(!failures.length)break;
        if(Date.now()>deadline)throw new Error('Math layout did not settle');
        await new Promise(resolve=>setTimeout(resolve,100));
      }
    }catch(error){
      console.error('Math layout failures:',JSON.stringify(await page.evaluate(inspect,scope)));
      throw error;
    }
  }
  const screenshotDir=process.env.DESIGN_SCREENSHOT_DIR;
  if(screenshotDir)await mkdir(screenshotDir,{recursive:true});
  // REV-MATH-RENDER-01: the reported LEC-08 table must keep all eight symbols
  // at natural size, even after reflow and a return from a narrow viewport.
  {
    const p=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    try{
      await p.goto(base+'/site/lessons/LEC-08/');
      await p.evaluate(()=>document.fonts.ready);
      const table=p.locator('main table').filter({has:p.getByText('品質調整係数、人時/エージェント時',{exact:true})});
      assert.equal(await table.count(),1);
      for(const [width,fontScale] of [[1280,1],[320,1],[360,1],[768,1],[1920,1],[1280,2],[320,2],[1280,1]]){
        await p.setViewportSize({width,height:844});
        await p.locator('html').evaluate((n,s)=>{n.style.fontSize=(s*100)+'%';},fontScale);
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await verifyMathFits(p);
        const metrics=await table.locator('td:first-child .katex').evaluateAll(nodes=>nodes.map(n=>({
          tex:n.querySelector('annotation')?.textContent,
          fitted:n.classList.contains('math-fitted'),
          scale:Number(n.style.getPropertyValue('--math-scale')||1),
          size:parseFloat(getComputedStyle(n).fontSize),
          expected:parseFloat(getComputedStyle(n.parentElement).fontSize)*1.21,
          cellWidth:n.closest('td').clientWidth,
          formulaWidth:n.getBoundingClientRect().width,
          groups:[...n.querySelectorAll('.katex-base,.base')].filter(g=>!g.parentElement.closest('.katex-base,.base')).map(g=>({width:g.getBoundingClientRect().width,scrollWidth:g.scrollWidth}))
        })));
        assert.equal(metrics.length,8);
        for(const tex of ['q','R','h_{\\mathrm{AI}}'])assert.ok(metrics.some(m=>m.tex===tex),tex+' missing');
        for(const m of metrics){
          assert.ok(m.fitted&&m.scale>=.999&&Math.abs(m.size-m.expected)<.05,
            'Short symbol resized at '+width+'px / '+fontScale+': '+JSON.stringify(m));
        }
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'LEC-08 page overflow');
        if(screenshotDir&&((width===1280&&fontScale===1)||(width===360&&fontScale===1)||(width===320&&fontScale===2))){
          await table.scrollIntoViewIfNeeded();
          await p.screenshot({path:join(screenshotDir,'rev-math-render-01-'+width+'-font'+fontScale+'.png')});
        }
      }
      assert.deepEqual(errors,[],'math fitting page errors');
    }finally{await p.close();}
  }
  async function openToc(page){const toc=page.locator('.toc-panel');if(await toc.count()&&!(await toc.evaluate(n=>n.open)))await toc.locator('summary').click();}
  for(const viewport of [{width:1280,height:800},{width:360,height:844}]){
    const page=await browser.newPage({viewport});
    const errors=[];page.on('pageerror',()=>errors.push('page error'));
    await page.goto(base+'/site/');assert.equal(await page.locator('main h1').count(),1);
    assert.equal(await page.getByRole('link',{name:'旧講義PDF（保存版）'}).getAttribute('href'),'https://github.com/InSuns21/ai-semi-endogenous-growth/blob/main/lectures_all12.pdf');
    assert.equal(await page.locator('html').getAttribute('lang'),'ja');
    // Validate actual approved lessons, not only the synthetic fixture.
    const actualIndex=JSON.parse(await readFile(join(root,'dist/index.json'),'utf8'));
    for(const lesson of actualIndex.lessons.filter(l=>l.url)){
      const response=await page.goto(base+'/site/'+lesson.url);
      assert.equal(response.status(),200);
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('main h1').count(),1);
      for(const section of lesson.sections)assert.equal(await page.locator('#'+section).count(),1);
      const overflow=await page.evaluate(()=>{
        const width=document.documentElement.scrollWidth;
        if(width<=innerWidth+1)return null;
        const elements=[...document.querySelectorAll('main *')].filter(n=>{
          if(n.closest('.table-scroll,pre,.katex-mathml,svg'))return false;
          const r=n.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left<-1);
        }).slice(0,12).map(n=>({tag:n.tagName,cls:String(n.className),text:n.textContent.slice(0,80),left:n.getBoundingClientRect().left,right:n.getBoundingClientRect().right}));
        return {width,viewport:innerWidth,elements};
      });
      assert.equal(overflow,null,lesson.id+' page overflow '+JSON.stringify(overflow));
      const toc=page.locator('.toc-panel');
      assert.equal(await toc.count(),1);
      if(viewport.width===1280){
        assert.equal(await toc.evaluate(n=>n.open),true);
        const sidebar=await page.locator('.reader-sidebar').boundingBox(),main=await page.locator('main').boundingBox();
        assert.ok(sidebar.x+sidebar.width<=main.x&&Math.abs(sidebar.y-main.y)<40,'desktop outline must be left of content');
      }else{
        assert.equal(await toc.evaluate(n=>n.open),false,'mobile outline starts closed');
      }
      await verifyMathFits(page);
      await openToc(page);
      // The mobile outline closes after navigating, so reopen it before other anchor clicks.
      if(lesson.id==='LEC-01'){
        assert.ok(await page.locator('math').count()>20,'LEC-01 math missing');
        assert.ok(await page.locator('table').count()>=5,'LEC-01 tables missing');
        const tocLink=page.locator('a[href="#growth-accounting"]').first();
        assert.equal(await tocLink.count(),1);
        await tocLink.click();assert.ok(page.url().endsWith('#growth-accounting'));
        if(viewport.width===360){
          const scroll=page.locator('.table-scroll').filter({has:page.locator('table')});
          const result=await scroll.evaluateAll(nodes=>{const wide=nodes.find(n=>n.scrollWidth>n.clientWidth);if(!wide)return false;wide.focus();wide.scrollLeft=wide.scrollWidth;return wide.scrollLeft>0&&document.activeElement===wide;});
          assert.ok(result,'wide table must be locally scrollable and focusable');
        }
      }
      if(lesson.id==='LEC-02'){
        assert.ok(await page.locator('math').count()>40,'LEC-02 math missing');
        const source=await readFile(join(root,'content/lessons/02/index.md'),'utf8');
        const lines=source.split('\n');
        assert.ok(!lines.some(line=>line.trim()==='$'),'single-dollar display delimiter');
        const delimiters=lines.filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0,'unpaired display delimiter');
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'display math count mismatch');
        assert.ok(await page.locator('table').count()>=8,'LEC-02 tables missing');
        for(const id of ['conditional-convergence','ai-convergence-regression','ai-two-capital']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          const result=await page.locator('.table-scroll').evaluateAll(nodes=>{const wide=nodes.filter(n=>n.scrollWidth>n.clientWidth);return wide.length>0&&wide.every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;});});
          assert.ok(result,'LEC-02 wide tables must be locally scrollable and focusable');
        }
      }
      if(lesson.id==='LEC-03'){
        const source=await readFile(join(root,'content/lessons/03/index.md'),'utf8');
        const lines=source.split('\n');
        assert.ok(!lines.some(line=>line.trim()==='$'),'single-dollar display delimiter');
        const delimiters=lines.filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0,'unpaired display delimiter');
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'LEC-03 display math count mismatch');
        assert.ok(await page.locator('table').count()>=8);
        for(const id of ['welfare-weights','euler','transversality','saddle','numerical-example']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          const result=await page.locator('.table-scroll').evaluateAll(nodes=>{const wide=nodes.filter(n=>n.scrollWidth>n.clientWidth);return wide.length>0&&wide.every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;});});
          assert.ok(result,'LEC-03 wide tables must be locally scrollable and focusable');
        }
      }
      if(lesson.id==='LEC-04'){
        const source=await readFile(join(root,'content/lessons/04/index.md'),'utf8');
        const lines=source.split('\n');
        assert.ok(!lines.some(line=>line.trim()==='$'),'single-dollar display delimiter');
        const delimiters=lines.filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0,'unpaired display delimiter');
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'LEC-04 display math count mismatch');
        assert.ok(await page.locator('table').count()>=8);
        for(const id of ['markup','patent-value','balanced-growth','numerical-example','planner','scale-effects']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          const result=await page.locator('.table-scroll').evaluateAll(nodes=>{const wide=nodes.filter(n=>n.scrollWidth>n.clientWidth);return {count:nodes.length,wide:wide.length,ok:wide.every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})};});
          assert.equal(result.count,await page.locator('main table').count());
          assert.ok(result.ok,'LEC-04 wide tables must be locally scrollable and focusable when present');
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-05'){
        const source=await readFile(join(root,'content/lessons/05/index.md'),'utf8');
        const lines=source.split('\n');
        assert.ok(!lines.some(line=>line.trim()==='$'));
        const delimiters=lines.filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.ok(await page.locator('main table').count()>=9);
        for(const id of ['growth-dynamics','exact-solution','population-cases','comparative-statics','output-growth','ai-research']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-06'){
        const source=await readFile(join(root,'content/lessons/06/index.md'),'utf8');
        const lines=source.split('\n');
        assert.ok(!lines.some(line=>line.trim()==='$'));
        const delimiters=lines.filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'LEC-06 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=8);
        for(const id of ['quality-ladder','poisson','growth-moments','patent-value','research-entry','welfare','semi-endogenous','evidence']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-08'){
        const source=await readFile(join(root,'content/lessons/08/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=9);
        for(const id of ['effective-labor','additive-feedback','time-integral','ces','ces-limits','frontier','evidence-network','evidence-metr']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-09'){
        const source=await readFile(join(root,'content/lessons/09/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=9);
        for(const id of ['power-law','integral-test','comparative-statics','time-varying','constraints','rsi-growth-rate','evidence-network','welfare-bridge']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-10'){
        const source=await readFile(join(root,'content/lessons/10/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=9);
        for(const id of ['allocation','accumulation','growth-model','growth-proof','efficiency','power','extensions','evidence']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-11'){
        const source=await readFile(join(root,'content/lessons/11/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=10);
        for(const id of ['power','pipeline','queues','supply-lag','ces','ces-limit','growth-bound','growth-rate','evidence']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-12'){
        const source=await readFile(join(root,'content/lessons/12/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=12);
        for(const id of ['channels','catchup','growth-model','access','trade','open-economy','carbon','evidence','evidence-data','evidence-policy']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-13'){
        const source=await readFile(join(root,'content/lessons/13/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=8);
        for(const id of ["question","cost","aggregation","wage","new-tasks","evidence","restrepo","data-automation","nkm","augmentation","legacy","takeaways"]){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-19'){
        const source=await readFile(join(root,'content/lessons/19/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=13);
        for(const id of ["question","benchmark","horizon","reliability","irt","labor","growth-link","measurement-error","identification","metr","nkm","macro-evidence","legacy","takeaways"]){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-18'){
        const source=await readFile(join(root,'content/lessons/18/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=8);
        for(const id of ["question","externality","subsidy","pigou","planner","tax","ubi","bis","competition","evidence","legacy","takeaways"]){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-17'){
        const source=await readFile(join(root,'content/lessons/17/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=10);
        for(const id of ["question","agents","static-model","existence","comparative","dynamics","tk","bis","evidence","legacy","takeaways"]){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-16'){
        const source=await readFile(join(root,'content/lessons/16/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=8);
        for(const id of ["question","factor-income","ownership","lorenz","wealth-dynamics","transfers","welfare","data-automation","augmentation","evidence","legacy","takeaways"]){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-15'){
        const source=await readFile(join(root,'content/lessons/15/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=10);
        for(const id of ["question","capital-cost","markup","monopoly","rents","concentration","misallocation","evidence","ai-markets","legacy","takeaways"]){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-14'){
        const source=await readFile(join(root,'content/lessons/14/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=12);
        for(const id of ["question","measurement","matching","unemployment","vacancies","labor-demand","wages","skills","japan","empirical","frontier","automation-research","software-channel","executives","augmentation","legacy","takeaways"]){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      if(lesson.id==='LEC-07'){
        const source=await readFile(join(root,'content/lessons/07/index.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2);
        assert.equal(await page.locator('main .katex-error').count(),0);
        assert.ok(await page.locator('main table').count()>=7);
        for(const id of ['search-probability','comparative-statics','idea-production','continuous-time','elasticity','search-space','duplication','measurement','ai-research']){
          const link=page.locator('a[href="#'+id+'"]').first();
          assert.equal(await link.count(),1);
          await openToc(page);await link.click();assert.ok(page.url().endsWith('#'+id));
        }
        if(viewport.width===360){
          assert.ok(await page.locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;})));
          await verifyMathFits(page);
        }
      }
      console.log('Actual lesson '+lesson.id+' at '+viewport.width+'px checked');
    }
    for(const exercise of actualIndex.exercises){
      const response=await page.goto(base+'/site/'+exercise.url);
      assert.equal(response.status(),200);
      assert.equal(await page.locator('main h1').count(),1);
      const details=page.locator('main details');
      assert.equal(await details.count(),exercise.items.length);
      if(exercise.lessonId==='LEC-09'){
        const source=await readFile(join(root,'content/exercises/09.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,10);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-09 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-10'){
        const source=await readFile(join(root,'content/exercises/10.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,8);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-10 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-11'){
        const source=await readFile(join(root,'content/exercises/11.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,9);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-11 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-19'){
        const source=await readFile(join(root,'content/exercises/19.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters,22);
        assert.equal(exercise.items.length,9);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-19 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-18'){
        const source=await readFile(join(root,'content/exercises/18.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters,38);
        assert.equal(exercise.items.length,9);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-18 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-17'){
        const source=await readFile(join(root,'content/exercises/17.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters,26);
        assert.equal(exercise.items.length,8);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-17 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-16'){
        const source=await readFile(join(root,'content/exercises/16.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters,20);
        assert.equal(exercise.items.length,8);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-16 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-15'){
        const source=await readFile(join(root,'content/exercises/15.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,9);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-15 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-14'){
        const source=await readFile(join(root,'content/exercises/14.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,10);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-14 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-13'){
        const source=await readFile(join(root,'content/exercises/13.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,9);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-13 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-12'){
        const source=await readFile(join(root,'content/exercises/12.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,9);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-12 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-08'){
        const source=await readFile(join(root,'content/exercises/08.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,10);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-08 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-07'){
        const source=await readFile(join(root,'content/exercises/07.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,8);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-07 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-06'){
        const source=await readFile(join(root,'content/exercises/06.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,8);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-06 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-05'){
        const source=await readFile(join(root,'content/exercises/05.md'),'utf8');
        const delimiters=source.split('\n').filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(exercise.items.length,6);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-05 display math count mismatch');
        assert.equal(await page.locator('main .katex-error').count(),0);
      }
      if(exercise.lessonId==='LEC-04'){
        assert.equal(exercise.items.length,7);
        assert.equal(await page.locator('main .katex-display').count(),18,'EX-04 display math count mismatch');
      }
      if(exercise.lessonId==='LEC-03'){
        const source=await readFile(join(root,'content/exercises/03.md'),'utf8');
        const lines=source.split('\n');
        assert.ok(!lines.some(line=>line.trim()==='$'),'single-dollar display delimiter');
        const delimiters=lines.filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-03 display math count mismatch');
        assert.equal(exercise.items.length,7);
      }
      if(exercise.lessonId==='LEC-02'){
        const source=await readFile(join(root,'content/exercises/02.md'),'utf8');
        const lines=source.split('\n');
        assert.ok(!lines.some(line=>line.trim()==='$'),'single-dollar display delimiter');
        const delimiters=lines.filter(line=>line.trim()==='$$').length;
        assert.equal(delimiters%2,0);
        assert.equal(await page.locator('main .katex-display').count(),delimiters/2,'EX-02 display math count mismatch');
      }
      assert.ok(await details.evaluateAll(nodes=>nodes.every(n=>!n.open)));
      for(const [i,item] of exercise.items.entries()){
        assert.equal(await page.locator('#'+item.questionSection).count(),1);
        const answer=page.locator('#'+item.answerSection);
        assert.equal(await answer.count(),1);
        assert.equal(await answer.isVisible(),false);
        const summary=details.nth(i).locator('summary');
        await summary.focus();await page.keyboard.press('Enter');
        assert.equal(await answer.isVisible(),true);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),item.id+' page overflow');
        if(viewport.width===360){
          const wideTables=await details.nth(i).locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth).length);
          if(wideTables){
            const result=await details.nth(i).locator('.table-scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth).every(n=>{n.focus();n.scrollLeft=n.scrollWidth;return n.scrollLeft>0&&document.activeElement===n;}));
            assert.ok(result,item.id+' wide table must be locally scrollable and focusable');
          }
        }
        if(['LEC-03','LEC-04','LEC-05','LEC-06','LEC-07','LEC-08','LEC-09','LEC-10','LEC-11','LEC-12','LEC-13'].includes(exercise.lessonId)&&viewport.width===360){
          await verifyMathFits(page,'main details[open]');
        }
        await summary.focus();await page.keyboard.press('Space');
        assert.equal(await answer.isVisible(),false);
      }
      console.log('Actual exercise '+exercise.lessonId+' at '+viewport.width+'px checked');
    }
    for(const deck of actualIndex.cards){
      const url=base+'/site/cards/'+deck.lessonId+'/';
      const response=await page.goto(url);assert.equal(response.status(),200);
      const cards=page.locator('[data-card]'), visible=page.locator('[data-card]:visible');
      assert.equal(await cards.count(),deck.items.length);
      if(deck.lessonId==='LEC-03')assert.equal(deck.items.length,37);
      if(deck.lessonId==='LEC-04')assert.equal(deck.items.length,41);
      if(deck.lessonId==='LEC-05')assert.equal(deck.items.length,42);
      if(deck.lessonId==='LEC-06')assert.equal(deck.items.length,55);
      if(deck.lessonId==='LEC-07')assert.equal(deck.items.length,42);
      if(deck.lessonId==='LEC-08')assert.equal(deck.items.length,50);
      if(deck.lessonId==='LEC-09')assert.equal(deck.items.length,54);
      if(deck.lessonId==='LEC-10')assert.equal(deck.items.length,53);
      if(deck.lessonId==='LEC-11')assert.equal(deck.items.length,58);
      if(deck.lessonId==='LEC-12')assert.equal(deck.items.length,60);
      if(deck.lessonId==='LEC-13')assert.equal(deck.items.length,62);
      if(deck.lessonId==='LEC-14')assert.equal(deck.items.length,69);
      if(deck.lessonId==='LEC-15')assert.equal(deck.items.length,66);
      if(deck.lessonId==='LEC-17')assert.equal(deck.items.length,76);
      if(deck.lessonId==='LEC-18')assert.equal(deck.items.length,75);
      if(deck.lessonId==='LEC-19')assert.equal(deck.items.length,69);
      if(deck.lessonId==='LEC-21')assert.equal(deck.items.length,59);
      if(deck.lessonId==='LEC-22')assert.equal(deck.items.length,56);
      const cardSource=['LEC-03','LEC-04','LEC-05','LEC-06','LEC-07','LEC-08','LEC-09','LEC-10','LEC-11','LEC-12','LEC-13','LEC-14','LEC-15','LEC-16','LEC-17','LEC-18','LEC-19','LEC-21','LEC-22'].includes(deck.lessonId)?JSON.parse(await readFile(join(root,'content/cards',deck.lessonId.slice(-2)+'.json'),'utf8')):null;
      assert.equal(await visible.count(),1);
      const select=page.locator('#card-position');
      assert.ok(await page.locator('[data-card-prev]').isDisabled());
      for(const [i,item] of deck.items.entries()){
        await select.selectOption(String(i));
        assert.equal(await visible.getAttribute('id'),item.id);
        assert.equal(await visible.evaluate(el=>el.value),i+1,item.id+' list marker value');
        assert.equal(await visible.locator('details').evaluate(e=>e.open),false);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),item.id+' page overflow');
        assert.equal(await visible.getByRole('link',{name:'根拠節'}).getAttribute('href'),'../../lessons/'+deck.lessonId+'/#'+item.basisSection);
        await visible.locator('summary').focus();await page.keyboard.press('Enter');
        assert.equal(await visible.locator('details').evaluate(e=>e.open),true);
        if(cardSource){
          const card=cardSource.items[i];
          assert.equal(card.id,item.id);
          if(card.question.includes('$')||card.answer.includes('$'))assert.ok(await visible.locator('math').count()>0,item.id+' math missing');
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),item.id+' opened card overflow');
        }
        await page.keyboard.press('Space');assert.equal(await visible.locator('details').evaluate(e=>e.open),false);
      }
      const last=deck.items.at(-1),penultimate=deck.items.at(-2);
      assert.ok(await page.locator('[data-card-next]').isDisabled());
      const checkbox=visible.locator('input[type=checkbox]');
      await checkbox.check();
      if(penultimate){
        await page.locator('[data-card-prev]').click();assert.equal(await visible.getAttribute('id'),penultimate.id);
        await page.locator('[data-card-next]').click();assert.equal(await visible.getAttribute('id'),last.id);
      }
      assert.equal(new URL(page.url()).hash,'#'+last.id,'last card URL must persist before reload');
      await page.reload();
      await page.waitForFunction(id=>document.querySelector('[data-card]:not([hidden])')?.id===id&&document.querySelectorAll('[data-card]:not([hidden])').length===1,last.id);
      assert.equal(await visible.getAttribute('id'),last.id);
      assert.equal(new URL(page.url()).hash,'#'+last.id,'last card URL must persist after reload');
      assert.ok(await visible.locator('input[type=checkbox]').isChecked());
      await visible.locator('input[type=checkbox]').uncheck();
      const basis=last.basisSection;
      await visible.getByRole('link',{name:'根拠節'}).click();
      assert.ok(page.url().endsWith('/lessons/'+deck.lessonId+'/#'+basis));
      assert.equal(await page.locator('#'+basis).count(),1);
      const nojs=await browser.newPage({viewport,javaScriptEnabled:false});
      await nojs.goto(url);
      assert.equal(await nojs.locator('[data-card]:visible').count(),deck.items.length);
      assert.deepEqual(await nojs.locator('[data-card]').evaluateAll(items=>items.map(el=>el.value)),deck.items.map((_,i)=>i+1));
      const sourceText=await nojs.locator('main').innerText();
      assert.doesNotMatch(sourceText,/bibliography_or_abstract_checked|bibliography_and_chapter_identified|selected_sections_checked/);
      if(deck.lessonId==='LEC-05')assert.match(sourceText,/書誌情報または概要を確認|書誌情報を確認し、該当章を特定|該当箇所を確認/);
      assert.equal(await nojs.locator('[data-card-controls]').isVisible(),false);
      await nojs.close();
      console.log('Actual cards '+deck.lessonId+' at '+viewport.width+'px checked');
    }
    await page.goto(base+'/fixture/lessons/LEC-01/');
    assert.equal(await page.locator('math').count(),1);
    await openToc(page);await page.getByRole('link',{name:'節'}).click();assert.ok(page.url().endsWith('#model'));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.goto(base+'/fixture/exercises/LEC-01/');
    const detail=page.locator('main details');assert.equal(await detail.count(),1);
    assert.equal(await detail.evaluate(e=>e.open),false);
    await detail.locator('summary').focus();await page.keyboard.press('Enter');
    assert.equal(await detail.evaluate(e=>e.open),true);
    await page.keyboard.press('Space');assert.equal(await detail.evaluate(e=>e.open),false);
    if(rendered){
      await page.goto(base+'/fixture/cards/LEC-01/');
      assert.equal(await page.locator('[data-card]').count(),1);
      assert.equal(await page.locator('details').evaluate(e=>e.open),false);
      assert.equal(await page.getByRole('link',{name:'根拠節'}).count(),1);
      await page.getByRole('link',{name:'根拠節'}).click();
      assert.ok(page.url().endsWith('/lessons/LEC-01/#model'));
    }
    assert.deepEqual(errors,[]);await page.close();
  }
  // DESIGN.md: representative actual pages for theme, reflow and text enlargement.
  // Keep the existing full lesson/exercise/card desktop/mobile loops.
  const designPages=['','lessons/LEC-02/','lessons/LEC-05/','exercises/LEC-06/','cards/LEC-05/'];
  const modes=[
    {width:1280,height:800,colorScheme:'light',fontScale:1},
    {width:1280,height:800,colorScheme:'dark',fontScale:1},
    {width:360,height:844,colorScheme:'light',fontScale:1},
    {width:360,height:844,colorScheme:'dark',fontScale:1},
    {width:320,height:844,colorScheme:'light',fontScale:1},
    {width:1280,height:800,colorScheme:'light',fontScale:2}
  ];
  for(const {width,height,colorScheme,fontScale} of modes){
    const p=await browser.newPage({viewport:{width,height},colorScheme});
    try{
      for(const route of designPages){
        const response=await p.goto(base+'/site/'+route);
        assert.equal(response.status(),200,route);
        await p.evaluate(()=>document.fonts.ready);
        if(fontScale===2)await p.evaluate(()=>{document.documentElement.style.fontSize='200%';});
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const theme=await p.evaluate(()=>{
          const s=getComputedStyle(document.documentElement);
          const rgb=c=>{const values=c.match(/[0-9]+(?:[.][0-9]+)?/g);if(!values||values.length<3)throw Error('Unrecognized computed color: '+c);return values.slice(0,3).map(Number);};
          const luminance=c=>rgb(c).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
          const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
          const value=name=>s.getPropertyValue(name).trim();
          const probe=document.createElement('span');document.body.append(probe);
          const computed=name=>{probe.style.color=value(name);return getComputedStyle(probe).color;};
          const bg=s.backgroundColor;
          const pairs=[['--text','--surface',4.5],['--muted','--surface',4.5],['--muted','--subtle',4.5],['--link','--surface',4.5],['--visited','--surface',4.5],['--action-text','--action',4.5],['--control-border','--surface',3],['--focus','--surface',3]];
          const contrasts=pairs.map(([a,b,min])=>({a,b,min,ratio:contrast(computed(a),computed(b))}));
          probe.remove();
          return {bg,scheme:s.colorScheme,font:parseFloat(s.fontSize),contrasts,overflow:document.documentElement.scrollWidth>innerWidth+1};
        });
        assert.equal(theme.bg,colorScheme==='dark'?'rgb(20, 30, 41)':'rgb(255, 255, 255)');
        assert.equal(theme.scheme,colorScheme);
        assert.equal(theme.font,16*fontScale);
        for(const c of theme.contrasts)assert.ok(c.ratio>=c.min,JSON.stringify(c));
        assert.equal(theme.overflow,false,route+' '+width+'px '+colorScheme+' font '+fontScale+' page overflow');
        const aligned=await p.evaluate(()=>{const layout=document.querySelector('.reader-layout')||document.querySelector('main');const nav=document.querySelector('.site-header nav');return Math.abs(layout.getBoundingClientRect().left-nav.getBoundingClientRect().left)<=1;});
        assert.ok(aligned,route+' header and content outer edges must align');
        await verifyMathFits(p);
        const shotName=width+'-'+colorScheme+'-font'+fontScale+'-'+(route.replaceAll('/','-').replace(/-$/,'')||'home');
        if(screenshotDir)await p.screenshot({path:join(screenshotDir,shotName+'.png')});
        await p.keyboard.press('Tab');
        const skip=p.locator('.skip');
        assert.equal(await skip.evaluate(n=>document.activeElement===n),true);
        assert.ok(await skip.evaluate(n=>getComputedStyle(n).outlineStyle!=='none'));
        await p.keyboard.press('Enter');
        assert.equal(await p.locator('main').evaluate(n=>document.activeElement===n),true);
        if(route.startsWith('exercises/')){
          const answer=p.locator('main details').first();
          await answer.locator('summary').focus();await p.keyboard.press('Enter');
          assert.equal(await answer.evaluate(n=>n.open),true);
          await verifyMathFits(p,'main details[open]');
        }
        if(route.startsWith('cards/')){
          await p.locator('#card-position').selectOption('1');
          assert.equal(await p.locator('[data-card]:visible').count(),1);
          await p.locator('[data-card]:visible summary').focus();await p.keyboard.press('Enter');
          await verifyMathFits(p);
        }
        if(screenshotDir&&route.startsWith('lessons/')){
          const example=p.locator('#numerical-example');
          if(await example.count()){
            await example.scrollIntoViewIfNeeded();
            await p.screenshot({path:join(screenshotDir,shotName+'-example.png')});
          }
        }
        if(screenshotDir&&(route.startsWith('exercises/')||route.startsWith('cards/'))){
          const openAnswer=p.locator('main details[open]').first();
          if(await openAnswer.count()){
            await openAnswer.scrollIntoViewIfNeeded();
            await p.screenshot({path:join(screenshotDir,shotName+'-answer.png')});
          }
        }
        if(route==='lessons/LEC-02/'&&width===1280&&colorScheme==='dark'&&fontScale===1){
          await p.emulateMedia({media:'print'});
          assert.equal(await p.locator('html').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 255, 255)');
          assert.equal(await p.locator('.reader-sidebar').isVisible(),false);
          assert.equal(await p.locator('main h1').isVisible(),true);
          assert.ok(await p.locator('main math').count()>40);
          if(screenshotDir){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:join(screenshotDir,shotName+'-print.png')});}
          await p.emulateMedia({media:'screen'});
        }
      }
      console.log('Design representative actual pages: '+width+'px '+colorScheme+' font '+fontScale+' checked');
    }finally{await p.close();}
  }
  // REV-READABILITY-01: targeted evidence for newly introduced raster figures and prose.
  for(const [width,colorScheme,fontScale] of [[1280,'light',1],[360,'light',1],[360,'dark',1],[320,'light',2]]){
    const p=await browser.newPage({viewport:{width,height:844},colorScheme,javaScriptEnabled:true});
    const capture=async(name,locator)=>{
      assert.equal(await locator.count(),1,name);
      await locator.scrollIntoViewIfNeeded();
      assert.ok(await locator.isVisible(),name);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
      if(screenshotDir)await p.screenshot({path:join(screenshotDir,'rev-readability-'+width+'-'+colorScheme+'-font'+fontScale+'-'+name+'.png')});
    };
    const go=async(route)=>{
      await p.goto(base+'/site/'+route);
      await p.evaluate(()=>document.fonts.ready);
      if(fontScale===2)await p.locator('html').evaluate(n=>n.style.fontSize='200%');
    };
    try{
      for(const [id,name] of [['03','phase-plane.png'],['09','growth-paths.png'],['16','lorenz.png'],['25','spillover.png']]){
        await go('lessons/LEC-'+id+'/');
        const img=p.locator('main img[src$="/'+name+'"]');
        assert.equal(await img.count(),1);
        await img.evaluate(el=>el.decode());
        assert.deepEqual(await img.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[640,420]);
        assert.ok((await img.getAttribute('alt')).trim().length>10);
        assert.ok(await img.evaluate(el=>el.getBoundingClientRect().width<=el.parentElement.getBoundingClientRect().width+1));
        await capture('figure-'+id,img);
      }
      if(fontScale===1){
        await go('lessons/LEC-01/');
        await capture('integrating-factor',p.locator('main p').filter({hasText:'積分因子とは'}));
        await capture('elasticity',p.locator('main p').filter({hasText:'弾力性とは'}));
        for(const id of ['01','02','03']){
          await go('exercises/LEC-'+id+'/');
          const d=p.locator('main details').first();
          await d.locator('summary').click();
          await capture('exercise-'+id,d);
          await go('cards/LEC-'+id+'/');
          const c=p.locator('[data-card]:visible');
          await c.locator('summary').click();
          await capture('card-'+id,c);
        }
        for(const id of ['02','04','05']){
          await go('labs/LAB-'+id+'/');
          const formula=p.locator('main ul').filter({has:p.locator('sup')}).first();
          assert.ok(await formula.locator('sup').count()>0);
          assert.ok(await formula.locator('sub').count()>0);
          assert.doesNotMatch(await formula.innerText(),/\^[αφψλmt(]|L_[YR]/);
          await capture('lab-equations-'+id,formula);
        }
      }
    }finally{await p.close();}
  }
  // REV-MATH-02: inspect the revised assumptions, terminology and zero-input boundary.
  for(const width of [360,1280])for(const colorScheme of ['light','dark']){
    const p=await browser.newPage({viewport:{width,height:width===360?844:800},colorScheme});
    const capture=async(name,locator)=>{
      assert.equal(await locator.count(),1,name);
      await locator.scrollIntoViewIfNeeded();
      assert.equal(await locator.isVisible(),true,name);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
      await verifyMathFits(p);
      if(screenshotDir)await p.screenshot({path:join(screenshotDir,'rev-math-02-'+width+'-'+colorScheme+'-'+name+'.png')});
    };
    try{
      await p.goto(base+'/site/lessons/LEC-03/');await p.evaluate(()=>document.fonts.ready);
      await capture('domain',p.locator('main p').filter({hasText:'原点を含む非負の領域で厳密に凹'}));
      await capture('hamiltonian',p.locator('main p').filter({hasText:'割引済みの現在価値ハミルトニアン'}));
      await p.goto(base+'/site/lessons/LEC-04/');await p.evaluate(()=>document.fonts.ready);
      await capture('zero-input',p.locator('main p').filter({hasText:'なら偏微分はゼロです'}));
      await p.goto(base+'/site/cards/LEC-04/');await p.evaluate(()=>document.fonts.ready);
      await p.locator('#card-position').selectOption('39');
      const card=p.locator('[data-card]:visible');
      assert.equal(await card.getAttribute('id'),'CARD-04-40');
      await card.locator('summary').focus();await p.keyboard.press('Enter');
      assert.ok((await card.locator('details').innerText()).includes('ならゼロです'));
      await capture('card-40',card.locator('details'));
    }finally{await p.close();}
  }
  // REV-MATH-03: inspect the exact amended domains and boundary conditions.
  for(const width of [360,1280])for(const colorScheme of ['light','dark']){
    const p=await browser.newPage({viewport:{width,height:width===360?844:800},colorScheme});
    const capture=async(name,phrase)=>{
      const locator=p.locator('main p').filter({hasText:phrase});
      assert.equal(await locator.count(),1,name);
      await locator.scrollIntoViewIfNeeded();
      assert.equal(await locator.isVisible(),true,name);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
      await verifyMathFits(p);
      if(screenshotDir)await p.screenshot({path:join(screenshotDir,'rev-math-03-'+width+'-'+colorScheme+'-'+name+'.png')});
    };
    try{
      await p.goto(base+'/site/lessons/LEC-08/');await p.evaluate(()=>document.fonts.ready);
      await capture('ces-domain','一定の曲率パラメータです');
      await capture('frontier','初期割合');
      await p.goto(base+'/site/lessons/LEC-09/');await p.evaluate(()=>document.fonts.ready);
      await capture('research-growth','実際の有効研究投入の成長率');
      await p.goto(base+'/site/lessons/LEC-10/');await p.evaluate(()=>document.fonts.ready);
      await capture('zero-share','研究配分がゼロ');
      await p.goto(base+'/site/lessons/LEC-11/');await p.evaluate(()=>document.fonts.ready);
      await capture('queue','なら1件減り');
      await capture('jump','跳躍点での微分可能性');
    }finally{await p.close();}
  }
  // REV-MATH-04: verify revised boundaries and conditional statements.
  for(const width of [360,1280])for(const colorScheme of ['light','dark']){
    const p=await browser.newPage({viewport:{width,height:width===360?844:800},colorScheme});
    const capture=async(name,locator)=>{
      assert.equal(await locator.count(),1,name);
      await locator.scrollIntoViewIfNeeded();
      assert.equal(await locator.isVisible(),true,name);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
      await verifyMathFits(p);
      if(screenshotDir)await p.screenshot({path:join(screenshotDir,'rev-math-04-'+width+'-'+colorScheme+'-'+name+'.png')});
    };
    const go=async(route)=>{await p.goto(base+'/site/'+route);await p.evaluate(()=>document.fonts.ready);};
    const paragraph=phrase=>p.locator('main p').filter({hasText:phrase});
    try{
      await go('lessons/LEC-15/');
      await capture('quantity',paragraph('卸価格が需要の切片以上なら販売量はゼロです'));
      await go('lessons/LEC-21/');
      await capture('local-exponent',paragraph('固定人間投入・正の定数係数・上限なしの本モデルでは'));
      await go('lessons/LEC-26/');
      await capture('adoption-zero',paragraph('導入割合がゼロの端点'));
      await capture('adoption-interior',paragraph('導入割合の内点でのみ'));
      for(const [lesson,index,id,phrase] of [['20','62','CARD-20-63','条件付き期待値は未定義です'],['21','15','CARD-21-16','十分ですが必要ではありません']]){
        await go('cards/LEC-'+lesson+'/');
        await p.locator('#card-position').selectOption(index);
        const card=p.locator('[data-card]:visible');
        assert.equal(await card.getAttribute('id'),id);
        await card.locator('summary').focus();await p.keyboard.press('Enter');
        assert.ok((await card.locator('details').innerText()).includes(phrase));
        await capture(id,card.locator('details'));
      }
      await go('exercises/LEC-28/');
      const answer=p.locator('main details').nth(3);
      await answer.locator('summary').focus();await p.keyboard.press('Enter');
      await capture('exercise',answer.locator('p').filter({hasText:'一時点で局所指数が1を超えたという推定だけで'}));
    }finally{await p.close();}
  }
  // REV-SOURCES-02: verify the changed comparison exercise and source cards.
  for(const width of [360,1280])for(const colorScheme of ['light','dark']){
    const p=await browser.newPage({viewport:{width,height:width===360?844:800},colorScheme});
    const capture=async(name,locator)=>{
      assert.equal(await locator.count(),1,name);
      await locator.scrollIntoViewIfNeeded();
      assert.equal(await locator.isVisible(),true,name);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
      if(screenshotDir)await p.screenshot({path:join(screenshotDir,'rev-sources-02-'+width+'-'+colorScheme+'-'+name+'.png')});
    };
    try{
      await p.goto(base+'/site/exercises/LEC-28/');
      await p.evaluate(()=>document.fonts.ready);
      const answer=p.locator('main details').nth(12);
      assert.equal(await answer.locator('#a13').count(),1);
      assert.equal(await answer.locator('#a13').isVisible(),false);
      await answer.locator('summary').focus();await p.keyboard.press('Enter');
      assert.equal(await answer.locator('#a13').isVisible(),true);
      const table=answer.locator('table');
      assert.equal(await table.locator('tbody tr').count(),7);
      await capture('comparison',table.locator('thead'));
      for(const [name,phrase] of [['anthropic','著者の判断レンジ'],['galor','全証明・改訂差分は未監査'],['dorn','0.83ポイント'],['other-studies','生涯効用改善家計']]){
        const item=answer.locator('li').filter({hasText:phrase});
        await capture(name,item);
      }
      await answer.locator('summary').focus();await p.keyboard.press('Space');
      assert.equal(await answer.locator('#a13').isVisible(),false);
      await p.goto(base+'/site/cards/LEC-28/');
      await p.evaluate(()=>document.fonts.ready);
      for(const [index,id,phrase] of [['44','CARD-28-45','著者判断レンジ'],['45','CARD-28-46','無限期の極限'],['46','CARD-28-47','公開概要のみの確認']]){
        await p.locator('#card-position').selectOption(index);
        const card=p.locator('[data-card]:visible');
        assert.equal(await card.getAttribute('id'),id);
        assert.equal(await card.getByRole('link',{name:'根拠節'}).getAttribute('href'),'../../lessons/LEC-28/#recent');
        await card.locator('summary').focus();await p.keyboard.press('Enter');
        assert.ok((await card.locator('details').innerText()).includes(phrase));
        await capture(id,card.locator('details'));
      }
    }finally{await p.close();}
  }
  // REV-LAB-PAGES-01: all seven real dist pages and ten independent experiments.
  const labIndex=JSON.parse(await readFile(join(root,'dist/index.json'),'utf8'));
  if(labIndex.labs?.length){
    assert.equal(labIndex.labs.length,7);
    for(const width of [360,1280])for(const colorScheme of ['light','dark']){
      const p=await browser.newPage({viewport:{width,height:844},colorScheme,acceptDownloads:true});
      const errors=[],remote=[];
      p.on('pageerror',e=>errors.push(String(e)));
      p.on('request',q=>{if(!q.url().startsWith(base+'/')&&!q.url().startsWith('blob:'))remote.push(q.url());});
      try{
        await p.goto(base+'/site/');
        assert.equal(await p.locator('section[aria-labelledby="labs"] li a').count(),7);
        for(const lab of labIndex.labs){
          for(const lessonId of lab.lessonIds){
            if(width!==360||colorScheme!=='light')break;
            await p.goto(base+'/site/lessons/'+lessonId+'/');
            assert.equal(await p.locator('main .lesson-nav a[href="../../'+lab.url+'"]').count(),1);
          }
          await p.goto(base+'/site/'+lab.url);
          await p.locator('.lab-tool table').first().waitFor({state:'visible'});
          assert.match(await p.locator('h1').innerText(),new RegExp(lab.id));
          assert.equal(await p.locator('.lesson-nav a[href="../../index.html#labs"]').count(),1);
          const expected=lab.id==='LAB-06'?2:lab.id==='LAB-07'?3:1;
          assert.equal(await p.locator('.lab-tool').count(),expected);
          const sequence=labIndex.labs.findIndex(l=>l.id===lab.id);
          assert.equal(await p.getByRole('link',{name:/^前の実験 LAB-/}).count(),sequence>0?1:0);
          assert.equal(await p.getByRole('link',{name:/^次の実験 LAB-/}).count(),sequence<6?1:0);
          assert.equal(await p.locator('meta[http-equiv="Content-Security-Policy"]').count(),1);
          assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lab.id+' page overflow');
          if(screenshotDir)await p.screenshot({path:join(screenshotDir,'lab-'+lab.id+'-'+width+'-'+colorScheme+'-intro.png')});
          for(let i=0;i<expected;i++){
            const tool=p.locator('.lab-tool').nth(i),input=tool.locator('input[type=number]').first();
            const first=await input.inputValue(),table=tool.locator('table'),chart=tool.locator('canvas').first();
            const firstRows=await table.locator('tbody').innerText();
            assert.ok(firstRows.length>0);
            assert.ok(await chart.getAttribute('aria-label'));
            const pixel=await chart.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data));
            assert.deepEqual(pixel,colorScheme==='dark'?[20,30,41,255]:[255,255,255,255]);
            assert.doesNotMatch(await tool.innerText(),/観測範囲/);
            if(lab.id==='LAB-06'&&i===0)assert.match(await table.locator('th').first().innerText(),/^標本番号/);
            if(lab.id==='LAB-07'&&i===2)assert.match(await table.locator('th').first().innerText(),/^財生産の自動化率/);
            await input.fill('');
            assert.equal(await table.isVisible(),false);
            assert.equal(await input.evaluate(n=>n.validity.valueMissing),true);
            await input.fill(first);
            const submit=tool.getByRole('button',{name:'計算する',exact:true});
            await submit.focus();await p.keyboard.press('Enter');
            await table.waitFor({state:'visible'});
            assert.equal(await table.locator('tbody').innerText(),firstRows);
            const reset=tool.getByRole('button',{name:'初期設定に戻す',exact:true});
            await reset.focus();await p.keyboard.press('Enter');
            assert.equal(await input.inputValue(),first);
            assert.equal(await table.locator('tbody').innerText(),firstRows);
            if(width===1280&&colorScheme==='light'){
              const event=p.waitForEvent('download');
              await tool.getByRole('button',{name:'CSVを保存',exact:true}).click();
              const d=await event;assert.equal(d.suggestedFilename(),'lab-results.csv');
              const csv=await readFile(await d.path(),'utf8');assert.match(csv,/engine/);
              if(lab.id==='LAB-06'&&i===0)assert.match(csv,/"sample \(/);
              else if(lab.id==='LAB-07'&&i===2)assert.match(csv,/"automation \(/);
              else assert.match(csv,/"time \(/);
            }
            if(screenshotDir){await chart.scrollIntoViewIfNeeded();await p.screenshot({path:join(screenshotDir,'lab-'+lab.id+'-'+i+'-'+width+'-'+colorScheme+'-chart.png')});}
          }
          if(width===360&&colorScheme==='light'){
            await p.setViewportSize({width:320,height:844});
            await p.locator('html').evaluate(n=>n.style.fontSize='200%');
            assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lab.id+' 320px/200% overflow');
            await p.locator('html').evaluate(n=>n.style.removeProperty('font-size'));
            await p.setViewportSize({width,height:844});
          }
          if(width===1280&&colorScheme==='dark'){
            await p.emulateMedia({media:'print'});
            await p.waitForFunction(()=>Array.from(document.querySelector('canvas').getContext('2d').getImageData(0,0,1,1).data).join(',')==='255,255,255,255');
            assert.equal(await p.getByRole('button',{name:'計算する',exact:true}).first().isVisible(),false);
            assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lab.id+' print overflow');
            if(screenshotDir){await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:join(screenshotDir,'lab-'+lab.id+'-print.png')});}
            await p.emulateMedia({media:'screen'});
          }
        }
        assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
      }finally{await p.close();}
    }
  }
  for(const invalid of [
    '## モデル {#model}\n\n[欠落](#missing)\n',
    '## モデル {#model}\n\n$\\notAValidCommand{x}$\n',
    '## モデル {#model}\n\n## 重複 {#model}\n',
  ]){
    await put('content/lessons/01/index.md',invalid);
    await put('content/index.json',{schemaVersion:1,files,sourceIds:[]},false);
    const rejected=spawnSync(process.execPath,[join(fixture,'scripts/build.mjs')],{cwd:fixture,encoding:'utf8'});
    assert.notEqual(rejected.status,0,'Invalid link/math/anchor must reject build');
  }
  console.log('Local Chromium desktop/mobile, MathML, links and keyboard disclosure passed.');
}finally{
  await browser?.close();if(server)await new Promise(r=>server.close(r));
  await rm(fixture,{recursive:true,force:true});
}
