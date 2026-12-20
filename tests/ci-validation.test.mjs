import test from 'node:test';
import assert from 'node:assert/strict';
import { checkTasks, checkIndex, secretKind } from '../scripts/validate.mjs';
import { readFile } from 'node:fs/promises';
const tasks=JSON.parse(await readFile(new URL('../plan/tasks.json',import.meta.url),'utf8'));
const locations=()=>new Map(tasks.map(t=>[t.id,['plan']]));
test('task ledger accepts planned work; rejects unknown dependency, cycle, duplicate state and fake completion',()=>{
  assert.doesNotThrow(()=>checkTasks(tasks,locations()));
  const loc=locations();loc.set('INFRA-CI',['plan','plan_done']);assert.throws(()=>checkTasks(tasks,loc),/exactly one/);
  const loc2=locations();loc2.set('INFRA-CI',['plan_done']);assert.throws(()=>checkTasks(tasks,loc2),/Unmet dependency/);
  const changed=structuredClone(tasks);changed[0].depends=['INFRA-CI'];assert.throws(()=>checkTasks(changed,locations()),/cycle/);
  changed[0].depends=['NOT-REGISTERED'];assert.throws(()=>checkTasks(changed,locations()),/Unknown/);
  assert.throws(()=>checkTasks([...tasks,tasks[0]],locations()),/duplicate/);
});
test('secret indicators reject synthetic examples without exposing matches',()=>{
  assert.equal(secretKind('AK'+'IA'+'Z'.repeat(16)),'AWS access key');
  assert.equal(secretKind('gh'+'p_'+'z'.repeat(36)),'GitHub token');
  assert.equal(secretKind('-----BEGIN '+'PRIVATE KEY-----'),'private key');
  assert.equal(secretKind('https://example.org/research'),null);
});
test('generated index rejects planned URL, duplicate IDs and unapproved sources',()=>{
  const manifest={files:{},sourceIds:[]};
  const idx={schemaVersion:1,lessons:Array.from({length:28},(_,i)=>({id:'LEC-'+String(i+1).padStart(2,'0'),status:'planned',url:null})),exercises:[],cards:[],terms:[],sources:[],report:null};
  assert.doesNotThrow(()=>checkIndex(idx,manifest));
  const bad=structuredClone(idx);bad.lessons[0].url='lessons/LEC-01/';assert.throws(()=>checkIndex(bad,manifest),/Planned/);
  const dup=structuredClone(idx);dup.lessons[1].id=dup.lessons[0].id;assert.throws(()=>checkIndex(dup,manifest),/Duplicate/);
  const extra=structuredClone(idx);extra.sources.push({id:'extra',url:'https://example.org/'});assert.throws(()=>checkIndex(extra,manifest),/source mismatch/);
});

test('generated lab catalog cannot advertise unapproved labs',()=>{
  const index={schemaVersion:1,lessons:Array.from({length:28},(_,i)=>({id:'LEC-'+String(i+1).padStart(2,'0'),status:'planned',url:null})),exercises:[],cards:[],terms:[],sources:[],report:null,labs:[{id:'LAB-01',url:'labs/LAB-01/'}]};
  assert.throws(()=>checkIndex(index,{files:{},sourceIds:[]}),/lab catalog mismatch/);
});
