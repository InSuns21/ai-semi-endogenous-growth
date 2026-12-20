// LEC-17 static two-sector equilibrium, extended with a balanced UBI budget.
const parameter=(id,label,unit,min,max,defaultValue,step)=>({id,label,unit,min,max,default:defaultValue,step});
const series=(id,label,unit)=>({id,label,unit});
const logistic=z=>1/(1+Math.exp(-z));
export function equilibrium({A,K,L,eta,alpha,lambda,phi,q}){
  const a=(1-alpha)*A*K**alpha;
  let lr=0,ly=L;
  if(q>0){
    const logA=Math.log(a),logB=Math.log(q)+Math.log(eta)+Math.log(lambda)+phi*Math.log(A);
    const f=z=>logA-alpha*Math.log(L*logistic(-z))-logB+(1-lambda)*Math.log(L*logistic(z));
    let lo=-700,hi=700;
    if(!(f(lo)<0&&f(hi)>0))throw new RangeError('労働配分の数値解を挟めません。');
    for(let i=0;i<110;i++){const mid=(lo+hi)/2;if(f(mid)>0)hi=mid;else lo=mid;}
    const z=(lo+hi)/2;lr=L*logistic(z);ly=L*logistic(-z);
  }
  const Y=A*K**alpha*ly**(1-alpha),B=eta*A**phi*lr**lambda;
  const w=(1-alpha)*Y/ly,r=alpha*Y/K,purchase=q*B,profit=(1-lambda)*purchase;
  return {lr,ly,Y,B,w,r,purchase,profit,wages:w*L,rent:r*K,gross:Y+purchase};
}
export function allocate(e,{ubi,tax_cap,pop_a,labor_a,capital_a,profit_a}){
  const H=ubi*e.Y,need=e.purchase+H,tau=need/e.gross;
  const feasible=tau<=tax_cap+8*Number.EPSILON;
  const grossA=labor_a*e.wages+capital_a*e.rent+profit_a*e.profit;
  const grossB=(1-labor_a)*e.wages+(1-capital_a)*e.rent+(1-profit_a)*e.profit;
  const netFraction=(1-ubi)*e.Y/e.gross;
  const ca=netFraction*grossA+pop_a*H,cb=netFraction*grossB+(1-pop_a)*H;
  return {H,need,tau,feasible,gap:Math.max(0,need-tax_cap*e.gross),grossShare:grossA/e.gross,
    ca:feasible?ca:null,cb:feasible?cb:null,perA:feasible?ca/pop_a:null,perB:feasible?cb/(1-pop_a):null,
    afterShare:feasible?ca/e.Y:null,goodsResidual:feasible?(ca+cb-e.Y)/e.Y:null};
}
export const generalModel={
  title:'二部門一般均衡と所得再分配',
  assumptions:'合成シナリオ。第17講の閉鎖経済・一期間モデルを各年で独立に解きます。最終財を価値尺度とし、固定資本・労働・技術、競争企業、政府による研究成果の全量買取を仮定します。労働供給・資本供給・所有権は税率に反応しません。研究成果は消費財ではありません。研究買取と人口比例の現金給付を全要素所得・研究利潤への同率税で賄います。税率上限を超える行では政策は実行不能で、消費・税後分配を欠測とします。買取価格の経路は外生であり、知識や資本の蓄積・将来予測ではありません。',
  axisLabel:'比較年',timeUnit:'年（各年独立の合成比較）',
  parameters:[
    parameter('a','技術指数 A','指数',.2,5,1,.1),parameter('k','資本サービス K','単位/年',.2,5,1,.1),parameter('l','労働供給 L','時間/年',.2,5,1,.1),
    parameter('eta','研究生産性 η','尺度係数',.2,5,1,.1),parameter('alpha','資本弾力性 α','比率',.15,.85,.5,.05),parameter('lambda','研究労働弾力性 λ','比率',.15,.85,.5,.05),parameter('phi','研究の知識弾力性 φ','指数',-1,2,1,.1),
    parameter('q_start','初年の研究買取価格 q','最終財/成果',0,5,0,.1),parameter('q_end','最終年の研究買取価格 q','最終財/成果',0,5,2,.1),
    parameter('ubi','給付総額 H/Y','比率',0,1,.2,.05),parameter('tax_cap','税率の上限','比率',0,1,.8,.05),parameter('pop_a','A群の人口比','比率',.05,.95,.5,.05),
    parameter('labor_a','A群の労働所得所有比','比率',0,1,.8,.05),parameter('capital_a','A群の資本所得所有比','比率',0,1,.1,.05),parameter('profit_a','A群の研究利潤所有比','比率',0,1,.1,.05),parameter('horizon','比較期間（整数）','年',0,120,40,1)],
  series:[series('q','研究買取価格 q','最終財/成果'),series('research_labor','研究労働 L_R','時間/年'),series('goods_labor','最終財労働 L_Y','時間/年'),series('output','最終財産出 Y','最終財/年'),series('research','研究成果 B','成果/年'),series('wage','賃金 w','最終財/時間'),series('rent','資本利用料 r_K','最終財/資本サービス'),series('profit','研究利潤','最終財/年'),series('purchase','政府研究買取 qB','最終財/年'),series('transfer','給付目標 H','最終財/年'),series('required_tax','必要税率','比率'),series('budget_gap','税率上限での財源不足','最終財/年'),series('feasible','財政実行可能（1=可、0=不可）','指標'),series('gross_a','A群の税前所得シェア','比率'),series('consumption_a','A群の一人当たり消費','最終財/年/人'),series('consumption_b','B群の一人当たり消費','最終財/年/人'),series('after_a','A群の税後消費シェア','比率'),series('goods_residual','最終財市場の相対残差','比率')],
  run(p){
    if(!Number.isInteger(p.horizon))throw new RangeError('比較期間は整数の年数を指定してください。');
    let infeasible=0;const rows=[];
    for(let t=0;t<=p.horizon;t++){
      const q=p.horizon===0?p.q_start:p.q_start*(1-t/p.horizon)+p.q_end*(t/p.horizon);
      const e=equilibrium({A:p.a,K:p.k,L:p.l,eta:p.eta,alpha:p.alpha,lambda:p.lambda,phi:p.phi,q});
      const d=allocate(e,p);if(!d.feasible)infeasible++;
      rows.push({t,y:[q,e.lr,e.ly,e.Y,e.B,e.w,e.r,e.profit,e.purchase,d.H,d.tau,d.gap,Number(d.feasible),d.grossShare,d.perA,d.perB,d.afterShare,d.goodsResidual]});
    }
    return {status:'completed',reason:'各年の条件付き労働配分を計算しました。税率上限で実行不能な年：'+infeasible+' / '+rows.length+'。実行不能な行の消費・税後分配は欠測です。合成比較であり予測ではありません。',rows};
  }
};
