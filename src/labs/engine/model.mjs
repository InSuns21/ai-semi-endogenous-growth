import {ENGINE_VERSION} from './ode.mjs';
const finite = Number.isFinite;
const id = /^[a-z][a-z0-9_]*$/;
export function validateModel(model) {
  if (!model || typeof model.title !== 'string' || !model.title.trim() ||
      typeof model.assumptions !== 'string' || !model.assumptions.trim() ||
      typeof model.timeUnit !== 'string' || !model.timeUnit.trim() ||
      (model.axisLabel!==undefined&&(typeof model.axisLabel!=='string'||!model.axisLabel.trim())) ||
      (model.axisId!==undefined&&(typeof model.axisId!=='string'||!id.test(model.axisId))) ||
      typeof model.run !== 'function' || !Array.isArray(model.parameters) ||
      !Array.isArray(model.series) || !model.series.length) throw new TypeError('Incomplete lab model');
  for (const group of [model.parameters,model.series]) {
    if (new Set(group.map(p=>p.id)).size!==group.length ||
        group.some(p=>!id.test(p.id) || typeof p.label!=='string' || !p.label.trim() ||
          typeof p.unit!=='string' || !p.unit.trim())) throw new TypeError('Invalid parameter or series');
  }
  for(const p of model.parameters) {
    if (![p.min,p.max,p.default,p.step].every(finite) || p.min>p.default ||
      p.default>p.max || p.step<=0) throw new RangeError('Invalid parameter bounds');
  }
  return model;
}
export function runModel(model, values) {
  validateModel(model);
  const params = {};
  for (const p of model.parameters) {
    const v=values[p.id];
    if (!finite(v) || v<p.min || v>p.max) throw new RangeError(p.label+'：範囲外または未入力');
    params[p.id]=v;
  }
  const run=model.run(Object.freeze(params));
  if (!run || !['completed','event','saturation','divergence','numerical-stop'].includes(run.status) ||
      typeof run.reason!=='string' || !Array.isArray(run.rows) || !run.rows.length ||
      run.rows.length>100001 || run.rows.some((row,i)=>!finite(row.t) ||
      (i>0 && row.t<=run.rows[i-1].t) || !Array.isArray(row.y) ||
      row.y.length!==model.series.length || row.y.some(v=>v!==null && !finite(v)))) throw new TypeError('Invalid simulation result');
  if (run.status==='divergence' && !(typeof run.event?.justification==='string' && run.event.justification.trim())) throw new TypeError('Divergence requires theoretical justification');
  return {...run,parameters:params,engineVersion:ENGINE_VERSION};
}
const csvCell = x => {
  if (x===null || x===undefined) return '';
  if (typeof x==='number') {
    if (!finite(x)) throw new RangeError('Nonfinite CSV number');
    return String(x);
  }
  let s=String(x);
  if (/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(s)) s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
};
export function toCSV(model, run) {
  // Metadata is separate from the rectangular data table, with the same number of cells.
  const width=1+model.series.length;
  const metadata=[['engine',run.engineVersion],['model',model.title],['assumptions',model.assumptions],
    ['status',run.status],['reason',run.reason],['justification',run.event?.justification??''],
    ...model.parameters.map(p=>[p.id+' ('+p.unit+')',run.parameters[p.id]])];
  const pad = r=>[...r,...Array(Math.max(0,width-r.length)).fill('')];
  return [...metadata.map(pad),pad([]),[(model.axisId??'time')+' ('+model.timeUnit+')',...model.series.map(s=>s.id+' ('+s.unit+')')],
    ...run.rows.map(r=>[r.t,...r.y])].map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
