import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// This anchor is the independent destination's root, not a source commit.
export const cleanRoot='c88791fedce89fddad8da06c30447d34f392af0f';
const forbidden=/(?:^|\/)(?:\.build_assets|edge_profile|\.env(?:\.[^/]*)?)(?:\/|$)/i;
const git=(repo,args)=>execFileSync('git',['--no-replace-objects','-C',repo,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:64*1024*1024});
export function checkCleanHistory(repo,expectedRoot=cleanRoot){
  if(git(repo,['rev-parse','--is-shallow-repository']).trim()!=='false')throw Error('Full history required');
  const roots=git(repo,['rev-list','--all','--max-parents=0']).trim().split(/\s+/).filter(Boolean);
  if(roots.length!==1||roots[0]!==expectedRoot)throw Error('Independent root mismatch');
  const commits=git(repo,['rev-list','--all']).trim().split(/\s+/).filter(Boolean);
  if(!commits.length)throw Error('No commits');
  for(const commit of commits){
    const paths=git(repo,['ls-tree','-r','--name-only','-z',commit]).split('\0').filter(Boolean);
    if(paths.some(p=>forbidden.test(p)))throw Error('Forbidden historical path');
  }
  return commits.length;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const count=checkCleanHistory(process.cwd());
    console.log('Independent history check passed: '+count+' reachable commits in fetched refs.');
  }catch{
    console.error('Independent history check failed. Full history and clean root/paths required.');
    process.exitCode=1;
  }
}
