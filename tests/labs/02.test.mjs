import test from 'node:test';
import assert from 'node:assert/strict';
import {researchModel} from '../../src/labs/02/model.mjs';
import {runModel,toCSV} from '../../src/labs/engine/model.mjs';
const defaults=Object.fromEntries(researchModel.parameters.map(p=>[p.id,p.default]));
const run=p=>runModel(researchModel,{...defaults,...p});
const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<=tol,String(a)+' != '+String(b));
const end=r=>r.rows.at(-1).y;
test('AI-only regimes and H=0 equality with numerical full model',()=>{
  for(const [phi,psi] of [[0,.5],[.5,.5],[.5,1]]){
    const r=run({h:0,phi,psi,horizon:2});
    const m=phi+psi,K=.05;
    const expected=m===1?Math.exp(K*2):(1+(1-m)*K*2)**(1/(1-m));
    close(end(r)[1],expected);
    close(end(r)[0],expected,1e-6);
  }
});
test('independent closed form for full model in lesson 08',()=>{
  const r=run({horizon:10});
  const a=2*Math.tan(Math.atan(1/Math.sqrt(2))+10/(20*Math.sqrt(2)))**2;
  close(end(r)[0],a,1e-6);
  const T=20*Math.sqrt(2)*(Math.PI/2-Math.atan(1/Math.sqrt(2)));
  close(T,27.020434353,1e-5);
  assert.ok(20<T&&T<40);
});
test('capacity and adjustment maintain ordering and bounded positive input',()=>{
  const r=run({horizon:20});
  for(const {y:[full,ai,capped,lagged,c]} of r.rows){
    assert.ok(full+1e-8>=ai);
    assert.ok(full+1e-8>=capped);
    assert.ok(capped+1e-8>=lagged);
    assert.ok(c>0&&c<=2+1e-12);
  }
  const faster=run({horizon:10,tau:.25});
  const slower=run({horizon:10,tau:5});
  assert.ok(end(faster)[3]>end(slower)[3]);
});
test('upper display event, theoretical divergence and missing data remain distinct',()=>{
  const r=run({horizon:30});
  assert.equal(r.status,'event');
  assert.match(r.reason,/40 年/);
  assert.match(r.reason,/有限時間発散/);
  assert.equal(end(r)[0],null);
  assert.ok(end(r)[1]>0);
  assert.ok(end(r)[2]>0&&end(r)[3]>0);
  const noBlow=run({phi:.5,psi:.5,horizon:100});
  assert.match(noBlow.reason,/有限時間発散はありません/);
});
test('zero horizon, max input bounds, finite ordered rows and CSV',()=>{
  const r=run({horizon:0});
  assert.equal(r.status,'completed');
  assert.equal(r.rows.length,1);
  for(const x of end(r).slice(0,4))close(x,1);
  close(end(r)[4],.5);
  for(const p of [{dt:0},{tau:0},{phi:1.1},{cap:0},{horizon:NaN}])assert.throws(()=>run(p));
  const extreme=run({a0:2,h:2,delta:.2,theta:1,phi:1,lambda:1,psi:1,cap:5,tau:.25,dt:.05,horizon:100});
  assert.notEqual(extreme.status,'numerical-stop');
  assert.ok(extreme.rows.every((r,i)=>r.y.every(x=>x===null||Number.isFinite(x))&&(!i||r.t>extreme.rows[i-1].t)));
  assert.ok(extreme.rows.every(r=>r.y.slice(0,4).every(x=>x===null||x<=100+1e-8)));
  const csv=toCSV(researchModel,r);
  assert.match(csv,/ai_only/);assert.match(csv,/AGI到来年/);
});
test('step refinement agrees with independent full solution and lagged model',()=>{
  const coarse=run({horizon:12,dt:.05});
  const fine=run({horizon:12,dt:.005});
  close(end(coarse)[0],end(fine)[0],1e-5);
  close(end(coarse)[3],end(fine)[3],1e-5);
});
test('m=1 with positive H is only asymptotically exponential; threshold agrees with analytic integral',()=>{
  const r=run({phi:.5,psi:.5,horizon:2});
  assert.match(r.reason,/人間込みは成長率が K に近づく/);
  assert.ok(end(r)[0]>end(r)[1]);
  const event=run({horizon:30,dt:.005});
  const hit=Number(event.reason.match(/人間＋AI：描画上限に到達 ([\d.]+) 年/)[1]);
  const expected=20*Math.sqrt(2)*(Math.atan(Math.sqrt(50))-Math.atan(1/Math.sqrt(2)));
  close(hit,expected,0.0001);
});
