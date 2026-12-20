import {runModel,validateModel,toCSV} from './model.mjs';
const labels={completed:'指定条件の計算完了',event:'指定イベントに到達',saturation:'指定した飽和判定に到達',divergence:'モデル上の有限時間発散', 'numerical-stop':'数値計算停止（発散の証明ではない）'};
const fmt=x=>x===null?'欠測':String(Number(x.toPrecision(8)));
export function mountLab(root, model) {
  validateModel(model);
  const doc=root.ownerDocument;
  const node=(tag,text,parent=root)=>{const e=doc.createElement(tag);if(text!==null)e.textContent=text;parent.append(e);return e;};
  root.replaceChildren();root.classList.add('lab-tool');
  const axis=model.axisLabel??'時間';
  node('h2',model.title);node('p','モデルの仮定：'+model.assumptions);
  const form=node('form',null), fields=node('fieldset',null,form);
  const actions=node('div',null,form);actions.className='lab-actions';
  node('legend','パラメータと初期条件',fields);
  const inputs=new Map();
  for(const p of model.parameters){
    const label=node('label',p.label+'（'+p.unit+'、'+p.min+'〜'+p.max+'） ',node('p',null,fields));
    const i=node('input',null,label);
    i.type='number';i.min=String(p.min);i.max=String(p.max);i.step='any';i.required=true;
    i.value=i.defaultValue=String(p.default);inputs.set(p.id,i);
  }
  const submit=node('button','計算する',actions);submit.type='submit';
  const reset=node('button','初期設定に戻す',actions);reset.type='reset';
  const status=node('p','');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const result=node('section',null);result.hidden=true;
  const heading=node('h3','計算結果',result);
  const graphLabel=node('p','横軸：'+axis+'（'+model.timeUnit+'）。縦軸は系列ごとに独立した線形目盛です。欠測値の間は線を結びません。',result);
  const graphs=node('div',null,result);
  const csv=node('button','CSVを保存',result);csv.type='button';
  const tableWrap=node('div',null,result);tableWrap.style.overflowX='auto';tableWrap.tabIndex=0;
  tableWrap.setAttribute('role','region');tableWrap.setAttribute('aria-label','数値表（横スクロール可能）');
  const table=node('table',null,tableWrap);
  const caption=node('caption','計算結果の数値表（表示は有効数字8桁、CSVは全精度）',table);
  const thead=node('thead',null,table), tr=node('tr',null,thead);
  for(const s of [axis+'（'+model.timeUnit+'）',...model.series.map(s=>s.label+'（'+s.unit+'）')]){
    const th=node('th',s,tr);th.scope='col';
  }
  const body=node('tbody',null,table);
  const page=node('p',null,result), prev=node('button','前の100行',page), next=node('button','次の100行',page);
  prev.type=next.type='button';const pageStatus=node('span','',page);pageStatus.setAttribute('aria-live','polite');
  let run=null, offset=0;
  const renderRows=()=>{
    body.replaceChildren();
    for(const row of run.rows.slice(offset,offset+100)){
      const tr=node('tr',null,body);
      for(const v of [row.t,...row.y])node('td',fmt(v),tr);
    }
    prev.disabled=offset===0;next.disabled=offset+100>=run.rows.length;
    pageStatus.textContent=' '+(offset+1)+'〜'+Math.min(offset+100,run.rows.length)+' / '+run.rows.length+'行';
  };
  prev.addEventListener('click',()=>{offset=Math.max(0,offset-100);renderRows();});
  next.addEventListener('click',()=>{offset+=100;renderRows();});
  function draw(series,index) {
    const figure=node('figure',null,graphs);
    figure.style.margin='1em 0';
    const points=run.rows;
    let min=Infinity,max=-Infinity;
    for(const r of points)if(r.y[index]!==null){min=Math.min(min,r.y[index]);max=Math.max(max,r.y[index]);}
    const first=points[0].t,last=points.at(-1).t;
    const label=series.label+'（'+series.unit+'）';
    node('figcaption',label+'：'+axis+' '+fmt(first)+'〜'+fmt(last)+' '+model.timeUnit+
      (min===Infinity?'、全点欠測':'、計算値の範囲 '+fmt(min)+'〜'+fmt(max))+'。詳細は数値表。',figure);
    if(min===Infinity)return;
    const canvas=node('canvas',null,figure);canvas.width=720;canvas.height=300;
    canvas.style.width='100%';canvas.style.maxWidth='720px';canvas.style.height='auto';
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label+'の計算結果。横軸は'+axis+'。数値表に同じ値を掲載。');
    canvas.textContent=label+'の数値は下の表を参照。';
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const style=doc.defaultView?.getComputedStyle(doc.documentElement);
    const color=(key,fallback)=>style?.getPropertyValue(key).trim()||fallback;
    const surface=color('--surface','#fff'),ink=color('--text','#222'),line=color('--link','#145a90');
    ctx.fillStyle=surface;ctx.fillRect(0,0,720,300);
    const x0=125,x1=690,y0=20,y1=250;
    const sx=t=>first===last?(x0+x1)/2:x0+(x1-x0)*((t/2-first/2)/(last/2-first/2));
    const sy=v=>min===max?(y0+y1)/2:y1-(y1-y0)*((v/2-min/2)/(max/2-min/2));
    ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0,y1);ctx.lineTo(x1,y1);ctx.stroke();
    ctx.fillStyle=ink;ctx.font='14px sans-serif';ctx.textAlign='right';
    ctx.fillText(fmt(max),x0-6,min===max?(y0+y1)/2:y0+12);
    if(min!==max)ctx.fillText(fmt(min),x0-6,y1);
    ctx.textAlign='left';ctx.fillText(fmt(first),x0,y1+22);ctx.textAlign='right';ctx.fillText(fmt(last),x1,y1+22);
    ctx.strokeStyle=line;ctx.lineWidth=2;ctx.beginPath();
    let started=false;for(const p of points){const v=p.y[index];if(v===null){started=false;continue;}
      if(started)ctx.lineTo(sx(p.t),sy(v));else ctx.moveTo(sx(p.t),sy(v));started=true;}
    ctx.stroke();
    ctx.fillStyle=line;
    for(let i=0;i<points.length;i++){const p=points[i];if(p.y[index]!==null && (i===0||points[i-1].y[index]===null)&&(i===points.length-1||points[i+1].y[index]===null)){ctx.beginPath();ctx.arc(sx(p.t),sy(p.y[index]),3,0,2*Math.PI);ctx.fill();}}
  }
  const redraw=()=>{if(run&&!result.hidden){graphs.replaceChildren();model.series.forEach(draw);}};
  for(const query of ['(prefers-color-scheme: dark)','print'])doc.defaultView?.matchMedia(query).addEventListener('change',redraw);
  doc.defaultView?.addEventListener('beforeprint',redraw);
  doc.defaultView?.addEventListener('afterprint',redraw);
  function calculate(){
    result.hidden=true;run=null;
    try{
      run=runModel(model,Object.fromEntries([...inputs].map(([k,i])=>[k,i.valueAsNumber])));
      status.textContent=labels[run.status]+'：'+run.reason+(run.event?.justification?'。根拠：'+run.event.justification:'');
      graphs.replaceChildren();model.series.forEach(draw);offset=0;renderRows();result.hidden=false;
    }catch(e){status.textContent='計算できません：'+(e instanceof Error?e.message:'入力または計算エラー');}
  }
  form.addEventListener('submit',e=>{e.preventDefault();calculate();});
  form.addEventListener('input',()=>{result.hidden=true;run=null;status.textContent='入力を変更しました。再計算してください。';});
  form.addEventListener('reset',e=>{e.preventDefault();for(const i of inputs.values())i.value=i.defaultValue;calculate();});
  csv.addEventListener('click',()=>{
    if(!run)return;
    const url=URL.createObjectURL(new Blob([toCSV(model,run)],{type:'text/csv;charset=utf-8'}));
    const a=doc.createElement('a');a.href=url;a.download='lab-results.csv';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  calculate();
}
