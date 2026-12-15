const cacheName='rhythm-routine-v5'
const files=['index.html','app.js?v=5','songs.js?v=5','icon.png','small.png','manifest.webmanifest','music/encode.js','music/lame.min.js','rise.mp3','drift.mp3']
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 await self.clients.claim()
 const keys=await caches.keys()
 await Promise.all(keys.filter(k=>k.startsWith('rhythm-routine-')&&k!==cacheName).map(k=>caches.delete(k)))
})())
self.onfetch=e=>{
 const r=e.request
 if(!r.url.startsWith(self.registration.scope)||r.method!=='GET')return
 e.respondWith((async()=>{
 const cache=await caches.open(cacheName)
 if(r.mode==='navigate'){
  try{
   const response=await fetch(r,{cache:'no-store'})
   if(response.ok)return response
  }catch{}
  return (await cache.match('index.html'))||Response.error()
 }
 const cached=await cache.match(r.url)
 if(!cached)return fetch(r)
 const range=r.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
 if(!range)return cached
 const blob=await cached.blob(),start=Number(range[1]),end=Math.min(Number(range[2]||blob.size-1),blob.size-1)
 return new Response(blob.slice(start,end+1),{status:206,headers:{'Content-Type':blob.type,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+blob.size,'Accept-Ranges':'bytes'}})
 })())
}
