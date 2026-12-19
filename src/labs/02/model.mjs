// Synthetic scenarios; no calibration or real-world arrival forecast.
import {integrate,powerLaw} from '../engine/ode.mjs';
const limit=100, logLimit=Math.log(limit);
const parameter=(id,label,unit,min,max,defaultValue,step)=>({id,label,unit,min,max,default:defaultValue,step});
export const researchModel={
  title:'AI研究投入と非線形動学',
  assumptions:'合成シナリオ。A は無次元の知識指数、H と C は基準研究投入率で規格化した人間・AI投入です。時間は年。δ A^φ(H+C)^λ を知識生産とします。AIのみの厳密解、人間を含む加法型、AI投入上限、一次遅れ付き上限を比較します。上限はAI投入に対する制約であり、知識の上限ではありません。A=100で描画を停止します。モデルの有限時間発散はAGI到来年ではありません。',
  timeUnit:'年',
  parameters:[
    parameter('a0','初期知識指数 A(0)','指数',0.1,2,1,0.1),
    parameter('h','人間の有効研究投入 H','規格化投入率',0,2,1,0.1),
    parameter('delta','知識生産係数 δ','年の逆数',0.01,0.2,0.1,0.01),
    parameter('theta','A=1でのAI投入 θ','規格化投入率',0.05,1,0.5,0.05),
    parameter('phi','知識弾力性 φ','無次元',0,1,0.5,0.05),
    parameter('lambda','研究投入弾力性 λ','無次元',0.25,1,1,0.05),
    parameter('psi','AI投入の知識弾力性 ψ','無次元',0.25,1,1,0.05),
    parameter('cap','AI研究投入の上限 Cmax','規格化投入率',0.1,5,2,0.1),
    parameter('tau','AI投入の調整時定数 τ','年',0.25,5,2,0.25),
    parameter('horizon','計算期間','年',0,100,30,1),
    parameter('dt','時間刻み','年',0.005,0.05,0.02,0.005)
  ],
  series:[
    {id:'full',label:'人間＋AI（制約なし）',unit:'知識指数'},
    {id:'ai_only',label:'AIのみ（厳密解）',unit:'知識指数'},
    {id:'capped',label:'AI投入上限あり',unit:'知識指数'},
    {id:'lagged',label:'AI投入上限・一次遅れあり',unit:'知識指数'},
    {id:'lagged_c',label:'一次遅れモデルのAI投入',unit:'規格化投入率'}
  ],
  run:simulateResearch
};
const shown=x=>Number.isFinite(x)?String(Number(x.toPrecision(6))):'無限';
function simulateResearch({a0,h,delta,theta,phi,lambda,psi,cap,tau,horizon,dt}){
  const m=phi+lambda*psi, K=delta*theta**lambda;
  // x=log A makes A positive without numerical clipping inside the domain.
  // A bounded continuation beyond the display threshold is used only for
  // RK stages/event bisection; no trajectory beyond the threshold is used.
  const target=x=>theta*Math.exp(psi*Math.min(x,logLimit));
  const logRate=(x,c)=>delta*Math.exp((phi-1)*Math.min(x,logLimit))*(h+c)**lambda;
  const common={tEnd:horizon,dt,maxSteps:21000,
    events:[{id:'display-limit',value:(_t,[x])=>x-logLimit,direction:1}]};
  const full=integrate({...common,initial:[Math.log(a0)],
    rhs:(_t,[x])=>[logRate(x,target(x))]});
  const capped=integrate({...common,initial:[Math.log(a0)],
    rhs:(_t,[x])=>[logRate(x,Math.min(cap,target(x)))]});
  const lagged=integrate({...common,initial:[Math.log(a0),Math.min(cap,target(Math.log(a0)))],
    rhs:(_t,[x,c])=>[logRate(x,c),(Math.min(cap,target(x))-c)/tau],
    domain:(_t,[,c])=>c>=0&&c<=cap*(1+1e-12)});
  const q=1-m, logRatio=Math.log(limit/a0);
  const threshold=q===0?logRatio/K:Math.exp(q*Math.log(a0))*Math.expm1(q*logRatio)/(q*K);
  const T=powerLaw({A0:a0,K,m,t:0}).singularTime;
  const B=(1+h/(theta*a0**psi))**lambda;
  const maps=[full,capped,lagged].map(out=>new Map(out.rows.map(row=>[row.t,row.y])));
  // Shared grid; numerical event times are reported separately, rather than
  // filling other trajectories by extrapolation or falsely aligning events.
  const rows=[];
  for(let t=0;;t=Math.min(t+dt,horizon)){
    const [f,c,l]=maps.map(map=>map.get(t));
    const a=state=>state?Math.min(limit,Math.exp(state[0])):null;
    const exact=t<=threshold?powerLaw({A0:a0,K,m,t}):null;
    rows.push({t,y:[a(f),exact?.value==null?null:Math.min(limit,exact.value),a(c),a(l),l?.[1]??null]});
    if(t===horizon)break;
  }
  const runs=[full,capped,lagged], names=['人間＋AI','上限あり','上限・遅れあり'];
  const events=runs.map((out,i)=>out.status==='completed'?names[i]+'：計算期間完了':
    names[i]+'：'+(out.status==='event'?'描画上限に到達 '+shown(out.rows.at(-1).t)+' 年':'数値停止 '+out.reason));
  events.splice(1,0,'AIのみ：'+(threshold<=horizon?'描画上限に到達 '+shown(threshold)+' 年':'計算期間完了'));
  const regime=m<1?'多項式オーダーの成長（成長率は低下）':m===1?'AIのみは指数成長、人間込みは成長率が K に近づく':'有限時間発散（制約なし）';
  const theory='m='+String(m)+'：'+regime+'。'+(m>1?
    'AIのみの解析上の発散時刻 '+shown(T)+' 年。人間込みの発散時刻は '+shown(T/B)+'〜'+shown(T)+' 年の範囲です。':
    'AIのみ・人間込みとも有限時間発散はありません。')+
    ' AI投入を制限すると φ≤1 のため有限時間発散しません。欠測は描画上限または数値停止後です。';
  const status=runs.some(out=>out.status==='numerical-stop')?'numerical-stop':
    runs.some(out=>out.status==='event')||threshold<=horizon?'event':'completed';
  return {status,reason:theory+' '+events.join('。')+'。すべて合成シナリオであり現実の到来年ではありません。',rows};
}
