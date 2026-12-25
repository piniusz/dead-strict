function projectPlan(doc){
 const a=doc.active||{}, logs=a.logs||{}, sessions={}, recovery={}, tests={}, blocks={}, links={}
 for(const [w,row] of Object.entries(a.tests||{})){
  // Preserve the original document but skip malformed test batches in projections.
  if(!row||typeof row!=='object'||Array.isArray(row))continue
  blocks[w]={start:+w,review:a.reviews?.[w]||{}}
  for(const [name,v] of Object.entries(row))tests[w+'-'+name]={week:+w,movement:name,...v}
 }
 for(const [k,v] of Object.entries(a.benchmarks||{}))tests['retest-'+k]={...v,retest:true}
 for(const [k,v] of Object.entries(a.links||{}))links[k]={name:v.name,id:v.id}
 for(const [id,v] of Object.entries(a.readiness||{}))sessions[id]={readiness:v}
 for(const id of new Set([...Object.keys(a.checks||{}),...Object.keys(logs)])){
  const day=id.split('-').slice(0,2).join('-'), log=logs[id]
  const session=sessions[day]??={}
  ;(session.entries??={})[id]={checked:!!a.checks?.[id],movement:log?.snapshot?.n}
  if(log)recovery[id]={movement:log.snapshot?.n,joints:log.joints||'pending',speed:log.speed,form:log.form,slow:log.slow,location:log.location,side:log.side,discomfort:log.discomfort,lastRir:log.lastRir,sticking:log.sticking,during:log.during,morning:log.morning}
 }
 for(const [w,block] of Object.entries(blocks)){
  block.decisions=Object.values(a.choices||{}).filter(r=>r.from>=+w&&r.from<+w+4)
  block.interventions=(a.interventions||[]).filter(r=>r.from>=+w&&r.from<+w+4)
 }
 const measurements={...a.measurements}
 for(const [w,kg] of Object.entries(a.weighIns||{}))measurements[w]={kg,...measurements[w],programmingKg:kg,effective:a.weighDates?.[w]}
 for(const visit of Array.isArray(a.endedVisits)?a.endedVisits:[]){
  const session=sessions[visit.week+'-'+visit.day]??={}
  ;(session.visits??=[]).push(visit)
 }
 const cycles={active:{week:a.week,push:a.c?.push,pull:a.c?.pull}}
 doc.saved.forEach(({title,state},i)=>cycles[i]={title,week:state.week,push:state.c?.push,pull:state.c?.pull})
 return {athlete_profile:{current:a.c||{}},training_cycles:cycles,training_blocks:blocks,
  strength_tests:tests,workouts:sessions,exercise_logs:logs,recovery_logs:recovery,liftosaur_links:links,
  body_measurements:measurements}
}
async function storage(request,env){
 const db=env.DB,url=new URL(request.url)
 if(!db)return respond({error:'Database unavailable.'},503)
 if(url.pathname==='/api/storage/health'&&request.method==='GET'){
  await db.prepare('SELECT revision FROM plan_versions WHERE 0').all()
  return respond({ready:true})
 }
 const uid=request.headers.get('oai-authenticated-user-id')
 if(!uid)return respond({error:'Sign in to sync your plans.'},401)
 const owner=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('setform:'+uid))),x=>x.toString(16).padStart(2,'0')).join('')
 if(request.headers.get('X-Setform')!=='plans'||request.headers.get('sec-fetch-site')==='cross-site')return respond({error:'Invalid request.'},403)
 const latest=()=>db.prepare('SELECT revision,updated FROM plan_versions WHERE owner=? ORDER BY revision DESC LIMIT 1').bind(owner).first()
 if(request.method==='GET'){
  const raw=url.searchParams.get('revision'),v=Number(raw)
  if(raw!==null&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(v)||v<1))return respond({error:'Invalid revision.'},400)
  if(url.searchParams.has('head'))return respond({owner,revision:0,...await latest()})
  if(url.searchParams.has('history')){
   const list=await db.prepare('SELECT revision,updated FROM plan_versions WHERE owner=? ORDER BY revision DESC LIMIT 20').bind(owner).all()
   return respond({versions:list.results})
  }
  const row=await (v?db.prepare('SELECT * FROM plan_versions WHERE owner=? AND revision=?').bind(owner,v):db.prepare('SELECT * FROM plan_versions WHERE owner=? ORDER BY revision DESC LIMIT 1').bind(owner)).first()
  if(!row&&v)return respond({error:'Version no longer available.'},404)
  return respond({owner,revision:row?.revision||0,updated:row?.updated,doc:row?JSON.parse(row.document):null})
 }
 if(request.method!=='PUT'||!request.headers.get('content-type')?.startsWith('application/json'))return respond({error:'Invalid request.'},400)
 const body=await request.json().catch(()=>null)
 if(!body||typeof body!=='object'||Array.isArray(body))return respond({error:'Invalid request.'},400)
 const {base,doc,account}=body
 if(account!==owner)return respond({error:'Account changed. Reopen storage settings.'},403)
 const valid=a=>a?.c&&typeof a.c==='object'&&Number.isInteger(a.week)&&a.week>=1&&a.week<=16&&a.checks
 if(!Number.isSafeInteger(base)||base<0||!doc||!Array.isArray(doc.saved)||!valid(doc.active))return respond({error:'Invalid plan. Local copy kept.'},400)
 const invalid=doc.saved.findIndex(x=>!valid(x?.state))
 if(invalid>=0)return respond({error:'Invalid saved['+invalid+']. Local copy kept.'},400)
 doc.v??=1
 const data=JSON.stringify(doc)
 if(new TextEncoder().encode(data).length>1750000)return respond({error:'Backup too large. Export JSON and trim saved copies.'},413)
 const conflict=()=>respond({error:'A newer copy exists. Review both before syncing.'},409)
 if(((await latest())?.revision||0)!==base)return conflict()
 const revision=base+1,updated=new Date().toISOString()
 // The unique key on (owner, revision) makes competing writes roll back as a unit.
 const stmts=[db.prepare('INSERT INTO plan_versions (owner,revision,updated,document) VALUES(?,?,?,?)').bind(owner,revision,updated,data)]
 for(const [table,rows] of Object.entries(projectPlan(doc))){
  stmts.push(db.prepare('DELETE FROM '+table+' WHERE owner=?').bind(owner))
  if(Object.keys(rows).length)stmts.push(db.prepare('INSERT INTO '+table+' (owner,slot,details) SELECT ?,key,value FROM json_each(?)').bind(owner,JSON.stringify(rows)))
 }
 stmts.push(db.prepare('DELETE FROM plan_versions WHERE owner=? AND revision<=?').bind(owner,revision-20))
 try{await db.batch(stmts)}catch(e){if(((await latest())?.revision||0)!==base)return conflict();throw e}
 return respond({owner,revision,updated})
}
