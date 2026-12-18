import {ascent,bridge,diagnose,pressJoints,recommendation,predict,report,eligible,saveDiary,readDiary} from '../web/lab-study.js'
function check(ok,why){if(!ok)throw Error(why)}
const rows=Array.from({length:31},(_,i)=>({t:i/10,shift:i>10&&i<=15?0:1}))
const rep={end:2.5,start:0,rise:0,top:2.5,up:2.5,pause:0}
const a=ascent(rep,rows)
check(a.stall===.5&&a.zone==='Middle','mid-rep stall')
check(bridge(rows,1,1.5,160),'bridge')
check(!bridge([],1,1.5,160),'camera dropout')
check(!bridge(rows.map(r=>({...r,shift:-1})),1,1.5,160),'reversal')
check(!ascent(rep,rows.filter(r=>r.t<1||r.t>1.5)),'low sampling rate')
check(!ascent({...rep,top:1,up:1},rows).stall,'bottom pause')
const diagnosis=diagnose([{...rep,up:1,top:1},{...rep,up:1,top:1},{...rep,up:1.6,top:1.6},rep],
 rows,{calls:Array.from({length:4},()=>({label:'Likely strict'}))})
check(diagnosis.calls[3].grinder,'grinder')
const strict={count:4,labels:['Strict','Strict','Strict','Strict','Likely assisted']}
const test={intent:'test'}
check(recommendation(diagnosis.calls,strict,test).max===3,'max')
check(recommendation(diagnosis.calls,{count:3,labels:strict.labels},test).max===3,'low rep')
check(recommendation(diagnosis.calls,strict,{intent:'work'}).max===null,'work set')
check(recommendation(diagnosis.calls,strict,{intent:'test',symptoms:true}).max===null,'symptoms')
check(recommendation(diagnosis.calls,{...strict,labels:[,,,, 'Unclear']},test).max===null,'unclear')
const poses=rows.map(({t})=>{
 const body=[]
 for(const [i,x,y] of [[11,.4,.4],[13,.4,.55],[15,.4,.7],[23,.45,.2],[25,.65,.1]])body[i]={x,y,visibility:1}
 return {t,body}
})
const joints=pressJoints([rep],poses,.5625)
check(joints[0].lockout===180,'visible arm')
check(pressJoints([rep],[],.5625)[0]===null,'hidden arm')
const change=diagnose([rep,rep],rows,{calls:[{label:'Likely strict'},{label:'Likely strict'}]},[joints[0],{...joints[0],hip:joints[0].hip+25}])
check(change.calls[1].label==='Questionable','hip change')
const cfg={mode:'box',depth:22,bw:99,load:0,variation:'low',intent:'test',technical:6,blind:true,quality:true,loss:50,count:6,total:6,rating:2}
const past=Array.from({length:6},(_,i)=>({...cfg,id:i,date:'2026-03-0'+(i+1),prediction:{point:1}}))
const now={...cfg,id:6,date:'2026-04-10',rating:0,technical:7}
const p=predict(past,now)
check(p.source==='Personal estimate'&&p.point>1,'personal')
check(predict(past,{...now,rating:4}).point===p.point,'rating leakage')
check(predict(past,{...now,depth:11}).n===0,'depth')
check(predict(past,{...now,load:12}).n===0,'load')
check(predict(past,{...now,mode:'chin'}).n===0,'movement')
check(predict(past,{...now,date:'2026-01-01'}).n===0,'future')
check(predict(past,{...now,id:5}).n===5,'self')
check(predict(past.map(r=>({...r,date:now.date})),now).source==='Generic estimate','one session')
check(!eligible({...cfg,blind:false})&&!eligible({...cfg,rating:5})&&!eligible({...cfg,count:5}),'exclusions')
const summary=report([...past,now],now)
check(summary.mae===1&&summary.within===100&&summary.delta===1,'adaptation')
check(report([...past,{...now,date:'2026-12-17'}],now).delta===null,'16 weeks')
console.log('Study tests passed')

{
 const memory=new Map()
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)}})
  check(saveDiary([{id:'clip',date:'2026-03-15',reps:[]}]),'save')
  check(readDiary()[0].id==='clip'&&memory.size===1,'restore')
  check(saveDiary([])&&readDiary().length===0,'clear')
 }finally{
  if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor)
  else delete globalThis.localStorage
 }
}
