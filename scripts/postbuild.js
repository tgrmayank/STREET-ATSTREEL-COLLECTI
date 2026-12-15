/* Runs after `expo export -p web`: makes dist/ a complete offline PWA. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
if (!fs.existsSync(dist)) { console.error('dist/ not found. Run expo export first.'); process.exit(1); }

// make sure PWA files from public/ are in dist/
for (const f of ['manifest.json', 'icon-192.png', 'icon-512.png', '404.html', 'sw.js']) {
  const from = path.join(root, 'public', f);
  if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dist, f));
}

function walk(dir, base = '') {
  let out = [];
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name), rel = base ? base + '/' + name : name;
    if (fs.statSync(p).isDirectory()) out = out.concat(walk(p, rel)); else out.push(rel);
  }
  return out;
}

const files = walk(dist).filter((f) => f !== 'sw.js' && !f.endsWith('.map'));
const hash = crypto.createHash('md5');
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
const ver = hash.digest('hex').slice(0, 10);

const list = ['./', ...files];
let sw = fs.readFileSync(path.join(root, 'public', 'sw.js'), 'utf8');
sw = sw.replace('__VER__', ver).replace('__FILES__', JSON.stringify(list));
fs.writeFileSync(path.join(dist, 'sw.js'), sw);

// patch index.html
const ip = path.join(dist, 'index.html');
let html = fs.readFileSync(ip, 'utf8');
const head = [
  '<link rel="manifest" href="manifest.json">',
  '<meta name="theme-color" content="#06264a">',
  '<link rel="apple-touch-icon" href="icon-192.png">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="A1 Billing">',
  '<style>html,body,#root{height:100%;margin:0}body{overflow:hidden;background:#f1eee8}</style>',
].join('');
const reg = "<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}</script>";
if (!html.includes('rel="manifest"')) html = html.replace('</head>', head + '</head>');
if (!html.includes("serviceWorker")) html = html.replace('</body>', reg + '</body>');
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
fs.writeFileSync(ip, html);
console.log('PWA ready: ' + list.length + ' files cached, version ' + ver);
