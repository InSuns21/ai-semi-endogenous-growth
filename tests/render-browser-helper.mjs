import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';

const harness = '<!doctype html><meta charset="utf-8"><title>Reader browser regression</title><pre id="result">PENDING</pre><script src="/__test.js"></script>';
const browserTest = `
(async()=>{
 const result=document.querySelector('#result');
 const check=(condition,label)=>{if(!condition)throw Error(label);};
 const frame=async(path,width)=>{
   const iframe=document.createElement('iframe');
   iframe.style.width=width+'px';iframe.style.height='800px';iframe.style.border='0';
   await new Promise((resolve,reject)=>{iframe.onload=resolve;iframe.onerror=reject;iframe.src=path;document.body.append(iframe);});
   return iframe;
 };
 try{
   for(const width of [1280,390]){
     const f=await frame('/lessons/LEC-01/',width);
     const d=f.contentDocument,w=f.contentWindow;
     check(w.innerWidth===width,'viewport '+width);
     check(d.documentElement.scrollWidth<=width,'page horizontal overflow '+width);
     check(d.querySelector('.table-scroll')&&d.querySelector('.math-scroll'),'math/table wrappers');
     check(d.querySelector('math'),'MathML');
     if(width===390){const table=d.querySelector('.table-scroll');check(table.scrollWidth>table.clientWidth,'wide table local scrolling');}
     const skip=d.querySelector('.skip');skip.focus();check(d.activeElement===skip,'keyboard focus target');
     const p=d.querySelector('[data-progress]');p.click();check(p.checked,'progress selected');
     if(width===1280){f.remove();const reload=await frame('/lessons/LEC-01/',width);check(reload.contentDocument.querySelector('[data-progress]').checked,'progress persisted');reload.contentDocument.querySelector('[data-progress]').click();reload.remove();}
     else {p.click();f.remove();}
   }
   const ex=await frame('/exercises/LEC-01/',390),ed=ex.contentDocument;
   const answer=ed.querySelector('details');check(!answer.open,'answer initially closed');answer.querySelector('summary').click();check(answer.open,'native answer opened');ex.remove();
   const deck=await frame('/cards/LEC-01/',390),cd=deck.contentDocument;
   check(cd.querySelectorAll('[data-card]:not([hidden])').length===1,'one visible card');
   check(!cd.querySelector('[data-card] details').open,'card answer initially hidden');
   cd.querySelector('[data-card-next]').click();
   check(!cd.querySelector('#CARD-01-02').hidden,'next without rating');
   cd.querySelector('[data-card-prev]').click();
   check(!cd.querySelector('#CARD-01-01').hidden,'previous without rating');
   cd.querySelector('#card-position').value='1';cd.querySelector('#card-position').dispatchEvent(new deck.contentWindow.Event('change'));
   check(!cd.querySelector('#CARD-01-02').hidden,'arbitrary card jump');
   check(cd.documentElement.scrollWidth<=390,'mobile card overflow');deck.remove();
   const home=await frame('/index.html',390),hd=home.contentDocument;
   const input=hd.querySelector('#course-search');input.value='合成';input.dispatchEvent(new home.contentWindow.Event('input'));
   check(hd.querySelectorAll('[data-search]:not([hidden])').length===1,'search result');
   check(hd.querySelectorAll('[data-term]:not([hidden])').length===1,'glossary result');
   input.value='不存在';input.dispatchEvent(new home.contentWindow.Event('input'));
   check(hd.querySelectorAll('[data-search]:not([hidden])').length===0,'empty search');
   check(hd.documentElement.scrollWidth<=390,'mobile home overflow');
   result.textContent='PASS_READER_BROWSER';
 }catch(e){result.textContent='FAIL_READER_BROWSER: '+e.message;}
})();
`;
export async function verifyReaderBrowser(dist,t) {
  const chrome=[process.env.CHROME_BIN,'google-chrome','chromium','chromium-browser'].filter(Boolean).find(x=>spawnSync(x,['--version'],{encoding:'utf8'}).status===0);
  if(!chrome){if(process.env.CI)throw Error('Chrome required for reader browser regression');t.diagnostic('Chrome unavailable: browser regression not run');return;}
  const profile=await mkdtemp(join(tmpdir(),'reader-chrome-'));
  const server=createServer(async(req,res)=>{
    try{
      const path=new URL(req.url,'http://localhost').pathname;
      if(path==='/__test.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(harness);return;}
      if(path==='/__test.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(browserTest);return;}
      if(!/^\/[A-Za-z0-9_./-]*$/.test(path)||path.split('/').includes('..')){res.writeHead(400).end();return;}
      const file=join(dist,path.endsWith('/')?path+'index.html':path);
      const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'};
      res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');
      res.end(await readFile(file));
    }catch{res.writeHead(404).end();}
  });
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const {stdout}=await promisify(execFile)(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--virtual-time-budget=15000','--dump-dom','http://127.0.0.1:'+server.address().port+'/__test.html'],{timeout:60000,maxBuffer:4*1024*1024});
    assert.match(stdout,/<pre id="result">PASS_READER_BROWSER<\/pre>/,stdout);
    t.diagnostic('Headless Chrome: desktop 1280px and mobile 390px reader assertions passed');
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(profile,{recursive:true,force:true});}
}
