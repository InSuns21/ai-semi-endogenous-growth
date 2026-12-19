import test from 'node:test';
import assert from 'node:assert/strict';
import {generalModel,equilibrium,allocate} from '../../src/labs/05/model.mjs';
import {runModel,toCSV} from '../../src/labs/engine/model.mjs';
const base={A:1,K:1,L:1,eta:1,alpha:.5,lambda:.5,phi:1,q:1};
const dist={ubi:.2,tax_cap:1,pop_a:.5,labor_a:.8,capital_a:.1,profit_a:.1};
const solve=p=>equilibrium({...base,...p});
const divide=(e,p)=>allocate(e,{...dist,...p});
const defaults=Object.fromEntries(generalModel.parameters.map(p=>[p.id,p.default]));
const run=p=>runModel(generalModel,{...defaults,...p});
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const relative=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol*Math.max(Math.abs(a),Math.abs(b),Number.MIN_VALUE),`${a} != ${b}`);
test('LEC-17 analytic equilibrium including zero research',()=>{
  for(const q of [0,.01,.5,1,2,5]){
    const e=solve({q});close(e.lr,q*q/(1+q*q));close(e.Y,1/Math.sqrt(1+q*q));close(e.B,q/Math.sqrt(1+q*q));close(e.w,Math.sqrt(1+q*q)/2);close(e.r,e.Y/2);close(e.profit,q*e.B/2);
  }
});
test('independent direct bisection for moderate non-symmetric parameters',()=>{
  for(const alpha of [.2,.5,.8])for(const lambda of [.3,.6,.7])for(const q of [.2,1,2]){
    const p={...base,A:1.3,K:1.2,L:2,eta:.8,phi:.3,alpha,lambda,q};let lo=0,hi=p.L;
    for(let i=0;i<80;i++){
      const x=(lo+hi)/2;const f=(1-alpha)*p.A*p.K**alpha*(p.L-x)**(-alpha)-q*p.eta*lambda*p.A**p.phi*x**(lambda-1);
      if(f>0)hi=x;else lo=x;
    }
    const e=equilibrium(p);close(e.lr,(lo+hi)/2);relative(e.w,q*p.eta*lambda*p.A**p.phi*e.lr**(lambda-1));
  }
});
test('research procurement raises research, decreases current consumption',()=>{
  let prev=solve({q:0});for(let i=1;i<=50;i++){const e=solve({q:i/10});assert.ok(e.lr>prev.lr&&e.B>prev.B&&e.Y<prev.Y);prev=e;}
});
test('fiscal cap, balanced transfers, and infeasible rows',()=>{
  const e=solve({q:2});const a=divide(e,{ubi:0,tax_cap:.8});close(a.tau,.8);assert.equal(a.feasible,true);close(a.ca+a.cb,e.Y);
  const b=divide(e,{tax_cap:.8});close(b.tau,.84);assert.equal(b.feasible,false);close(b.gap,.2*e.Y);assert.equal(b.perA,null);assert.equal(b.afterShare,null);
  const c=divide(e,{ubi:1,tax_cap:1,pop_a:.2});assert.equal(c.feasible,true);close(c.perA,e.Y);close(c.perB,e.Y);close(c.afterShare,.2);
  const zero=divide(solve({q:0}),{ubi:0,tax_cap:0});assert.equal(zero.feasible,true);close(zero.tau,0);close(zero.gap,0);
});
test('ownership determines distribution, not conditional output; UBI converges to population share',()=>{
  const e=solve({q:.5});const a=divide(e,{ubi:0}),b=divide(e,{ubi:.5}),c=divide(e,{ubi:0,labor_a:0,capital_a:0,profit_a:0});close(a.afterShare,a.grossShare);close(b.afterShare,.5*a.grossShare+.5*dist.pop_a);close(c.perA,0);close(c.cb,e.Y);
  for(const x of [a,b,c])close(x.ca+x.cb,e.Y);
});
test('input bounds, q path, null CSV and deterministic results',()=>{
  for(const p of [{a:0},{k:0},{l:0},{alpha:1},{lambda:0},{q_start:-.1},{tax_cap:1.1},{pop_a:0},{ubi:NaN},{horizon:.5},{q_start:Number.MIN_VALUE,horizon:0}])assert.throws(()=>run(p));
  const r=run({q_start:2,q_end:0,horizon:2,tax_cap:.8});assert.deepEqual(r.rows.map(x=>x.y[0]),[2,1,0]);assert.equal(r.rows[0].y[14],null);assert.match(r.reason,/1 \/ 3/);assert.equal(run({horizon:0,q_start:1,q_end:2}).rows[0].y[0],1);assert.deepEqual(run({horizon:120}),run({horizon:120}));
  const csv=toCSV(generalModel,r);assert.match(csv,/required_tax/);assert.match(csv,/goods_residual/);assert.match(csv,/合成/);
});
test('seeded parameter paths preserve all market and budget identities',()=>{
  let seed=20261219;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let i=0;i<150;i++){
    const p=Object.fromEntries(generalModel.parameters.map(p=>[p.id,p.min+(p.max-p.min)*random()]));p.horizon=120;if(i%4===0)p.q_start=0;if(i%5===0)p.tax_cap=1;if(i%6===0)p.ubi=1;
    const rows=run(p).rows;
    for(const {y} of rows){
      const q=y[0],e=equilibrium({A:p.a,K:p.k,L:p.l,eta:p.eta,alpha:p.alpha,lambda:p.lambda,phi:p.phi,q}),d=allocate(e,p);
      close(e.lr+e.ly,p.l);relative(e.w*e.ly+e.rent,e.Y);relative(e.wages+e.rent+e.profit,e.gross);relative(e.w*e.lr,p.lambda*e.purchase);
      if(q>0)relative(e.w,q*p.eta*p.lambda*p.a**p.phi*e.lr**(p.lambda-1));
      close(d.tau*e.gross,e.purchase+d.H);assert.ok(d.tau>=0&&d.tau<=1+1e-12);
      if(d.feasible){relative(d.ca+d.cb,e.Y);close(d.gap,0);assert.ok(d.perA>=0&&d.perB>=0);close(d.perA*p.pop_a+d.perB*(1-p.pop_a),e.Y);}
      else{assert.ok(d.gap>0);assert.equal(d.perA,null);assert.equal(d.goodsResidual,null);}
    }
  }
});
test('extreme allowed parameter combinations and near-zero procurement',()=>{
  for(let bits=0;bits<128;bits++)for(const q of [0,1e-12,1e-6,.1,1,5]){
    const a=[.2,5],v=[.15,.85],p={A:a[bits&1],K:a[(bits>>1)&1],L:a[(bits>>2)&1],eta:a[(bits>>3)&1],alpha:v[(bits>>4)&1],lambda:v[(bits>>5)&1],phi:[-1,2][(bits>>6)&1],q};
    const e=equilibrium(p);close(e.lr+e.ly,p.L);if(q>0)relative(e.w,q*p.eta*p.lambda*p.A**p.phi*e.lr**(p.lambda-1));
    for(const ubi of [0,.2,1]){const d=divide(e,{ubi,tax_cap:1,pop_a:.05,labor_a:1,capital_a:0,profit_a:0});assert.equal(d.feasible,true);relative(d.ca+d.cb,e.Y);close(d.goodsResidual,0);}
  }
});
