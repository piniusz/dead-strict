const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {JSDOM,VirtualConsole}=require('jsdom')
const web=file=>fs.readFileSync('web/'+file,'utf8')
function run(name,modify=()=>{},stored={},beforeLoad=()=>{}){
 const s=typeof name==='object'?name:JSON.parse(fs.readFileSync('tests/ui/'+name+'.json')).active
 modify(s)
 const issues=[],alerts=[],vc=new VirtualConsole()
 vc.on('jsdomError',e=>issues.push(e.cause?.stack||e.stack))
 const dom=new JSDOM(web('index.html'),{url:'https://unit-test.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc})
 const win=dom.window,doc=win.document,$=k=>doc.querySelector(k),all=k=>Array.from(doc.querySelectorAll(k))
 // The examples have known workout dates. Keep midnight and quiet hours
 // deterministic while preserving calendar and time-zone behavior.
 const NativeDate=win.Date,instant=+new NativeDate('2026-12-25T13:00:00')
 win.Date=class extends NativeDate{
  constructor(...a){super(...(a.length?a:[instant]))}
  static now(){return instant}
 }
 const store=win.localStorage
 if(s)store.setItem('setform2-active',JSON.stringify(s))
 for(const [k,v] of Object.entries(stored))store.setItem(k,v)
 Object.assign(win,{scrollTo(){},confirm(){return true},alert(x){alerts.push(x)},structuredClone,fetch(){throw Error('Network disabled for tests')},TextEncoder,TextDecoder})
 win.HTMLElement.prototype.scrollIntoView=function(){}
 win.HTMLDialogElement.prototype.showModal=function(){this.open=true}
 win.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new win.Event('close'))}
 beforeLoad(win)
 const check=()=>{assert.equal(issues.length,0,issues.join('\n'));assert.equal(alerts.length,0,alerts.join('\n'))}
 for(const script of all('script[src]:not([type=module])')){
  const name=script.getAttribute('src')
  vm.runInContext(web(name),dom.getInternalVMContext(),{filename:name})
 }
 const get=k=>{const el=$(k);assert(el,'missing '+k+' near '+$('#modal').textContent.slice(0,160));return el}
 const click=k=>{get(k).click();check()}
 const change=(k,value)=>{const el=get(k);el.value=value;el.dispatchEvent(new win.Event('input',{bubbles:true}));el.dispatchEvent(new win.Event('change',{bubbles:true}));check()}
 const save=k=>{const form=get(k);assert(form.checkValidity(),all(k+' :invalid').map(x=>x.name).join(' '));form.requestSubmit();check()}
 const data=()=>JSON.parse(store.getItem('setform2-active'))
 const draft=()=>JSON.parse(store.getItem('setform2-live-workout'))
 const close=()=>{check();win.close()}
 return {context:dom.getInternalVMContext(),win,doc,$,all,store,check,click,change,save,data,draft,close,issues,alerts,exec:source=>vm.runInContext(source,dom.getInternalVMContext())}
}
module.exports={run,assert,vm}
