import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkCleanHistory } from '../scripts/check-clean-history.mjs';
const git=(p,...a)=>execFileSync('git',['-C',p,...a],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
async function fixture(fn){
  const p=await mkdtemp(join(tmpdir(),'clean-root-'));
  try{
    git(p,'init','-q','-b','main');git(p,'config','user.name','test');git(p,'config','user.email','test@example.invalid');
    await writeFile(join(p,'README.md'),'synthetic\n');git(p,'add','.');git(p,'commit','-qm','root');
    await fn(p,git(p,'rev-parse','HEAD'));
  }finally{await rm(p,{recursive:true,force:true});}
}
test('accepts independent clean root, rejects unrelated root',()=>fixture(async(p,root)=>{
  assert.equal(checkCleanHistory(p,root),1);
  assert.throws(()=>checkCleanHistory(p,'0'.repeat(40)),/root mismatch/);
}));
test('rejects forbidden path even after deletion on other branch',()=>fixture(async(p,root)=>{
  git(p,'switch','-qc','other');
  await mkdir(join(p,'.build_assets'));
  await writeFile(join(p,'.build_assets','synthetic.txt'),'fixture');
  git(p,'add','.');git(p,'commit','-qm','synthetic');
  git(p,'rm','-qr','.build_assets');git(p,'commit','-qm','remove');
  git(p,'switch','-q','main');
  assert.throws(()=>checkCleanHistory(p,root),/Forbidden historical path/);
}));
