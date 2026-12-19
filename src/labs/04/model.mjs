// Synthetic task-cost model extending the partial equilibrium of LEC-13.
const parameter=(id,label,unit,min,max,defaultValue,step)=>({id,label,unit,min,max,default:defaultValue,step});
const series=(id,label,unit)=>({id,label,unit});
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));

// Average log cost over [0,I], with a series expansion near I=0.
function averageLogCost(c,k,I){
  const x=k*I/c;
  const h=x<1e-4 ? x*(.5+x*(-1/6+x*(1/12-x/20))) : ((1+x)*Math.log1p(x)-x)/x;
  return Math.log(c)+h;
}

export function equilibrium({c,k,N,E,L,floor,labor_share_a,machine_share_a}){
  const e=E/L;
  const Istar=clamp((e-c)/(k+e/N),0,1);
  // Use the stable closed form in the interior, avoiding cancellation near I=1.
  const clearingWage=e<=c?e:e*(1-1/N)>=c+k?e*(1-1/N):e*((k*N+c)/(k*N+e));
  const binding=floor>clearingWage;
  const w=binding?floor:clearingWage;
  const I=binding?clamp((w-c)/k,0,1):Istar;
  const machineShare=I/N;
  const laborShare=binding?((N-1)+clamp((c+k-w)/k,0,1))/N:w/e;
  // Fixed labor supply and rationing when the wage floor binds.
  const employed=binding?Math.min(L,E*laborShare/w):L;
  const unemployment=1-employed/L;
  const P=Math.exp(machineShare*averageLogCost(c,k,I)+laborShare*Math.log(w));
  const Y=E/P;
  const laborIncome=Y*laborShare;
  const machineIncome=Y*machineShare;
  const groupShare=labor_share_a*laborShare+machine_share_a*machineShare;
  return [c,N,I,machineShare,w,w/P,P,Y,employed,unemployment,laborShare,laborIncome,machineIncome,groupShare];
}

export const laborModel={
  title:'自動化・新規タスクと労働所得',
  assumptions:'合成シナリオ。各年の従来タスクは[0,1]、追加タスクは(1,N]で人間専用です。タスクの幾何平均集計、等しい支出重み、固定労働力人口、労働生産性1、競争的費用価格、所与の名目支出と機械サービス価格を仮定します。賃金下限が清算賃金を上回ると雇用を割り当て、働いていない全員が求職中と仮定します。賃金は提示賃金で、雇用ゼロでも観測平均賃金とは区別します。毎年の部分均衡を独立に解き、探索摩擦・資本蓄積・所得から支出への反応は含めません。第A群への労働・機械サービス所得の帰属率は固定します。実測値や将来の失業率予測ではありません。',
  timeUnit:'年',
  parameters:[
    parameter('c0','初期機械単位費用 c0','通貨/タスク単位',.01,10,.8,.01),
    parameter('k','費用の傾き κ','通貨/タスク単位',.01,10,1.2,.01),
    parameter('decline','機械費用低下係数 d','1/年',0,.5,.1,.01),
    parameter('new_tasks','新規タスク追加率 ν','従来タスク幅/年',0,.5,.02,.01),
    parameter('e0','初期名目支出 E0','通貨/年',.01,100,2,.01),
    parameter('growth','名目支出増加率 g','年率',-.05,.1,0,.01),
    parameter('labor_supply','労働力人口 L','人換算',.01,100,1,.01),
    parameter('floor','名目賃金下限','通貨/人/年',0,10,0,.01),
    parameter('labor_share_a','A群への労働所得帰属率','比率',0,1,.9,.01),
    parameter('machine_share_a','A群への機械サービス所得帰属率','比率',0,1,.1,.01),
    parameter('horizon','計算期間（整数）','年',0,120,40,1)
  ],
  series:[series('cost','機械単位費用の切片','通貨/タスク単位'),series('tasks','タスク集合の幅 N','従来タスク幅'),series('boundary','従来タスク自動化境界 I','比率'),series('automation','全タスクに占める機械担当 I/N','比率'),series('wage','名目提示賃金','通貨/人/年'),series('real_wage','実質提示賃金','最終財/人/年'),series('price','最終財価格指数','通貨/最終財'),series('output','最終財産出','最終財/年'),series('employment','就業者','人換算'),series('unemployment','失業率（全非就業者が求職）','比率'),series('labor_share','労働分配率','比率'),series('labor_income','実質労働所得総額','最終財/年'),series('machine_income','実質機械サービス所得総額','最終財/年'),series('group_a_share','A群の所得シェア','比率')],
  run({c0,k,decline,new_tasks,e0,growth,labor_supply,floor,labor_share_a,machine_share_a,horizon}){
    if(!Number.isInteger(horizon))throw new RangeError('計算期間は整数の年数を指定してください。');
    const rows=[];
    for(let t=0;t<=horizon;t++){
      const c=c0/(1+decline*t),N=1+new_tasks*t,E=e0*(1+growth)**t;
      rows.push({t,y:equilibrium({c,k,N,E,L:labor_supply,floor,labor_share_a,machine_share_a})});
    }
    return {status:'completed',reason:'指定期間の各年の部分均衡計算が完了しました。賃金下限による失業と労働分配率を区別してください。合成シナリオであり予測ではありません。',rows};
  }
};
