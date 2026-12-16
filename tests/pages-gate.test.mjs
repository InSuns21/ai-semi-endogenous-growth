import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { checkPagesEvidence } from '../scripts/check-pages-gate.mjs';
test('Pages gate rejects missing, incomplete or wrong-repository evidence',async()=>{
  const p=await mkdtemp(join(tmpdir(),'pages-gate-'));
  try{
    await mkdir(join(p,'plan_done'),{recursive:true});
    await mkdir(join(p,'plan/evidence'),{recursive:true});
    const d=join(p,'plan_done/REV-HYGIENE-01.md'),e=join(p,'plan/evidence/migration-security.md');
    await assert.rejects(checkPagesEvidence(p));
    await writeFile(d,'# REV-HYGIENE-01 test\n- [ ] incomplete\n');
    await writeFile(e,'判定対象: InSuns21/ai-semi-endogenous-growth\nNEW_REPOSITORY_GATE_PASS\n');
    await assert.rejects(checkPagesEvidence(p),/REV incomplete/);
    await writeFile(d,'# REV-HYGIENE-01 test\n- [x] complete\n');
    await writeFile(e,'判定対象: old/repository\nNEW_REPOSITORY_GATE_PASS\n');
    await assert.rejects(checkPagesEvidence(p),/Evidence not approved/);
    await writeFile(e,'判定対象: InSuns21/ai-semi-endogenous-growth\nNEW_REPOSITORY_GATE_PASS\n');
    await checkPagesEvidence(p);
  }finally{await rm(p,{recursive:true,force:true});}
});
