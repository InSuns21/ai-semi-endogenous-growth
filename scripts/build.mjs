import { mkdtemp, mkdir, writeFile, rename, rm, lstat } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from 'marked';
import { page as rawDoc, toc, home, lessonNav, cardDeck, statusLabel, parseLabBody, labNav } from '../src/render/page.mjs';
import katex from 'katex';
import { invariant, validate, readRegular, loadApproved, httpsUrl, uniqueIds, checkDag, approvedLabs, labRuntimePaths } from './schema-core.mjs';
import { checkReleaseHygiene } from './check-release-hygiene.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lessonIds = Array.from({length:28}, (_,i) => 'LEC-' + String(i+1).padStart(2,'0'));
const json = b => JSON.parse(b.toString('utf8'));
const schema = async name => json(await readRegular(root, 'schemas/' + name + '.schema.json'));
const manifest = json(await readRegular(root,'content/index.json'));
validate(await schema('index'), manifest);
const data = await loadApproved(root, manifest);
const labs=approvedLabs(manifest);
const doc=(title,body,prefix='',options={})=>rawDoc(title,body,prefix,{...options,hasLabs:labs.length>0});
const used = new Set();
const take = p => {
  invariant(data.has(p), 'Missing approved paired input: ' + p);
  used.add(p);
  return data.get(p);
};
const sourceRecords = new Map();
for (const p of data.keys()) if (p.startsWith('evidence/')) {
  const ledger = json(take(p));
  invariant(Array.isArray(ledger.records), 'Evidence records missing');
  for (const record of ledger.records) if (manifest.sourceIds.includes(record.id)) {
    invariant(!sourceRecords.has(record.id), 'Duplicate evidence ID');
    invariant(typeof record.title === 'string' && record.title.length, 'Source title missing');
    sourceRecords.set(record.id,{id:record.id,title:record.title,url:httpsUrl(record.url),reviewStatus:String(record.reviewStatus ?? 'unverified')});
  }
}
for (const id of manifest.sourceIds) invariant(sourceRecords.has(id),'Missing approved evidence ID: ' + id);
const refs = ids => ids.map(id => {
  invariant(sourceRecords.has(id), 'Unapproved source ID: ' + id);
  return sourceRecords.get(id);
});
const figures = new Set([...data.keys()].filter(p => p.startsWith('assets/figures/')));
const links = [];
const anchors = new Map();
function renderMarkdown(text, page, prefix, answers = new Set(), inline = false) {
  const ids = new Set(), hiddenIds = new Set(), headings = [];
  let inAnswer = false;
  const math = (tex, displayMode) => katex.renderToString(tex,{displayMode,output:'htmlAndMathml',throwOnError:true,strict:'error',trust:false});
  const md = new Marked({gfm:true});
  md.use({extensions:[
    {name:'displayMath',level:'block',start(src){return src.indexOf('$$\n');},tokenizer(src){
      const m = /^\$\$[ \t]*\r?\n([\s\S]+?)\r?\n\$\$[ \t]*(?:\r?\n|$)/.exec(src);
      if(m) return {type:'displayMath',raw:m[0],tex:m[1]};
    },renderer(t){return '<div class="math-scroll" role="region" aria-label="数式" tabindex="0">'+math(t.tex,true)+'</div>\n';}},
    {name:'inlineMath',level:'inline',start(src){return src.indexOf('$');},tokenizer(src){
      const m = /^\$(?!\$)((?:\\.|[^$\n\\])+?)\$/.exec(src);
      if(m) return {type:'inlineMath',raw:m[0],tex:m[1]};
    },renderer(t){return math(t.tex,false);}}
  ],renderer:{
    html(t){return esc(t.text);},
    table(t){return '<div class="table-scroll" role="region" aria-label="表" tabindex="0">'+Renderer.prototype.table.call(this,t).replace(/<th(?=[ >])/g,'<th scope="col"')+'</div>';},
    heading(t){
      const m = /^(.*?)\s+\{#([a-z][a-z0-9-]*)\}$/.exec(t.text);
      invariant(m && t.depth >= 2, 'Heading requires explicit stable anchor and depth 2–6: ' + page);
      invariant(!ids.has(m[2]),'Duplicate section ID: '+page+'#'+m[2]);
      ids.add(m[2]);
      if(!inAnswer) headings.push({id:m[2],title:m[1],depth:t.depth});
      return '<h'+t.depth+' id="'+m[2]+'">'+esc(m[1])+'</h'+t.depth+'>\n';
    },
    link(t){
      let href;
      if (/^#[a-z][a-z0-9-]*$/.test(t.href)) {
        href=t.href; links.push([page,t.href.slice(1)]);
      } else if (/^lesson:LEC-(?:0[1-9]|1[0-9]|2[0-8])(?:#[a-z][a-z0-9-]*)?$/.test(t.href)) {
        const [id, anchor] = t.href.slice(7).split('#');
        href=prefix+'lessons/'+id+'/'+(anchor?'#'+anchor:'');
        links.push(['lessons/'+id+'/',anchor]);
      } else href=httpsUrl(t.href);
      return '<a href="'+esc(href)+'">'+this.parser.parseInline(t.tokens)+'</a>';
    },
    image(t){
      invariant(figures.has(t.href), 'Image is not an approved figure');
      invariant(t.text.trim(),'Image alternative text required');
      return '<img src="'+esc(prefix+t.href)+'" alt="'+esc(t.text)+'">';
    }
  }});
  if(inline) return md.parseInline(text);
  const tokens = md.lexer(text);
  let html = '';
  if (answers.size) {
    let group = [], hidden = false;
    function flush() {
      if (!group.length) return;
      inAnswer=hidden;
      const rendered = md.parser(group);
      html += hidden ? '<details><summary>詳細解答</summary>'+rendered+'</details>' : rendered;
      group = [];
    }
    for (const token of tokens) {
      if(token.type==='heading' && token.depth===2) {
        flush();
        const anchor = /\{#([a-z][a-z0-9-]*)\}$/.exec(token.text)?.[1];
        hidden = answers.has(anchor);
        if (hidden) hiddenIds.add(anchor);
      }
      group.push(token);
    }
    flush();
  } else html = md.parser(tokens);
  anchors.set(page,ids);
  return {html,ids,hiddenIds,headings};
}
// Translate only the human-facing label; retain reviewStatus in the generated index.
const sourceReviewLabels = new Map([
  ['bibliography_or_abstract_checked','書誌情報または概要を確認'],
  ['bibliography_and_chapter_identified','書誌情報を確認し、該当章を特定'],
  ['selected_sections_checked','該当箇所を確認（全文確認ではありません）'],
  ['unverified','確認未了']
]);
const sourceReviewLabel = status => sourceReviewLabels.get(status) ?? '確認状態不明（確認未了）';
const sourceHtml = ids => '<h2>出典</h2><ul>'+refs(ids).map(s=>'<li><a href="'+esc(s.url)+'">'+esc(s.title)+'</a>（'+esc(s.id)+' / '+esc(sourceReviewLabel(s.reviewStatus))+'）</li>').join('')+'</ul>';
const pages = new Map(), lessons = [], exercises = [], cards = [], terms = [], searchText = new Map();
const schemas = Object.fromEntries(await Promise.all(['lesson','exercises','cards','report'].map(async k=>[k,await schema(k)])));
function meta(p,k) {
  const v=json(take(p));
  validate(schemas[k],v);
  refs(v.sourceIds);
  return v;
}
for (const id of lessonIds) {
  const n=id.slice(-2), base='content/lessons/'+n+'/', path='lessons/'+id+'/';
  if(data.has(base+'meta.json')||data.has(base+'index.md')){
    const m=meta(base+'meta.json','lesson');
    invariant(m.id===id,'Lesson ID/path mismatch');
    const text=take(base+'index.md').toString('utf8');
    searchText.set(id,text);
    const rendered=renderMarkdown(text,path,'../../');
    for(const t of m.terms??[]){
      invariant(rendered.ids.has(t.sectionId),'Unknown glossary section');
      terms.push({...t,lessonId:id,url:path+'#'+t.sectionId});
    }
    lessons.push({...m,url:path,sections:[...rendered.ids]});
    pages.set(path+'index.html',index=>doc(m.title,'<p>'+statusLabel(m.status)+'</p>' +rendered.html+sourceHtml(m.sourceIds),'../../',{progressId:id,navigation:lessonNav(id,index),tableOfContents:toc(rendered.headings)}));
  } else lessons.push({id,status:'planned',url:null});
  const e='content/exercises/'+n;
  if(data.has(e+'.json')||data.has(e+'.md')){
    const m=meta(e+'.json','exercises');
    invariant(m.lessonId===id,'Exercise lesson ID/path mismatch');
    uniqueIds(m.items);
    if(m.status==='complete') invariant(m.items.length>=5,'Incomplete exercise count');
    for(const x of m.items) invariant(x.id.startsWith('EX-'+n+'-'),'Exercise ID/path mismatch');
    const path='exercises/'+id+'/';
    const text=take(e+'.md').toString('utf8');
    const answers=new Set(m.items.map(x=>x.answerSection));
    const out=renderMarkdown(text,path,'../../',answers);
    invariant(answers.size===m.items.length,'Duplicate answer section');
    for(const x of m.items){
      invariant(out.ids.has(x.questionSection)&&out.ids.has(x.answerSection)&&x.questionSection!==x.answerSection,'Missing exercise section');
      invariant(out.hiddenIds.has(x.answerSection),'Answer section must be a top-level level-2 heading');
    }
    exercises.push({...m,url:path});
    pages.set(path+'index.html',index=>doc(id+' 演習','<p>'+statusLabel(m.status)+'</p>' +out.html+sourceHtml(m.sourceIds),'../../',{progressId:'EX-'+n,navigation:lessonNav(id,index),tableOfContents:toc(out.headings)}));
  }
  const c='content/cards/'+n+'.json';
  if(data.has(c)){
    const m=meta(c,'cards');
    invariant(m.lessonId===id,'Card lesson ID/path mismatch');
    uniqueIds(m.items);
    if(m.status==='complete') invariant(m.items.length>=10,'Incomplete card count');
    for(const x of m.items) invariant(x.id.startsWith('CARD-'+n+'-'),'Card ID/path mismatch');
    cards.push(m);
  }
}
checkDag(lessons.filter(l=>l.status!=='planned'));
for(const m of [...exercises,...cards]){
  const l=lessons.find(x=>x.id===m.lessonId);
  for(const x of m.items) {
    if(l.status!=='planned') invariant(l.sections.includes(x.basisSection),'Unknown lesson basis section');
    else invariant(m.status!=='complete','Cannot complete without lesson basis');
  }
}
let report=null;
if([...data.keys()].some(p=>p.startsWith('content/report/'))){
  report=meta('content/report/rubric.json','report');
  uniqueIds(report.criteria);
  invariant(report.criteria.reduce((a,x)=>a+x.points,0)===100,'Rubric must total 100');
  const a=renderMarkdown(take('content/report/index.md').toString('utf8'),'report/','../');
  const b=renderMarkdown(take('content/report/model-answer.md').toString('utf8'),'report/answer/','../../');
  pages.set('report/index.html',doc(report.title,a.html+'<p><a href="answer/">模範解答</a></p>'+sourceHtml(report.sourceIds),'../',{tableOfContents:toc(a.headings)}));
  pages.set('report/answer/index.html',doc('模範解答',b.html,'../../',{tableOfContents:toc(b.headings)}));
}
for(const p of figures) {
  const b=take(p);
  const ext=p.split('.').at(-1);
  const raster=ext==='png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):
    ext==='webp'?b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP':
    b[0]===255&&b[1]===216&&b[2]===255;
  invariant(raster,'Figure lacks required raster signature: '+p);
}
for(const lab of labs){
  invariant(lab.lessonIds.every(id=>lessons.some(l=>l.id===id&&l.url)),'Lab requires published related lessons');
  const body=parseLabBody(take('src/labs/'+lab.id.slice(-2)+'/index.html').toString('utf8'),lab.id,lab.title);
  pages.set(lab.url+'index.html',index=>doc(lab.id+' '+lab.title,body,'../../',{navigation:labNav(lab,index),labModule:true}));
}
if(labs.length)for(const [input,output] of labRuntimePaths)pages.set(output,take(input));
invariant(used.size===data.size,'Unused approved input');
const index={schemaVersion:1,lessons,exercises,cards,terms,report,labs,sources:[...sourceRecords.values()]};
pages.set('index.json',JSON.stringify(index,null,2)+'\n');
for(const deck of cards){
  const id=deck.lessonId, path='cards/'+id+'/';
  anchors.set(path,new Set(deck.items.map(x=>x.id)));
  const lesson=lessons.find(l=>l.id===id);
  const body=cardDeck(deck,lesson,text=>renderMarkdown(text,path,'../../',new Set(),true));
  pages.set(path+'index.html',doc(id+' 復習カード',body+sourceHtml(deck.sourceIds),'../../',{navigation:lessonNav(id,index)}));
}
for(const [page,anchor] of links) invariant(anchors.has(page)&&(!anchor||anchors.get(page).has(anchor)),'Broken internal link: '+page);
for(const [p,body] of pages) if(typeof body==='function') pages.set(p,body(index));
pages.set('index.html',doc('半内生的成長理論とAI',home(index,searchText)));
pages.set('.nojekyll','');
const temp=await mkdtemp(join(root,'.dist-'));
const dist=join(root,'dist');
async function write(p,bytes){
  const target=join(temp,p);
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target,bytes);
}
try {
  for(const [p,bytes] of pages) await write(p,bytes);
  for(const p of figures) await write(p,data.get(p));
  // Explicitly named reviewed runtime UI assets; never copy public/ recursively.
  for(const name of ['reader.css','reader.js']) await write('assets/'+name,await readRegular(root,'public/assets/'+name));
  // Exact third-party runtime assets only, no recursive copy of node_modules.
  const katexBase='node_modules/katex/dist/';
  await write('assets/katex/katex.min.css',await readRegular(root,katexBase+'katex.min.css'));
  const fontFamilies=['AMS-Regular','Caligraphic-Bold','Caligraphic-Regular','Fraktur-Bold','Fraktur-Regular','Main-Bold','Main-BoldItalic','Main-Italic','Main-Regular','Math-BoldItalic','Math-Italic','SansSerif-Bold','SansSerif-Italic','SansSerif-Regular','Script-Regular','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular','Typewriter-Regular'];
  for(const family of fontFamilies) for(const ext of ['woff2','woff','ttf']){
    const name='fonts/KaTeX_'+family+'.'+ext;
    await write('assets/katex/'+name,await readRegular(root,katexBase+name));
  }
  await write('assets/katex/LICENSE.txt',await readRegular(root,'node_modules/katex/LICENSE'));
  await checkReleaseHygiene(root,temp);
  // Replace only this generated output directory after successful validation.
  const stat=await lstat(dist).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
  if(stat) {invariant(stat.isDirectory()&&!stat.isSymbolicLink(),'Unsafe dist target');await rm(dist,{recursive:true});}
  await rename(temp,dist);
  console.log('Local dist generated; Pages release is not authorized.');
} finally {await rm(temp,{recursive:true,force:true});}
