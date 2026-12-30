// Small web server for running DEXVERSE on a laptop. No packages needed.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getConfig, handleScan, MAX_BODY_BYTES } from './lib/scan.mjs';

const PUBLIC = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
};

function sendJson(res, status, json) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(json));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) chunks.push(chunk); // too big: keep reading, but stop storing
  }
  if (size > MAX_BODY_BYTES) return { tooBig: true };
  try {
    return { body: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
  } catch {
    return { body: null };
  }
}

async function sendFile(res, pathname) {
  // Only files inside /public can be opened, so .env can never be downloaded.
  const file = normalize(join(PUBLIC, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(PUBLIC + sep) || !TYPES[extname(file)]) return sendJson(res, 404, { error: 'Not found' });
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: 'Not found' });
  }
}

export function createApp(config) {
  return createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname === '/api/health' && req.method === 'GET') return sendJson(res, 200, { keyConfigured: Boolean(config.apiKey) });
      if (pathname === '/api/scan') {
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST' });
        const { body, tooBig } = await readBody(req);
        if (tooBig) return sendJson(res, 413, { error: 'This photo is too large.', code: 'TOO_BIG' });
        const { status, json } = await handleScan(body, config);
        return sendJson(res, status, json);
      }
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'Not allowed' });
      await sendFile(res, pathname);
    } catch {
      if (!res.headersSent) sendJson(res, 400, { error: 'Bad request' });
    }
  });
}

// Start only when run directly (node server.mjs), not when a test imports this file.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.loadEnvFile(fileURLToPath(new URL('.env', import.meta.url)));
  } catch {
    console.log('No .env file found.');
  }
  const config = getConfig();
  const port = Number(process.env.PORT) || 3000;
  const server = createApp(config);
  server.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Close the other server first.` : error.message);
    process.exit(1);
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`DEXVERSE is running: http://localhost:${port}`);
    console.log(config.apiKey ? 'Gemini key: found' : 'Gemini key: MISSING. Paste it in .env and restart.');
  });
}
