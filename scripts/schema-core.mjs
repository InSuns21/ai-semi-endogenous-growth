import { lstat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

export function invariant(ok, message) {
  if (!ok) throw new Error(message);
}

// The schemas intentionally use only this JSON Schema subset. Unknown keywords fail closed.
export function validate(schema, value, at = '$') {
  const allowed = new Set(['$schema', 'type', 'properties', 'required', 'additionalProperties', 'items', 'minItems', 'uniqueItems', 'minLength', 'minimum', 'pattern', 'enum', 'const']);
  for (const key of Object.keys(schema)) invariant(allowed.has(key), 'Unsupported schema keyword: ' + key);
  const fail = () => { throw new Error('Schema violation at ' + at); };
  if ('const' in schema && value !== schema.const) fail();
  if (schema.enum && !schema.enum.includes(value)) fail();
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail();
    const props = schema.properties ?? {};
    for (const k of schema.required ?? []) if (!Object.hasOwn(value, k)) fail();
    for (const [k, v] of Object.entries(value)) {
      if (Object.hasOwn(props, k)) validate(props[k], v, at + '.' + k);
      else if (schema.additionalProperties === false) fail();
      else if (typeof schema.additionalProperties === 'object') validate(schema.additionalProperties, v, at + '.[entry]');
    }
  } else if (schema.type === 'array') {
    if (!Array.isArray(value) || value.length < (schema.minItems ?? 0)) fail();
    if (schema.uniqueItems && new Set(value.map(v => JSON.stringify(v))).size !== value.length) fail();
    for (const [i, v] of value.entries()) validate(schema.items, v, at + '[' + i + ']');
  } else if (schema.type === 'string') {
    if (typeof value !== 'string' || value.length < (schema.minLength ?? 0) || (schema.pattern && !new RegExp(schema.pattern).test(value))) fail();
  } else if (schema.type === 'integer') {
    if (!Number.isSafeInteger(value) || value < (schema.minimum ?? -Infinity)) fail();
  } else if (schema.type !== undefined) throw new Error('Unsupported schema type');
}

const number = '(?:0[1-9]|1[0-9]|2[0-8])';
const paths = [
  /^src\/labs\/0[1-7]\/(?:index\.html|app\.mjs|model\.mjs)$/,
  /^src\/labs\/engine\/(?:model|ode|ui)\.mjs$/,
  new RegExp('^content/lessons/' + number + '/(?:index\\.md|meta\\.json)$'),
  new RegExp('^content/exercises/' + number + '\\.(?:md|json)$'),
  new RegExp('^content/cards/' + number + '\\.json$'),
  /^content\/report\/(?:index\.md|model-answer\.md|rubric\.json)$/,
  /^evidence\/EVID-(?:CLASSICS|FRONTIER|PROD|LABOR|AI)\.json$/,
  new RegExp('^assets/figures/' + number + '/[A-Za-z0-9][A-Za-z0-9_-]*\\.(?:png|jpg|jpeg|webp)$')
];
export function allowedPath(path) {
  return typeof path === 'string' && paths.some(re => re.test(path)) && !path.includes('\n') && !path.includes('\r');
}
// All-or-nothing publication; only these 24 canonical inputs are eligible.
export const labCatalog=[
  ['ソロー・Jones成長シミュレーター',[2,5]],
  ['AI研究・特異点シミュレーター',[8,9,23]],
  ['計算資本・物理制約シミュレーター',[10,11,12]],
  ['自動化・労働所得シミュレーター',[13,14,16]],
  ['一般均衡・再分配シミュレーター',[17,18]],
  ['計量推定・TFPシミュレーター',[19,20,21,22,23]],
  ['多部門研究ネットワーク',[25,26,27]]
].map(([title,nums],i)=>{
  const id='LAB-0'+(i+1);
  return {id,title,lessonIds:nums.map(n=>'LEC-'+String(n).padStart(2,'0')),url:'labs/'+id+'/'};
});
export const labRuntimePaths=labCatalog.flatMap(l=>['app.mjs','model.mjs'].map(f=>['src/labs/'+l.id.slice(-2)+'/'+f,l.url+f])).concat(['model.mjs','ode.mjs','ui.mjs'].map(f=>['src/labs/engine/'+f,'labs/engine/'+f]));
export const labInputPaths=labCatalog.map(l=>'src/labs/'+l.id.slice(-2)+'/index.html').concat(labRuntimePaths.map(([p])=>p));
export function approvedLabs(manifest){
  const listed=Object.keys(manifest.files).filter(p=>p.startsWith('src/labs/'));
  if(!listed.length)return [];
  invariant(listed.length===labInputPaths.length&&labInputPaths.every(p=>Object.hasOwn(manifest.files,p)),'Partial or unexpected lab approval');
  return labCatalog;
}
export async function readRegular(root, path) {
  const parts = path.split('/');
  invariant(parts.every(x => x && x !== '.' && x !== '..' && !x.includes('\\')), 'Unsafe path');
  let current = root;
  for (const [i, part] of parts.entries()) {
    current = join(current, part);
    const stat = await lstat(current);
    invariant(!stat.isSymbolicLink() && (i === parts.length - 1 ? stat.isFile() : stat.isDirectory()), 'Non-regular input');
  }
  return readFile(current);
}
export async function loadApproved(root, manifest) {
  const data = new Map();
  for (const [path, digest] of Object.entries(manifest.files)) {
    invariant(allowedPath(path), 'Input outside permitted content paths');
    const bytes = await readRegular(root, path);
    invariant(createHash('sha256').update(bytes).digest('hex') === digest, 'Unapproved input change: ' + path);
    data.set(path, bytes);
  }
  return data;
}
export function httpsUrl(value) {
  invariant(typeof value === 'string' && !/[\s\u0000-\u001f\u007f]/u.test(value), 'Invalid external URL');
  const url = new URL(value);
  invariant(url.protocol === 'https:' && !url.username && !url.password, 'Only credential-free HTTPS links allowed');
  return url.href;
}
export function uniqueIds(items) {
  const ids = new Set();
  for (const {id} of items) {
    invariant(!ids.has(id), 'Duplicate stable ID: ' + id);
    ids.add(id);
  }
  return ids;
}
export function checkDag(items) {
  const byId = new Map(items.map(x => [x.id, x]));
  const visiting = new Set(), done = new Set();
  function visit(id) {
    if (done.has(id) || !byId.has(id)) return;
    invariant(!visiting.has(id), 'Prerequisite cycle: ' + id);
    visiting.add(id);
    for (const dep of byId.get(id).prerequisites) visit(dep);
    visiting.delete(id); done.add(id);
  }
  for (const id of byId.keys()) visit(id);
}
