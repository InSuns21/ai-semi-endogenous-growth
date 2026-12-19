import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join, dirname, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const source=fileURLToPath(new URL('../../',import.meta.url));
const harness='<!doctype html><meta charset="utf-8"><title>REPORT-01 browser regression</title><pre id="result">PENDING</pre><script src="/__test.js"></script>';
const script=`(async()=>{
 const result=document.querySelector('#result');
 const check=(ok,msg)=>{if(!ok)throw Error(msg);};
 async function inspect(path,width,anchors,minTables){
   const frame=document.createElement('iframe');
   frame.style.width=width+'px';frame.style.height='800px';frame.style.border='0';
   await new Promise((ok,fail)=>{frame.onload=ok;frame.onerror=fail;frame.src=path;document.body.append(frame);});
   const d=frame.contentDocument,w=frame.contentWindow;
   await d.fonts.ready;
   await new Promise(ok=>setTimeout(ok,400));
   check(w.innerWidth===width,path+' viewport');
   check(d.querySelectorAll('main h1').length===1,path+' main heading');
   check(d.documentElement.scrollWidth<=width+1,path+' horizontal page overflow '+width);
   check(d.querySelector('main math'),path+' MathML');
   check(!d.querySelector('.katex-error'),path+' math error');
   check([...d.querySelectorAll('main .math-scroll')].every(n=>n.classList.contains('math-fitted')&&w.getComputedStyle(n).overflowX==='visible'),path+' display math fitting');
   check(d.querySelectorAll('main table').length>=minTables,path+' tables');
   check(d.querySelector('.toc-panel'),path+' TOC');
   for(const id of anchors)check(d.querySelectorAll('#'+id).length===1,path+' missing '+id);
   if(path==='/report/')check(d.querySelector('main a[href="answer/"]'),path+' model-answer link');
   frame.remove();
 }
 try{
   for(const width of [1280,360]){
     await inspect('/report/',width,['purpose','submission','requirements','checks','grading','self-check'],1);
     await inspect('/report/answer/',width,['summary','model','equilibrium','existence','comparative','scenarios','dynamics','extension','evidence','legacy'],4);
   }
   result.textContent='PASS_REPORT_BROWSER';
 }catch(e){result.textContent='FAIL_REPORT_BROWSER: '+e.message;}
})();`;

test('REPORT-01: approved report build, rubric and actual Chromium display',async t=>{
  const root=await mkdtemp(join(tmpdir(),'report-build-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const manifest=JSON.parse(await readFile(join(source,'content/index.json'),'utf8'));
  for(const p of ['scripts','schemas','src/render','public/assets/reader.css','public/assets/reader.js','node_modules/katex','node_modules/marked','node_modules/commander','content/index.json',...Object.keys(manifest.files)]){
    await mkdir(dirname(join(root,p)),{recursive:true});
    await cp(join(source,p),join(root,p),{recursive:true});
  }
  assert.equal(spawnSync('git',['init','-q',root]).status,0);
  const build=spawnSync(process.execPath,[join(root,'scripts/build.mjs')],{cwd:root,encoding:'utf8',timeout:120000});
  assert.equal(build.status,0,build.stderr||build.error?.message);
  const dist=join(root,'dist');
  const index=JSON.parse(await readFile(join(dist,'index.json'),'utf8'));
  assert.equal(index.report.id,'REPORT-01');
  assert.equal(index.report.status,'complete');
  assert.equal(index.report.criteria.reduce((sum,x)=>sum+x.points,0),100);
  const question=await readFile(join(dist,'report/index.html'),'utf8');
  const answer=await readFile(join(dist,'report/answer/index.html'),'utf8');
  assert.match(question,/href="answer\/"/);
  assert.match(question,/id="grading"/);
  assert.match(answer,/id="existence"/);
  assert.match(answer,/<math[\s>]/);
  assert.doesNotMatch(answer,/class="katex-error"/);
  for(const [path,html] of [['index.md',question],['model-answer.md',answer]]){
    const md=await readFile(join(source,'content/report',path),'utf8');
    const delimiters=md.split('\n').filter(x=>x.trim()==='$$').length;
    assert.equal(delimiters%2,0);
    assert.equal((html.match(/class="katex-display"/g)||[]).length,delimiters/2);
  }
  const chrome=[process.env.CHROME_BIN,'google-chrome','chromium','chromium-browser'].filter(Boolean).find(x=>spawnSync(x,['--version'],{encoding:'utf8'}).status===0);
  if(!chrome){if(process.env.CI)throw Error('Chrome required for REPORT-01 browser regression');t.diagnostic('Chrome unavailable: REPORT-01 browser check not run');return;}
  const profile=await mkdtemp(join(tmpdir(),'report-chrome-'));
  const server=createServer(async(req,res)=>{
    try{
      const path=new URL(req.url,'http://localhost').pathname;
      if(path==='/__test.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(harness);return;}
      if(path==='/__test.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(script);return;}
      if(!/^\/[A-Za-z0-9_./-]*$/.test(path)||path.split('/').includes('..')){res.writeHead(400).end();return;}
      const file=resolve(dist,'.'+(path.endsWith('/')?path+'index.html':path));
      if(!file.startsWith(dist+'/')){res.writeHead(400).end();return;}
      const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'};
      res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');
      res.end(await readFile(file));
    }catch{res.writeHead(404).end();}
  });
  try{
    await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
    const {stdout}=await promisify(execFile)(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--virtual-time-budget=20000','--dump-dom','http://127.0.0.1:'+server.address().port+'/__test.html'],{timeout:60000,maxBuffer:4*1024*1024});
    assert.match(stdout,/<pre id="result">PASS_REPORT_BROWSER<\/pre>/,stdout);
    t.diagnostic('REPORT-01 actual report and answer checked at 1280px and 360px');
  }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));await rm(profile,{recursive:true,force:true});}
});
