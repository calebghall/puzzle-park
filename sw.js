/* Puzzle Park service worker: precaches the whole site so every game plays offline.
   Bump VERSION whenever any file changes so installed copies refresh. */
const VERSION='pp-v1.4.100';
const SHELL=['./','index.html','print.html','lanterns.html','path.html','flower-patch.html','acorn-stash.html','word-garden.html','number-playground.html','water-works.html','pigeon-plotter.html','pond-boats.html','squirrel-tricks.html','campsite-control.html','pollinator-parade.html','lilypad-landing.html','new-puzzles.html','jumble-gym.html','wildlife-x-ing.html',
  'CHANGELOG.md','css/common.css','css/print.css',
  'js/art.js','js/common.js','js/game-content.js','js/legal.js','js/pwa.js','js/wordgarden-dict.js','js/pigeon-core.js','js/pigeon-daily.js','js/pigeon-worker.js','js/squirrel-core.js','js/squirrel-daily.js','js/squirrel-worker.js','js/jumble-core.js','js/jumble-dict.js','js/jumble-worker.js','js/campsite-control-core.js','js/wildlife-x-ing-core.js',
  'images/favicon.svg','images/favicon-32.png','images/apple-touch-icon.png','images/icon-192.png','images/icon-512.png','images/icon-maskable-512.png',
  'manifest.webmanifest'];
const FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(VERSION).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pp-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

/* stale-while-revalidate: answer from cache at once, refresh it in the background */
const swr=async(req,opts)=>{
  const c=await caches.open(VERSION),hit=await c.match(req,opts);
  const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>null);
  return hit||(await net)||Response.error();
};

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(FONTS.test(req.url)){e.respondWith(swr(req));return}
  if(u.origin!==location.origin)return;
  if(req.mode==='navigate'){
    /* ?d= and ?p= pages share one cached document; offline falls back to the hub */
    e.respondWith(swr(req,{ignoreSearch:true}).then(r=>r.type==='error'?caches.match('index.html').then(h=>h||r):r));
    return;
  }
  e.respondWith(swr(req,{ignoreSearch:true}));
});
