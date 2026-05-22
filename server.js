const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT        = 3456;
const DB_FILE     = path.join(__dirname, 'passages.json');
const ESSAYS_FILE = path.join(__dirname, 'essays.json');
const INDEX_FILE  = path.join(__dirname, 'index.html');

function readFile(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return []; }
}

function writeFile(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

const readDB     = () => readFile(DB_FILE);
const writeDB    = d  => writeFile(DB_FILE, d);
const readEssays = () => readFile(ESSAYS_FILE);
const writeEssays= d  => writeFile(ESSAYS_FILE, d);

const server = http.createServer((req, res) => {
  const url    = req.url.split('?')[0];
  const method = req.method;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  // ── serve index.html ──────────────────────────────────────────────────────
  if (method === 'GET' && (url === '/' || url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(fs.readFileSync(INDEX_FILE));
    return;
  }

  // ── GET /api/passages ─────────────────────────────────────────────────────
  if (method === 'GET' && url === '/api/passages') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(readDB()));
    return;
  }

  // ── POST /api/passages  (create or update) ────────────────────────────────
  if (method === 'POST' && url === '/api/passages') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const passage = JSON.parse(body);
        const all = readDB();
        const idx = all.findIndex(p => p.id === passage.id);
        if (idx >= 0) all[idx] = passage; else all.unshift(passage);
        writeDB(all);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(passage));
      } catch {
        res.writeHead(400); res.end('Bad JSON');
      }
    });
    return;
  }

  // ── DELETE /api/passages/:id ──────────────────────────────────────────────
  const delMatch = url.match(/^\/api\/passages\/(.+)$/);
  if (method === 'DELETE' && delMatch) {
    const id  = decodeURIComponent(delMatch[1]);
    const all = readDB().filter(p => p.id !== id);
    writeDB(all);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  // ── GET /api/essays ───────────────────────────────────────────────────────
  if (method === 'GET' && url === '/api/essays') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(readEssays()));
    return;
  }

  // ── POST /api/essays ──────────────────────────────────────────────────────
  if (method === 'POST' && url === '/api/essays') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const essay = JSON.parse(body);
        const all = readEssays();
        const idx = all.findIndex(e => e.id === essay.id);
        if (idx >= 0) all[idx] = essay; else all.unshift(essay);
        writeEssays(all);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(essay));
      } catch {
        res.writeHead(400); res.end('Bad JSON');
      }
    });
    return;
  }

  // ── DELETE /api/essays/:id ────────────────────────────────────────────────
  const delEssayMatch = url.match(/^\/api\/essays\/(.+)$/);
  if (method === 'DELETE' && delEssayMatch) {
    const id  = decodeURIComponent(delEssayMatch[1]);
    const all = readEssays().filter(e => e.id !== id);
    writeEssays(all);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  IELTS Practice running at  http://localhost:${PORT}\n`);
});
