import test from 'node:test';
import assert from 'node:assert/strict';
const close=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<=tol,actual+' != '+expected);
const phi=.55,lambda=.6,psi=1.1,theta=.5;
const stock=4;
const share=(a,h)=>theta*a**psi/(h+theta*a**psi);
const local=(a,h)=>phi+lambda*psi*share(a,h);
const logDot=(x,h)=>phi*x+lambda*Math.log(h+theta*Math.exp(psi*x));
const central=(f,x)=>(f(x+1e-5)-f(x-1e-5))/2e-5;
test('EX-21: local exponent and derivative, AI dominance',()=>{
  close(phi+lambda*psi,1.21);
  for(const [h,s,m,dm] of [[0,1,1.21,0],[2,.5346019613807635,.902837294511304,.18063076329900662],[20,.10303430215978254,.6180026394254565,.06709563841995438]]){
    close(share(stock,h),s);close(local(stock,h),m);
    close(central(x=>logDot(x,h),Math.log(stock)),m);
    close(central(x=>local(Math.exp(x),h),Math.log(stock)),dm);
  }
});
test('EX-21: observational equivalence and rank deficiency',()=>{
  const b=[-.8,-.45,.6],d=.3;
  const bp=[b[0]-d*Math.log(theta),b[1]-d*psi,b[2]+d];
  for(const a of [1,2,4,8,16]){
    const x=Math.log(a),z=Math.log(theta)+psi*x;
    const pred=p=>p[0]+p[1]*x+p[2]*z;
    close(pred(b),pred(bp),1e-12);
  }
  close(1+b[1]+b[2]*psi,1+bp[1]+bp[2]*psi);
});
test('EX-21: generated regressor retransformation and index weighting',()=>{
  close(Math.exp(.36/2),1.1972173631218102);
  close(2**.25*4**.75,3.3635856610148585);
  close(.25*2+.75*4,3.5);
  close(.25*.8+.75*.3,.425);
  assert.ok((Math.log(3)+Math.log(6))/2<Math.log(4.5));
});
test('EX-21: delta method, covariance terms, valid covariance',()=>{
  const S=[[.0064,.001,-.0012],[.001,.01,.002],[-.0012,.002,.0225]],d=[1,psi,lambda];
  const variance=d.reduce((s,di,i)=>s+di*S[i].reduce((t,sij,j)=>t+sij*d[j],0),0);
  const diagonal=d.reduce((s,di,i)=>s+di**2*S[i][i],0);
  close(variance,.03);close(diagonal,.0266);
  const det=S[0][0]*(S[1][1]*S[2][2]-S[1][2]**2)-S[0][1]*(S[0][1]*S[2][2]-S[1][2]*S[0][2])+S[0][2]*(S[0][1]*S[1][2]-S[1][1]*S[0][2]);
  assert.ok(S[0][0]>0&&S[0][0]*S[1][1]-S[0][1]**2>0&&det>0);
  const se=Math.sqrt(variance),m=phi+lambda*psi;
  close(m-1.96*se,.8705180417);close(m+1.96*se,1.5494819583);
});
test('EX-21: nonlinear Jacobian and exact integration for constant input',()=>{
  const p=[Math.log(theta),psi,Math.log(.1),phi-1,lambda],x=Math.log(4),h=2;
  const f=p=>p[2]+p[3]*x+p[4]*Math.log(h+Math.exp(p[0]+p[1]*x));
  const s=share(4,h),J=[lambda*s,lambda*s*x,1,x,Math.log(h+theta*4**psi)];
  for(let i=0;i<5;i++)close(central(v=>f(p.map((q,j)=>i===j?v:q)),p[i]),J[i]);
  const a=(2**.4+.4*.1*3**.5*2)**(1/.4);close(a,2.5671273099358967);
  close(Math.log(a/2)/2,.12482015746605679);
});
test('EX-21: IZA DP19110 four-moment calibration and rescaling',()=>{
  const years=[1950,1975,2000,2023],obs=[.28,.45,.63,.75];
  const A=years.map(y=>Math.exp(.015*(y-1950)));
  const loss=(chi,scale=1)=>A.reduce((s,a,i)=>s+(obs[i]-1+.72*Math.exp(-chi*scale*(a-1)))**2,0);
  let lo=0,hi=5;for(let i=0;i<100;i++){
    const l=(2*lo+hi)/3,r=(lo+2*hi)/3;if(loss(l)<loss(r))hi=r;else lo=l;
  }
  const chi=(lo+hi)/2;close(chi,.564685,2e-6);
  close(Math.sqrt(loss(chi)/4),.01086049,1e-8);
  close(loss(chi),loss(chi/3,3),1e-12);
});
