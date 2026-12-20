import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { allowedPath, loadApproved, validate, uniqueIds, checkDag, httpsUrl, approvedLabs, labInputPaths, labRuntimePaths } from '../scripts/schema-core.mjs';

test('only explicit new content paths are eligible', () => {
  for (const p of ['content/lessons/01/index.md','content/exercises/28.json','content/cards/02.json','evidence/EVID-AI.json','assets/figures/01/chart.png']) assert.equal(allowedPath(p),true,p);
  for (const p of ['.git/config','edge_profile/Default/Cookies','README.md','content/lessons/01/../../x.md','content/lessons/29/index.md','assets/figures/01/active.svg','content/exercises/01.md\n','/content/cards/01.json']) assert.equal(allowedPath(p),false,p);
});
test('exact hash and symlink rejection; unlisted inputs are not read', async t => {
  const root=await mkdtemp(join(tmpdir(),'schema-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(join(root,'content/cards'),{recursive:true});
  await writeFile(join(root,'content/cards/01.json'),'{}');
  await writeFile(join(root,'unlisted-secret.txt'),'SYNTHETIC');
  const hash=createHash('sha256').update('{}').digest('hex');
  const path='content/cards/01.json';
  assert.deepEqual([...await loadApproved(root,{files:{[path]:hash}})].map(([p])=>p),[path]);
  await assert.rejects(loadApproved(root,{files:{[path]:'0'.repeat(64)}}),/Unapproved/);
  await assert.rejects(loadApproved(root,{files:{'unlisted-secret.txt':hash}}),/outside/);
  await symlink(join(root,path),join(root,'content/cards/02.json'));
  await assert.rejects(loadApproved(root,{files:{'content/cards/02.json':hash}}),/Non-regular/);
});
test('schema required fields, extra fields, patterns and unknown keywords',()=>{
  const s={type:'object',required:['id'],properties:{id:{type:'string',pattern:'^LEC-[0-9]{2}$'}},additionalProperties:false};
  validate(s,{id:'LEC-01'});
  for(const x of [{},{id:'bad'},{id:'LEC-01',extra:1}]) assert.throws(()=>validate(s,x),/Schema violation/);
  assert.throws(()=>validate({type:'string',format:'uri'},'x'),/Unsupported/);
});
test('stable IDs, dependency cycles and external URL policy',()=>{
  assert.throws(()=>uniqueIds([{id:'a'},{id:'a'}]),/Duplicate/);
  assert.throws(()=>checkDag([{id:'a',prerequisites:['b']},{id:'b',prerequisites:['a']}]),/cycle/);
  checkDag([{id:'a',prerequisites:['b']},{id:'b',prerequisites:[]}]);
  assert.equal(httpsUrl('https://example.org/x'),'https://example.org/x');
  for(const x of ['javascript:alert(1)','http://example.org','https://user:pass@example.org','https://example.org/\n']) assert.throws(()=>httpsUrl(x));
});

test('all seven lab pages and 17 modules require an exact complete approval set',()=>{
  assert.equal(labInputPaths.length,24);assert.equal(new Set(labRuntimePaths.map(x=>x[1])).size,17);
  const files=Object.fromEntries(labInputPaths.map(p=>[p,'0'.repeat(64)]));
  assert.ok(labInputPaths.every(allowedPath));assert.equal(approvedLabs({files}).length,7);assert.deepEqual(approvedLabs({files:{}}),[]);
  for(const p of labInputPaths){const partial={...files};delete partial[p];assert.throws(()=>approvedLabs({files:partial}),/Partial/);}
  for(const p of ['src/labs/08/app.mjs','src/labs/01/README.md','src/labs/engine/example.mjs','src/labs/01/data.svg']){
    assert.equal(allowedPath(p),false);assert.throws(()=>approvedLabs({files:{...files,[p]:'0'.repeat(64)}}),/unexpected/);
  }
});
