import {integrate} from '../engine/ode.mjs';

const parameter=(id,label,unit,min,max,defaultValue,step)=>({id,label,unit,min,max,default:defaultValue,step});
const fmt=x=>Number.isFinite(x)?String(Number(x.toPrecision(7))):'数値表示の範囲外';
// Treat cancellation within one floating-point rounding error as exact zero.
export function netRate(n,g,depreciation){
  const sum=n+g+depreciation;
  const scale=Math.abs(n)+Math.abs(g)+Math.abs(depreciation);
  return Math.abs(sum)<=Number.EPSILON*scale?0:sum;
}
// Integral of exp(q*t) from 0 to t, including the removable singularity.
export const expIntegral=(q,t)=>{
  const x=q*t;
  return Math.abs(x)<1e-8?t*(1+x/2+x*x/6):Math.expm1(x)/q;
};

export const growthModel={
  title:'ソロー・Jones成長シミュレーター',
  assumptions:'合成シナリオです。第2講のソロー経済と第5講の外生研究投入Jonesモデルを独立に計算します。両モデルの技術指数は別物です。人口成長率 n と研究投入成長率 n_R は独立に変更でき、研究配分・生産性が一定なら同じ値を指定します。率は年の逆数（0.02 は年率2%）です。初期人口と労働増大的技術は1に規格化し、Jonesモデルの知識・研究投入も規格化します。現実の成長率やAGI到来年の予測ではありません。',
  timeUnit:'年',
  parameters:[
    parameter('k0','初期有効労働当たり資本 k(0)','規格化資本',.1,10,1,.1),
    parameter('s','貯蓄率 s','比率',0,1,.25,.05),
    parameter('alpha','資本弾力性 α','無次元',.2,.7,.3,.05),
    parameter('n','人口成長率 n','年の逆数',-.05,.05,.02,.005),
    parameter('g','労働増大的技術進歩率 g','年の逆数',0,.04,.02,.005),
    parameter('depreciation','資本減耗率 δ_K','年の逆数',0,.12,.05,.005),
    parameter('a0','初期知識指数 A(0)','指数',.5,2,1,.1),
    parameter('r0','初期有効研究投入 R(0)','規格化投入',0,2,1,.1),
    parameter('nr','研究投入成長率 n_R','年の逆数',-.05,.05,.02,.005),
    parameter('eta','知識生産係数 δ_A','年の逆数',.005,.1,.02,.005),
    parameter('lambda','研究投入弾力性 λ','無次元',.25,1,1,.05),
    parameter('phi','知識弾力性 φ','無次元',-.5,.8,.5,.05),
    parameter('horizon','計算期間','年',0,100,50,1),
    parameter('dt','時間刻み','年',.05,1,.25,.05)
  ],
  series:[
    {id:'k',label:'有効労働当たり資本 k',unit:'規格化資本'},
    {id:'y_worker',label:'労働者当たり産出 Y/L',unit:'規格化産出/年'},
    {id:'c',label:'有効労働当たり消費 c',unit:'規格化産出/年'},
    {id:'population',label:'人口 L',unit:'指数'},
    {id:'research',label:'有効研究投入 R',unit:'規格化投入'},
    {id:'knowledge',label:'知識 A',unit:'指数'},
    {id:'knowledge_growth',label:'瞬間知識成長率 g_A',unit:'年の逆数'}
  ],
  run:simulateGrowth
};

// Independent analytical solutions for transformed variables u=k^(1-alpha), B=A^(1-phi).
export function exactState(p,t){
  const a=1-p.alpha,b=1-p.phi,rho=netRate(p.n,p.g,p.depreciation);
  const q=-a*rho,z=p.lambda*p.nr,D=p.eta*p.r0**p.lambda;
  return [
    p.k0**a*Math.exp(q*t)+a*p.s*expIntegral(q,t),
    p.a0**b+b*D*expIntegral(z,t)
  ];
}

function simulateGrowth(p){
  const {k0,s,alpha,n,g,depreciation,a0,r0,nr,eta,lambda,phi,horizon,dt}=p;
  const a=1-alpha,b=1-phi,rho=netRate(n,g,depreciation),z=lambda*nr,D=eta*r0**lambda;
  const numeric=integrate({
    initial:[k0**a,a0**b],tEnd:horizon,dt,maxSteps:2100,
    rhs:(t,[u])=>[a*(s-rho*u),b*D*Math.exp(z*t)],
    domain:(_t,[u,B])=>u>0&&B>0
  });
  const rows=numeric.rows.map(({t,y:[u,B]})=>{
    const k=u**(1/a),A=B**(1/b);
    return {t,y:[k,Math.exp(g*t)*k**alpha,(1-s)*k**alpha,Math.exp(n*t),
      r0*Math.exp(nr*t),A,D*Math.exp(z*t)/B]};
  });
  const solow=s===0
    ? 's=0では投資がなく、kは'+(rho>0?'0へ近づきます。':rho<0?'指数的に増加します。':'初期値のままです。')+' 正の孤立定常状態の公式は使いません。'
    :rho>0?'ソローの正の定常資本 k*='+fmt((s/rho)**(1/a))+' へ収束します。'
    :rho===0?'n+g+δ_K=0では変換資本 u が時間に比例して増加し、正の有限定常状態はありません。'
    :'n+g+δ_K<0では変換資本 u が増加し、正の有限定常状態はありません。人口減少だけでこの条件を判断できません。';
  const jones=r0===0?'研究投入が常に0なので知識は初期値のままです。'
    :nr>0?'Jonesの長期知識成長率 g_A*='+fmt(z/b)+'（年の逆数）へ収束します。'
    :nr===0?'研究投入一定では知識水準は増加を続け、成長率は0へ近づきます。'
    :'研究投入減少では知識水準は有限上限 A∞='+fmt((a0**b+b*D/(-z))**(1/b))+' に近づき、成長率は0へ近づきます。';
  let error=0;
  for(const {t,y} of numeric.rows){
    const exact=exactState(p,t);
    for(let i=0;i<2;i++)error=Math.max(error,Math.abs(y[i]-exact[i])/exact[i]);
  }
  return {status:numeric.status,reason:solow+' '+jones+' RK4と厳密解の変換変数上の最大相対差：'+fmt(error)+'。'+
    (numeric.status==='completed'?'指定期間まで計算しました。':'数値計算を停止しました：'+numeric.reason)+' 合成シナリオであり実測や到来年の予測ではありません。',rows};
}
