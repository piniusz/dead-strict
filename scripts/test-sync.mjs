import assert from 'node:assert/strict'
import worker from '../worker/index.js'
const key='lftsk_mock_key',name='Setform W1-4 demo',text='# Week 1\n## Mon\nPush Up / 3x5'
const call=(action,params={},auth=true,env={})=>worker.fetch(new Request('https://example.test/api/liftosaur',{method:'POST',headers:{'X-Setform':'sync','Content-Type':'application/json',...(auth?{'oai-authenticated-user-id':'test'}:{})},body:JSON.stringify({action,key,...params})}),env)
let program,updates=0
globalThis.fetch=async(url,o)=>{
 assert(url.startsWith('https://www.liftosaur.com/api/v1/'))
 assert.equal(o.headers.Authorization,'Bearer '+key)
 assert(!url.includes(key))
 const json=data=>Response.json({data})
 if(url.includes('history?'))return json({records:[{text:'2026 / program: "'+name+'"'},{text:'other'}],hasMore:true,nextCursor:99})
 if(o.method==='GET')return json(url.endsWith('/programs')?{programs:program?[program]:[]}:program)
 if(o.method==='PUT')updates++
 program={id:'one',...JSON.parse(o.body)}
 return json(program)
}
assert.equal((await call('connect',{},false)).status,401)
assert.equal((await call('connect',{key:''})).status,400)
assert.equal((await call('create',{name,text})).status,200)
assert.equal((await call('create',{name,text})).status,409)
assert.equal((await (await call('connect')).json()).programs.length,1)
assert.equal((await call('update',{name,text,id:'one',expected:text})).status,200)
program.text+='\n// Manual edit'
assert.equal((await call('update',{name,text,id:'one',expected:text})).status,409)
assert.equal(updates,1)
const history=await (await call('history',{name})).json()
assert.equal(history.records.length,1)
assert.equal(history.next,99)
const mockFetch=globalThis.fetch
globalThis.fetch=async()=>new Response(key,{status:401})
assert(!(await (await call('connect')).text()).includes(key))
console.log('Mock API access, create, conflict, update, filtering, pagination and error checks passed')

globalThis.fetch=mockFetch
for(const secret of ['liftosaur_api_key','LIFTOSAUR_API_KEY']){
 const response=await call('connect',{key:''},true,{[secret]:'  '+key+'  '})
 assert.equal(response.status,200)
 assert(!(await response.text()).includes(key))
}
console.log('Server secret lookup passed')
const env={liftosaur_api_key:key}
assert.deepEqual(await (await call('check',{key:'ignored'},false,env)).json(),{connected:true})
assert.equal((await call('connect',{},false,env)).status,401)
globalThis.fetch=async(url,o)=>{assert.equal(o.redirect,'manual');return new Response(null,{status:302})}
assert.match((await (await call('connect')).json()).error,/redirected/)
globalThis.fetch=async()=>new Response('invalid json')
assert.match((await (await call('connect')).json()).error,/format/)
globalThis.fetch=async()=>{throw new TypeError(key)}
assert.match((await (await call('connect')).json()).error,/could not reach/)
console.log('Read-only checks, redirects, malformed responses and network errors passed')
