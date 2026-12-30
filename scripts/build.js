'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

let html = read('public/index.html');
html = html.replace('<link rel="stylesheet" href="/style.css">', '<style>\n' + read('public/style.css') + '\n</style>');
const scripts = ['lib/reconcile.js', 'public/demo.js', 'public/app.js'];
html = html.replace(/\s*<script defer src="\/(reconcile|demo|app)\.js"><\/script>/g, '');
const inline = scripts.map(file => '<script>\n' + read(file).replace(/<\/script/gi, '<\\/script') + '\n</script>').join('\n');
html = html.replace('</body>', inline + '\n</body>');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'billproof.html'), html);
console.log('Built dist/billproof.html');

