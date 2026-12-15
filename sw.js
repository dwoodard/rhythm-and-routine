const cacheName='rhythm-routine-v2'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','app.js','songs.js','icon.png','small.png','manifest.webmanifest','rise.mp3','drift.mp3'].map(path=>new Request(path,{cache:'reload'})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rhythm-routine-')&&k!==cacheName).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 const r=e.request
 if(!r.url.startsWith(self.registration.scope)||r.method!=='GET')return
 e.respondWith((async()=>{
 const cached=await (await caches.open(cacheName)).match(r.url)
 if(!cached)return fetch(r)
 const range=r.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
 if(!range)return cached
 const blob=await cached.blob(),start=Number(range[1]),end=Math.min(Number(range[2]||blob.size-1),blob.size-1)
 return new Response(blob.slice(start,end+1),{status:206,headers:{'Content-Type':blob.type,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+blob.size,'Accept-Ranges':'bytes'}})
 })())
}
