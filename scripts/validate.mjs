import { readFile, readdir, lstat } from 'node:fs/promises';
import { join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { invariant, validate, loadApproved, httpsUrl, approvedLabs, labRuntimePaths } from './schema-core.mjs';
import { checkReleaseHygiene } from './check-release-hygiene.mjs';
const json = async p => JSON.parse(await readFile(p,'utf8'));
const states = ['plan','plan_progress','plan_done'];
const validId = /^[A-Z][A-Z0-9-]+$/;
export function checkTasks(tasks, locations) {
  invariant(Array.isArray(tasks), 'Task ledger must be an array');
  const map = new Map();
  for (const t of tasks) {
    invariant(validId.test(t.id) && !map.has(t.id), 'Invalid or duplicate task ID');
    invariant(Array.isArray(t.depends) && Array.isArray(t.releaseDepends ?? []) && Array.isArray(t.assets), 'Invalid task contract');
    map.set(t.id,t);
    invariant(locations.get(t.id)?.length===1, 'Task must have exactly one state: '+t.id);
  }
  for (const id of locations.keys()) invariant(map.has(id), 'Unregistered plan ID: '+id);
  const visiting=new Set(), visited=new Set();
  function visit(id) {
    if(visited.has(id)) return;
    invariant(!visiting.has(id), 'Task dependency cycle: '+id);
    visiting.add(id);
    const t=map.get(id);
    for(const dep of [...t.depends,...(t.releaseDepends??[])]) {
      invariant(map.has(dep), 'Unknown task dependency: '+id);
      visit(dep);
    }
    visiting.delete(id);visited.add(id);
  }
  for(const [id,t] of map) {
    visit(id);
    const state=locations.get(id)[0];
    const deps=state==='plan_done'?[...t.depends,...(t.releaseDepends??[])]:state==='plan_progress'?t.depends:[];
    for(const dep of deps) invariant(locations.get(dep)?.[0]==='plan_done','Unmet dependency: '+id+' -> '+dep);
  }
  for(const [prefix,count] of [['LEC',28],['EX',28],['CARD',28],['LAB',7]]) {
    for(let n=1;n<=count;n++) invariant(map.has(prefix+'-'+String(n).padStart(2,'0')),'Missing required task');
  }
  return map;
}
// High-confidence indicators only; never include the matched value or source text.
export function secretKind(s) {
  const rules = [
    ['private key', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
    ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
    ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
    ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{15,}\b/],
    ['API token', /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{32,}\b/],
    ['credential URL', /https?:\/\/[^/\s:@]+:[^/\s@]+@/i],
    ['JWT', /\beyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{16,}\b/]
  ];
  return rules.find(([,re])=>re.test(s))?.[0]??null;
}
function scan(bytes) {
  const kind=secretKind(bytes.toString('utf8'));
  invariant(!kind,'Potential secret detected ('+kind+'); inspect locally without logging values');
}
const textPath=p=>/\.(?:md|json|html|css|js|mjs|txt|csv|svg|xml|ya?ml)$/i.test(p);
async function walk(root,sub='') {
  const result=[];
  for(const name of await readdir(join(root,sub))) {
    const p=sub?sub+'/'+name:name;
    const stat=await lstat(join(root,p));
    invariant(!stat.isSymbolicLink(),'Unexpected symlink');
    if(stat.isDirectory()) result.push(...await walk(root,p));
    else {invariant(stat.isFile(),'Unexpected non-file');result.push(p);}
  }
  return result.sort();
}
async function exists(p) {return lstat(p).then(s=>!s.isSymbolicLink()).catch(e=>{if(e.code==='ENOENT')return false;throw e;});}
export async function preflight(root) {
  const tasks=await json(join(root,'plan/tasks.json'));
  const locations=new Map();
  for(const state of states) for(const name of await readdir(join(root,state))) {
    if(!name.endsWith('.md') || name==='README.md'||name==='RESEARCH-2026.md')continue;
    const id=name.slice(0,-3);
    locations.set(id,[...(locations.get(id)??[]),state]);
  }
  const map=checkTasks(tasks,locations);
  for(const [id,t] of map) if(locations.get(id)[0]==='plan_done') {
    for(const p of t.assets) {
      // Figures are optional when the lecture contains no illustrations.
      if(/^assets\/figures\/\d\d\/$/.test(p))continue;
      invariant(await exists(join(root,p)), 'Completed task missing artifact: '+id);
    }
  }
  const manifest=await json(join(root,'content/index.json'));
  validate(await json(join(root,'schemas/index.schema.json')),manifest);
  approvedLabs(manifest);
  const approved=await loadApproved(root,manifest);
  for(const [,bytes] of approved)scan(bytes);
  // Also inspect new, not-yet-approved canonical inputs; legacy exposure is a separate REV.
  const paths=execFileSync('git',['-C',root,'ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
  for(const p of paths) if(/^(?:content|evidence|src|public|assets)\/|^\.github\/workflows\//.test(p)&&textPath(p)&&!approved.has(p)) {
    invariant(await exists(join(root,p)),'Tracked input missing or symlink');
    scan(await readFile(join(root,p)));
  }
  return {manifest,map,locations};
}
const lessonIds=Array.from({length:28},(_,i)=>'LEC-'+String(i+1).padStart(2,'0'));
const statuses=new Set(['draft','reviewed','complete']);
export function checkIndex(index,manifest) {
  invariant(index.schemaVersion===1 && Array.isArray(index.lessons) && index.lessons.length===28,'Invalid generated lesson index');
  const lessonMap=new Map(), ids=new Set();
  function id(v){invariant(typeof v==='string'&&!ids.has(v),'Duplicate or missing generated ID');ids.add(v);}
  for(const [i,l] of index.lessons.entries()) {
    id(l.id); invariant(l.id===lessonIds[i],'Invalid lesson index order or ID');lessonMap.set(l.id,l);
    if(l.status==='planned') invariant(l.url===null,'Planned lesson must not have page');
    else {
      invariant(statuses.has(l.status)&&l.url==='lessons/'+l.id+'/'&&Array.isArray(l.sections)&&new Set(l.sections).size===l.sections.length,'Invalid lesson index entry');
      invariant(manifest.files['content/lessons/'+l.id.slice(-2)+'/meta.json']&&manifest.files['content/lessons/'+l.id.slice(-2)+'/index.md'],'Lesson not approved');
    }
  }
  const labs=approvedLabs(manifest);
  invariant(JSON.stringify(index.labs??[])===JSON.stringify(labs),'Generated lab catalog mismatch');
  for(const lab of labs){id(lab.id);invariant(lab.lessonIds.every(x=>lessonMap.get(x)?.url),'Lab related lesson not published');}
  const sources=new Set(index.sources.map(s=>{httpsUrl(s.url);return s.id;}));
  invariant(sources.size===index.sources.length&&sources.size===manifest.sourceIds.length&&manifest.sourceIds.every(s=>sources.has(s)),'Generated source mismatch');
  const groups=[['exercises','EX',5],['cards','CARD',10]];
  for(const [key,prefix,min] of groups) {
    const seen=new Set();
    for(const m of index[key]) {
      const l=lessonMap.get(m.lessonId);
      invariant(l&&!seen.has(m.lessonId)&&statuses.has(m.status),'Invalid exercise/card group');seen.add(m.lessonId);
      invariant(manifest.files['content/'+key+'/'+m.lessonId.slice(-2)+'.json'],'Unapproved group');
      if(m.status==='complete') invariant(m.items.length>=min&&l.status!=='planned','False completion');
      for(const x of m.items) {
        id(x.id);invariant(x.id.startsWith(prefix+'-'+m.lessonId.slice(-2)+'-'),'Invalid group item ID');
        if(l.status!=='planned')invariant(l.sections.includes(x.basisSection),'Invalid basis section');
      }
    }
  }
  for(const l of [...index.lessons,...index.exercises,...index.cards,...(index.report?[index.report]:[])])
    for(const s of l.sourceIds??[])invariant(sources.has(s),'Unknown generated source reference');
  for(const t of index.terms) {
    const l=lessonMap.get(t.lessonId);
    invariant(l?.sections?.includes(t.sectionId)&&t.url===l.url+'#'+t.sectionId,'Broken glossary reference');
  }
}
export async function postflight(root,manifest) {
  const dist=join(root,'dist');
  await checkReleaseHygiene(root,dist);
  const index=await json(join(dist,'index.json'));checkIndex(index,manifest);
  const paths=await walk(dist);
  const allowed=new Set(['.nojekyll','index.html','index.json','assets/katex/katex.min.css','assets/katex/LICENSE.txt']);
  for(const l of index.lessons)if(l.url)allowed.add(l.url+'index.html');
  for(const m of index.exercises)allowed.add('exercises/'+m.lessonId+'/index.html');
  // INFRA-RENDER owns these exact runtime paths and card page generation.
  if(await exists(join(root,'src/render/page.mjs'))) {
    for(const name of ['reader.css','reader.js']){
      allowed.add('assets/'+name);
      invariant((await readFile(join(dist,'assets',name))).equals(await readFile(join(root,'public/assets',name))),'Runtime asset differs from approved source');
    }
    for(const m of index.cards)allowed.add('cards/'+m.lessonId+'/index.html');
  }
  if(index.report){allowed.add('report/index.html');allowed.add('report/answer/index.html');}
  for(const lab of index.labs??[])allowed.add(lab.url+'index.html');
  if(index.labs?.length)for(const [input,output] of labRuntimePaths){
    allowed.add(output);
    invariant(createHash('sha256').update(await readFile(join(dist,output))).digest('hex')===manifest.files[input],'Lab runtime differs from approved input');
  }
  for(const p of Object.keys(manifest.files))if(p.startsWith('assets/figures/'))allowed.add(p);
  const fonts=['AMS-Regular','Caligraphic-Bold','Caligraphic-Regular','Fraktur-Bold','Fraktur-Regular','Main-Bold','Main-BoldItalic','Main-Italic','Main-Regular','Math-BoldItalic','Math-Italic','SansSerif-Bold','SansSerif-Italic','SansSerif-Regular','Script-Regular','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular','Typewriter-Regular'];
  for(const family of fonts)for(const ext of ['woff2','woff','ttf'])allowed.add('assets/katex/fonts/KaTeX_'+family+'.'+ext);
  invariant(paths.length===allowed.size&&paths.every(p=>allowed.has(p)),'Generated output differs from exact allowlist');
  for(const p of paths)if(textPath(p)||p.startsWith('assets/figures/'))scan(await readFile(join(dist,p)));
  for(const l of index.lessons)if(l.url){
    const html=await readFile(join(dist,l.url,'index.html'),'utf8');
    for(const section of l.sections)invariant(html.includes('id="'+section+'"'),'Missing generated section anchor');
  }
  for(const [id,t] of (await preflight(root)).map) {
    // State/metadata correspondence for completed teaching tasks, not drafts.
    const done=await exists(join(root,'plan_done',id+'.md'));
    if(!done)continue;
    if(t.kind==='lecture')invariant(index.lessons.find(x=>x.id===id)?.status==='complete','Completed lecture not in generated index');
    if(t.kind==='exercise'||t.kind==='card')invariant(index[t.kind==='exercise'?'exercises':'cards'].find(x=>x.lessonId==='LEC-'+t.lesson)?.status==='complete','Completed exercises/cards not in generated index');
    if(t.kind==='report')invariant(index.report?.status==='complete','Completed report not in generated index');
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const root=fileURLToPath(new URL('../',import.meta.url));
  const {manifest}=await preflight(root);
  if(process.argv.includes('--dist'))await postflight(root,manifest);
  console.log('CI validation passed; no Pages release authorization.');
}
