// Local CSS-only development host. No directory listing, writes or proxying.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { assertSafeOutput, ROOT, DEV_ROOT } = require('./build.cjs');
const tools = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/build-tools.json'), 'utf8'));
const HOST = tools.development.host;
const PORT = tools.development.port;
const ORIGIN = `http://${HOST}:${PORT}`;
const FILES = Object.freeze({
  '/NAGT.Dev.theme.css': 'NAGT.Dev.theme.css',
  '/backend/naat.v3.css': 'backend/naat.v3.css'
});
// These two served files contain public defaults only. Personal Hybrid and
// QuickCSS files are deliberately never exposed over HTTP, including loopback.
const ALLOWED_ORIGINS = new Set(['https://discord.com', 'https://canary.discord.com', 'https://ptb.discord.com', 'null', ORIGIN]);

function createServer() {
  return http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Vary', 'Origin');
    const requestOrigin = req.headers.origin;
    if (requestOrigin && !ALLOWED_ORIGINS.has(requestOrigin)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Origin not allowed\n');
      return;
    }
    if (requestOrigin) res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method not allowed\n');
      return;
    }
    // Require an exact allowlisted URL: no query strings, decoded traversal,
    // absolute-form URLs, redirects, arbitrary path overrides, or indexes.
    if (!Object.hasOwn(FILES, req.url)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found\n');
      return;
    }
    try {
      const full = assertSafeOutput(`${DEV_ROOT}/${FILES[req.url]}`);
      const css = fs.readFileSync(full);
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Content-Length': css.length });
      console.log(`CSS ${req.method} ${req.url} 200`);
      res.end(req.method === 'HEAD' ? undefined : css);
    } catch (error) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Development CSS unavailable. Run node scripts/build.cjs --dev.\n');
    }
  });
}

function startServer() {
  const server = createServer();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, HOST, () => {
      server.removeListener('error', reject);
      resolve(server);
    });
  });
}

if (require.main === module) {
  if (process.argv.length !== 2) {
    console.error('Usage: node scripts/dev-server.cjs. Host, port and paths are fixed.');
    process.exitCode = 1;
  } else {
    startServer().then(server => {
      console.log(`NAGT development CSS listening at ${ORIGIN} (loopback only).`);
      console.log('Keep this server running during development-theme tests. Ctrl+C stops it.');
      for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
    }).catch(error => {
      console.error(`Unable to start the local CSS server: ${error.message}`);
      process.exitCode = 1;
    });
  }
}
module.exports = { HOST, PORT, ORIGIN, FILES, ALLOWED_ORIGINS, createServer, startServer };
