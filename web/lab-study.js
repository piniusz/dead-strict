// Form Lab research tools. Inputs are detector samples, never workout state.
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const median=a=>{
 const s=a.slice().sort((x,y)=>x-y)
 return s.length?(s[(s.length-1)>>1]+s[s.length>>1])/2:null
}
const round=n=>n==null?null:Math.round(n*100)/100
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))

// At a dead stop optical flow falls to zero. Reconnect only two upward
// segments separated by sampled stillness, with no meaningful reversal.
export function bridge(rows,start,end,h){
 const gap=end-start
 if(gap<=.29||gap>1.6)return false
 const part=rows.filter(p=>p.t>start&&p.t<=end)
 if(part.length<Math.ceil(gap*6))return false
 let prev=start,reverse=0
 for(const p of part){
  if(p.t-prev>.23)return false
  prev=p.t
  reverse+=Math.max(0,-p.shift)
 }
 return end-prev<.23&&reverse<h*.012
}

export function ascent(rep,rows){
 const frames=rows.filter(r=>r.t>=rep.rise&&r.t<=rep.top)
 const samples=frames.slice(1).map((p,i)=>({dt:p.t-frames[i].t,d:Math.max(p.shift,0)}))
 const distance=samples.reduce((n,x)=>n+x.d,0)
 if(!distance||samples.length<5||samples.some(s=>s.dt>.24)||samples.length/rep.up<7)return null
 const thirds=[0,0,0]
 let pos=0,still=0,stall=0,at=null
 for(const {dt,d} of samples){
  const next=pos+d/distance
  if(pos>=.1&&next<=.9&&d/distance<=.08*dt){
   still+=dt
   if(still>stall){stall=still;at=pos}
  }else still=0
  if(next>pos){
   for(let j=0;j<3;j++){
    const overlap=Math.min(next,(j+1)/3)-Math.max(pos,j/3)
    thirds[j]+=dt*Math.max(0,overlap)/(next-pos)
   }
  }else thirds[Math.min(2,Math.floor(pos*3))]+=dt
  pos=next
 }
 const names=['Bottom','Middle','Top']
 const stalled=stall>=.4-1e-6
 const longest=thirds.indexOf(Math.max(...thirds))
 const zone=stalled?names[Math.floor(at*3)]:thirds[longest]>=rep.up*.45?names[longest]:null
 return {thirds:thirds.map(round),zone,stall:stalled?round(stall):0}
}

const angle=(a,b,c)=>{
 if(!a||!b||!c)return null
 const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y]
 const len=Math.hypot(...u)*Math.hypot(...v)
 return len<.001?null:Math.acos(clamp((u[0]*v[0]+u[1]*v[1])/len,-1,1))*180/Math.PI
}
// Use a single visible side per set. MediaPipe coordinates have been
// restored to video orientation by lab-pose.html. Correct aspect ratio.
export function pressJoints(reps,poses,aspect){
 const none=reps.map(()=>null)
 if(!poses.length||!Number.isFinite(aspect)||aspect<=0)return none
 const sides=[0,1].map(side=>poses.filter(p=>p.t>=reps[0].start-.15&&p.t<=reps.at(-1).end+.15).map(p=>{
  const point=i=>{
   const a=p.body[i+side]
   return a?.visibility>=.7&&a.x>=0&&a.x<=1&&a.y>=0&&a.y<=1?{x:a.x*aspect,y:a.y}:null
  }
  const [s,e,w,h,k]=[11,13,15,23,25].map(point)
  const elbow=angle(s,e,w)
  if(elbow==null||w.y<=s.y)return null
  return {t:p.t,elbow,hip:angle(s,h,k),torso:h?Math.atan2(Math.abs(h.x-s.x),Math.abs(h.y-s.y))*180/Math.PI:null,
   reach:100*(s.x-w.x),shoulder:angle(e,s,h)}
 }).filter(Boolean))
 const points=sides[0].length>=sides[1].length?sides[0]:sides[1]
 const value=(ps,key)=>round(median(ps.map(p=>p[key]).filter(Number.isFinite)))
 return reps.map(r=>{
  const bottom=points.filter(p=>p.t>=r.rise-r.pause-.14&&p.t<=r.rise+.14)
  const top=points.filter(p=>p.t>=r.top-.16&&p.t<=r.top+.15)
  const moving=points.filter(p=>p.t>=r.rise&&p.t<=r.top)
  if(!bottom.length||!top.length||moving.length<3)return null
  return {bottom:value(bottom,'elbow'),lockout:value(top,'elbow'),hip:value(moving,'hip'),
   torso:value(moving,'torso'),shoulder:value(top,'shoulder'),reach:value(bottom,'reach')}
 })
}

export function diagnose(reps,rows,analysis,press=[]){
 const fresh=median(reps.slice(0,Math.min(2,reps.length)).map(r=>r.up))
 const calls=analysis.calls.map((call,i)=>{
  const joints=press[i]||null,ref=press[0],issues=[]
  if(joints&&ref&&i){
   const delta=key=>Number.isFinite(joints[key])&&Number.isFinite(ref[key])?joints[key]-ref[key]:0
   if(delta('bottom')>15)issues.push('Less elbow bend at bottom')
   if(delta('lockout')< -15)issues.push('Less extension at top')
   if(Math.abs(delta('torso'))>12)issues.push('Torso angle changed')
   if(Math.abs(delta('hip'))>18)issues.push('Hip angle changed')
   if(Math.abs(delta('reach'))>6)issues.push('Shoulder moved relative to wrist')
  }
  const trace=ascent(reps[i],rows)
  const ratio=reps[i].up/fresh
  const loss=100*(1-1/ratio)
  const grinder=!!trace&&call.label!=='Unclear'&&(
    (trace.stall>0&&(loss>=40||trace.stall>=.65))||
    (ratio>=2.5&&reps[i].up>=1.5))
  const label=issues.length&&call.label==='Likely strict'?'Questionable':call.label
  const reason=issues.length?issues.join(' · '):joints&&label==='Likely strict'?
   (i?'No large change from the first rep detected.':'First rep used as the joint reference.'):call.reason
  return {label,reason,trace,joints,loss:round(loss),grinder,effort:!trace?'Insufficient samples':
   grinder?'Grinder':trace.stall?'Mid-rep pause':loss>=40?'Slower':'Steady'}
 })
 return {...analysis,calls}
}

export function recommendation(calls,strict,settings){
 const n=strict.count
 const last=calls[n-1]
 const blocked=settings.symptoms||settings.intent==='tempo'||!n||
  calls.slice(0,n).some(c=>!c.trace||c.label==='Unclear')||
  ['Questionable','Unclear'].includes(strict.labels[n])
 if(settings.intent!=='test'||blocked){
  return {max:null,technical:null,reason:settings.symptoms?'Symptoms reported. Defer this test.':
   settings.intent!=='test'?'Only an AMRAP can set a test maximum.':'Review the unclear reps before using this test.'}
 }
 const buffer=last.grinder&&n>=4?1:0
 return {technical:n,max:n-buffer,reason:buffer?'Final strict rep was a grinder. Suggested starting buffer of one rep.':
  last.grinder?'Low-rep test. Keep the strict count and review the replay.':'Keep the strict count. No extra buffer.'}
}

export function wallMeasurement(s){
 if(s.mode!=='wall')return true
 if(!Number.isFinite(s.depth)||!Number.isFinite(s.hands)||s.hands<0||s.depth<0)return false
 if(s.direction==='floor')return s.depth===0
 if(s.direction==='deficit')return s.depth>0&&s.depth<=s.hands
 return s.direction==='target'&&s.depth>0
}
export const sameSetup=(a,b)=>a.mode===b.mode&&a.depth===b.depth&&a.variation===b.variation&&
 (a.mode!=='wall'||wallMeasurement(a)&&wallMeasurement(b)&&a.direction===b.direction&&a.hands===b.hands)
export const match=(a,b)=>sameSetup(a,b)&&a.load===b.load&&
 (a.bw==null&&b.bw==null||a.bw!=null&&b.bw!=null&&Math.abs(a.bw-b.bw)<=3)
const safe=s=>s.quality&&wallMeasurement(s)&&!s.missingFrames&&s.intent!=='tempo'&&!s.symptoms&&s.count>=3&&Number.isFinite(s.loss)
export function eligible(s){
 return !!(safe(s)&&s.blind&&Number.isInteger(s.rating)&&s.rating>=0&&s.rating<=4&&s.count===s.total)
}
export function predict(history,current){
 const prior=history.filter(s=>s.id!==current.id&&s.date<=current.date&&sameSetup(s,current)&&eligible(s))
 const nearby=prior.filter(s=>Math.abs(s.loss-current.loss)<=15&&Math.abs(s.count-current.count)<=3&&
  Math.abs(s.load-current.load)<=5&&(current.bw==null||s.bw==null||Math.abs(s.bw-current.bw)<=5))
 const days=new Set(nearby.map(s=>s.date))
 const personal=nearby.length>=6&&days.size>=3
 const baseline=current.loss>=35?1:current.loss>=20?2:null
 const info={n:nearby.length,days:days.size,point:null,range:null,source:'Insufficient signal'}
 if(!safe(current))return info
 let point=baseline
 if(personal){
  const weights=nearby.map(s=>
   1/(1+Math.abs(s.loss-current.loss)/6+Math.abs(s.load-current.load)/2+
    Math.abs(s.count-current.count)/2+(s.bw!=null&&current.bw!=null?Math.abs(s.bw-current.bw)/3:1))/
    nearby.filter(x=>x.date===s.date).length)
  const daily=nearby.reduce((sum,r,i)=>sum+weights[i]*r.rating,0)/weights.reduce((a,b)=>a+b,0)
  point=baseline==null?daily:(daily*days.size+2*baseline)/(days.size+2)
 }
 if(point==null)return info
 const center=Math.round(point)
 return {...info,point:round(point),range:[Math.max(0,center-1),center+1],source:personal?'Personal estimate':'Generic estimate'}
}
export function report(history,current){
 const data=history.filter(s=>sameSetup(s,current))
 const clean=data.filter(eligible)
 const errors=clean.filter(s=>Number.isFinite(s.prediction?.point)).map(s=>Math.abs(s.prediction.point-s.rating))
 const tests=data.filter(s=>match(s,current)&&s.intent==='test'&&s.technical!=null&&!s.symptoms&&!s.missingFrames)
  .sort((a,b)=>a.date.localeCompare(b.date)||a.saved-b.saved)
 const latest=tests.at(-1)
 const block=latest?tests.filter(t=>Date.parse(latest.date)-Date.parse(t.date)<=112*86400000):[]
 const first=block.find(s=>s.date!==latest.date)
 const bands=[0,1,2,3,4].map(r=>{const set=clean.filter(s=>s.rating===r);return {r,n:set.length,loss:round(median(set.map(x=>x.loss)))}}).filter(b=>b.n)
 return {bands,n:clean.length,scored:errors.length,mae:errors.length?round(mean(errors)):null,
  within:errors.length?Math.round(100*mean(errors.map(e=>Number(e<=1)))):null,
  delta:first?latest.technical-first.technical:null,first,latest}
}

const diaryKey='dead-strict-form-lab-v1'
export function readDiary(){
 try{
  const log=JSON.parse(localStorage.getItem(diaryKey)||'[]')
  return Array.isArray(log)&&log.every(x=>x&&typeof x.id==='string'&&typeof x.date==='string'&&Array.isArray(x.reps))?log:null
 }catch{return null}
}
export function saveDiary(log){
 try{localStorage.setItem(diaryKey,JSON.stringify(log));return true}
 catch{return false}
}

export function labelAgreement(history,current){
 const rows=history.filter(s=>s.blindLabel&&match(s,current))
 const valid=rows.filter(s=>!s.missingFrames&&s.blindLabel.visibility==='clear'&&Number.isInteger(s.blindLabel.count)&&Number.isInteger(s.originalCount))
 const disagreements=valid.filter(s=>s.blindLabel.count!==s.originalCount)
 return {usable:valid.length,missing:rows.length-valid.length,disagree:disagreements.length,
  meanDifference:valid.length?round(mean(valid.map(s=>Math.abs(s.blindLabel.count-s.originalCount)))):null}
}
