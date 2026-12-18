// Fixed-camera block matching. All coordinates in the resized luminance image.
// Reject static blocks and prefer the smallest offset for ambiguous matches.
import {bridge} from './lab-study.js'
function flow(a,b,w,h){
 const vectors=[],rad=Math.min(14,Math.max(4,Math.round(h*.09))),side=Math.round(rad*.65)
 for(let y=4;y<h-4;y+=6)for(let x=4;x<w-4;x+=6){
  const origin=y*w+x
  let low=255,high=0,base=0
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
   const k=origin+j*w+i,v=a[k]
   low=Math.min(low,v);high=Math.max(high,v);base+=Math.abs(v-b[k])
  }
  if(high-low<12||base<110)continue
  let best=base,dx=0,dy=0
  const test=(u,v)=>{
   if(x+u<3||x+u>=w-3||y+v<3||y+v>=h-3)return
   const d=v*w+u
   let sum=2*(Math.abs(u)+Math.abs(v))
   for(let j=-3;j<=3;j++){
    const p=origin+j*w
    for(let k=p-3;k<=p+3;k++)sum+=Math.abs(a[k]-b[k+d])
    if(sum>=best)return
   }
   best=sum;dx=u;dy=v
  }
  // Search pure vertical motion at full resolution, even at very low speed.
  for(let v=-rad;v<=rad;v++)test(0,v)
  for(let v=-rad;v<=rad;v+=2)for(let u=-side;u<=side;u+=2)test(u,v)
  const tx=dx,ty=dy
  for(let v=ty-1;v<=ty+1;v++)for(let u=tx-1;u<=tx+1;u++)test(u,v)
  if(best<base*.72&&best<49*18)vectors.push({x,y,dx,dy})
 }
 return vectors
}
function median(xs){
 const n=xs.length
 if(!n)return 0
 xs.sort((a,b)=>a-b)
 return (xs[n>>1]+xs[(n-1)>>1])/2
}
export function step(a,b,w,h){
 const vectors=flow(a,b,w,h)
 const vy=vectors.map(p=>-p.dy)
 const up=vy.filter(v=>v>0),down=vy.filter(v=>v<0)
 const n=up.length+down.length
 const shift=n<4?0:median(vy)*Math.min(1,n/10)
 return {shift,vectors,n}
}

// Group same-direction movements across brief detection gaps. Require enough
// spatial travel for a stroke, then pair consecutive down/up (press) or up/down
// (pull) phases. Times always come from the decoder, never wall time.
export function strokes(rows,h){
 const runs=[]
 let run
 for(let i=1;i<rows.length;i++){
  const r=rows[i],prior=rows[i-1]
  if(r.t-prior.t>.26){run=null;continue}
  if(Math.abs(r.shift)<.5)continue
  const dir=Math.sign(r.shift)
  if(!run||run.dir!==dir||(prior.t-run.end>.29&&!(dir===1&&bridge(rows,run.end,prior.t,h)))){
   run={dir,start:prior.t,end:r.t,dist:0,count:0,patches:0}
   runs.push(run)
  }
  run.dist+=Math.abs(r.shift)/h
  run.end=r.t
  run.count++
  run.patches+=r.n
 }
 const merged=[]
 for(const r of runs){
  if(r.count<2&&r.dist<.06)continue
  const p=merged.at(-1)
  if(p&&r.dir===p.dir&&r.start-p.end<.32){
   p.end=r.end;p.dist+=r.dist;p.count+=r.count;p.patches+=r.patches
  }else merged.push(r)
 }
 return merged.filter(r=>r.end-r.start>=.16&&r.count>=3&&r.dist>=.045)
}
export function detect(rows,h,pull){
 const phases=strokes(rows,h),groups=[]
 let prev
 for(let i=1;i<phases.length;i++){
  const a=phases[i-1],b=phases[i]
  if(a.dir!==(pull?1:-1)||b.dir===a.dir||b.start-a.end>3)continue
  const balance=Math.min(a.dist,b.dist)/Math.max(a.dist,b.dist)
  if(balance<.37||Math.max(a.dist,b.dist)<.065)continue
  const [up,down]=pull?[a,b]:[b,a]
  const rep={start:a.start,end:b.end,up:up.end-up.start,down:down.end-down.start,
    rise:up.start,top:up.end,travel:(up.dist+down.dist)/2,balance,
    coverage:(a.patches+b.patches)/(a.count+b.count),pause:b.start-a.end}
  // Treat a small movement before a long pause as setup. Long rests
  // alone are common between hard reps and shouldn't split a set.
  const gap=prev?a.start-prev.end:Infinity
  const ratio=prev?Math.min(prev.travel,rep.travel)/Math.max(prev.travel,rep.travel):1
  if(gap>5||ratio<.48||(gap>2&&ratio<.72))groups.push([])
  groups.at(-1).push(rep)
  prev=rep
 }
 const score=g=>g.reduce((n,r)=>n+Math.min(.2,r.travel)*r.balance*Math.min(1,r.coverage/14),0)
 return groups.sort((a,b)=>score(b)-score(a))[0]||[]
}

// Compare movement in the image. No conversion to centimetres, load or force.
export function summarize(reps,rows,pull=false){
 if(!reps.length)return null
 const first=reps[0],last=reps.at(-1),travel=median(reps.slice(0,3).map(r=>r.travel))
 const sampled=rows.filter(r=>r.t>=first.start&&r.t<=last.end)
 const gaps=sampled.some((r,i)=>i&&r.t-sampled[i-1].t>.25)
 const hz=(sampled.length-1)/(last.end-first.start)
 const poor=gaps||hz<7||reps.some(r=>r.coverage<9||r.balance<.6)
 const flags=reps.map((r,i)=>{
  const notes=[]
  if(r.travel<travel*.8)notes.push('Shorter travel')
  if(r.travel>travel*1.2)notes.push('Longer travel')
  if(r.balance<.6||r.coverage<9)notes.push('Unclear motion')
  if(i>=2&&r.up<reps[i-1].up*.78)notes.push('Sudden speed-up')
  if(pull&&r.hipLead)notes.push('Hips rose early')
  return notes
 })
 const stable=!flags.some(f=>f.length)
 const comparable=reps.length>1&&!poor&&stable
 const loss=comparable?Math.round(100*(1-first.up/last.up)):null
 // Only a broad exploratory signal. A deliberate tempo or change in technique
 // invalidates this proxy. This does not learn from the person's reported RIR.
 const rir=!comparable||reps.length<3?null:loss>=35?[0,2]:loss>=20?[1,3]:null
 return {loss,rir,flags,poor,hz,travel,stable}
}

// Look for sustained differential rise, not absolute upward motion. The
// shoulders, hips and knees all move up together in a rigid pull.
function hipSignal(poses,rep){
 const points=[]
 for(const {t,body} of poses){
  if(t<rep.rise-.2||t>rep.rise+Math.min(.5,rep.up*.55))continue
  const pair=i=>{
   const a=body[i],b=body[i+1]
   if(![a,b].every(p=>p?.visibility>=.65&&p.y>=0&&p.y<=1))return null
   return (a.y+b.y)/2
  }
  const s=pair(11),h=pair(23)
  if(s!==null&&h!==null&&h-s>=.1)points.push({t,s,h,k:pair(25)})
 }
 const base=points[0]
 if(!base||base.t>rep.rise+.08)return null
 const after=points.slice(1).filter(p=>p.t>=rep.rise)
 if(after.length<2||after.at(-1).t-rep.rise<.16)return null
 const repeated=test=>after.some((p,i)=>i>0&&p.t-after[i-1].t<=.24&&test(p)&&test(after[i-1]))
 const early=p=>base.h-p.h>.035&&base.h-p.h-(base.s-p.s)>.03
 const knees=p=>base.k!=null&&p.k!=null&&base.k-p.k-(base.h-p.h)>.04
 return {lead:repeated(early),drive:repeated(p=>early(p)&&knees(p))}
}
export function hipLead(poses,rep){
 return !!hipSignal(poses,rep)?.lead
}

// Automatic calls are provisional and independent of user edits. A fast rep
// by itself never implies assistance. Never interpret invisible hips as still.
export function assess(reps,rows,pull,poses=[]){
 const stats=summarize(reps,rows,pull)
 if(!stats)return null
 const calls=reps.map((r,i)=>{
  const segment=rows.filter(p=>p.t>=r.start&&p.t<=r.end)
  const sparse=segment.length<2||(segment.length-1)/(r.end-r.start)<7||
   segment.some((p,j)=>j&&p.t-segment[j-1].t>.25)
  const hip=pull?hipSignal(poses,r):null
  const flags=stats.flags[i].slice()
  if(hip?.lead)flags.push('Hips rose ahead of shoulders')
  if(hip?.drive)flags.push('Knees rose relative to hips')
  if(sparse)flags.push('Too few frames')
  const unclear=sparse||flags.includes('Unclear motion')
  const assisted=hip?.lead&&(hip.drive||flags.includes('Sudden speed-up'))
  if(pull&&!hip)flags.push('Hip movement unavailable')
  const label=unclear?'Unclear':assisted?'Likely assisted':
   flags.some(f=>f!=='Hip movement unavailable')?'Questionable':
   pull&&!hip?'Unclear':'Likely strict'
  const reason=flags.join(' · ')||(pull?'Consistent travel with no early hip rise detected.':
   'Consistent motion with no sudden speed-up. Depth and lockout are unverified.')
  return {label,reason}
 })
 return {...stats,calls}
}

// Freeze the original signals. A correction changes the contiguous prefix,
// never the original verdict. Do not compare very different ranges or bad data.
export function strictSet(reps,rows,analysis,marks=[]){
 const labels=analysis.calls.map((c,i)=>marks[i]||c.label)
 const stop=labels.findIndex(l=>l!=='Strict'&&l!=='Likely strict')
 const count=stop<0?labels.length:stop
 const prefix=reps.slice(0,count)
 const stats=summarize(prefix,rows)
 return {count,labels,loss:stats?.loss??null,rir:stats?.rir??null}
}
