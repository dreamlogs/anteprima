/* App shell versionata: nessun dato dell'utente è conservato nella cache. */
const VERSION='1.6.0', CACHE='dreamlogs-preview-v'+VERSION;
const INDEX='./index.html?v='+VERSION;
const FILES=[INDEX,...['style.css','model.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'].map(f=>'./'+f+'?v='+VERSION),...['ocr-tesseract.min.js','ocr-worker.min.js','tesseract-core-lstm.wasm.js','ita.traineddata.gz'].map(f=>'./'+f)];
const ROOT=new URL('./',self.registration.scope);
const urls=FILES.map(p=>new URL(p,ROOT).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dreamlogs-preview-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;if(req.mode==='navigate'){event.respondWith(caches.match(new URL(INDEX,ROOT).href,{cacheName:CACHE}).then(c=>c||fetch(req)));}else if(urls.includes(u.href)){event.respondWith(caches.match(req,{cacheName:CACHE}).then(c=>c||fetch(req)));}});
