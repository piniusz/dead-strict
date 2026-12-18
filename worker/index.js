const respond=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store'}})
async function sync(request,env){
 if(request.method!=='POST'||!request.headers.get('Content-Type')?.startsWith('application/json')||
    request.headers.get('X-Setform')!=='sync'||request.headers.get('sec-fetch-site')==='cross-site')return respond({error:'Invalid request.'},403)
 const {action,key,id,name,text,cursor,expected}=await request.json()
 // The private Sites gateway also authorizes service checks. Never expose program data through this action.
 const check=action==='check'
 if(!check&&!request.headers.get('oai-authenticated-user-id'))return respond({error:'Sign in to your private Dead Strict site.'},401)
 const token=String((!check&&key)||env.liftosaur_api_key||env.LIFTOSAUR_API_KEY||'').trim()
 if(!/^lftsk_[A-Za-z0-9._-]{5,512}$/.test(token||''))return respond({error:'Check the liftosaur_api_key secret or use a temporary key.'},400)
 let failure='network',writing=false
 const call=async(path,method='GET',body)=>{
 writing=method!=='GET'
 failure='network'
 const response=await fetch('https://www.liftosaur.com/api/v1/'+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'manual',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(18000):undefined})
 if(!response.ok){
 const err=new Error();err.status=response.status
 if(response.status===422){
 const json=await response.json().catch(()=>({}))
 err.line=Number(json.error?.details?.[0]?.line)||null
 }
 throw err
 }
 failure='format'
 const result=await response.json()
 if(!result.data)throw Error()
 return result.data
 }
 try{
 if(action==='connect'||check){
 const data=await call('programs')
 if(!Array.isArray(data.programs))throw Error()
 if(check)return respond({connected:true})
 return respond({programs:data.programs.filter(x=>/^(?:Setform|Dead Strict) /.test(x?.name)).map(({id,name})=>({id,name}))})
 }
 if(typeof name!=='string'||!/^(?:Setform|Dead Strict) [^\r\n]{1,140}$/.test(name))return respond({error:'Select a Dead Strict or Setform program.'},400)
 if(action==='history'){
 const query=new URLSearchParams({limit:'100'})
 if(cursor!=null)query.set('cursor',String(cursor).slice(0,200))
 const data=await call('history?'+query)
 const records=data.records.filter(r=>r.text?.split('\n')[0].includes('program: '+JSON.stringify(name)))
 return respond({records,next:data.hasMore?data.nextCursor:null})
 }
 if(!['create','update'].includes(action)||typeof text!=='string'||text.length>180000||!text.includes('# Week'))return respond({error:'Invalid program.'},400)
 if(action==='update'){
 if(!/^[A-Za-z0-9_-]{1,100}$/.test(id)||id==='current')return respond({error:'Invalid program ID.'},400)
 const orig=await call('programs/'+id)
 if(orig.name!==name||orig.text!==expected)return respond({error:'The linked program has changed in Liftosaur. Create a separate copy to keep those edits.'},409)
 }else if((await call('programs')).programs.some(x=>x.name===name))return respond({error:'Program already exists. Reconnect before creating another copy.'},409)
 const data=await call(action==='update'?'programs/'+id:'programs',action==='update'?'PUT':'POST',{name,text})
 return respond({id:data.id,name:data.name,text:data.text})
 }catch(e){
 const reason={401:'Liftosaur rejected the key. Check it or create a new key.',403:'Check your Liftosaur Premium access and key permissions.',404:'Linked program not found.',422:'Liftosaur rejected the program'+(e.line?' at line '+e.line:'')+'. Check the exported text.',429:'Too many requests. Try again later.'}
 const code=Number(e.status)||0
 const kind=code>=300&&code<400?'redirect':code?'http':e.name==='TimeoutError'?'timeout':failure
 console.error('Liftosaur',check?'check':action==='connect'?'connect':writing?'write':'read',kind,code)
 const detail={redirect:'Liftosaur redirected the request. Dead Strict stopped before forwarding the key.',format:'Unexpected response format from Liftosaur.',network:'Dead Strict could not reach Liftosaur.',timeout:'Liftosaur did not respond within 18 seconds.',http:'Liftosaur returned HTTP '+code+'.'}
 return respond({error:reason[code]||detail[kind]+(writing?' Check your program in Liftosaur before retrying.':'')},502)
 }
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname
 if(path==='/api/storage'||path==='/api/storage/health'){
  try{return await storage(request,env)}catch{return respond({error:'Sync unavailable. Your local copy is unchanged.'},503)}
 }
 if(path==='/api/liftosaur'){
 try{return await sync(request,env)}catch{return respond({error:'Request failed.'},400)}
 }
 const file=files[path==='/'?'/index.html':path]
 if(!Array.isArray(file))return new Response('Not found',{status:404})
 const [type,data]=file
 // External model assets are restricted to an opt-in, sandboxed document.
 const policy=path==='/lab-pose.html'
  ? "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/; connect-src https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/ https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task; frame-ancestors 'self'; base-uri 'none'"
  : "default-src 'self'; media-src 'self' blob:; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'"

 return new Response(Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':policy}})
}}
