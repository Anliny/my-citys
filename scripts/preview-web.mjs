import console from 'node:console';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import process from 'node:process';
import { buildDirectory } from './prepare-wechat.mjs';

const root = join(buildDirectory(process.argv[2]), 'web-mobile');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
};
// 只服务所选构建中的普通文件，不开放工程目录、日志、构建参考值或本地配置。
const files = new Map();
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (entry.isFile()) {
    const file = join(entry.parentPath, entry.name);
    files.set(file.slice(root.length).replaceAll('\\', '/'), file);
  }
}
if (!files.has('/index.html')) throw new Error('此批次没有 Web Mobile 入口');
const port = Number(process.argv[3] ?? 7457);
createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/favicon.ico' && !files.has(path)) return res.writeHead(204).end();
  const file = files.get(path === '/' ? '/index.html' : path);
  if (!file || req.method !== 'GET') return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  res.end(readFileSync(file));
}).listen(port, '127.0.0.1', () =>
  console.log(`Web Mobile ${process.argv[2]} http://127.0.0.1:${port}/`),
);
