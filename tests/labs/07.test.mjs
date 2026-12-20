import test from 'node:test';
import assert from 'node:assert/strict';
import {matrixCase,symmetricLogA,adoption,ces,demandEquilibrium,networkModel,adoptionModel,demandModel} from '../../src/labs/07/model.mjs';
import {runModel,toCSV} from '../../src/labs/engine/model.mjs';
const run=(m,over={})=>runModel(m,{...Object.fromEntries(m.parameters.map(p=>[p.id,p.default])),...over});
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
test('matrix radius, orientation, exact BGP, critical, one-way',()=>{
 const q=matrixCase(.4,.6,.01,.02);close(q.radius,Math.sqrt(.24));close(q.bgp[0],9/380);close(q.bgp[1],13/380);
 assert.equal(matrixCase(1,1,.01,.01).regime,'critical');assert.equal(matrixCase(2,2,.01,.01).regime,'supercritical');close(matrixCase(2,0,.01,.02).radius,0);
 const r=run(networkModel,{k1:q.bgp[0],k2:q.bgp[1],horizon:10});const last=r.rows.at(-1);close(last.y[0],10*q.bgp[0]);close(last.y[1],10*q.bgp[1]);
});
test('symmetric closed form across three regimes and step convergence',()=>{
 for(const c of [.4,1,1.5]){const p={a:c,d:c,n1:.03,n2:.03,k1:.1,k2:.1,horizon:3};const a=run(networkModel,{...p,dt:.05}),b=run(networkModel,{...p,dt:.025}),expected=symmetricLogA(c,.1,.03,3);close(a.rows.at(-1).y[0],expected,1e-7);close(b.rows.at(-1).y[0],expected,1e-8);close(b.rows.at(-1).y[1],expected,1e-8);assert.ok(Math.abs(b.rows.at(-1).y[0]-expected)<=Math.abs(a.rows.at(-1).y[0]-expected)+1e-14);}
 const r=run(networkModel,{a:2,d:2,k1:.2,k2:.2,n1:.1,n2:.1,horizon:60});assert.equal(r.status,'event');const T=Math.log1p(.1/.2)/.1;assert.ok(r.rows.at(-1).t<T);close(r.rows.at(-1).y[2],2,1e-6);
 const capped=run(networkModel,{a:2,d:2,k1:.2,k2:.2,n1:.1,n2:.1,cap:.1,horizon:60});assert.equal(capped.status,'completed');assert.equal(capped.rows.at(-1).y[5],null);
});
test('adoption exact, CES lecture example, constant X knowledge solution, bounds',()=>{
 close(adoption(2,.5,.9,2),.9-.4/Math.E);close(adoption(6,.5,.9,2),.9-.4*Math.exp(-3));const q=ces(.5,10,1);close(q.X,40/11);close(q.epsilon,1/11);
 const r=run(adoptionModel,{initial:.5,target:.5,c0:10,cmax:10,c_growth:0,horizon:5});close(r.rows.at(-1).y[5],1+.04*q.X*5);
 const z=run(adoptionModel,{tau:.1,horizon:60,c0:1,cmax:2,c_growth:1});for(const {y} of z.rows){assert.ok(y[1]>=.5&&y[1]<=.9&&y[2]<=2&&y[4]>=0&&y[4]<=1&&y[5]>=1);}
 assert.throws(()=>run(adoptionModel,{initial:.95,target:.5}));assert.throws(()=>run(adoptionModel,{c0:10,cmax:1}));
});
test('demand equilibrium matches lecture, threshold and market clearing',()=>{
 const q=demandEquilibrium(.4);close(q.mu,.63963,5e-6);close(q.g,.05769,5e-6);close(q.threshold,.6);assert.ok(q.iA>0);assert.equal(demandEquilibrium(.5).iA,0);const boundary=demandEquilibrium(.494392);close(boundary.mu,.6,1e-6);
 for(let j=0;j<=10;j++)for(let i=1;i<20;i++){const q=demandEquilibrium(i*.05,j*.05);close(q.mu+q.R+q.I,1,1e-12);assert.ok(q.mu>0&&q.mu<1&&q.iA>=0&&q.iH>=0&&q.g>=0);assert.equal(q.iA>0,q.mu>q.threshold);}
 assert.throws(()=>run(demandModel,{start:.8,end:.7}));
});
test('model contract, CSV, input rejection and extreme finite outputs',()=>{
 for(const m of [networkModel,adoptionModel,demandModel]){const r=run(m);assert.ok(r.rows.length>2);assert.equal(r.status,'completed');const csv=toCSV(m,r);assert.ok(csv.includes((m.axisId??'time')+' ('));assert.ok(csv.includes('合成'));assert.throws(()=>run(m,{[m.parameters[0].id]:NaN}));}
 for(const a of [0,2])for(const d of [0,2])for(const n of [.001,.1])for(const cap of [0,.01,10]){const r=run(networkModel,{a,d,n1:n,n2:n,k1:.2,k2:.2,cap,horizon:60,dt:.05});assert.ok(['completed','event'].includes(r.status),r.reason);assert.ok(r.rows.every(({y})=>y.every(v=>v===null||Number.isFinite(v))));}
});
