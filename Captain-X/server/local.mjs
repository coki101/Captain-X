import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { communityApi } from './community.mjs';
import { openCommunityDatabase } from './database.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = path.join(root, 'public');
const dataDir = process.env.CAPTAIN_DATA_DIR || path.join(root, 'data');
mkdirSync(dataDir, { recursive: true });
const db = openCommunityDatabase(path.join(dataDir, 'community.sqlite'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || '0.0.0.0';
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 2048) { res.writeHead(413); return res.end(); }
        chunks.push(chunk);
      }
      const result = await communityApi(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), db);
      res.writeHead(result.status, Object.fromEntries(result.headers));
      return res.end(Buffer.from(await result.arrayBuffer()));
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    const pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = path.resolve(publicDir, '.' + pathname);
    if (!file.startsWith(publicDir + path.sep)) { res.writeHead(404); return res.end(); }
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    const missing = ['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code);
    if (!missing) console.error(error.message);
    res.writeHead(missing ? 404 : 500);
    res.end(missing ? 'Page not found' : 'Service unavailable');
  }
}).listen(port, host, () => console.log('Captain X is ready at http://localhost:' + port));
