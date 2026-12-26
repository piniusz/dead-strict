// Event contracts only. This DOM harness does not compute visual dimensions.
const {run,assert}=require('./dom.cjs')
const sizes=[[320,568],[360,640],[375,667],[390,844],[412,915],[768,1024],[667,375],[1366,768]]
let checks=0
for(const [width,height] of sizes)for(const text of [16,32]){
 const t=run('start',()=>{},{},win=>{
  const viewport=new win.EventTarget()
  Object.assign(viewport,{width,height,offsetTop:0,scale:1})
  win.visualViewport=viewport
  win.document.documentElement.style.fontSize=text+'px'
 })
 const {doc,$,all,win,click,change,close,exec}=t
 click('[data-track="0"]')
 click('#track [data-do=focus]')
 const view=win.visualViewport
 const root=$('#track')
 assert.equal(root.style.getPropertyValue('--work-height'),height+'px')
 assert.equal(all('.focusSet').length,1)
 const name=t.draft().cards[0].x.n
 const press=(sel)=>{
  $(sel).focus();click(sel)
 }
 for(const field of ['reps','value']){
  for(const action of ['plus','minus']){
   const selector='#track .focusSet [data-do="'+action+':'+field+'"]'
   press(selector)
   assert.equal(doc.activeElement,$(selector))
   const label=$(selector).getAttribute('aria-label')
   assert(label.includes(name)&&label.includes('Set 1'))
   assert.match(label,field==='reps'?/reps/:/cm|kg/)
  }
 }
 press('.focusSet [data-do="rate:0"]')
 assert.equal(doc.activeElement.getAttribute('aria-pressed'),'true')
 press('#track .workDock [data-do=done]')
 assert.match(doc.activeElement.getAttribute('aria-label'),/Set 2/)
 assert($('#restPill')&&!$('#restPill').hidden)
 assert(!$('#workContent').contains($('#restPill')))
 for(const action of ['less','more','skip','painNow'])assert($('#track .workDock [data-do='+action+']'))
 view.height=265;view.offsetTop=20;view.dispatchEvent(new win.Event('resize'))
 assert.equal(root.style.getPropertyValue('--work-height'),'265px')
 assert.equal(root.style.getPropertyValue('--work-top'),'20px')
 assert(root.classList.contains('lowKeyboard'))
 view.scale=2;view.dispatchEvent(new win.Event('resize'))
 assert.equal(root.style.getPropertyValue('--work-height'),'')
 press('#track [data-do=undoSet]')
 assert.equal(doc.activeElement.dataset.field,'reps')
 press('#track [data-do=overview]')
 for(const el of all('#track .trow [data-field],#track .trow [data-do]')){
  assert.match(el.getAttribute('aria-label')||'',/Set \d+/)
 }
 const first='#track [data-card="0"] [data-row="0"] [data-do=done]'
 press(first);assert.equal(doc.activeElement,$(first))
 press(first);assert.equal(doc.activeElement,$(first))
 assert.equal($(first).getAttribute('aria-pressed'),'false')
 assert($('#smallJump').onchange)
 close();checks++
}
console.log('Focus, workout controls, selection state and keyboard event handling passed for '+checks+' simulated viewport/text configurations, without visual layout')
