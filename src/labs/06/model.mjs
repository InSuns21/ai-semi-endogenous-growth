const parameter=(id,label,unit,min,max,defaultValue,step)=>({id,label,unit,min,max,default:defaultValue,step});
const series=(id,label,unit)=>({id,label,unit});
const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const center=x=>{const m=mean(x);return x.map(v=>v-m);};
const norm=x=>Math.sqrt(dot(x,x));

// Centered, scaled QR via residualization; no inversion of X'X.
export function fit(x,z,y){
  const n=x.length;
  if(n<4||z.length!==n||y.length!==n||![...x,...z,...y].every(Number.isFinite))throw new RangeError('4件以上の有限な同長系列が必要です。');
  const xc=center(x),zc=center(z),yc=center(y),sx=norm(xc),sz=norm(zc);
  if(sx===0||sz===0)return null;
  const q=xc.map(v=>v/sx),zs=zc.map(v=>v/sz),r=dot(q,zs);
  const v=zs.map((a,i)=>a-r*q[i]),s=norm(v);
  if(s<=1e-8)return null; // explicit numerical identification threshold
  const q2=v.map(a=>a/s),d=dot(q2,yc)/s;
  const b2=d/sz,b1=(dot(q,yc)-r*d)/sx,b0=mean(y)-b1*mean(x)-b2*mean(z);
  const rss=yc.reduce((a,w,i)=>a+(w-b1*xc[i]-b2*zc[i])**2,0),sigma2=rss/(n-3);
  const v1=sigma2*(1+r*r/(s*s))/(sx*sx),v2=sigma2/(s*s*sz*sz),c12=-sigma2*r/(s*s*sx*sz);
  return {b0,b1,b2,v1,v2,c12,vif:1/(s*s),rss,
    // Numerically stable equivalent to v1 + 2*psi*c12 + psi^2*v2.
    varianceOfM:psi=>sigma2*(1/(sx*sx)+((psi/sz-r/sx)/s)**2)};
}
export function deltaVariance(phi,lambda,psi,cov){
  const d=[1,psi,lambda];
  const full=d.reduce((s,a,i)=>s+d.reduce((t,b,j)=>t+a*b*cov[i][j],0),0);
  const diagonal=d.reduce((s,a,i)=>s+a*a*cov[i][i],0);
  return {m:phi+lambda*psi,full:Math.max(0,full),diagonal};
}
export function composite(a,b,w){
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<=0||b<=0||!Number.isFinite(w)||w<0||w>1)throw new RangeError('指数の構成系列は正、重みは0〜1です。');
  return Math.exp(w*Math.log(a)+(1-w)*Math.log(b));
}
export function counterfactual(beta,d1,d0){
  if(!Number.isFinite(beta)||d1.length!==d0.length||![...d1,...d0].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw new RangeError('AI強度は0〜1の同長系列です。');
  let level=0,change=0,prev=0;
  return d1.map((a,i)=>{const diff=a-d0[i];const growth=beta*diff;level+=growth;change+=beta*(diff-prev);prev=diff;return {growth,level,change,ratio:Math.expm1(level),changeRatio:Math.expm1(change)};});
}
const sample=(p)=>{
  let seed=p.seed>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  return Array.from({length:p.n},(_,i)=>{
    const x=Math.log(12)*i/(p.n-1),A=Math.exp(x),AI=.4*A**p.psi,H=p.h*(.5+random());
    const z=Math.log(H+AI),y=Math.log(.08)+(p.phi-1)*x+p.lambda*z+p.noise*Math.sqrt(12)*(random()-.5);
    return {A,H,AI,x,z,y};
  });
};
const fixedCov=[[.01,-.002,.001],[-.002,.0225,-.004],[.001,-.004,.04]];
export const regressionModel={
  title:'構造形の推定と共線性',axisLabel:'標本番号',axisId:'sample',timeUnit:'合成標本の番号（時系列ではありません）',
  assumptions:'合成データのみ。知識 A と有効研究投入 H+AI を与え、AI=.4 A^ψ、log g_A=log(.08)+(φ−1)log A+λ log(H+AI)+u を生成します。誤差は独立一様分布を模した疑似乱数（指定した母標準偏差）。ψは既知として最小二乗法の等分散共分散を計算します。標本数4未満または中心化・規格化した説明変数の残差ノルムが10⁻⁸以下なら構造係数は欠測です。合成指数は A^(0.7ψ) と A^(0.3ψ) の重み付き幾何平均であり、AI投入そのものではありません。時系列推定・因果推定・AGI予測ではありません。',
  parameters:[parameter('n','合成標本数（整数）','件',8,120,40,1),parameter('seed','乱数seed（整数）','整数',0,4294967295,2026,1),parameter('phi','知識弾力性 φ','指数',-1,2,.6,.05),parameter('lambda','研究投入弾力性 λ','指数',.1,1,.5,.05),parameter('psi','AI投入弾力性 ψ（既知）','指数',.1,2,1.2,.05),parameter('h','人間投入の尺度 H','共通研究投入単位',0,10,1,.1),parameter('noise','対数成長率の誤差標準偏差','対数単位',0,.5,.05,.01),parameter('weight','能力系列の指数重み','比率',0,1,.5,.05)],
  series:[series('a','知識 A','指数'),series('h','人間投入 H','投入単位'),series('ai','AI投入','投入単位'),series('growth','観測 g_A','1/年'),series('index','幾何合成指数','基準=1'),series('phi','構造推定 φ','指数'),series('lambda','構造推定 λ','指数'),series('m','構造推定 m','指数'),series('m_reduced','単回帰 1+c₁','指数'),series('vif','分散拡大係数 VIF','倍率'),series('cov','係数の共分散','指数²'),series('se_full','mの標準誤差（ψ既知）','指数'),series('se_diagonal','共分散を無視した標準誤差','指数')],
  run(p){
    if(!Number.isInteger(p.n)||!Number.isInteger(p.seed))throw new RangeError('標本数とseedは整数です。');
    const data=sample(p),rows=[];
    for(let i=0;i<data.length;i++){
      const a=data[i],prefix=data.slice(0,i+1),x=prefix.map(v=>v.x),y=prefix.map(v=>v.y),z=prefix.map(v=>v.z);
      const f=i>=3?fit(x,z,y):null,xc=center(x),yc=center(y),sxx=dot(xc,xc);
      const reduced=sxx>0?1+dot(xc,yc)/sxx:null;
      const d=f?deltaVariance(1+f.b1,f.b2,p.psi,[[f.v1,f.c12,0],[f.c12,f.v2,0],[0,0,0]]):null;
      rows.push({t:i+1,y:[a.A,a.H,a.AI,Math.exp(a.y),composite(a.A**(p.psi*.7),a.A**(p.psi*.3),p.weight),f?1+f.b1:null,f?.b2??null,d?.m??null,reduced,f?.vif??null,f?.c12??null,d?Math.sqrt(f.varianceOfM(p.psi)):null,d?Math.sqrt(d.diagonal):null]});
    }
    const last=rows.at(-1).y,example=deltaVariance(.6,.5,1.2,fixedCov);
    return {status:'completed',reason:'真のm='+ (p.phi+p.lambda*p.psi).toFixed(4)+'。'+(last[7]===null?'構造係数は識別できません（数値階数不足）。':'最終標本の推定m='+last[7].toPrecision(6)+'、共分散込み標準誤差='+last[11].toPrecision(6)+'。')+' 第21講の別の3係数共分散例では分散='+example.full.toFixed(4)+'（対角のみ='+example.diagonal.toFixed(4)+'）。合成例であり予測ではありません。',rows};
  }
};
export const tfpModel={
  title:'TFPの累積反実仮想',timeUnit:'年（合成期間）',
  assumptions:'合成シナリオ。初期TFPは両経路とも1。基礎対数成長率は固定、AI強度は初期0から線形に上がり、指定年数で上限に達します。遅行強度の水準を成長率に掛けるモデルと、遅行強度の変化を成長率に掛ける別モデルを比較します。その他の投入・政策・因果係数は固定です。実測値や将来予測ではありません。',
  parameters:[parameter('horizon','比較年数（整数）','年',1,120,20,1),parameter('ramp','導入完了年（整数）','年',1,120,5,1),parameter('max_ai','導入強度の上限','比率',0,1,.8,.05),parameter('base_ai','反実仮想強度の上限','比率',0,1,0,.05),parameter('beta','AI強度の成長係数 β','1/年',-.1,.2,.05,.005),parameter('base','基礎対数成長率','1/年',-.05,.1,.02,.005)],
  series:[series('d1','導入経路の遅行強度','比率'),series('d0','反実仮想の遅行強度','比率'),series('growth_diff','水準モデルの成長率差','1/年'),series('level_log','水準モデルの累積対数差','対数'),series('change_log','変化モデルの累積対数差','対数'),series('level_ratio','水準モデルのTFP増加率','比率'),series('change_ratio','変化モデルのTFP増加率','比率'),series('tfp0','反実仮想のTFP','指数'),series('tfp1','導入経路のTFP（水準モデル）','指数')],
  run(p){
    if(!Number.isInteger(p.horizon)||!Number.isInteger(p.ramp))throw new RangeError('年数は整数です。');
    const path=max=>Array.from({length:p.horizon},(_,i)=>max*Math.min(i/p.ramp,1));
    const d1=path(p.max_ai),d0=path(p.base_ai),cf=counterfactual(p.beta,d1,d0);
    let log0=0;const rows=[{t:0,y:[null,null,null,0,0,0,0,1,1]}];
    for(let i=0;i<cf.length;i++){const c=cf[i];log0+=p.base+p.beta*d0[i];rows.push({t:i+1,y:[d1[i],d0[i],c.growth,c.level,c.change,c.ratio,c.changeRatio,Math.exp(log0),Math.exp(log0+c.level)]});}
    return {status:'completed',reason:'強度の水準と変化を別の説明変数として比較しました。比率は exp(累積対数差)−1 です。初期行の遅行強度・成長差は欠測です。',rows};
  }
};
