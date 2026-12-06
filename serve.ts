// LANTERNFALL — serve.ts
// A tiny static server for local play: serves game/ at http://localhost:8080.
// Standard library only; run with `node serve.ts`.

import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_DIR = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const MIME: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
};

const server = createServer((req, res) => {
  const path = req.url === undefined ? '/' : req.url.split('?')[0];
  const file = join(GAME_DIR, path === '/' ? 'index.html' : path);
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

const PORT = Number(process.env.PORT || 8080);
server.listen(PORT, '127.0.0.1', () => {
  console.log(`LANTERNFALL at http://127.0.0.1:${PORT}/`);
});
