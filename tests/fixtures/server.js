// Tiny static server for the Desktop smoke tests, so they do not need the internet.
// Serves tests/fixtures/site on http://localhost:<port>. Started by Playwright
// (see `webServer` in playwright.config.js) or by hand: node tests/fixtures/server.js
// sitemap.xml has {{ORIGIN}} replaced with the address the request used.
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, 'site');
const port = Number(process.env.OOBEE_TEST_PORT || 4173);
const types = { '.html': 'text/html; charset=utf-8', '.xml': 'application/xml; charset=utf-8' };

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const name = urlPath === '/' ? 'index.html' : path.basename(urlPath);
    const file = path.join(root, name); // basename only: no path traversal
    fs.readFile(file, 'utf8', (err, body) => {
      if (err) {
        res.writeHead(404, { 'content-type': 'text/plain' });
        return res.end('Not found');
      }
      const origin = `http://${req.headers.host}`;
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'text/plain' });
      res.end(body.replace(/\{\{ORIGIN\}\}/g, origin));
    });
  })
  .listen(port, '127.0.0.1', () => console.log(`Test site on http://localhost:${port}`));
