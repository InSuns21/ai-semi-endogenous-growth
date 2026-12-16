// Fixed-step RK4 for finite, deterministic initial-value problems.
// A threshold is an event, not proof of a mathematical singularity.
const finite = (x) => typeof x === 'number' && Number.isFinite(x);
const vector = (x, n) => Array.isArray(x) && x.length === n && x.every(finite);
const require = (ok, message) => { if (!ok) throw new RangeError(message); };
export const ENGINE_VERSION = '1.0.0';
export function seededRandom(seed) {
  require(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'seed must be uint32');
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function integrate({rhs, initial, t0 = 0, tEnd, dt, maxSteps = 10000,
  domain = () => true, events = [], eventTolerance = 1e-8}) {
  require(typeof rhs === 'function' && typeof domain === 'function', 'Invalid model');
  require(Array.isArray(initial) && initial.length > 0 && initial.length <= 64 && vector(initial, initial.length), 'Invalid initial state');
  require([t0,tEnd,dt,eventTolerance].every(finite) && tEnd >= t0 && dt > 0 && eventTolerance > 0, 'Invalid time interval');
  require(Number.isInteger(maxSteps) && maxSteps > 0 && maxSteps <= 100000, 'Invalid maxSteps');
  require(Array.isArray(events) && events.length <= 32 && new Set(events.map(e=>e.id)).size === events.length && events.every(e=>typeof e.id==='string' && e.id.length && typeof e.value==='function' && [-1,0,1].includes(e.direction??0) && ['event','saturation'].includes(e.kind??'event')), 'Invalid event definition');
  const n = initial.length, rows = [], result = (status, reason, event = null) => ({status,reason,event,rows});
  function check(t,y) {
    if (!finite(t) || !vector(y,n)) throw new Error('non-finite state');
    if (!domain(t,[...y])) throw new Error('state outside model domain');
  }
  function derivative(t,y) {
    check(t,y);
    const d = rhs(t,[...y]);
    if (!vector(d,n)) throw new Error('non-finite or malformed derivative');
    return d;
  }
  function step(t,y,h) {
    const add = (k,scale)=>y.map((v,i)=>v+scale*k[i]);
    const a=derivative(t,y), b=derivative(t+h/2,add(a,h/2));
    const c=derivative(t+h/2,add(b,h/2)), d=derivative(t+h,add(c,h));
    const z=y.map((v,i)=>v+h*(a[i]+2*b[i]+2*c[i]+d[i])/6);
    check(t+h,z); return z;
  }
  function value(e,t,y) {
    const v=e.value(t,[...y]);
    if(!finite(v)) throw new Error('non-finite event function: '+e.id);
    return v;
  }
  const crossed = (a,b,d) => (d>=0 && a<0 && b>=0) || (d<=0 && a>0 && b<=0);
  const stop = e => result(e.kind??'event', e.id, {id:e.id, justification:e.justification??null});
  let t=t0, y=[...initial];
  check(t,y); rows.push({t,y:[...y]});
  try {
    let before=events.map(e=>value(e,t,y));
    const atStart=events.find((e,i)=>before[i]===0);
    if(atStart) return stop(atStart);
    for(let i=0;t<tEnd && i<maxSteps;i++) {
      const end=Math.min(t+dt,tEnd), h=end-t;
      if(!(h>0)) return result('numerical-stop','time step does not advance');
      const next=step(t,y,h), after=events.map(e=>value(e,end,next));
      const hits=[];
      for(let j=0;j<events.length;j++) {
        const e=events[j], dir=e.direction??0;
        if(!crossed(before[j],after[j],dir)) continue;
        let lo=0, hi=h, z=next;
        for(let k=0;k<64 && hi-lo>eventTolerance;k++) {
          const mid=(lo+hi)/2;
          if(mid===lo || mid===hi) break;
          const m=step(t,y,mid);
          if(crossed(before[j],value(e,t+mid,m),dir)){hi=mid;z=m;} else lo=mid;
        }
        hits.push({e,t:t+hi,y:z});
      }
      if(hits.length) {
        hits.sort((a,b)=>a.t-b.t);
        const hit=hits[0]; rows.push({t:hit.t,y:[...hit.y]}); return stop(hit.e);
      }
      t=end; y=next; before=after; rows.push({t,y:[...y]});
    }
    return t===tEnd ? result('completed','end of interval') : result('numerical-stop','step budget exhausted');
  } catch(error) {
    return result('numerical-stop',error instanceof Error ? error.message : 'model evaluation failed');
  }
}
// Exact solution for A'=K A^m, A0>0, K>=0, elapsed t>=0.
export function powerLaw({A0,K,m,t}) {
  require([A0,K,m,t].every(finite) && A0>0 && K>=0 && t>=0,'Invalid power-law parameters');
  const q=1-m;
  const logT=m>1 && K>0 ? q*Math.log(A0)-Math.log(m-1)-Math.log(K) : Infinity;
  const singularTime=Math.exp(logT);
  if(t===0 || K===0) return {value:A0,singularTime,status:'finite'};
  if(m>1 && Math.log(t)>=logT) return {value:null,singularTime,status:'divergence'};
  const logA0=Math.log(A0);
  const u=q===0 ? 0 : Math.sign(q)*Math.exp(Math.log(Math.abs(q))+Math.log(K)+Math.log(t)-q*logA0);
  const logA=logA0+(q===0 ? K*t : u===0 ? Math.exp(Math.log(K)+Math.log(t)-q*logA0) : Math.log1p(u)/q);
  const value=Math.exp(logA);
  return {value:finite(value)&&value>0?value:null,singularTime,status:finite(value)&&value>0?'finite':'numerical-stop'};
}
export function logistic({A0,r,capacity,t}) {
  require([A0,r,capacity,t].every(finite) && A0>0 && r>=0 && capacity>0 && t>=0,'Invalid logistic parameters');
  return capacity/(1+(capacity/A0-1)*Math.exp(-r*t));
}
