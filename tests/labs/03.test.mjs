import test from 'node:test';
import assert from 'node:assert/strict';
import {capitalModel} from '../../src/labs/03/model.mjs';
import {runModel,toCSV} from '../../src/labs/engine/model.mjs';
const defaults=Object.fromEntries(capitalModel.parameters.map(p=>[p.id,p.default]));
const run=p=>runModel(capitalModel,{...defaults,...p});
const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const y=(r,t)=>r.rows[t].y;
test('reference unit conversions and default first month',()=>{
  const a=y(run({horizon:1}),1);
  [1900,1,.8,.8,10.368,5,5.368,4,7200,2880].forEach((v,i)=>close(a[i],v));
});
test('equipment versus electricity and efficiency bottlenecks',()=>{
  for(const [p,k0,expected] of [[10,2000,.8],[20,2000,1],[10,4000,.8],[20,4000,1.6]])close(y(run({p,k0,horizon:1}),1)[3],expected);
  const a=y(run({q:1,horizon:1}),1),b=y(run({q:2,horizon:1}),1);
  close(b[3],a[3]);close(b[4],2*a[4]);close(b[8],a[8]);close(b[5],a[5]);
});
test('delivery lag and independently summed capital path',()=>{
  const r=run({k0:100,order:40,depreciation:.1,lag:2,horizon:12});
  [90,81,112.9].forEach((v,i)=>close(y(r,i+1)[0],v));
  for(const d of [0,.1,1])for(const lag of [0,2,24]){
    const r=run({k0:100,order:40,depreciation:d,lag,horizon:30});
    for(let t=0;t<=30;t++){
      let s=0;for(let j=0;j<Math.max(0,t-lag);j++)s+=(1-d)**j;
      close(y(r,t)[0],100*(1-d)**t+40*s);
    }
  }
});
test('lesson queue case and conservation',()=>{
  const r=run({horizon:6,f:.1728,experiment:20,data:20,verification:5});
  close(y(r,6)[6],42);close(y(r,6)[7],24);
  for(let t=1;t<=6;t++){
    const a=y(r,t),prev=y(r,t-1);
    close(prev[6]+a[4],a[5]+a[6]);close(a[7]-prev[7],.8*a[5]);
  }
});
test('zero power drains existing backlog; zero processing builds backlog',()=>{
  const r=run({p:0,b0:12,horizon:4});
  [7,2,0,0].forEach((v,i)=>close(y(r,i+1)[6],v));
  close(y(r,4)[7],9.6);close(y(r,1)[8],0);
  const blocked=run({verification:0,horizon:3});
  close(y(blocked,3)[7],0);close(y(blocked,3)[6],3*10.368);
});
test('boundaries, integer requirements, finite results and CSV',()=>{
  const r=run({horizon:0});assert.deepEqual(y(r,0),[2000,null,null,null,null,null,0,0,null,null]);
  for(const p of [{horizon:1.5},{lag:.5},{epsilon:0},{pue:0},{f:0},{acceptance:1.1},{p:NaN}])assert.throws(()=>run(p));
  for(const values of [Object.fromEntries(capitalModel.parameters.map(p=>[p.id,p.min])),Object.fromEntries(capitalModel.parameters.map(p=>[p.id,p.max]))]){
    const r=run(values);assert.equal(r.status,'completed');assert.ok(r.rows.every(row=>row.y.every(v=>v===null||Number.isFinite(v)&&v>=0)));
  }
  const csv=toCSV(capitalModel,run({horizon:2}));assert.match(csv,/carbon_cost/);assert.match(csv,/MWh/);assert.match(csv,/合成シナリオ/);
});
test('seeded scenarios preserve all physical and queue constraints',()=>{
  let seed=20261219;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let j=0;j<100;j++){
    const p=Object.fromEntries(capitalModel.parameters.map(p=>[p.id,p.min+(p.max-p.min)*random()]));
    p.lag=Math.floor(p.lag);p.horizon=240;
    const r=run(p);let generated=0,processed=0;
    for(let t=1;t<r.rows.length;t++){
      const a=y(r,t);generated+=a[4];processed+=a[5];
      assert.ok(a.every(v=>Number.isFinite(v)&&v>=0));
      assert.ok(a[3]<=Math.min(a[1],a[2]));
      assert.ok(a[5]<=Math.min(p.experiment,p.data,p.verification));
      assert.ok(a[8]<=p.p*720+1e-7);
      close(a[6],p.b0+generated-processed);close(a[7],p.acceptance*processed);
    }
  }
});
