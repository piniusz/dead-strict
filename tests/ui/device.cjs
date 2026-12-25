const {run,assert}=require('./dom.cjs')
async function check(){
 const t=run('start',s=>{
  s.logs={
   '1-0-0':{actual:'3, 4',notes:'private comment',workoutDate:'2026-03-10',location:'Elbow',discomfort:'3',snapshot:{n:'Weighted pull-up',r:4,note:'secret'},sets:[
    {number:1,reps:3,value:20,unit:'kg',rir:0,setup:{bw:84,grip:'PRIVATE'}},
    {number:2,reps:4,value:15,unit:'kg',rir:'2',setup:{bw:84,grip:'PRIVATE'}}]},
   '1-0-1':{actual:'2',workoutDate:'2026-03-11',snapshot:{n:'Wall HSPU partials',r:2},sets:[{number:1,reps:2,value:2,unit:'Deficit cm',rir:'5+',setup:{}}]},
   '1-1-0':{actual:'',workoutDate:'2026-03-11',snapshot:{n:'Box HSPU',r:4},stopReason:'Pain',discomfort:7}
  }
 })
 const {click,$,all,save,change,win,exec,store}=t
 const before=store.getItem('setform2-active')
 click('#dock [data-view=more]')
 click('#deviceTools [data-tool=summary]')
 assert.equal(all('[name=lift]').length,2)
 assert.equal($('#coachText').value,'')
 click('#coachForm [name=lift][value="1"]')
 click('#coachForm [name=effort]')
 const report=$('#coachText').value
 assert.match(report,/20 kg · RIR 0/)
 assert.match(report,/15 kg · RIR 2/)
 assert.doesNotMatch(report,/secret|private|Elbow|Wall|84|Box|symptom|Pain/i)
 change('[name=from]','2026-03-11')
 assert.equal($('#coachText').value,'')
 click('#coachForm [name=lift][value="0"]')
 assert.match($('#coachText').value,/2 cm deficit · RIR 5\+/)
 click('#coachForm [name=effort]')
 assert.doesNotMatch($('#coachText').value,/RIR/)
 click('#close')
 click('#deviceTools [data-tool=status]')
 await Promise.resolve()
 assert.match($('#shellStatus').textContent,/unverified/)
 click('#modal [data-tool=backup]')
 assert.match($('#modal').textContent,/Form Lab diary/)
 assert.match($('#modal').textContent,/3 records/)
 click('#close')
 let permission=0,display=0,closed=0,payload
 win.Notification={permission:'default',requestPermission:async()=>{permission++;return win.Notification.permission='granted'}}
 const reg={async showNotification(title,options){display++;payload={title,options}},async getNotifications(){return [{close(){closed++}}]}}
 Object.defineProperty(win.navigator,'serviceWorker',{value:{getRegistration:async()=>reg}})
 click('#deviceTools [data-tool=quiet]')
 assert.equal(permission,0)
 click('#quietForm [name=enabled]')
 change('#quietForm [name=start]','23:57')
 change('#quietForm [name=end]','23:58')
 change('#quietForm [name=at]','00:00')
 save('#quietForm')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(permission,1)
 assert.equal(display,1)
 assert.doesNotMatch(JSON.stringify(payload),/pain|symptom|recovery|joint|elbow/i)
 assert.equal(payload.options.silent,true)
 assert(win.deviceTools.quiet('23:30','22:00','06:00'))
 assert(win.deviceTools.quiet('05:59','22:00','06:00'))
 assert(!win.deviceTools.quiet('06:00','22:00','06:00'))
 assert(!win.deviceTools.quiet('12:00','22:00','06:00'))
 await win.deviceTools.remind()
 assert.equal(display,1)
 exec('for(const a of Object.values(state.logs))a.joints="ok"')
 await win.deviceTools.remind()
 assert(closed>=1)
 assert.equal(store.getItem('setform2-active'),before)
 t.close()
 console.log('Coach preview, date selection, privacy, gym check, reminder permission, quiet hours, deduplication and cancellation passed')
}
function study(){
 const t=run('start'),{click,$,all,save,change,store}=t,before=store.getItem('setform2-active')
 click('#dock [data-view=progress]')
 click('#studyButton')
 click('[data-study=study]')
 assert.equal(store.getItem('setform2-studies-v1-device'),null)
 click('#studyConsent input');save('#studyConsent')
 click('#studyTask input');save('#studyTask')
 click('#studyTask input');save('#studyTask')
 change('#studyExit [name=prefer]','short');change('#studyExit [name=returnFor]','recovery')
 click('[data-study=discard]')
 assert.equal(store.getItem('setform2-studies-v1-device'),null)
 for(let n=0;n<4;n++){
  click('#studyConsent input');save('#studyConsent')
  click('#studyTask input');save('#studyTask')
  click('#studyTask input');save('#studyTask')
  change('#studyExit [name=prefer]','short');change('#studyExit [name=returnFor]','recovery')
  save('#studyExit')
  click('[data-study=done]')
 }
 const records=JSON.parse(store.getItem('setform2-studies-v1-device')).athletes
 assert.equal(records.length,4)
 assert.equal(new Set(records.map(r=>r.trials[0].mode+r.trials[0].case)).size,4)
 assert.doesNotMatch(JSON.stringify(records),/id|name|email|2026-/)
 assert.match($('#modal').textContent,/2\/4 correct/)
 click('[data-study=undo]')
 assert.equal(JSON.parse(store.getItem('setform2-studies-v1-device')).athletes.length,3)
 click('[data-study=home]')
 click('[data-study=erase]')
 assert.deepEqual(JSON.parse(store.getItem('setform2-studies-v1-device')),{})
 assert.equal(store.getItem('setform2-active'),before)
 t.close()
 console.log('Opt-in comparison, withdrawal, four orders, response counts and erasure passed using synthetic volunteers')
}
check().then(study).catch(e=>{console.error(e);process.exit(1)})
