import test from 'node:test';
import assert from 'node:assert/strict';
import {integrate,seededRandom,powerLaw,logistic} from '../../src/labs/engine/ode.mjs';
import {runModel,toCSV,validateModel} from '../../src/labs/engine/model.mjs';
import {exampleModel} from '../../src/labs/engine/example.mjs';
const close=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<=tol,actual+' != '+expected);
const last=r=>r.rows.at(-1);
test('RK4 exponential, final short step and fourth order convergence',()=>{
  const error=dt=>{const r=integrate({rhs:(_t,[a])=>[a],initial:[1],tEnd:1,dt});assert.equal(r.status,'completed');assert.equal(last(r).t,1);return Math.abs(last(r).y[0]-Math.E);};
  const a=error(.2),b=error(.1),c=error(.05);
  assert.ok(a/b>13 && a/b<18);assert.ok(b/c>13 && b/c<18);assert.ok(c<2e-7);
  assert.equal(last(integrate({rhs:()=>[1],initial:[0],tEnd:1,dt:.3})).t,1);
});
test('vector system and nonzero start',()=>{
  const r=integrate({rhs:(_t,[x,y])=>[y,-x],initial:[1,0],t0:2,tEnd:2+Math.PI/2,dt:.01});
  close(last(r).y[0],0,1e-8);close(last(r).y[1],-1,1e-8);
});
test('first crossing, direction and simultaneous initial event',()=>{
  const r=integrate({rhs:()=>[1],initial:[0],tEnd:4,dt:3,events:[
    {id:'late',value:(_t,[y])=>y-2,direction:1},
    {id:'wrong',value:(_t,[y])=>y-.5,direction:-1},
    {id:'early',value:(_t,[y])=>y-1,direction:1}]});
  assert.equal(r.status,'event');assert.equal(r.event.id,'early');close(last(r).t,1,1e-7);
  const down=integrate({rhs:()=>[-1],initial:[2],tEnd:2,dt:.7,events:[{id:'down',value:(_t,[y])=>y-1,direction:-1}]});
  close(last(down).t,1,1e-7);
  const start=integrate({rhs:()=>[0],initial:[0],tEnd:0,dt:1,events:[{id:'zero',value:(_t,[x])=>x}]});
  assert.equal(start.status,'event');assert.equal(start.rows.length,1);
});
test('logistic reference and saturation event',()=>{
  const r=integrate({rhs:(_t,[a])=>[a*(1-a/10)],initial:[1],tEnd:20,dt:.02,
    domain:(_t,[a])=>a>0,events:[{id:'95%',value:(_t,[a])=>a-9.5,direction:1,kind:'saturation'}]});
  assert.equal(r.status,'saturation');close(last(r).t,Math.log(171),1e-6);
  close(last(r).y[0],logistic({A0:1,r:1,capacity:10,t:last(r).t}),1e-6);
  close(logistic({A0:20,r:1,capacity:10,t:0}),20);
});
test('initial conditions, zero horizon, domain, and bounded numerical stop',()=>{
  const base={rhs:()=>[1],initial:[0],tEnd:1,dt:.1};
  for(const p of [{dt:0},{dt:NaN},{tEnd:-1},{initial:[Infinity]},{initial:[]},{maxSteps:0},{eventTolerance:0}])assert.throws(()=>integrate({...base,...p}));
  assert.throws(()=>integrate({...base,domain:()=>false}));
  assert.equal(integrate({...base,tEnd:0}).rows.length,1);
  assert.equal(integrate({...base,rhs:()=>[NaN]}).status,'numerical-stop');
  assert.equal(integrate({...base,rhs:()=>[1,2]}).status,'numerical-stop');
  assert.equal(integrate({...base,domain:(_t,[a])=>a<=.15}).status,'numerical-stop');
  const bounded=integrate({...base,maxSteps:2});assert.equal(bounded.status,'numerical-stop');assert.equal(bounded.rows.length,3);
  assert.equal(integrate({...base,events:[{id:'invalid',value:()=>NaN}]}).status,'numerical-stop');
  assert.throws(()=>integrate({...base,events:[{id:'fake',kind:'divergence',value:()=>1}]}));
});
test('power law regimes and initial/parameter boundaries',()=>{
  for(const [m,t,expected] of [[0,2,3],[.5,2,4],[1,2,Math.exp(2)],[2,.5,2]])close(powerLaw({A0:1,K:1,m,t}).value,expected);
  assert.equal(powerLaw({A0:2,K:1,m:2,t:.5}).status,'divergence');
  assert.equal(powerLaw({A0:2,K:1,m:2,t:.5}).value,null);
  assert.equal(powerLaw({A0:2,K:0,m:2,t:100}).value,2);
  close(powerLaw({A0:2,K:.1,m:1+1e-9,t:2}).value,2*Math.exp(.2),1e-8);
  assert.equal(powerLaw({A0:1,K:1,m:1,t:1000}).status,'numerical-stop');
  assert.throws(()=>powerLaw({A0:0,K:1,m:1,t:1}));
});
test('seed reproducibility, known uint32 sequence, invalid seeds',()=>{
  const a=seededRandom(0),b=seededRandom(0),c=seededRandom(1);
  const seq=Array.from({length:100},()=>a());
  assert.equal(seq[0],1013904223/4294967296);assert.deepEqual(seq,Array.from({length:100},()=>b()));
  assert.notEqual(seq[0],c());assert.ok(seq.every(v=>v>=0&&v<1));
  for(const s of [-1,1.2,2**32,NaN])assert.throws(()=>seededRandom(s));
});
const defaults=Object.fromEntries(exampleModel.parameters.map(p=>[p.id,p.default]));
test('model contract, deterministic results, CSV units and metadata',()=>{
  const run=runModel(exampleModel,defaults);
  assert.equal(run.status,'completed');assert.deepEqual(run,runModel(exampleModel,defaults));
  close(last(run).y[0],last(run).y[1],1e-7);
  const csv=toCSV(exampleModel,run);assert.match(csv,/engine.*1\.0\.0/);assert.match(csv,/time \(年\)/);assert.match(csv,/numeric \(指数\)/);
  assert.ok(csv.includes(String(last(run).y[0])));
  const malicious={...exampleModel,title:'=1+1'};assert.match(toCSV(malicious,run),/"'=1\+1"/);
  for(const x of [NaN,Infinity,-1,11,undefined])assert.throws(()=>runModel(exampleModel,{...defaults,a0:x}));
  assert.throws(()=>validateModel({...exampleModel,assumptions:''}));
  assert.throws(()=>runModel({...exampleModel,run:()=>({status:'completed',reason:'x',rows:[{t:0,y:[NaN,1]}]})},defaults));
  assert.throws(()=>runModel({...exampleModel,run:()=>({status:'divergence',reason:'x',rows:[{t:0,y:[1,1]}]})},defaults));
});
test('synthetic example separates exact finite-time divergence from numerical stop',()=>{
  const out=runModel(exampleModel,{...defaults,k:1,m:2,horizon:2,dt:.01});
  assert.equal(out.status,'divergence');assert.ok(last(out).t<1);assert.ok(out.event.justification);
  assert.equal(runModel(exampleModel,{...defaults,k:0,m:2}).status,'completed');
  assert.equal(runModel(exampleModel,{...defaults,horizon:0}).rows.length,1);
});

import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>p&&existsSync(p));
test('real Chromium desktop and narrow viewport: parameters, canvas, accessible table and reset',{skip:chrome?false:'Chromium not installed',timeout:60000},async()=>{
  const fixture=`<!doctype html><html><body>
    <iframe id="wide" width="1000" height="800" src="/example.html"></iframe>
    <iframe id="narrow" width="390" height="844" src="/example.html"></iframe>
    <script>
    window.addEventListener('load',()=>{
      try {
        for(const frame of document.querySelectorAll('iframe')){
          const d=frame.contentDocument,w=frame.contentWindow;
          function ok(v,msg){if(!v)throw Error(frame.id+': '+msg)}
          ok(d.querySelectorAll('canvas').length===2,'canvas count');
          ok(d.querySelector('canvas').getContext('2d').getImageData(125,20,1,1).data[3]>0,'canvas painted');
          ok(d.querySelectorAll('tbody tr').length===100,'initial table');
          ok(d.querySelectorAll('th[scope=col]').length===3,'table headers');
          ok(d.querySelector('canvas').getAttribute('aria-label'),'chart alternative');
          ok(d.documentElement.scrollWidth<=w.innerWidth+1,'horizontal page overflow');
          const buttons=[...d.querySelectorAll('button')];
          buttons.find(b=>b.textContent==='次の100行').click();
          ok(d.querySelector('tbody tr td').textContent!=='0','pagination');
          const field=d.querySelector('input');
          ok(field.closest('label'),'input label');
          field.focus();ok(d.activeElement===field,'keyboard focus');
          field.value='2';field.dispatchEvent(new w.Event('input',{bubbles:true}));
          ok(d.querySelector('section').hidden,'stale result hidden');
          d.querySelector('form').requestSubmit();
          ok(d.querySelector('tbody tr td:nth-child(2)').textContent==='2','changed initial condition');
          field.value='0';d.querySelector('form').dispatchEvent(new w.Event('submit',{cancelable:true}));
          ok(d.querySelector('section').hidden,'invalid parameter rejected');
          buttons.find(b=>b.type==='reset').click();
          ok(d.querySelector('tbody tr td:nth-child(2)').textContent==='1','reset default');
          ok(!d.querySelector('section').hidden,'results visible');
        }
        document.body.dataset.test='pass';
      } catch(e){document.body.dataset.test='fail';document.body.append(e.message);}
    });
    </script></body></html>`;
  const allowed=new Set(['example.html','example.mjs','ui.mjs','model.mjs','ode.mjs']);
  const server=createServer(async(req,res)=>{
    if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fixture);}
    const path=req.url.slice(1);
    if(!allowed.has(path)){res.statusCode=404;return res.end();}
    try{
      res.setHeader('Content-Type',path.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8');
      res.end(await readFile(new URL('../../src/labs/engine/'+path,import.meta.url)));
    }catch{res.statusCode=500;res.end();}
  });
  const profile=await mkdtemp(join(tmpdir(),'growth-lab-chrome-'));
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const {stdout}=await promisify(execFile)(chrome,['--headless','--disable-gpu','--no-sandbox','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--user-data-dir='+profile,'--window-size=1280,900','--virtual-time-budget=10000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'],{timeout:45000,maxBuffer:2*1024*1024});
    assert.match(stdout,/data-test="pass"/,stdout);
  }finally{
    server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
    await rm(profile,{recursive:true,force:true});
  }
});

test('explicit horizontal axis IDs for non-time comparisons',()=>{
  const model={...exampleModel,axisLabel:'標本番号',axisId:'sample'};
  const params=Object.fromEntries(model.parameters.map(p=>[p.id,p.default]));
  const csv=toCSV(model,runModel(model,params));assert.match(csv,/sample \(年\)/);assert.doesNotMatch(csv,/"time \(/);
  for(const m of [{...model,axisId:'bad-id'},{...model,axisLabel:''}])assert.throws(()=>validateModel(m));
});
