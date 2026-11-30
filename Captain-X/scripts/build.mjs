import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', html: 'text/html; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp' };
const files = {};
async function collect(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const name = prefix + '/' + entry.name;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) { await collect(file, name); continue; }
    files[name] = [types[entry.name.split('.').pop()], (await readFile(file)).toString('base64')];
  }
}
await collect(path.join(root, 'public'));
const api = await readFile(path.join(root, 'server/community.mjs'), 'utf8');
const worker = await readFile(path.join(root, 'server/worker.mjs'), 'utf8');
const output = path.join(root, 'dist');
await mkdir(path.join(output, 'server'), { recursive: true });
await mkdir(path.join(output, '.openai'), { recursive: true });
await writeFile(path.join(output, 'server/index.js'), `const publicFiles = ${JSON.stringify(files)};\n${api}\n${worker}\n`);
await cp(path.join(root, '.openai/hosting.json'), path.join(output, '.openai/hosting.json'));
console.log('Built Captain X with ' + Object.keys(files).length + ' public files.');
