const {run,assert,vm}=require('./dom.cjs'),fs=require('node:fs')
async function load(t){
 const modules=new Map()
 const source=name=>{
  const id=name.replace(/^\.\//,'')
  if(!modules.has(id)){
   assert.match(id,/^[a-z0-9-]+\.js$/)
   const txt=fs.readFileSync('web/'+id,'utf8')
   modules.set(id,new vm.SourceTextModule(txt,{context:t.context,identifier:id}))
  }
  return modules.get(id)
 }
 t.win.HTMLMediaElement.prototype.pause=()=>{}
 t.win.HTMLMediaElement.prototype.load=()=>{}
 for(const script of t.all('script[type=module]')){
  const entry=source(script.getAttribute('src'))
  await entry.link(source)
  await entry.evaluate()
  t.check()
 }
}
async function test(){
 for(const profile of [null,'start']){
  const t=run(profile),{$,click,all,doc}=t
  await load(t)
  click('#dock [data-view=lab]')
  assert.equal(doc.body.dataset.screen,'lab')
  assert(!$('#formLab').hidden)
  assert.equal($('#formLab h1').textContent,'Form Lab')
  assert($('#formLab input[type=file]'))
  assert($('#wallDirection'))
  assert(!$('#formLab #labWorkout')||$('#formLab #labWorkout').hidden)
  click('#dock [data-view=train]')
  if(profile){
   click('#dock [data-view=progress]')
   $('#deeper').open=true
   for(const name of ['#insights','#shadowReview','#relationships']){
    click(name)
    assert($('#dialog').open)
    assert(!$('#modal').textContent.includes('Unable to verify'))
    click('#close')
   }
   click('#dock [data-view=train]')
   click('[data-track="0"]')
   click('#track .workDock [data-do=done]')
   assert(!$('#restPill').hidden)
   click('#track .focusSet [data-do=lab]')
   assert(!$('#labWorkout').hidden)
   assert(!$('#labRest').hidden)
   assert.equal(doc.body.dataset.screen,'lab')
   click('#labWorkout [data-do=back]')
   assert($('#track').open)
   assert(!$('#restPill').hidden)
   click('#track .focusSet [data-do=lab]')
   click('#labWorkout [data-do=labPain]')
   assert($('#painReport'))
   assert(t.draft().cards[0].f.pain)
   assert(!t.draft().rest)
  }
  t.close()
 }
 console.log('Both production modules load. Direct Lab access, progress tools, live rest, return to Track and Stop for pain passed.')
}
test().catch(e=>{console.error(e);process.exit(1)})
