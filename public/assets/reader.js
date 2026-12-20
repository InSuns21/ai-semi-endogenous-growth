(() => {
  'use strict';
  // Open on desktop; a native disclosure keeps the mobile outline compact.
  const toc=document.querySelector('.toc-panel');
  if(toc){
    const desktop=matchMedia('(min-width:900px)');
    const syncToc=()=>{toc.open=desktop.matches;};
    syncToc();desktop.addEventListener('change',syncToc);
    toc.querySelector('nav').addEventListener('click',event=>{
      if(!desktop.matches&&event.target.closest('a'))toc.open=false;
    });
  }
  // Preserve KaTeX's MathML and line-break groups. Only scale an unbreakable
  // group when it cannot fit the actual content column. Never clip the formula.
  const mathMain=document.querySelector('main');
  // CSSOM clientWidth/scrollWidth are integer-rounded; glyph boxes are fractional.
  // A naturally sized inline formula is not an overflow merely because its own
  // box is as wide as its contents. Reserve safety space only after overflow.
  const roundingTolerance=2;
  const safetySpace=capacity=>Math.min(8,capacity*.05);
  const contentWidth=element=>{
    const style=getComputedStyle(element);
    return element.getBoundingClientRect().width
      -parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
      -parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth);
  };
  function fitMath(root=mathMain){
    if(!root)return;
    const items=[];
    for(const formula of root.querySelectorAll('.katex')){
      if(formula.closest('[hidden],details:not([open])')||!formula.getClientRects().length)continue;
      const block=formula.closest('.math-scroll');
      const host=block||formula.closest('p,li,td,th,dd,dt,h1,h2,h3,h4,h5,h6,summary')||formula.parentElement;
      if(!host)continue;
      formula.style.removeProperty('--math-scale');
      formula.classList.add('math-fitted');
      if(block)block.classList.add('math-fitted');
      items.push({formula,block,host});
    }
    const widths=new Map();
    const fits=[];
    for(const {formula,block,host} of items){
      if(!widths.has(host)){
        widths.set(host,contentWidth(host));
      }
      const available=widths.get(host);
      const groups=[...formula.querySelectorAll('.katex-base,.base,.katex-tag,.tag')].filter(g=>!g.parentElement.closest('.katex-base,.base,.katex-tag,.tag'));
      const longest=Math.max(0,...groups.map(g=>Math.max(g.getBoundingClientRect().width,g.scrollWidth)));
      const scale=available>8&&longest>available+roundingTolerance
        ?Math.min(1,(available-safetySpace(available))/longest):1;
      fits.push({formula,block,host,groups,available,scale});
    }
    // Measure all natural widths before writing the scales to avoid reflow per formula.
    for(const {formula,scale} of fits){
      if(scale<1)formula.style.setProperty('--math-scale',String(scale));
    }
    // Some grouped inline expressions remain wider than their inline box after
    // wrapping (e.g. punctuation or nested aligned groups). Fit actual extents too.
    const adjustments=[];
    for(const {formula,block,host,groups,available,scale} of fits){
      const style=getComputedStyle(block||formula);
      const innerWidth=contentWidth(block||formula);
      const capacity=Math.min(available,innerWidth||available);
      if(groups.length&&capacity>3){
        const boxes=groups.map(g=>g.getBoundingClientRect());
        const extent=Math.max(...boxes.map(g=>g.right))-Math.min(...boxes.map(g=>g.left));
        const span=Math.max(extent,(block||formula).scrollWidth-(block?parseFloat(style.paddingLeft)+parseFloat(style.paddingRight):0));
        const hostStyle=getComputedStyle(host),hostRect=host.getBoundingClientRect();
        const hostLeft=hostRect.left+host.clientLeft+parseFloat(hostStyle.paddingLeft);
        const hostRight=hostRect.left+host.clientLeft+host.clientWidth-parseFloat(hostStyle.paddingRight);
        const outsideHost=boxes.some(box=>box.left<hostLeft-roundingTolerance||box.right>hostRight+roundingTolerance);
        // KaTeX's italic corrections and subscripts can extend slightly beyond
        // the natural inline box. Do not compress a formula which fits its host.
        // For a width-constrained formula retain the second-pass overflow check.
        const constrained=block||scale<1||innerWidth>=available-roundingTolerance||outsideHost;
        if(constrained&&span>capacity+roundingTolerance&&capacity>8){
          adjustments.push({formula,scale:scale*(capacity-safetySpace(capacity))/span});
        }
      }
      if(block){
        block.removeAttribute('tabindex');block.removeAttribute('role');block.removeAttribute('aria-label');
      }
    }
    for(const {formula,scale} of adjustments)formula.style.setProperty('--math-scale',String(scale));
  }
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
      fitMath(cards[current]);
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
  fitMath();
  document.fonts.ready.then(()=>fitMath());
  document.addEventListener('toggle',event=>{if(event.target.matches('main details[open]'))fitMath(event.target);},true);
  if(mathMain){
    let width=mathMain.clientWidth;
    new ResizeObserver(()=>{const next=mathMain.clientWidth;if(next!==width){width=next;fitMath();}}).observe(mathMain);
  }
  window.addEventListener('resize',()=>fitMath());
})();
