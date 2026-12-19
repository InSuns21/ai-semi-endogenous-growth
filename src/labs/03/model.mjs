// Synthetic monthly resource-flow model; not a forecast.
const parameter=(id,label,unit,min,max,defaultValue,step)=>({id,label,unit,min,max,default:defaultValue,step});
const series=(id,label,unit)=>({id,label,unit});
export const capitalModel={
  title:'計算資本・物理制約と研究処理',
  assumptions:'合成シナリオ。1期は30日（720時間）。設備・電力の小さい上限まで計算能力を利用し、候補生成に全量を投入します。設備の発注は毎月一定で、初期時点以前の未納品は0です。実験・データ・検証は同じ月に処理し、未処理候補は翌月に繰り越します。件数は連続量の期待値であり知識指数ではありません。電力・設備・データ等は外生的で、実世界の到来年を予測しません。表の期末行は設備・待ち件数・累計が当該期末、流量は直前の1期分です。初期行の流量は空欄です。',
  timeUnit:'月',
  parameters:[
    parameter('k0','初期設備 K0','基準台',0,10000,2000,100),
    parameter('u','設備利用率 u','比率',0,1,.5,.05),
    parameter('p','施設電力上限 P','MW',0,100,10,1),
    parameter('pue','PUE χ','比率',1,3,1.25,.05),
    parameter('epsilon','電力効率 ε','10¹¹ FLOP/J',.1,10,1,.1),
    parameter('order','毎月発注 J','基準台/月',0,10000,200,10),
    parameter('depreciation','月次減耗 δ','比率',0,1,.05,.01),
    parameter('lag','納入ラグ L（整数）','月',0,24,2,1),
    parameter('q','アルゴリズム効率 q','倍率',.1,100,1,.1),
    parameter('f','候補当たり基準計算量 f','10²⁴ FLOP/件',.01,10,.2,.01),
    parameter('experiment','実験処理能力 E','件/月',0,1000,7,1),
    parameter('data','データ処理能力 D','件/月',0,1000,10,1),
    parameter('verification','検証能力 V','件/月',0,1000,5,1),
    parameter('acceptance','成果採択率 a','比率',0,1,.8,.05),
    parameter('b0','初期待ち候補 B0','件',0,10000,0,1),
    parameter('intensity','電力の排出原単位','tCO₂/MWh',0,2,.4,.05),
    parameter('carbon_price','炭素価格','円/tCO₂',0,100000,10000,1000),
    parameter('horizon','計算期間（整数）','月',0,240,120,1)
  ],
  series:[series('capital','設備ストック（期末）','基準台'),series('equipment','設備による計算上限','10¹⁸ FLOP/s'),series('power','電力による計算上限','10¹⁸ FLOP/s'),series('compute','実効計算能力','10¹⁸ FLOP/s'),series('generated','候補生成','件/月'),series('processed','候補処理','件/月'),series('backlog','未処理候補（期末）','件'),series('accepted','採択成果の累計（期末）','件'),series('energy','施設電力量','MWh/月'),series('carbon_cost','炭素価格による追加費用','万円/月')],
  run:simulateCapital
};
function simulateCapital({k0,u,p,pue,epsilon,order,depreciation,lag,q,f,experiment,data,verification,acceptance,b0,intensity,carbon_price,horizon}){
  if(!Number.isInteger(lag)||!Number.isInteger(horizon))throw new RangeError('納入ラグと計算期間は整数の月数を指定してください。');
  let k=k0,b=b0,accepted=0;
  const rows=[{t:0,y:[k,null,null,null,null,null,b,accepted,null,null]}];
  const power=epsilon*p/(10*pue);
  for(let t=0;t<horizon;t++){
    const equipment=u*k/1000; // baseline device = 10^15 FLOP/s
    const compute=Math.min(equipment,power);
    const h=2.592*compute*q/f; // 30 days × 10^18 FLOP/s / 10^24 FLOP
    const processed=Math.min(b+h,experiment,data,verification);
    const energy=(10*compute*pue/epsilon)*720; // MW × hours
    const cost=energy*intensity*carbon_price/10000;
    k=(1-depreciation)*k+(t>=lag?order:0);
    b=b+h-processed;
    accepted+=acceptance*processed;
    rows.push({t:t+1,y:[k,equipment,power,compute,h,processed,b,accepted,energy,cost]});
  }
  return {status:'completed',reason:'指定期間の月次計算が完了しました。計算上限や処理上限はモデルの制約であり数値停止ではありません。流量は前月分、ストックは期末値です。合成シナリオであり予測ではありません。',rows};
}
