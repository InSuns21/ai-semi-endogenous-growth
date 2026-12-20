import {integrate} from '../engine/ode.mjs';
const parameter=(id,label,unit,min,max,defaultValue,step)=>({id,label,unit,min,max,default:defaultValue,step});
const series=(id,label,unit)=>({id,label,unit});
export function matrixCase(a,d,n1,n2){
  const radius=Math.sqrt(a*d),det=1-a*d;
  return {radius,regime:det>0?'subcritical':det===0?'critical':'supercritical',bgp:det>0?[(n1+a*n2)/det,(n2+d*n1)/det]:[null,null]};
}
export function symmetricLogA(c,k,n,t){
  const z=k*Math.expm1(n*t)/n,q=1-c;
  if(q===0)return z;
  const u=q*z;return u<=-1?null:Math.log1p(u)/q;
}
export const networkModel={
  title:'固定波及行列と知識生産',timeUnit:'年（合成期間）',
  assumptions:'第25講の2部門、β=λ=1、初期知識指数1、外生研究投入 Rᵢ=e^(nᵢt)、効率 kᵢ>0。F₁₂ は2→1、F₂₁ は1→2。波及の対数知識上限 L=0 は無制約、L>0 は他部門から利用可能な対数知識の上限です。固定無制約モデルの半径による定理は上限ありには適用しません。RK4、成長率2/年で表示を停止（有限時間発散の観測ではありません）。',
  parameters:[parameter('a','波及 F₁₂（2→1）','弾力性',0,2,.4,.05),parameter('d','波及 F₂₁（1→2）','弾力性',0,2,.6,.05),parameter('n1','研究投入成長率 n₁','1/年',.001,.1,.01,.001),parameter('n2','研究投入成長率 n₂','1/年',.001,.1,.02,.001),parameter('k1','初期成長率 k₁','1/年',.001,.2,.03,.001),parameter('k2','初期成長率 k₂','1/年',.001,.2,.03,.001),parameter('cap','波及対数知識上限（0=なし）','対数指数',0,10,0,.1),parameter('horizon','計算期間','年',1,60,30,1),parameter('dt','積分刻み','年',.005,.05,.025,.005)],
  series:[series('log_a1','部門1の対数知識','対数指数'),series('log_a2','部門2の対数知識','対数指数'),series('g1','部門1の瞬間成長率','1/年'),series('g2','部門2の瞬間成長率','1/年'),series('radius','無制約行列のスペクトル半径','無次元'),series('bgp1','無制約・正のBGP成長率1（適用時のみ）','1/年'),series('bgp2','無制約・正のBGP成長率2（適用時のみ）','1/年')],
  run(p){
    const m=matrixCase(p.a,p.d,p.n1,p.n2),spill=x=>p.cap>0?Math.min(x,p.cap):x;
    const rhs=(t,[x,y])=>[p.k1*Math.exp(p.n1*t-x+p.a*spill(y)),p.k2*Math.exp(p.n2*t-y+p.d*spill(x))];
    const run=integrate({rhs,initial:[0,0],tEnd:p.horizon,dt:p.dt,maxSteps:20000,events:[{id:'growth-limit',value:(t,y)=>Math.max(...rhs(t,y))-2,direction:1}]});
    const regime=p.cap>0?'上限あり：無制約の発散定理は不適用。有限区間で波及が有界なので有限時間発散しません。':m.regime==='subcritical'?'無制約：正の均斉成長率が存在、有限時間発散なし。':m.regime==='critical'?'無制約：正の均斉成長率なし、有限時間発散なし。':'無制約：第25講の仮定下では有限時間発散が理論上生じます。停止時刻は発散時刻ではありません。';
    const reason=run.status==='event'?'表示上限の成長率2/年に到達。':run.status==='completed'?'指定期間まで計算。':'数値計算停止：'+run.reason+'。';
    return {status:run.status,reason:regime+reason+' 合成シナリオです。',rows:run.rows.map(({t,y})=>({t,y:[...y,...rhs(t,y),m.radius,...(p.cap>0?[null,null]:m.bgp)]}))};
  }
};
export function adoption(t,initial,target,tau){return initial+(target-initial)*(-Math.expm1(-t/tau));}
export function ces(a,C,H){const ai=a*a/C,h=(1-a)**2/H;return {X:1/(ai+h),epsilon:ai/(ai+h)};}
export const adoptionModel={
  title:'研究タスクの導入遅延・計算上限',timeUnit:'年（合成期間）',
  assumptions:'第26講の導入補助モデル。技術的可能割合は初期に外生的に上昇、その後一定。実導入 a は時定数 τ で追随。人間投入 H=1、AI計算投入 C=min(C₀e^(ct),Cmax)、CES指数ρ=-1。β=λ=1、知識の増分 dA/dt=0.04X、初期A=1。研究投入の指数は基準化。計算上限と導入上限は外生的で、産出・資本蓄積の一般均衡ではありません。',
  parameters:[parameter('initial','初期の研究導入割合','比率',.01,.95,.5,.01),parameter('target','技術的可能割合（上限）','比率',.01,.99,.9,.01),parameter('tau','導入の時定数','年',.1,10,2,.1),parameter('c0','初期AI計算投入','指数',.1,100,1,.1),parameter('cmax','AI計算投入上限','指数',.1,100,10,.1),parameter('c_growth','無制約の計算投入成長率','1/年',0,1,.3,.05),parameter('horizon','計算期間','年',1,60,20,1)],
  series:[series('target','技術的可能割合','比率'),series('adoption','実際の研究導入割合','比率'),series('compute','実際のAI計算投入','指数'),series('effective','有効研究投入 X','指数'),series('epsilon','AI投入弾力性','無次元'),series('knowledge','知識 A','指数'),series('growth','瞬間知識成長率','1/年')],
  run(p){
    if(p.initial>p.target||p.c0>p.cmax)throw new RangeError('初期値は対応する上限以下にしてください。');
    const at=t=>{const a=adoption(t,p.initial,p.target,p.tau),C=Math.min(p.cmax,p.c0*Math.exp(p.c_growth*t)),{X,epsilon}=ces(a,C,1);return {a,C,X,epsilon};};
    const rhs=t=>[.04*at(t).X];
    const r=integrate({rhs,initial:[1],tEnd:p.horizon,dt:.02,maxSteps:4000});
    return {status:r.status,reason:r.status==='completed'?'指定期間まで計算。導入と計算の上限を保持します。合成シナリオです。':'数値計算停止：'+r.reason,rows:r.rows.map(({t,y:[A]})=>{const {a,C,X,epsilon}=at(t);return {t,y:[p.target,a,C,X,epsilon,A,.04*X/A]};})};
  }
};
// LEC-27 fixed final-goods automation, log utility, baseline synthetic constants.
export function demandEquilibrium(phi,dA=.23){
  const rho=.02,delta=.06,eps=2,etaA=1.2,etaH=1.5,dH=.06,theta=.4,alphaA=.4;
  const at=mu=>{const iA=Math.max(0,mu/(eps*etaA)-rho-dA),iH=Math.max(0,mu/(eps*etaH)-rho-dH),g=theta*(phi/(1-phi)*iA+iH),R=alphaA*etaA*iA+(1-alphaA)*etaH*iH,I=(g+delta)/(rho+g+delta)*phi*(1-mu/eps);return {mu,iA,iH,g,R,I,residual:mu+R+I-1};};
  let lo=0,hi=1;for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(at(mid).residual>0)hi=mid;else lo=mid;}
  return {...at((lo+hi)/2),threshold:eps*etaA*(rho+dA)};
}
export const demandModel={
  title:'消費需要とAI研究参入（固定自動化率の比較）',axisLabel:'財生産の自動化率',axisId:'automation',timeUnit:'財生産の自動化率（時系列ではありません）',
  assumptions:'第27講の合成BGP条件。財生産の自動化率 φ を0.05〜0.95で変え、各点で消費比率 μ を独立に二分法で解きます。対数効用、割引率0.02、減耗率0.06、需要弾力性2、研究費用1.2/1.5、従来研究の陳腐化0.06、革新改善0.4、AI研究収益配分0.4。研究の導入割合とは別物で、移行経路や予測ではありません。',
  parameters:[parameter('start','比較する自動化率の下限','比率',.05,.94,.4,.01),parameter('end','比較する自動化率の上限','比率',.06,.95,.9,.01),parameter('obsolescence','AI研究権利の陳腐化率','1/年',0,.5,.23,.01)],
  series:[series('mu','消費比率 μ','GDP比'),series('threshold','AI研究参入の消費率閾値','GDP比'),series('ia','AI研究の革新到着率','1/年'),series('ih','従来研究の革新到着率','1/年'),series('g','条件付きBGP産出成長率','1/年'),series('research','研究支出','GDP比'),series('investment','投資','GDP比'),series('residual','資源清算残差','GDP比')],
  run(p){
    if(!(p.start<p.end))throw new RangeError('下限は上限より小さくしてください。');
    const rows=Array.from({length:51},(_,i)=>{const t=p.start+(p.end-p.start)*i/50,q=demandEquilibrium(t,p.obsolescence);return {t,y:[q.mu,q.threshold,q.iA,q.iH,q.g,q.R,q.I,q.residual]};});
    return {status:'completed',reason:'固定自動化率ごとの資源清算・参入条件を比較。時系列ではありません。',rows};
  }
};
