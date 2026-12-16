import { lstat, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkCleanHistory } from './check-clean-history.mjs';
const repository='InSuns21/ai-semi-endogenous-growth';
async function regular(root,rel){
  let path=root;
  const parts=rel.split('/');
  for(const [i,part] of parts.entries()){
    path=join(path,part);
    const st=await lstat(path);
    if(st.isSymbolicLink()||(i===parts.length-1?!st.isFile():!st.isDirectory()))throw Error('Invalid gate file');
  }
  return readFile(path,'utf8');
}
export async function checkPagesEvidence(root){
  const [done,evidence]=await Promise.all([
    regular(root,'plan_done/REV-HYGIENE-01.md'),
    regular(root,'plan/evidence/migration-security.md')
  ]);
  if(!done.startsWith('# REV-HYGIENE-01 ')||!/^-\s+\[x\]/m.test(done)||/^-\s+\[ \]/m.test(done))throw Error('REV incomplete');
  if(!evidence.includes('判定対象: '+repository)||!/^NEW_REPOSITORY_GATE_PASS$/m.test(evidence))throw Error('Evidence not approved for repository');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    if(process.env.GITHUB_REPOSITORY&&process.env.GITHUB_REPOSITORY!==repository)throw Error('Incorrect repository');
    await checkPagesEvidence(process.cwd());
    checkCleanHistory(process.cwd());
    console.log('New repository Pages gate passed; content and dist must also pass.');
  }catch{
    console.error('Pages gate failed: missing approval or independent clean history.');
    process.exitCode=1;
  }
}
