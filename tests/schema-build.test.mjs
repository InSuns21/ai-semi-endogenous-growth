import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, cp, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { verifyReaderBrowser } from './render-browser-helper.mjs';
const source=fileURLToPath(new URL('../',import.meta.url));
test('isolated synthetic build: HTML+MathML, stable anchors, hidden answer, indexes, fail closed',async t=>{
  const root=await mkdtemp(join(tmpdir(),'schema-build-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const p of ['scripts/build.mjs','src/render/page.mjs','public/assets/reader.css','public/assets/reader.js','scripts/schema-core.mjs','scripts/check-public-assets.mjs','scripts/check-release-hygiene.mjs','schemas','node_modules/katex','node_modules/marked','node_modules/commander']){
    await mkdir(dirname(join(root,p)),{recursive:true});
    await cp(join(source,p),join(root,p),{recursive:true});
  }
  assert.equal(spawnSync('git',['init','-q',root]).status,0);
  const files={};
  async function input(path,value,approved=true){
    const text=typeof value==='string'?value:JSON.stringify(value);
    await mkdir(dirname(join(root,path)),{recursive:true});
    await writeFile(join(root,path),text);
    if(approved) files[path]=createHash('sha256').update(text).digest('hex');
  }
  await input('content/lessons/01/meta.json',{id:'LEC-01',title:'合成教材',summary:'試験用',prerequisites:[],objectives:['確認'],legacyRefs:[],sourceIds:['SYNTH'],status:'draft',revision:1,terms:[{term:'合成',definition:'テスト',sectionId:'model'}]});
  await input('content/lessons/01/index.md','## モデル {#model}\n\n$x^2$\n\n$$\n\\frac{1}{2}\n$$\n\n<script>alert(1)</script>\n\n[節](#model)\n\n| 仮定 | 変数 | 制約 | 結果 | 備考 |\n|---|---|---|---|---|\n| a | b | c | d | e |\n');
  await input('content/exercises/01.json',{lessonId:'LEC-01',status:'draft',revision:1,sourceIds:[],items:[{id:'EX-01-01',questionSection:'q1',answerSection:'a1',basisSection:'model',legacyRefs:[],kind:'calculation'}]});
  await input('content/exercises/01.md','## 問題 {#q1}\n\n問題\n\n## 解答 {#a1}\n\n解答\n');
  await input('content/cards/01.json',{lessonId:'LEC-01',status:'draft',revision:1,sourceIds:[],items:[{id:'CARD-01-01',question:'問い $x^2$',answer:'答え',basisSection:'model'},{id:'CARD-01-02',question:'次の問い',answer:'次の答え',basisSection:'model'}]});
  await input('evidence/EVID-CLASSICS.json',{records:[{id:'SYNTH',title:'合成出典',url:'https://example.org/test',reviewStatus:'synthetic'},{id:'PRIVATE',title:'SYNTHETIC_UNAPPROVED',url:'https://example.org/no'}]});
  await input('unlisted.txt','SYNTHETIC_UNAPPROVED',false);
  const manifest=()=>input('content/index.json',{schemaVersion:1,files,sourceIds:['SYNTH']},false);
  await manifest();
  const run=()=>spawnSync(process.execPath,[join(root,'scripts/build.mjs')],{cwd:root,encoding:'utf8'});
  const success=run();
  assert.equal(success.status,0,success.stderr);
  const html=await readFile(join(root,'dist/lessons/LEC-01/index.html'),'utf8');
  assert.match(html,/<math[\s>]/);
  assert.match(html,/class="katex-display"/);
  assert.match(html,/id="model"/);
  assert.match(html,/https:\/\/example\.org\/test/);
  assert.doesNotMatch(html,/<script>/);
  assert.match(html,/aria-label="ページ内目次"/);
  assert.match(html,/class="table-scroll"/);
  assert.match(html,/<th scope="col">/);
  assert.match(html,/assets\/reader\.css/);
  const ex=await readFile(join(root,'dist/exercises/LEC-01/index.html'),'utf8');
  assert.match(ex,/<details><summary>詳細解答<\/summary><h2 id="a1">/);
  const index=JSON.parse(await readFile(join(root,'dist/index.json'),'utf8'));
  assert.equal(index.lessons.length,28);
  assert.equal(index.lessons[1].status,'planned');
  assert.equal(index.cards[0].items[0].id,'CARD-01-01');
  assert.equal(index.terms[0].sectionId,'model');
  assert.equal(index.sources.length,1);
  assert.doesNotMatch(JSON.stringify(index),/SYNTHETIC_UNAPPROVED/);
  assert.deepEqual((await readdir(join(root,'dist'))).sort(),['.nojekyll','assets','cards','exercises','index.html','index.json','lessons']);
  const deck=await readFile(join(root,'dist/cards/LEC-01/index.html'),'utf8');
  assert.match(deck,/id="CARD-01-02"/);
  assert.match(deck,/<math[\s>]/);
  await verifyReaderBrowser(join(root,'dist'),t);
  await input('assets/figures/01/fake.png','<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  await manifest();
  assert.notEqual(run().status,0);
  delete files['assets/figures/01/fake.png'];
  await manifest();
  await input('content/lessons/01/index.md','changed without reapproval',false);
  assert.notEqual(run().status,0);
  assert.equal(await readFile(join(root,'dist/lessons/LEC-01/index.html'),'utf8'),html);
  await input('content/lessons/01/index.md','## モデル {#model}\n\n[危険](javascript:alert%281%29)');
  await manifest();
  assert.notEqual(run().status,0);
});

test('lab HTML body rejects executable, unapproved and broken elements',async()=>{
  const {parseLabBody}=await import('../src/render/page.mjs');
  const wrap=body=>'<main><h1>LAB-01 test（開発用）</h1>'+body+'</main>';
  const body='<p>条件</p><div id="lab"></div><noscript>JSが必要です</noscript>';
  assert.equal(parseLabBody(wrap(body),'LAB-01','test'),body);
  for(const bad of ['<img src=x onerror=alert(1)>','<a href="https://evil.example/">x</a>','<div id="x" onclick="x()">x</div>','<script>x</script>','<p>x</h2>','<a href="#missing">x</a>','<div id="x"></div><div id="x"></div>','<p><svg></svg></p>'])
    assert.throws(()=>parseLabBody(wrap(bad),'LAB-01','test'));
});
