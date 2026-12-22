const version='setform-__BUILD__'
const shell=['/','/style.css','/lab.css','/lab.js','/lab-motion.js','/lab-study.js','/lab-attachment.js','/engine.js','/catalog.js','/learn.js','/learning-review.js','/learning-ui.js','/learning-calibration.js','/learning-priors.js','/learning-relationships.js','/learning-fatigue.js','/learning-outcomes.js','/learning-period.js','/learning-plans.js','/learning-quality.js','/learning-records.js','/learning-retests.js','/learning-shadow.js','/learning-variations.js','/coach.js','/workouts.js','/integrations.js','/sync.js','/pathways.js','/navigation.js','/app.js','/track.js','/cloud.js','/review.js','/athlete.svg','/DMSans_400Regular.ttf','/DMSans_700Bold.ttf','/manifest.webmanifest','/icon192.png','/icon512.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await Promise.all(shell.map(async path=>{
  const response=await fetch(path,{cache:'reload',redirect:'error'})
  if(!response.ok||path!=='/'&&response.headers.get('content-type')?.includes('text/html'))throw Error('Asset unavailable')
  if(path==='/'&&!(await response.clone().text()).includes('id="cloudLabel"'))throw Error('Sign in before installing')
  await cache.put(path,response)
 }))
})()))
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
  try{
   const res=await fetch(req)
   if(res.status<500)return res
  }catch{}
  return await (await caches.open(version)).match(u.pathname)||Response.error()
 })())
})
