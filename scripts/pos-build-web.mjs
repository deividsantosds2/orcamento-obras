// Depois do "expo export --platform web": transforma o site em app instalável e que funciona sem internet.
// Uso: node scripts/pos-build-web.mjs dist
import { readFileSync, writeFileSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const dist = process.argv[2] ?? 'dist';
const BASE = '/orcamento-obras/';

function arquivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}

const cabecalho = `
<link rel="manifest" href="${BASE}manifest.webmanifest">
<link rel="apple-touch-icon" href="${BASE}apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Orçamentos">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<script>if ('serviceWorker' in navigator) { addEventListener('load', () => navigator.serviceWorker.register('${BASE}sw.js', { scope: '${BASE}' })); }</script>
`;
const indexPath = join(dist, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (!html.includes('manifest.webmanifest')) html = html.replace('</head>', `${cabecalho}</head>`);
html = html.replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"');
writeFileSync(indexPath, html);
copyFileSync(indexPath, join(dist, '404.html')); // links diretos no GitHub Pages
writeFileSync(join(dist, '.nojekyll'), ''); // senão o GitHub Pages esconde a pasta _expo

const lista = arquivos(dist)
  .map((p) => relative(dist, p).split('\\').join('/'))
  .filter((p) => !['sw.js', '404.html', '.nojekyll', 'metadata.json'].includes(p));
const versao = createHash('sha256').update(lista.map((p) => p + statSync(join(dist, p)).size).join('|') + html).digest('hex').slice(0, 12);

const sw = `// Gerado no build. Guarda o app no aparelho para funcionar sem internet.
const CACHE = 'orcamentos-${versao}';
const BASE = '${BASE}';
const ARQUIVOS = ${JSON.stringify(['', ...lista].map((p) => BASE + p))};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // páginas: tenta a rede (pega versão nova) e, sem internet, usa a guardada
    e.respondWith(fetch(req).catch(() => caches.match(BASE + 'index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req).then((resp) => {
    if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
    return resp;
  })));
});
`;
writeFileSync(join(dist, 'sw.js'), sw);
console.log(`ok: ${lista.length} arquivos no cache, versão ${versao}`);
