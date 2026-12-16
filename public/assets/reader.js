(() => {
  'use strict';
  const prefix='semi-endogenous-growth:progress:v1:';
  const get=id=>{try{return localStorage.getItem(prefix+id)==='1';}catch{return false;}};
  const set=(id,value)=>{try{if(value)localStorage.setItem(prefix+id,'1');else localStorage.removeItem(prefix+id);}catch{return false;}return true;};
  document.querySelectorAll('[data-progress]').forEach(input=>{
    input.checked=get(input.dataset.progress);
    input.closest('.progress-control').hidden=false;
    input.addEventListener('change',()=>{
      if(!set(input.dataset.progress,input.checked)){
        input.checked=false;
        const p=input.closest('.progress-control');
        if(!p.querySelector('[role=status]')){
          const status=document.createElement('span');status.setAttribute('role','status');status.textContent=' この端末に保存できません。';p.append(status);
        }
      }
    });
  });
  document.querySelectorAll('[data-progress-label]').forEach(el=>{el.hidden=!get(el.dataset.progressLabel);});
  const search=document.querySelector('#course-search');
  if(search){
    search.closest('[data-search-controls]').hidden=false;
    const normalize=s=>s.normalize('NFKC').toLocaleLowerCase('ja');
    const rows=[...document.querySelectorAll('[data-search]')],terms=[...document.querySelectorAll('[data-term]')];
    function filter(){
      const words=normalize(search.value).trim().split(/\s+/).filter(Boolean);
      let count=0,termCount=0;
      for(const row of rows){row.hidden=!words.every(w=>normalize(row.dataset.search).includes(w));if(!row.hidden)count++;}
      for(const term of terms){term.hidden=!words.every(w=>normalize(term.dataset.term).includes(w));if(!term.hidden)termCount++;}
      document.querySelector('#search-result').textContent='講義 '+count+' 件・用語 '+termCount+' 件';
    }
    search.addEventListener('input',filter);filter();
  }
  const controls=document.querySelector('[data-card-controls]');
  if(controls){
    const cards=[...document.querySelectorAll('[data-card]')];
    const select=controls.querySelector('select'),prev=controls.querySelector('[data-card-prev]'),next=controls.querySelector('[data-card-next]');
    let current=0;
    const show=(index,updateHash=false)=>{
      current=Math.max(0,Math.min(index,cards.length-1));
      cards.forEach((c,i)=>{c.hidden=i!==current;if(c.hidden)c.querySelector('details').open=false;});
      select.value=String(current);prev.disabled=current===0;next.disabled=current===cards.length-1;
      controls.querySelector('[data-card-status]').textContent=(current+1)+' / '+cards.length+' 枚：'+cards[current].id;
      if(updateHash)history.replaceState(null,'','#'+cards[current].id);
      if(document.activeElement===prev&&prev.disabled)next.disabled?select.focus():next.focus();
      if(document.activeElement===next&&next.disabled)prev.disabled?select.focus():prev.focus();
    };
    const fromHash=()=>{const i=cards.findIndex(c=>'#'+c.id===location.hash);show(i<0?0:i);};
    prev.addEventListener('click',()=>show(current-1,true));next.addEventListener('click',()=>show(current+1,true));
    select.addEventListener('change',()=>show(Number(select.value),true));
    window.addEventListener('hashchange',fromHash);controls.hidden=false;fromHash();
  }
  // A direct link to an answer must be reachable even though answers start closed.
  function revealTarget(){const target=document.getElementById(location.hash.slice(1));if(!target)return;const details=target.closest('details');if(details){details.open=true;target.scrollIntoView({block:'start'});}}
  window.addEventListener('hashchange',revealTarget);revealTarget();
})();
