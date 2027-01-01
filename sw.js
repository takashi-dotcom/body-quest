const version='bodyquest-011-1'
const assets=['./','index.html','app.js','style.css','art.js','manifest.webmanifest','192.png','512.png',...'balance quests items monsters areas events story'.split(' ').map(k=>'data/'+k+'.json')]
self.oninstall=e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(assets.map(path=>new Request(new URL(path,self.location.href),{cache:'reload'})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bodyquest-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(version).then(cache=>cache.match(e.request)).then(hit=>hit||fetch(e.request)))}
