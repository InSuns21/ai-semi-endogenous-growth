// Development-only example, not a calibrated model or a forecast.
import {integrate, powerLaw} from './ode.mjs';
import {mountLab} from './ui.mjs';
export const exampleModel={
  title:'知識生産のべき乗モデル（共通基盤の試験例）',
  assumptions:'合成例。知識指数 A は正、研究係数 K は非負で一定。dA/dt = K A^m。時間単位は年。発散は数式上の性質で、AGI到来年ではない。解析上の発散時刻の手前だけを数値積分する。',
  timeUnit:'年',
  parameters:[
    {id:'a0',label:'初期知識指数 A(0)',unit:'指数',min:0.1,max:10,default:1,step:0.1},
    {id:'k',label:'研究係数 K',unit:'指数の(1−m)乗/年',min:0,max:2,default:0.1,step:0.01},
    {id:'m',label:'知識生産の指数 m',unit:'無次元',min:0,max:2,default:1,step:0.1},
    {id:'horizon',label:'計算期間',unit:'年',min:0,max:100,default:20,step:1},
    {id:'dt',label:'時間刻み',unit:'年',min:0.01,max:1,default:0.1,step:0.01}
  ],
  series:[{id:'numeric',label:'数値解 A',unit:'指数'},{id:'exact',label:'解析解 A',unit:'指数'}],
  run({a0,k,m,horizon,dt}){
    const {singularTime:T}=powerLaw({A0:a0,K:k,m,t:0});
    const reaches=Number.isFinite(T)&&horizon>=T;
    const end=reaches?Math.max(0,T-Math.max(dt,T*0.01)):horizon;
    const out=integrate({initial:[a0],tEnd:end,dt,rhs:(_t,[a])=>[k*a**m],domain:(_t,[a])=>a>0});
    const rows=out.rows.map(({t,y})=>({t,y:[y[0],powerLaw({A0:a0,K:k,m,t}).value]}));
    if(reaches&&out.status==='completed')return {...out,rows,status:'divergence',
      reason:'解析上の発散時刻 T='+T+' 年。表は T の手前まで。',
      event:{id:'analytic-singularity',justification:'m>1、K>0、A(0)>0 のとき T=A(0)^(1−m)/((m−1)K)。T は現実の予測ではない。'}};
    return {...out,rows};
  }
};
if(typeof document!=='undefined')mountLab(document.getElementById('lab'),exampleModel);
