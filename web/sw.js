const version='setform-__BUILD__'
const shell=['/','/style.css','/lab.css','/lab.js','/lab-motion.js','/lab-study.js','/lab-attachment.js','/engine.js','/adaptive.js','/classic2.js','/classic2-progression.js','/classic2-skills.js','/catalog.js','/learn.js','/learning-review.js','/learning-ui.js','/learning-calibration.js','/learning-priors.js','/learning-relationships.js','/learning-fatigue.js','/learning-outcomes.js','/learning-period.js','/learning-plans.js','/learning-quality.js','/learning-records.js','/learning-retests.js','/learning-shadow.js','/learning-variations.js','/coach.js','/workouts.js','/integrations.js','/sync.js','/pathways.js','/navigation.js','/continuity.js','/measures.js','/quick-log.js','/readable.js','/readable.css','/session-ui.js','/studio.js','/device.js','/research.js','/studio.css','/app.js','/track.js','/cloud.js','/review.js','/athlete.svg','/DMSans_400Regular.ttf','/DMSans_700Bold.ttf','/manifest.webmanifest','/icon192.png','/icon512.png']
// An incomplete update never becomes eligible for offline requests.
const gate='/__dead_strict_signed_out__'
// A waiting build can activate after a sign-out. Keep the access flag
// separate from immutable build files so cache cleanup cannot unlock it.
const access='dead-strict-access'
let denied=false,checking
async function locked(){
 return denied||!!await (await caches.open(access)).match(gate)
}
async function inventory(cache){
 if(typeof cache.keys==='function'){
  const paths=new Set((await cache.keys()).map(req=>new URL(req.url).pathname))
  return shell.filter(path=>paths.has(path)).length
 }
 return (await Promise.all(shell.map(path=>cache.match(path,{ignoreVary:true})))).filter(Boolean).length
}
async function snapshot(cache){
 // Share only in-flight reads. A later check must see any eviction.
 checking??=inventory(cache).finally(()=>{checking=null})
 const count=await checking
 return {version,count,total:shell.length,complete:count===shell.length,locked:await locked()}
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await Promise.all(shell.map(async path=>{
  const response=await fetch(path,{cache:'reload',redirect:'error',signal:typeof AbortSignal==='undefined'?undefined:AbortSignal.timeout?.(15000)})
  if(!response.ok||path!=='/'&&response.headers.get('content-type')?.includes('text/html'))throw Error('Asset unavailable')
  if(path==='/'&&!(await response.clone().text()).includes('id="cloudLabel"'))throw Error('Sign in before installing')
  await cache.put(path,response)
 }))
 if(!(await snapshot(cache)).complete)throw Error('Incomplete build')
})()))
self.addEventListener('message',e=>{
 if(e.data?.type==='readiness'&&e.ports?.[0])e.waitUntil((async()=>{
  e.ports[0].postMessage(await snapshot(await caches.open(version)))
 })())
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('setform-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==location.origin||!shell.includes(u.pathname))return
 event.respondWith((async()=>{
  // Only install assets may be requested without the private site's cookies.
  if(['/manifest.webmanifest','/icon192.png','/icon512.png'].includes(u.pathname)){
   const asset=await (await caches.open(version)).match(u.pathname,{ignoreVary:true})
   if(asset)return asset
  }
  const cache=await caches.open(version)
  const controller=typeof AbortController==='function'?new AbortController():null
  let timer
  const network=async()=>{
   const r=await fetch(req,{signal:controller?.signal})
   const isPage=u.pathname==='/'
   const auth=r.status===401||r.status===403||r.status===407||r.redirected||r.type==='opaqueredirect'||
    r.status>=300&&r.status<400||r.ok&&(isPage?!(await r.clone().text()).includes('id="cloudLabel"'):r.headers.get('content-type')?.includes('text/html'))
   return {r,auth,isPage}
  }
  let online
  try{
   online=await (typeof setTimeout==='function'?Promise.race([network(),new Promise(resolve=>{
    timer=setTimeout(()=>{controller?.abort();resolve(null)},2600)
   })]):network())
  }catch{}finally{if(timer!=null)clearTimeout(timer)}
  if(online?.auth){
   denied=true
   try{await (await caches.open(access)).put(gate,new Response('Sign in required',{status:403}))}catch{}
   return online.r
  }
  if(online&&online.r.status>=400&&online.r.status<500)return online.r
  if(online?.isPage&&online.r.ok){
   await (await caches.open(access)).delete?.(gate)
   denied=false
  }
  if(await locked())return new Response('Sign in online to reopen Dead Strict.',{status:403})
  // Use one installed shell for the lifetime of this worker. Hold a newer
  // build until its installation finishes and all previous clients close.
  const stored=await cache.match(u.pathname,{ignoreVary:true})
  if(stored&&(!online||online.r.status>=500)){
   const check=await snapshot(cache)
   if(check.locked||!check.complete)return Response.error()
  }
  return stored||online?.r||Response.error()
 })())
})
