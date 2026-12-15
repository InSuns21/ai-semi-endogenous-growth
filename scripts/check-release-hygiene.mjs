import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPublicAssets } from './check-public-assets.mjs';

// Scope: tracked profile directories, not a general secret scanner.
export function countTrackedProfiles(paths) {
  return paths.filter(path => /(?:^|\/)edge_profile(?:\/|$)/i.test(path)).length;
}

export async function checkReleaseHygiene(repository, publicRoot) {
  const paths = execFileSync('git', ['-C', repository, 'ls-files', '-z'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024,
  }).split('\0').filter(Boolean);
  const profileCount = countTrackedProfiles(paths);
  if (profileCount) {
    throw new Error(`Release blocked: ${profileCount} tracked browser-profile path(s).`);
  }
  await checkPublicAssets(publicRoot);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Run from the repository root after building dist and before uploading it.
  // No success here implies approval of historical exposure or a content audit.
  try {
    await checkReleaseHygiene(process.cwd(), resolve(process.argv[2] ?? 'dist'));
    console.log('Release path preflight passed; history and content review still required.');
  } catch {
    // Do not log arbitrary path names, git output or sensitive file contents.
    console.error('Release path preflight failed. Check tracked browser profiles and public output locally.');
    process.exitCode = 1;
  }
}
