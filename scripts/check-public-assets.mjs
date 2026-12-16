import { lstat, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Defense in depth: the build must still copy only explicitly approved assets.
const blocked = /^(?:edge_profile|\.build_assets|node_modules|cookies(?:-journal)?|login data(?: for account)?(?:-journal)?|history(?:-journal)?|web data(?:-journal)?|local state|(?:secure )?preferences|sessions|session storage|local storage|indexeddb|leveldb|service worker|session_\d+|tabs_\d+|current|manifest-\d+|lock|log(?:\.old)?|\.env(?:\..*)?)$/i;
const suffix = /\.(?:db|sqlite3?|pem|key|p12|pfx|log|ldb|sst|dmp)(?:-journal|-wal|-shm)?$/i;
export async function checkPublicAssets(root) {
  const errors = [];
  async function walk(path, rel = '') {
    const stat = await lstat(path);
    if (stat.isSymbolicLink()) { errors.push(rel || '.'); return; }
    if (!stat.isDirectory()) { if (!stat.isFile()) errors.push(rel || '.'); return; }
    for (const name of await readdir(path)) {
      const child = rel ? rel + '/' + name : name;
      if (blocked.test(name) || suffix.test(name) || (name.startsWith('.') && !(rel === '' && name === '.nojekyll'))) {
        errors.push(child); continue;
      }
      const next = join(path, name);
      if (child === '.nojekyll' && !(await lstat(next)).isFile()) { errors.push(child); continue; }
      await walk(next, child);
    }
  }
  const absolute = resolve(root);
  if (!(await lstat(absolute)).isDirectory()) throw new Error('Public root must be a directory');
  await walk(absolute);
  if (errors.length) throw new Error('Forbidden public paths: ' + errors.join(', '));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await checkPublicAssets(process.argv[2] ?? 'dist');
  console.log('Public asset path check passed');
}
