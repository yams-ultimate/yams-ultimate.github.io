/* Yams Ultimate 27.0 — offline sûr, cache versionné. Aucune donnée de partie dans CacheStorage. */
const CACHE='yams-shell-v270-signature-obsidienne-ultimate-800e66515b046a78';
// Dossier d'installation : « / » ou « /nom-du-depot/ » sur GitHub Pages.
const BASE=new URL(self.registration?.scope||'/',self.location.origin).pathname;
const at=path=>BASE+path.slice(1);
const SHELL=['/','/index.html','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/aurora-dice.svg','/favicon.svg','/favicon.png',...['logo','yams','cup','medals','rangs','de-blue','de-red','de-green','de-yellow','de-purple','de-pink','de-cyan','de-orange'].map(name=>'/3d/'+name+'.webp'),'/lancement/nom.webp','/nova-glass-dice-v1.webp','/aurore-resine.webp','/table-wide.webp','/table-tall.webp','/club-instruments.webp'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  try{
   const response=await fetch(at('/offline-assets.json'),{cache:'no-store'});
   if(!response.ok)throw new Error('Manifest indisponible');
   const manifestCopy=response.clone();
   const assets=await response.json();
   if(!Array.isArray(assets)||!assets.length||assets.some(path=>typeof path!=='string'||!/^\/assets\/[a-zA-Z0-9_.-]+\.(?:js|css|woff2?)$/.test(path)))throw new Error('Manifest invalide');
   const cache=await caches.open(CACHE);
   // Verify every response before writing: an HTML fallback cannot become a JS chunk.
   const paths=[...new Set([...SHELL,...assets].map(at))];
   const responses=await Promise.all(paths.map(async path=>{
    const result=await fetch(path,{cache:'reload'});
    const type=result.headers.get('content-type')||'';
    if(!result.ok||(/\.(?:js|css|woff2?)$/.test(path)&&type.includes('text/html')))throw new Error('Application incomplète');
    return result;
   }));
   await Promise.all(paths.map((path,index)=>cache.put(path,responses[index])));
   await cache.put(at('/offline-assets.json'),manifestCopy);
  }catch(error){await caches.delete(CACHE);throw error;}
 })());
 // L'activation est autorisée uniquement après accord de l'utilisateur.
});
self.addEventListener('activate',event=>{
 event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('yams-shell-')&&k!==CACHE).map(k=>caches.delete(k)))),self.clients.claim()]));
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 if(req.mode==='navigate'){
  // Keep the installed HTML paired with its precached chunks for offline fallback.
  event.respondWith(fetch(req,{cache:'no-store'}).catch(async()=>await (await caches.open(CACHE)).match(at('/index.html'))||Response.error()));return;
 }
 const path=new URL(req.url).pathname;
 if(/\.(?:js|css|png|webp|svg|woff2?)$/.test(path)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   if(path.startsWith(at('/assets/'))){
    // Vite gives these resources content-addressed names.
    const hit=await cache.match(req);
    return hit||fetch(req);
   }
   // Artwork keeps its URL across releases. Revalidate it when online.
   try{
    const response=await fetch(req,{cache:'no-cache'});
    if(response.ok&&!response.headers.get('content-type')?.includes('text/html')){
     await cache.put(req,response.clone()).catch(()=>{});
     return response;
    }
    return await cache.match(req)||response;
   }catch{
    return await cache.match(req)||Response.error();
   }
  })());
 }
});
self.addEventListener('message',event=>{
 if(event.data?.type==='YAMS_ACTIVATE_UPDATE'){self.skipWaiting();}
});
