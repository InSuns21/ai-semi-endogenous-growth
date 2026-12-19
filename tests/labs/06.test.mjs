import test from 'node:test';
import assert from 'node:assert/strict';
import {fit,deltaVariance,composite,counterfactual,regressionModel,tfpModel} from '../../src/labs/06/model.mjs';
const defaults=model=>Object.fromEntries(model.parameters.map(p=>[p.id,p.default]));
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const reg=p=>regressionModel.run({...defaults(regressionModel),...p});
const tfp=p=>tfpModel.run({...defaults(tfpModel),...p});
test('LEC-21 exact synthetic coefficient recovery and rank deficiency',()=>{
  const A=[1,1.5,2,3,4,6,8,12],H=[1,1.2,1.8,1,2.5,1.4,3,2],x=A.map(Math.log),z=A.map((a,i)=>Math.log(H[i]+.4*a**1.2)),y=x.map((v,i)=>Math.log(.08)-.4*v+.5*z[i]);
  const f=fit(x,z,y);close(f.b0,Math.log(.08));close(f.b1,-.4);close(f.b2,.5);assert.equal(fit(x,x.map(v=>Math.log(.4)+1.2*v),y),null);
  const last=reg({noise:0}).rows.at(-1).y;close(last[5],.6);close(last[6],.5);close(last[7],1.2);assert.equal(reg({h:0}).rows.at(-1).y[7],null);close(reg({h:0,noise:0}).rows.at(-1).y[8],1.2);
});
test('independent two-regressor centered normal equations on well-conditioned data',()=>{
  const x=[-2,-1,0,1,2,3],z=[1,0,2,0,1,4],y=[4,2,1,3,5,8],mean=a=>a.reduce((s,v)=>s+v,0)/a.length,center=a=>a.map(v=>v-mean(a)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const a=center(x),b=center(z),c=center(y),xx=dot(a,a),zz=dot(b,b),xz=dot(a,b),xy=dot(a,c),zy=dot(b,c),det=xx*zz-xz*xz;
  const f=fit(x,z,y),b1=(zz*xy-xz*zy)/det,b2=(xx*zy-xz*xy)/det,sigma2=c.reduce((s,v,i)=>s+(v-b1*a[i]-b2*b[i])**2,0)/(x.length-3);
  close(f.b1,b1);close(f.b2,b2);close(f.b0,mean(y)-b1*mean(x)-b2*mean(z));close(f.v1,sigma2*zz/det);close(f.v2,sigma2*xx/det);close(f.c12,-sigma2*xz/det);close(f.vif,xx*zz/det);close(f.varianceOfM(1.2),f.v1+2*1.2*f.c12+1.2**2*f.v2);
});
test('joint covariance delta example and composite index boundaries',()=>{
  const v=deltaVariance(.6,.5,1.2,[[.01,-.002,.001],[-.002,.0225,-.004],[.001,-.004,.04]]);close(v.m,1.2);close(v.full,.0438);close(v.diagonal,.0524);
  close(composite(2,4,.5),Math.sqrt(8));close(composite(2,4,0),4);close(composite(2,4,1),2);close(composite(1,1,.3),1);assert.throws(()=>composite(0,4,.5));assert.throws(()=>composite(2,4,1.1));
});
test('LEC-22 cumulative counterfactual and plateau distinction',()=>{
  const end=counterfactual(.05,[.1,.25,.45],[0,0,0]).at(-1);close(end.level,.04);close(end.change,.0225);close(end.ratio,Math.exp(.04)-1);close(end.changeRatio,Math.exp(.0225)-1);
  const r=counterfactual(.05,[.5,.5,.5],[.1,.1,.1]);close(r.at(-1).level,.06);close(r.at(-1).change,.02);
  close(tfp({horizon:1}).rows.at(-1).y[5],0);const q=tfp({horizon:120,ramp:1,max_ai:1,base_ai:.2,beta:.1});close(q.rows.at(-1).y[3],119*.08);close(q.rows.at(-1).y[4],.08);close(q.rows.at(-1).y[8]/q.rows.at(-1).y[7]-1,q.rows.at(-1).y[5]);
  close(tfp({max_ai:.5,base_ai:.5}).rows.at(-1).y[5],0);assert.ok(tfp({beta:-.1}).rows.at(-1).y[5]<0);
});
test('deterministic samples, exact and near collinearity, finite extremes',()=>{
  assert.deepEqual(reg({}),reg({}));assert.notDeepEqual(reg({seed:1}),reg({seed:2}));assert.throws(()=>reg({n:8.5}));assert.throws(()=>reg({seed:1.5}));assert.throws(()=>tfp({ramp:1.5}));
  for(const h of [0,1e-12,1e-6,.1,10])for(const psi of [.1,1.2,2])for(const noise of [0,.5])for(const n of [8,120]){
    const r=reg({h,psi,noise,n,seed:4294967295});assert.equal(r.rows.length,n);for(const row of r.rows)assert.ok(row.y.every(v=>v===null||Number.isFinite(v)));assert.equal(r.rows[0].y[5],null);if(h===0)assert.equal(r.rows.at(-1).y[7],null);
  }
  for(const max_ai of [0,1])for(const base_ai of [0,1])for(const beta of [-.1,0,.2])for(const base of [-.05,.1]){
    const r=tfp({horizon:120,ramp:1,max_ai,base_ai,beta,base});assert.equal(r.rows.length,121);for(const row of r.rows)assert.ok(row.y.every(v=>v===null||Number.isFinite(v)));const last=r.rows.at(-1).y;close(last[8]/last[7]-1,last[5],1e-9);
  }
});
