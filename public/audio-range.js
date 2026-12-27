self.addEventListener('fetch', event=>{
 const req=event.request
 const range=req.headers.get('range')
 if(!range||!new URL(req.url).pathname.endsWith('.mp3'))return
 event.stopImmediatePropagation()
 event.respondWith((async()=>{
 const response=await caches.match(req.url,{ignoreSearch:true})
 if(!response)return fetch(req)
 const blob=await response.blob()
 const parts=/^bytes=(\d+)-(\d*)$/.exec(range)
 if(!parts)return response
 const start=Number(parts[1]),end=parts[2]?Math.min(Number(parts[2]),blob.size-1):blob.size-1
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}})
 return new Response(blob.slice(start,end+1),{status:206,headers:{
 'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+blob.size}})
 })())
})
