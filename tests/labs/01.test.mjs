import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {growthModel,exactState,expIntegral,netRate} from '../../src/labs/01/model.mjs';
import {runModel,toCSV} from '../../src/labs/engine/model.mjs';
const defaults=Object.fromEntries(growthModel.parameters.map(p=>[p.id,p.default]));
const run=p=>runModel(growthModel,{...defaults,...p});
const close=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<=tol*Math.max(1,Math.abs(y)),String(x)+' != '+String(y));
const end=r=>r.rows.at(-1).y;

test('Solow independent analytical solution for positive, zero and negative rho',()=>{
  for(const [n,g,depreciation] of [[.02,.02,.05],[-.02,0,.02],[-.05,0,0]]){
    const p={...defaults,n,g,depreciation,horizon:20,dt:.1},a=1-p.alpha,rho=n+g+depreciation;
    const u=rho===0?p.k0**a+a*p.s*20:p.s/rho+(p.k0**a-p.s/rho)*Math.exp(-a*rho*20);
    const y=end(run(p));
    close(y[0],u**(1/a));
    close(y[1],Math.exp(20*g)*y[0]**p.alpha);
    close(y[2],(1-p.s)*y[0]**p.alpha);
    close(y[3],Math.exp(n*20));
  }
});

test('Jones lecture 05 table rounding and independent exact regression',()=>{
  const times=[0,20,50,100], growthRates=[.02,0,-.02];
  const levels=[],rates=[];
  for(const t of times){
    const level=[String(t)],rate=[String(t)];
    for(const nr of growthRates){
      // Independently integrate the transformed equation B'=0.01 exp(n_R t).
      // Explicit lecture parameters, rather than depending on model defaults.
      const integral=nr===0?t:Math.expm1(nr*t)/nr;
      const B=1+.01*integral,A=B**2,g=.02*Math.exp(nr*t)/B;
      const y=end(run({nr,horizon:t,a0:1,r0:1,eta:.02,lambda:1,phi:.5}));
      // Compare the numerical result against the unrounded exact value.
      close(y[5],A);close(y[6],g);
      // Compare the lecture's decimal strings separately, including trailing zeros.
      level.push(A.toFixed(4));rate.push((100*g).toFixed(3)+'%');
    }
    levels.push(level);rates.push(rate);
  }
  assert.equal(levels[1][3],'1.3569');
  const source=readFileSync(new URL('../../content/lessons/05/index.md',import.meta.url),'utf8');
  const example=source.split(' {#numerical-example}\n')[1]?.split('\n## ')[0];
  assert.ok(example,'Numerical example section missing');
  const rows=example.split('\n').filter(line=>/^\| (0|20|50|100) \|/.test(line))
    .map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));
  assert.deepEqual(rows,[...levels,...rates]);
  assert.ok(example.includes('| 極限 | 4% | 0% | 0% |'));
});

test('positive research growth: exact balanced growth and level effect',()=>{
  // B0=D/g*=1 is the exact balanced-growth initial state.
  const p={a0:1,r0:1,nr:.01,eta:.02,phi:.5,lambda:1,horizon:50};
  const r=run(p);
  for(const row of r.rows)close(row.y[6],.02,1e-7);
  close(end(r)[5],Math.exp(1));
  assert.ok(end(run({r0:2,horizon:50}))[5]>end(run({r0:1,horizon:50}))[5]);
});

test('zero savings and zero research, zero horizon and s=1 boundary',()=>{
  const p={s:0,r0:0,horizon:10,n:-.05,g:0,depreciation:0};
  const y=end(run(p));
  close(y[0],Math.exp(.5));close(y[4],0);close(y[5],1);close(y[6],0);
  close(end(run({s:1,horizon:20}))[2],0);
  const zero=run({horizon:0});
  assert.equal(zero.rows.length,1);assert.deepEqual(end(zero),[1,1,.75,1,1,1,.02]);
});

test('negative research growth stays below analytical finite limit; near zero continuity',()=>{
  const r=run({nr:-.02,horizon:100});
  for(let i=1;i<r.rows.length;i++){
    assert.ok(r.rows[i].y[5]>=r.rows[i-1].y[5]);
    assert.ok(r.rows[i].y[5]<2.25);
  }
  close(expIntegral(1e-12,20),20,1e-10);
  close(expIntegral(-1e-12,20),20,1e-10);
  const p={...defaults,nr:-1e-12};
  close(exactState(p,20)[1],1.2,1e-10);
});

test('deterministic stress grid and RK4 agreement, bounds and CSV',()=>{
  for(const n of [-.05,0,.05])for(const nr of [-.05,0,.05])for(const s of [0,.25,1]){
    const p={...defaults,n,nr,s,horizon:100,dt:1,alpha:.7,phi:.8,r0:2,eta:.1,g:.04,depreciation:.12};
    const r=run(p);
    assert.equal(r.status,'completed');
    for(const row of r.rows){
      const [u,B]=exactState(p,row.t);
      close(row.y[0]**(1-p.alpha),u,2e-6);
      close(row.y[5]**(1-p.phi),B,2e-6);
      assert.ok(row.y.every(Number.isFinite));
    }
  }
  const coarse=run({dt:1,horizon:50}),fine=run({dt:.05,horizon:50});
  for(let i=0;i<7;i++)close(end(coarse)[i],end(fine)[i],2e-6);
  assert.deepEqual(run({horizon:3}),run({horizon:3}));
  for(const p of [{s:-1},{phi:1},{dt:0},{nr:NaN},{r0:-1}])assert.throws(()=>run(p));
  const csv=toCSV(growthModel,coarse);
  assert.match(csv,/knowledge_growth/);assert.match(csv,/n_R/);assert.match(csv,/合成シナリオ/);
});

test('decimal cancellation, zero rate and tiny inputs remain numerically stable',()=>{
  assert.equal(netRate(-.03,.01,.02),0);
  assert.equal(netRate(-1e-18,0,0),-1e-18);
  const r=run({n:-.03,g:.01,depreciation:.02,horizon:20});
  assert.match(r.reason,/δ_K=0/);
  close(end(r)[0],(1+.7*.25*20)**(1/.7));
  close(expIntegral(Number.MIN_VALUE,20),20,1e-14);
  const tiny=run({nr:-Number.MIN_VALUE,lambda:.25,horizon:10});
  assert.equal(tiny.status,'completed');
  assert.match(tiny.reason,/数値表示の範囲外/);
  assert.ok(tiny.rows.every(r=>r.y.every(Number.isFinite)));
});
