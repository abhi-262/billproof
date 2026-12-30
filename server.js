'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const assets = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/style.css': ['public/style.css', 'text/css; charset=utf-8'],
  '/app.js': ['public/app.js', 'text/javascript; charset=utf-8'],
  '/demo.js': ['public/demo.js', 'text/javascript; charset=utf-8'],
  '/reconcile.js': ['lib/reconcile.js', 'text/javascript; charset=utf-8']
};

function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end('Method not allowed');
  }
  const pathname = (req.url || '').split('?')[0];
  const asset = Object.hasOwn(assets, pathname) ? assets[pathname] : null;
  if (!asset) {
    res.writeHead(404);
    return res.end('Not found');
  }
  fs.readFile(path.join(__dirname, asset[0]), (error, content) => {
    if (error) {
      res.writeHead(500);
      return res.end('Unable to read asset');
    }
    res.writeHead(200, { 'Content-Type': asset[1], 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  http.createServer(handler).listen(port, host, () => {
    console.log('BillProof listening on http://' + host + ':' + port);
  });
}

module.exports = { handler };

