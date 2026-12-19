import assert from 'node:assert/strict';
import test from 'node:test';

// Independent numerical checks of the synthetic model in REPORT-01.
// No empirical data, forecasts or external dependencies are used.
const near=(actual,expected,tol=1e-10)=>assert.ok(Math.abs(actual-expected)<=tol,`${actual} != ${expected}`);
function solve(q,chi,M,tau){
  const x=q*q/(1+q*q);
  const Z=(0.5+0.5*Math.sqrt(chi*M))**2;
  const Y=Math.sqrt((1-x)*Z),B=Math.sqrt(x*Z);
  const v=0.5/Y,w=v*0.5*Math.sqrt(Z),p=v*0.5*Math.sqrt(Z)*Math.sqrt(chi/M),r=0.5*Y;
  const Pi=q*B-w*x-p*x*M;
  const T=tau*(w+r+p*M+Pi),b=T-q*B;
  const c1=(1-tau)*w/2+b/2;
  const c2=(1-tau)*(w/2+r+p*M+Pi)+b/2;
  near(v,q*0.5/B);
  near(w*(1-x)+p*(1-x)*M+r,Y);
  near(Pi,(1-0.5)*q*B);
  near(w+r+p*M+Pi,Y+q*B);
  near(q*B/Y,x/(1-x));
  near(T,b+q*B);
  near(c1+c2,Y);
  return {x,Y,B,b,c1,c2};
}
test('REPORT-01: six synthetic equilibrium and fiscal scenarios',()=>{
  const base=solve(0.5,1,1,0.3);
  near(base.x,0.2);near(base.Y,Math.sqrt(0.8));near(base.B,Math.sqrt(0.2));
  near(base.b,0.11180339887498949);
  near(2*Math.sqrt(base.c1*base.c2),0.6748842493346545);
  const efficient=solve(0.5,4,1,0.3);
  near(efficient.Y/base.Y,1.5);near(efficient.B/base.B,1.5);
  const capped=solve(0.5,4,0.25,0.3);
  near(capped.Y,base.Y);near(capped.B,base.B);
  const unfunded=solve(1,1,1,0.3);
  assert.ok(unfunded.b<0,'nonnegative UBI is infeasible');
  const funded=solve(1,1,1,0.6);
  assert.ok(funded.b>=0);near(funded.b,0.2*funded.Y);
  assert.ok(funded.B>base.B&&funded.Y<base.Y);
  const lowDemand=solve(0.25,1,1,0.3);
  assert.ok(lowDemand.B<base.B&&lowDemand.Y>base.Y);
});

test('REPORT-01: general equilibrium residual derivative and research-price response',()=>{
  const A=1.2,K=0.8,L=1.5,M=0.7,alpha=0.35,lambda=0.6,phi=0.4,delta=0.8,chi=1.1,omega=0.6,nu=0.4;
  const Z=(omega*L**nu+(1-omega)*(chi*M)**nu)**(1/nu);
  const f=(x,q)=>(1-alpha)*A*K**alpha*((1-x)*Z)**(-alpha)-q*delta*lambda*A**phi*(x*Z)**(lambda-1);
  const df=(x,q)=>alpha*(1-alpha)*A*K**alpha*Z**(-alpha)*(1-x)**(-alpha-1)+q*delta*lambda*(1-lambda)*A**phi*Z**(lambda-1)*x**(lambda-2);
  for(const x of [0.05,0.3,0.7,0.95]){
    const numerical=(f(x+1e-6,0.7)-f(x-1e-6,0.7))/2e-6;
    near(numerical/df(x,0.7),1,1e-8);
    assert.ok(df(x,0.7)>0);
  }
  function root(q){let lo=1e-12,hi=1-1e-12;for(let i=0;i<80;i++){const mid=(lo+hi)/2;if(f(mid,q)>0)hi=mid;else lo=mid;}return (lo+hi)/2;}
  assert.ok(root(0.8)>root(0.6));
  const x=root(0.7);
  const predicted=delta*lambda*A**phi*(x*Z)**(lambda-1)/df(x,0.7);
  near((root(0.700001)-root(0.699999))/2e-6,predicted,1e-8);
});

test('REPORT-01: exogenous research input paths, zero and negative growth, and power-law time',()=>{
  const A0=1,phi=0.5,lambda=0.5,delta=0.02,H0=1;
  for(const n of [-0.1,0,0.1]){
    const A=t=>(A0**(1-phi)+(1-phi)*delta*H0**lambda*(n===0?t:Math.expm1(lambda*n*t)/(lambda*n)))**(1/(1-phi));
    near(A(0),A0);
    const t=5,derivative=(A(t+1e-4)-A(t-1e-4))/2e-4;
    near(derivative,delta*A(t)**phi*(H0*Math.exp(n*t))**lambda,1e-9);
    if(n<0)near(A(1000),(A0**(1-phi)-(1-phi)*delta*H0**lambda/(lambda*n))**(1/(1-phi)));
  }
  const m=phi+lambda*1.5;
  near(m,1.25);near(A0**(1-m)/(delta*(m-1)),200);
});
