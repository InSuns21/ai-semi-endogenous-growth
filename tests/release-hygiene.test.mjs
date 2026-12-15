import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { countTrackedProfiles, checkReleaseHygiene } from '../scripts/check-release-hygiene.mjs';

async function fixture(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'release-hygiene-'));
  try {
    const git = (...args) => execFileSync('git', ['-C', dir, ...args], { stdio: 'pipe' });
    git('init', '-q');
    const dist = join(dir, 'dist');
    await mkdir(dist);
    await writeFile(join(dist, 'index.html'), '<p>synthetic</p>');
    await fn(dir, dist, git);
  } finally { await rm(dir, { recursive: true, force: true }); }
}

test('counts tracked profile paths without matching unrelated substrings', () => {
  assert.equal(countTrackedProfiles(['.build_assets/edge_profile/Default/Cookies', 'nested/EDGE_PROFILE/a', 'edge_profile', 'edge_profile_notes.md', 'public/index.html']), 3);
});
test('accepts a clean tracked tree and ordinary dist', () => fixture(async (dir, dist, git) => {
  await writeFile(join(dir, 'README.md'), 'synthetic');
  git('add', 'README.md');
  await checkReleaseHygiene(dir, dist);
}));
test('blocks tracked profiles even if gitignored and absent from dist', () => fixture(async (dir, dist, git) => {
  await mkdir(join(dir, '.build_assets', 'edge_profile'), { recursive: true });
  await writeFile(join(dir, '.build_assets', 'edge_profile', 'dummy'), 'synthetic');
  await writeFile(join(dir, '.gitignore'), '/.build_assets/\n');
  git('add', '-f', '.build_assets/edge_profile/dummy');
  await assert.rejects(checkReleaseHygiene(dir, dist), /1 tracked browser-profile path/);
}));
test('rejects forbidden dist assets even when git index is clean', () => fixture(async (dir, dist) => {
  await writeFile(join(dist, 'Cookies'), 'synthetic');
  await assert.rejects(checkReleaseHygiene(dir, dist), /Forbidden public paths/);
}));
test('rejects a missing dist', () => fixture(async (dir) => {
  await assert.rejects(checkReleaseHygiene(dir, join(dir, 'missing')));
}));
test('rejects a directory outside a Git repository', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'no-repo-'));
  try { await assert.rejects(checkReleaseHygiene(dir, dir)); }
  finally { await rm(dir, { recursive: true, force: true }); }
});
