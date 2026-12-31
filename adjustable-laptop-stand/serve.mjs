#!/usr/bin/env node
// Static server for the preview page: node serve.mjs [--port 5173] [--no-open] [--root DIR]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const root = args.includes('--root') ? resolve(args[args.indexOf('--root') + 1]) : fileURLToPath(new URL('.', import.meta.url));
if (!existsSync(join(root, 'node_modules', 'manifold-3d')) || !existsSync(join(root, 'node_modules', 'three'))) {
  console.error('Missing packages. Run `npm install` in this folder first.');
  process.exit(1);
}
let port = Number(args[args.indexOf('--port') + 1]) || 5173;
const open = !args.includes('--no-open');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.wasm': 'application/wasm', '.json': 'application/json', '.stl': 'model/stl', '.png': 'image/png' };

const server = createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path));
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep)) { res.writeHead(403).end(); return; }
    if (!(await stat(file)).isFile()) throw new Error();
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end('Not found'); }
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { port++; server.listen(port, '127.0.0.1'); } else throw e;
});
server.on('listening', () => {
  const url = `http://localhost:${port}/`;
  console.log(`Laptop stand preview: ${url}  (Ctrl+C to stop)`);
  if (open) {
    const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
    const a = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
    spawn(cmd, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  }
});
server.listen(port, '127.0.0.1');
