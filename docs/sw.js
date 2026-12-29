// Lets the app open without signal. Pages come from the network first, so
// updates arrive by themselves; the saved copy is used when there is no signal.
// Fonts, icons and the SDK never change under the same name, so they come from
// the saved copy first. Give a changed file a new name or folder.
const CACHE='scorekeeper-5',SDK='sdk-13.5.1/';
const FILES=['./','manifest.webmanifest',...['app','auth','firestore'].map(m=>SDK+`firebase-${m}.js`),...[500,600,700].map(w=>`fonts/barlow-latin-${w}-normal.woff2`),'fonts/big-shoulders-display-latin-800-normal.woff2','fonts/heebo-hebrew-wght-normal.woff2','icons/flip-192.png','guide.html','guide-1/style.css',...['start','game','final'].map(n=>`guide-1/${n}.jpg`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('scorekeeper-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(e.request.mode==='navigate')return e.respondWith(page(e,(u.pathname.match(/\/(guide(-admin)?)(\.html)?$/)||[])[1]));
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
async function page(e,guide){
  const url=guide?guide+'.html':'./';
  const c=await caches.open(CACHE),net=fetch(url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(url,r.clone());return r.ok?r:Promise.reject()});
  e.waitUntil(net.catch(()=>{}));
  const slow=new Promise((_,no)=>setTimeout(no,3000));
  try{return await Promise.race([net,slow])}catch{return await c.match(url)||net}
}
