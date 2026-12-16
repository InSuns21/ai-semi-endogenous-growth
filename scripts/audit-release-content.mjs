// Read-only, aggregate-only audit of the CURRENT checkout and generated dist.
// Never inspect removed history here. No secret, PDF text, arbitrary filenames
// or parser stderr are printed; no credential is used or sent to a provider.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { secretKind } from './validate.mjs';

const root=process.cwd(),limit=64*1024*1024;
const profilePath=/(?:^|\/)edge_profile(?:\/|$)/i;
const tally=()=>({files:0,text:0,fonts:0,otherBinary:0,profilePaths:0,unreadable:0,unknownFormat:0,signals:{},signalAreas:{},syntheticFixtures:0,pdf:{files:0,pages:0,nonemptyTextPages:0,embeddedFiles:0,imageObjects:0,encrypted:0,javascript:0,forms:0,parserFailures:0}});
const result={tracked:tally(),dist:tally()};
// Only this specific negative URL-validation test may contain a literal
// synthetic credential URL. Verify reserved example host, fixed dummy fields,
// and assertion context. Do not exempt arbitrary test files, domains or tokens.
function stripVerifiedSynthetic(text,scope,path,part){
  if(path!=='tests/schema-core.test.mjs'||part!=='raw')return text;
  return text.replace(/https?:\/\/[^/\s:@'"]+:[^/\s@'"]+@[^/\s'"\x60),;]+(?:\/[^\s'"\x60),;]*)?/g,(value,offset)=>{
    try{
      const u=new URL(value);
      const user=new Set(['u','user','username','test','dummy']);
      const pass=new Set(['p','pw','pass','password','test','dummy','secret']);
      const host=new Set(['example.com','example.org','example.net','example.test','example.invalid','example.example']);
      const nearby=text.slice(Math.max(0,offset-180),Math.min(text.length,offset+value.length+180));
      if(!user.has(u.username)||!pass.has(u.password)||!host.has(u.hostname)||
         !/httpsUrl/.test(nearby)||!/(?:throws|rejects)/.test(nearby))return value;
      scope.syntheticFixtures++;
      return '[verified synthetic URL fixture]';
    }catch{return value;}
  });
}
// Verify the exception cannot hide an arbitrary real URL or a fixture in another file.
function selfTestFixturePolicy(){
  const path='tests/schema-core.test.mjs',make=(host,password='pass')=>['https:', '', ''].join('/')+'user'+':'+password+'@'+host+'/a';
  const wrap=url=>"assert.throws(()=>httpsUrl('"+url+"'));";
  const dummy=wrap(make('example.test')),local=tally();
  assert.equal(stripVerifiedSynthetic(dummy,local,path,'raw').includes('[verified synthetic URL fixture]'),true);
  assert.equal(local.syntheticFixtures,1);
  for(const [sample,p,part] of [[wrap(make('outside.example.org')) ,path,'raw'],[wrap(make('example.test','not-a-fixed-dummy')),path,'raw'],[dummy,'tests/other.test.mjs','raw'],[dummy,path,'path'],[make('example.test'),path,'raw']]){
    const scope=tally();
    assert.equal(stripVerifiedSynthetic(sample,scope,p,part),sample);
    assert.equal(scope.syntheticFixtures,0);
  }
}
function scan(data,scope,path='',part='raw'){
  const text=stripVerifiedSynthetic(typeof data==='string'?data:data.toString('utf8'),scope,path,part);
  const type=secretKind(text);
  if(!type)return;
  scope.signals[type]=(scope.signals[type]??0)+1;
  const area=path==='tests/schema-core.test.mjs'?'tests/schema-core.test.mjs':path.startsWith('tests/')?'other-tests':path.startsWith('scripts/')?'scripts':/\.pdf$/i.test(path)?'legacy-pdf':path.startsWith('plan/')?'plan':path.startsWith('content/')?'content':path.startsWith('.build_assets/')?'legacy-build-assets':'other';
  const key=area+':'+part+':'+type;
  scope.signalAreas[key]=(scope.signalAreas[key]??0)+1;
}
function command(name,args){
  const p=spawnSync(name,args,{encoding:'utf8',maxBuffer:limit,timeout:90000,stdio:['ignore','pipe','pipe'],env:{...process.env,LC_ALL:'C'}});
  if(p.error||p.status!==0)throw Error('parser failed');
  return p.stdout;
}
function auditPdf(file,scope,path){
  const p=scope.pdf;p.files++;
  try{
    const info=command('pdfinfo',[file]);
    const pageMatch=/^Pages:\s+(\d+)/m.exec(info);
    if(!pageMatch||Number(pageMatch[1])<1)throw Error('missing page count');
    const pages=Number(pageMatch[1]);p.pages+=pages;
    if(/^Encrypted:\s+yes\b/im.test(info))p.encrypted++;
    if(/^JavaScript:\s+yes\b/im.test(info))p.javascript++;
    if(/^Form:\s+(?!none\b)\S+/im.test(info))p.forms++;
    const text=command('pdftotext',['-layout','-enc','UTF-8',file,'-']);
    p.nonemptyTextPages+=text.split('\f').filter(x=>x.trim().length>0).length;
    const attachmentList=command('pdfdetach',['-list',file]);
    const embedded=/^\s*(\d+)\s+embedded files?\b/im.exec(attachmentList);
    if(!embedded)throw Error('unparsed attachment count');
    p.embeddedFiles+=Number(embedded[1]);
    const imageList=command('pdfimages',['-list',file]);
    p.imageObjects+=imageList.split('\n').filter(l=>/^\s*\d+\s+\d+\s+/.test(l)).length;
    for(const output of [info,text,attachmentList,command('pdfinfo',['-meta',file]),command('pdfinfo',['-custom',file]),command('pdfinfo',['-js',file]),command('pdfinfo',['-url',file])])scan(output,scope,path,'pdf-extraction');
  }catch{p.parserFailures++;}
}
async function inspect(base,p,scope){
  scope.files++;
  if(profilePath.test(p)){scope.profilePaths++;return;}
  try{
    if(p.startsWith('/')||p.split('/').includes('..'))throw Error('invalid path');
    const file=resolve(base,p),st=await lstat(file);
    if(!st.isFile()||st.isSymbolicLink()||st.size>limit)throw Error('unsupported file');
    const bytes=await readFile(file);
    scan(p,scope,p,'path');
    scan(bytes,scope,p,'raw');
    if(/\.pdf$/i.test(p)){
      if(!bytes.subarray(0,5).equals(Buffer.from('%PDF-'))){scope.unknownFormat++;return;}
      auditPdf(file,scope,p);return;
    }
    if(/\.(?:ttf|woff2?)$/i.test(p)){
      scope.fonts++;
      const sig=bytes.subarray(0,4);
      if(![Buffer.from([0,1,0,0]),Buffer.from('OTTO'),Buffer.from('wOFF'),Buffer.from('wOF2'),Buffer.from('true')].some(s=>sig.equals(s)))scope.unknownFormat++;
      return;
    }
    if(/\.(?:png|jpe?g|webp)$/i.test(p)){scope.otherBinary++;return;}
    if(/\.(?:md|json|html|css|js|mjs|py|txt|csv|svg|xml|ya?ml)$/i.test(p)||/(?:^|\/)(?:\.gitignore|\.nojekyll|LICENSE|README)$/.test(p)){
      scope.text++;
      if(bytes.includes(0))scope.unknownFormat++;
      return;
    }
    scope.unknownFormat++;
  }catch{scope.unreadable++;}
}
async function listOutput(dir,prefix=''){
  const paths=[];
  for(const name of await readdir(dir)){
    const path=prefix?prefix+'/'+name:name,full=join(dir,name),st=await lstat(full);
    if(st.isDirectory()&&!st.isSymbolicLink())paths.push(...await listOutput(full,path));
    else paths.push(path);
  }
  return paths;
}
function hardFailure(s){
  return s.profilePaths||s.unreadable||s.unknownFormat||Object.keys(s.signals).length||
    s.pdf.parserFailures||s.pdf.encrypted||s.pdf.javascript||s.pdf.embeddedFiles;
}
try{
  selfTestFixturePolicy();
  const tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8',maxBuffer:limit,stdio:['ignore','pipe','pipe']}).split('\0').filter(Boolean);
  for(const p of tracked)await inspect(root,p,result.tracked);
  for(const p of await listOutput(join(root,'dist')))await inspect(join(root,'dist'),p,result.dist);
  const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  console.log(JSON.stringify({checkout:sha,...result}));
  const blocked=hardFailure(result.tracked)||hardFailure(result.dist);
  if(blocked){
    console.error('Aggregate audit flagged an unresolved item; investigate locally without printing values.');
    process.exitCode=1;
  }else{
    console.log('Pattern and PDF extraction audit passed within stated scope; not a release authorization. Visual PDF/image review, font internals, history and external copies remain separate.');
  }
}catch{
  console.error('Aggregate audit could not finish. No file content or parser errors printed.');
  process.exitCode=1;
}
