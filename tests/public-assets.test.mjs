import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkPublicAssets } from '../scripts/check-public-assets.mjs';

async function fixture(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'public-assets-'));
  try { await fn(dir); } finally { await rm(dir, { recursive: true, force: true }); }
}
test('allows ordinary site assets', () => fixture(async dir => {
  await writeFile(join(dir, '.nojekyll'), '');
  await mkdir(join(dir, 'assets'));
  await writeFile(join(dir, 'assets', 'chart.svg'), '<svg/>');
  await checkPublicAssets(dir);
}));
test('rejects forbidden paths', () => fixture(async dir => {
  await mkdir(join(dir, 'edge_profile'));
  await writeFile(join(dir, '.env'), 'synthetic');
  await assert.rejects(checkPublicAssets(dir), /Forbidden public paths/);
}));
test('rejects symbolic links', () => fixture(async dir => {
  await writeFile(join(dir, 'index.html'), '');
  await symlink(join(dir, 'index.html'), join(dir, 'alias.html'));
  await assert.rejects(checkPublicAssets(dir), /alias.html/);
}));
for (const name of ['Login Data For Account', 'Secure Preferences', 'Web Data-journal', 'sample.db-wal', '000003.ldb', 'crash.dmp', 'CURRENT', 'MANIFEST-000001', 'Session_123', 'LOG.old']) {
  test('rejects isolated profile artifact: ' + name, () => fixture(async dir => {
    await mkdir(join(dir, 'assets'));
    await writeFile(join(dir, 'assets', name), 'synthetic');
    await assert.rejects(checkPublicAssets(dir), /Forbidden public paths/);
  }));
}
test('rejects .nojekyll directory', () => fixture(async dir => {
  await mkdir(join(dir, '.nojekyll'));
  await assert.rejects(checkPublicAssets(dir), /Forbidden public paths/);
}));
