import test from 'node:test';
import assert from 'node:assert/strict';
import {laborModel,equilibrium} from '../../src/labs/04/model.mjs';
import {runModel,toCSV} from '../../src/labs/engine/model.mjs';
const defaults=Object.fromEntries(laborModel.parameters.map(p=>[p.id,p.default]));
const run=p=>runModel(laborModel,{...defaults,...p});
const y=(r,t=0)=>r.rows[t].y;
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const snapshot=p=>equilibrium({c:.8,k:1.2,N:1,E:2,L:1,floor:0,labor_share_a:.9,machine_share_a:.1,...p});

test('LEC-13 three reference rows, nominal versus real wages',()=>{
  for(const [c,I,w,P,Y,real] of [[1.5,.15625,1.6875,1.67235,1.19593,1.00906],[.8,.375,1.25,1.15681,1.72889,1.08056],[.4,.5,1,.82319,2.42958,1.21479]]){
    const a=y(run({c0:c,horizon:0}));close(a[2],I);close(a[4],w);close(a[6],P,1e-5);close(a[7],Y,1e-5);close(a[5],real,1e-5);close(a[8],1);close(a[9],0);close(a[10],1-I);
  }
});
test('corner and interior equilibria and wage floor rationing',()=>{
  const no=snapshot({c:3});close(no[2],0);close(no[4],2);close(no[10],1);
  const low=snapshot({floor:1.2});close(low[4],1.25);close(low[9],0);
  const mid=snapshot({floor:1.4});close(mid[2],.5);close(mid[8],1/1.4);close(mid[9],2/7);
  const all=snapshot({floor:2});close(all[2],1);close(all[8],0);close(all[9],1);close(all[11],0);
  const newTasks=snapshot({floor:2,N:2});close(newTasks[2],1);close(newTasks[3],.5);close(newTasks[8],.5);close(newTasks[10],.5);
  const competitive=snapshot({N:2,E:5});close(competitive[2],1);close(competitive[4],2.5);close(competitive[8],1);
});
test('independent bisection of clearing wage and midpoint integration of price index',()=>{
  for(const N of [1,1.001,2,10])for(const c of [.01,.8,3])for(const E of [.01,2,100]){
    const k=1.2,L=1;let lo=0,hi=E/L;
    const I=w=>Math.min(1,Math.max(0,(w-c)/k));
    for(let i=0;i<100;i++){const w=(lo+hi)/2;if(w>E/L*(1-I(w)/N))hi=w;else lo=w;}
    const w=(lo+hi)/2;const a=snapshot({N,c,E,k,L});close(a[4],w);close(a[2],I(w));
    const n=20000;let sum=0;for(let j=0;j<n;j++)sum+=Math.log(c+k*I(w)*(j+.5)/n);
    const independent=Math.exp(I(w)/N*(sum/n)+(1-I(w)/N)*Math.log(w));close(a[6],independent,1e-7);
  }
});
test('new tasks and ownership change the interpretation of income shares',()=>{
  const a=snapshot({floor:2,N:1}),b=snapshot({floor:2,N:2});close(a[13],.1);close(b[13],.5);
  const changed=snapshot({floor:2,N:2,labor_share_a:.8,machine_share_a:.8});close(changed[13],.8);assert.deepEqual(changed.slice(0,13),b.slice(0,13));
  const path=run({decline:.1,new_tasks:.1,growth:.02,horizon:10});close(y(path,10)[0],.4);close(y(path,10)[1],2);close(y(path,10)[7]*y(path,10)[6],2*1.02**10);
});
test('extreme demand with N=1 retains a positive labor share in competitive equilibrium',()=>{
  const p={c0:.01,k:.01,labor_supply:.01,e0:100,growth:.1,decline:.5,new_tasks:0,horizon:120};const a=y(run(p),120);
  assert.ok(a[10]>0);close(a[4],(a[0]+p.k)/(1+p.k*p.labor_supply/(p.e0*1.1**120)));close(a[8],p.labor_supply);close(a[9],0);
  close(a[4]*a[8],a[11]*a[6]);
});
test('input bounds, integer periods, CSV and deterministic results',()=>{
  for(const p of [{horizon:.5},{horizon:-1},{c0:0},{k:0},{labor_supply:0},{e0:0},{growth:NaN},{floor:-1},{new_tasks:-.1},{labor_share_a:1.1}])assert.throws(()=>run(p));
  assert.equal(run({horizon:0}).rows.length,1);assert.deepEqual(run({horizon:120}),run({horizon:120}));
  const csv=toCSV(laborModel,run({horizon:2}));assert.match(csv,/unemployment/);assert.match(csv,/group_a_share/);assert.match(csv,/合成シナリオ/);
});
test('seeded paths preserve income, expenditure and employment identities',()=>{
  let seed=20261219;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let j=0;j<200;j++){
    const p=Object.fromEntries(laborModel.parameters.map(p=>[p.id,p.min+(p.max-p.min)*random()]));p.horizon=120;if(j%4===0)p.floor=0;if(j%5===0)p.new_tasks=0;
    for(const {t,y:a} of run(p).rows){
      const E=p.e0*(1+p.growth)**t;assert.ok(a.every(v=>Number.isFinite(v)&&v>=0));
      for(const i of [2,3,9,10,13])assert.ok(a[i]<=1+1e-12);assert.ok(a[8]<=p.labor_supply);assert.ok(a[4]>=p.floor);
      close(a[2],Math.min(1,Math.max(0,(a[4]-a[0])/p.k)));close(a[3]+a[10],1);close(a[6]*a[7],E);close(a[4]*a[8],E*a[10]);close(a[11]+a[12],a[7]);close(a[8]/p.labor_supply+a[9],1);close(a[13],p.labor_share_a*a[10]+p.machine_share_a*a[3]);
    }
  }
});
