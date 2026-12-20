// HTML shell and UI for approved, already validated content.
export const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const esc=escapeHtml;
export const studyOrder=[...Array.from({length:12},(_,i)=>i+1),25,26,...Array.from({length:6},(_,i)=>i+13),27,...Array.from({length:6},(_,i)=>i+19),28].map(n=>'LEC-'+String(n).padStart(2,'0'));
export const statusLabel = status => ({planned:'未着手・未掲載',draft:'草稿',reviewed:'レビュー済み（公開監査前）',complete:'教材作成完了（公開監査前）'}[status]);
export function toc(headings) {
  return headings.length ? '<nav class="toc" aria-label="ページ内目次"><h2>目次</h2><ul>'+headings.map(h=>'<li class="depth-'+h.depth+'"><a href="#'+esc(h.id)+'">'+esc(h.title)+'</a></li>').join('')+'</ul></nav>' : '';
}
export function page(title,body,prefix='',{progressId='',navigation='',tableOfContents='',hasLabs=false,labModule=false}={}) {
  const sidebar=tableOfContents?'<aside class="reader-sidebar"><details class="toc-panel" open><summary>目次</summary>'+tableOfContents+'</details></aside>':'';
  const layoutStart=sidebar?'<div class="reader-layout">'+sidebar:'';
  const layoutEnd=sidebar?'</div>':'';
  return '<!doctype html>\n<html lang="ja"><head><meta charset="utf-8">'+(labModule?'<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; script-src &#39;self&#39;; style-src &#39;self&#39; &#39;unsafe-inline&#39;; font-src &#39;self&#39;; img-src &#39;self&#39; data:; connect-src &#39;none&#39;; object-src &#39;none&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;">':'')+'<meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | 半内生的成長理論とAI</title><link rel="stylesheet" href="'+prefix+'assets/katex/katex.min.css"><link rel="stylesheet" href="'+prefix+'assets/reader.css"><script defer src="'+prefix+'assets/reader.js"></script></head><body><a class="skip" href="#__reader-main">本文へ移動</a><header class="site-header"><nav aria-label="サイト"><a href="'+prefix+'index.html">講義一覧</a> <a href="'+prefix+'index.html#glossary">用語索引</a>'+(hasLabs?' <a href="'+prefix+'index.html#labs">数理実験</a>':'')+'</nav></header>'+layoutStart+'<main id="__reader-main" tabindex="-1"><h1>'+esc(title)+'</h1>'+body+(progressId?'<p class="progress-control" hidden><label><input type="checkbox" data-progress="'+esc(progressId)+'"> 学習済み</label></p>':'')+navigation+'</main>'+layoutEnd+'<footer>開発版・全講義の正式監査前</footer>'+(labModule?'<script type="module" src="./app.mjs"></script>':'')+'</body></html>\n';
}
export function lessonNav(id,index,prefix='../../') {
  const order=studyOrder.filter(x=>index.lessons.some(l=>l.id===x&&l.url));
  const current=order.indexOf(id);
  const link=(target,label)=>target?'<a href="'+prefix+'lessons/'+target+'/">'+label+' '+target+'</a>':'';
  const related=[['lessons','講義',index.lessons.some(l=>l.id===id&&l.url)],['exercises','演習',index.exercises.some(l=>l.lessonId===id)],['cards','カード',index.cards.some(l=>l.lessonId===id)]].filter(x=>x[2]).map(([path,label])=>'<a href="'+prefix+path+'/'+id+'/">'+label+'</a>');
  for(const lab of index.labs??[])if(lab.lessonIds.includes(id))related.push('<a href="'+prefix+lab.url+'">数理実験 '+esc(lab.id)+'</a>');
  return '<nav class="lesson-nav" aria-label="関連教材・前後の講義">'+[current>0?link(order[current-1],'前の講義'):'',...related,current>=0?link(order[current+1],'次の講義'):''].filter(Boolean).join(' ')+'</nav>';
}
export function home(index,searchText=new Map()) {
  const rows=studyOrder.map(id=>{
    const l=index.lessons.find(x=>x.id===id);
    const e=index.exercises.find(x=>x.lessonId===id), c=index.cards.find(x=>x.lessonId===id);
    const term=index.terms.filter(x=>x.lessonId===id).map(t=>t.term+' '+t.definition).join(' ');
    const search=[id,l.title,l.summary,term,searchText.get(id)].filter(Boolean).join(' ');
    return '<li data-search="'+esc(search)+'"><h3>'+(l.url?'<a href="'+l.url+'">'+esc(l.title)+'</a>':id)+'</h3><p>'+id+' — '+statusLabel(l.status)+'</p>'+(l.summary?'<p>'+esc(l.summary)+'</p>':'')+(e?'<a href="'+e.url+'">演習</a> ':'')+(c?'<a href="cards/'+id+'/">カード</a> ':'')+(l.url?'<span data-progress-label="'+id+'" hidden>学習済み</span>':'')+'</li>';
  }).join('');
  const glossary=index.terms.slice().sort((a,b)=>a.term.localeCompare(b.term,'ja')).map(t=>'<div data-term="'+esc(t.term+' '+t.definition)+'"><dt><a href="'+esc(t.url)+'">'+esc(t.term)+'</a>（'+esc(t.lessonId)+'）</dt><dd>'+esc(t.definition)+'</dd></div>').join('');
  const labs=index.labs?.length?'<section aria-labelledby="labs"><h2 id="labs">数理実験</h2><p>合成モデルの条件を変更して結果を比較します。実測データやAGI到来年の予測ではありません。</p><ul>'+index.labs.map(l=>'<li><a href="'+esc(l.url)+'">'+esc(l.id+' '+l.title)+'</a></li>').join('')+'</ul></section>':'';
  return '<p>開発版・全講義の正式監査前</p>'+labs+'<section aria-labelledby="course-list"><h2 id="course-list">講義一覧</h2><div data-search-controls hidden><label for="course-search">講義・用語を検索</label><input id="course-search" type="search" autocomplete="off"><p id="search-result" role="status"></p></div><ol class="course-list">'+rows+'</ol></section><section aria-labelledby="glossary"><h2 id="glossary">用語索引</h2>'+(glossary?'<dl>'+glossary+'</dl>':'<p>公開候補の用語はまだ登録されていません。</p>')+'</section>'+(index.report?'<p><a href="report/">最終課題</a></p>':'')+'<section aria-labelledby="legacy-material"><h2 id="legacy-material">旧版資料</h2><p>改訂前の資料。数式・実証の更新と検証は新講義を参照してください。</p><p><a href="https://github.com/InSuns21/ai-semi-endogenous-growth/blob/main/%E3%82%B7%E3%83%A9%E3%83%90%E3%82%B9.md">旧シラバス（保存版）</a> <a href="https://github.com/InSuns21/ai-semi-endogenous-growth/blob/main/lectures_all12.pdf">旧講義PDF（保存版）</a></p></section>';
}
export function cardDeck(deck,lesson,renderInline) {
  const items=deck.items.map((c,i)=>'<li id="'+esc(c.id)+'" value="'+(i+1)+'" data-card><h2 tabindex="-1">'+esc(c.id)+'</h2><p>'+renderInline(c.question)+'</p><details><summary>回答</summary><p>'+renderInline(c.answer)+'</p></details>'+(lesson?.url?'<p><a href="../../'+lesson.url+'#'+esc(c.basisSection)+'">根拠節</a></p>':'')+'<p hidden class="progress-control"><label><input type="checkbox" data-progress="'+esc(c.id)+'"> 復習済み</label></p></li>').join('');
  return '<p>'+statusLabel(deck.status)+'</p><nav data-card-controls aria-label="カード移動" hidden><button type="button" data-card-prev>前へ</button> <label for="card-position">カード</label> <select id="card-position">'+deck.items.map((c,i)=>'<option value="'+i+'">'+(i+1)+' / '+deck.items.length+'</option>').join('')+'</select> <button type="button" data-card-next>次へ</button><p role="status" data-card-status></p></nav><ol class="card-list">'+items+'</ol>';
}

// Only the reviewed lab main body is incorporated; development shell, CSS and scripts are discarded.
export function parseLabBody(source,id,title){
  const main=source.match(/<main>[\s\S]*?<\/main>/g);
  const head='<h1>'+id+' '+title+'（開発用）</h1>';
  if(main?.length!==1||!main[0].slice(6).startsWith(head))throw Error('Invalid lab main/title');
  const html=main[0].slice(6+head.length,-7);
  const ids=new Set(),links=[],stack=[],tokens=html.match(/<[^>]*>|[^<]+/g)??[];
  if(tokens.join('')!==html)throw Error('Malformed lab HTML');
  for(const t of tokens){
    if(!t.startsWith('<'))continue;
    let m=t.match(/^<\/(p|h2|ul|ol|li|sup|sub|div|section|nav|a|noscript)>$/);
    if(m){if(stack.pop()!==m[1])throw Error('Unbalanced lab HTML');continue;}
    m=t.match(/^<(p|h2|ul|ol|li|sup|sub|noscript)>$/)
      ??t.match(/^<(div) id="([a-z][a-z0-9-]*)">$/)
      ??t.match(/^<(section) id="([a-z][a-z0-9-]*)" aria-label="[^"<>&]+">$/)
      ??t.match(/^<(nav) aria-label="[^"<>&]+">$/)
      ??t.match(/^<(a) href="#([a-z][a-z0-9-]*)">$/);
    if(!m)throw Error('Unapproved lab HTML tag or attribute');
    if(m[1]==='a')links.push(m[2]);
    else if(m[2]){if(ids.has(m[2]))throw Error('Duplicate lab ID');ids.add(m[2]);}
    stack.push(m[1]);
  }
  if(stack.length||!links.every(x=>ids.has(x)))throw Error('Unbalanced or broken lab HTML');
  return html;
}
export function labNav(lab,index,prefix='../../'){
  const i=index.labs.findIndex(x=>x.id===lab.id);
  const link=(l,label)=>l?'<a href="'+prefix+esc(l.url)+'">'+label+' '+esc(l.id)+'</a>':'';
  const related=lab.lessonIds.map(id=>'<a href="'+prefix+'lessons/'+esc(id)+'/">関連講義 '+esc(id)+'</a>');
  return '<nav class="lesson-nav" aria-label="関連講義・前後の数理実験"><a href="'+prefix+'index.html#labs">数理実験一覧に戻る</a> '+[link(index.labs[i-1],'前の実験'),...related,link(index.labs[i+1],'次の実験')].filter(Boolean).join(' ')+'</nav>';
}
