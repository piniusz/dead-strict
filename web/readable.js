// A collapsed native select paints only one line, even with white-space:
// normal. Keep the actual select on top for keyboard, touch, validation,
// accessibility and FormData. Only its visible caption is mirrored.
const readableFields=(()=>{
 const controls=new WeakMap()
 const nativeFit=window.CSS?.supports?.('field-sizing:content')
 const observed=new WeakSet()
 const sizes=new WeakMap()
 // Older WebKit needs a height recalculation when a field is revealed or
 // its column changes. Measure the border separately from scrollHeight.
 function fit(el){
  if(nativeFit||!el.isConnected||!el.clientWidth)return
  const border=el.offsetHeight-el.clientHeight
  el.style.height='auto'
  el.style.height=Math.ceil(el.scrollHeight+border)+'px'
 }
 const dock=document.querySelector('#dock')
 function fitNavigation(){
  if(!dock||!dock.isConnected)return
  // When enlarged labels need several rows, put them in the page so a
  // fixed bar cannot consume most of a small screen.
  const narrow=window.innerWidth<14*parseFloat(getComputedStyle(document.documentElement).fontSize)
  dock.classList.toggle('flowNavigation',narrow)
  const height=getComputedStyle(dock).position==='fixed'?Math.ceil(dock.getBoundingClientRect().height):0
  document.documentElement.style.setProperty('--dock-space',height+'px')
 }
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
  for(const {target:el,contentRect:rect} of entries){
   if(el===dock)fitNavigation()
   else if(sizes.get(el)!==rect.width){
    sizes.set(el,rect.width)
    fit(el)
   }
  }
 }):null
 if(dock)resize?.observe(dock)
 function grow(el){
  if(nativeFit)return
  if(!observed.has(el)){observed.add(el);resize?.observe(el)}
  fit(el)
 }
 function sync(select){
  const caption=controls.get(select)
  if(!caption)return
  const label=select.options[select.selectedIndex]?.label||''
  if(caption.textContent!==label)caption.textContent=label
  caption.parentNode.hidden=select.hidden
 }
 function prepare(select){
  if(controls.has(select))return sync(select)
  if(select.multiple||select.size>1||select.matches('[data-field=rir]')||!select.isConnected)return
  const focused=select===document.activeElement
  const box=document.createElement('span'),caption=document.createElement('span')
  box.className='fullChoice'
  caption.className='choiceText'
  caption.setAttribute('aria-hidden','true')
  controls.set(select,caption)
  select.before(box)
  box.append(caption,select)
  sync(select)
  if(focused)select.focus({preventScroll:true})
 }
 function scan(node){
  if(node.nodeType!==1)return
  if(node.matches('select'))prepare(node)
  else node.querySelectorAll('select').forEach(prepare)
  if(node.matches('.expandField'))grow(node)
  else node.querySelectorAll('.expandField').forEach(grow)
 }
 function refresh(root=document){
  root.querySelectorAll('select').forEach(prepare)
  if(!nativeFit)root.querySelectorAll('.expandField').forEach(grow)
 }
 // Handle replacement forms, added options, labels changed in place and
 // restored defaults. Ignore the caption's own text nodes.
 const observer=new MutationObserver(records=>{
  for(const record of records){
   for(const node of record.removedNodes)if(node.nodeType===1&&!node.isConnected){
    const release=el=>{resize?.unobserve(el);observed.delete(el)}
    if(observed.has(node))release(node)
    node.querySelectorAll('.expandField').forEach(release)
   }
   const el=record.target.nodeType===1?record.target:record.target.parentElement
   if(!el||!el.isConnected||el.classList.contains('choiceText'))continue
   const select=el.closest('select')
   if(select)prepare(select)
   else if(record.type==='childList')record.addedNodes.forEach(scan)
  }
 })
 observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['selected','label','hidden']})
 for(const name of ['input','change'])document.addEventListener(name,e=>{
  if(e.target.matches?.('select'))sync(e.target)
  if(e.target.matches?.('.expandField'))fit(e.target)
 },true)
 // Presets can set several values without emitting change events. Run
 // after the action, including browser reset/default handling.
 let scheduled=false
 for(const name of ['click','change','reset'])document.addEventListener(name,()=>{
  if(scheduled)return
  scheduled=true
  requestAnimationFrame(()=>{
   scheduled=false
   if(window.document?.body)refresh()
  })
 },true)
 window.addEventListener('pageshow',()=>refresh())
 window.addEventListener('resize',()=>{fitNavigation();if(!resize)refresh()})
 if(!nativeFit){
  document.addEventListener('toggle',e=>{if(e.target.open)refresh(e.target)},true)
  document.fonts?.ready.then(()=>{if(window.document?.body)refresh()})
 }
 refresh()
 return {refresh}
})()
