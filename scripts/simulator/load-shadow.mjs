// Simulation only. No UI, storage or prescription writes.
const eligible=new Set(['Weighted pull-up','Weighted dip'])
const sameSlot=(a,b)=>['slotId','n','testKey','grip','setup','stageId'].every(k=>a[k]===b[k])
const kg=n=>Number.isFinite(n)&&n>0
function evidence(log,increment){
 const x=log.snapshot,target=x.originalTarget||x
 if(log.complete!=='yes'||log.form!=='yes'||log.joints!=='ok'||+log.discomfort>0||
    log.unusual||log.setupChanged||log.easy||log.light||log.resumed||log.aux||log.supportUsed||log.slow==='yes'||
    ['Slower','New setup'].includes(log.speed)||x.light||x.modified||x.modification||x.rehab||x.returning||
    !kg(x.plannedKg)||!Array.isArray(log.setLoads)||!/^([0-5]|5\+)$/.test(log.lastRir))return
 const reps=String(log.actual||'').trim().split(/[, ]+/).map(Number)
 const loads=log.setLoads
 if(!Number.isInteger(target.s)||target.s<=0||!(+target.r>0)||loads.length!==target.s||reps.length!==target.s||
    reps.some(r=>!Number.isInteger(r)||r<+target.r)||!loads.every(kg))return
 const range=String(x.rir).match(/^(\d+)(?:[–-](\d+))?$/)
 if(!range)return
 const gap=parseInt(log.lastRir)-Number(range[2]||range[1])
 if(gap<0)return
 // A confirmed step-up earns at most one step above its ORIGINAL prescription.
 const next=+(x.plannedKg+increment).toFixed(2)
 if(loads.every(n=>n>=next))return {trigger:'heavier',next}
 if(loads.every(n=>n===x.plannedKg)&&gap>=2)return {trigger:'reserve',next}
}
export function shadowLoad({history,slot,retest,increment,bw,station,action,protectedReturn=false}){
 // No shadow suggestion if even the baseline cannot be checked safely.
 if(!kg(bw)||!kg(station)||bw+retest>station)return {retest,proposed:null}
 const unchanged={retest,proposed:retest}
 if(!eligible.has(slot.n)||!slot.slotId||!slot.setup||!slot.testKey||slot.stageId!=='weighted'||
    slot.n==='Weighted pull-up'&&(!slot.grip||slot.grip==='Grip unconfirmed')||
    !kg(increment)||!kg(retest)||protectedReturn||
    !['Repeat','Advance','Build','Reset'].includes(action))return unchanged
 const sessions=history.filter(({log})=>log.snapshot?.slotId===slot.slotId).sort((a,b)=>a.week-b.week)
 if(sessions.some(({log:a})=>a.form==='no'||a.joints!=='ok'||+a.discomfort>0||a.unusual||a.resumed||a.snapshot.returning||a.snapshot.rehab))return unchanged
 // A completed third-session step-up must not erase the first two
 // qualifying reserve sessions. Never bridge a setup change or a missed day.
 const loading=sessions.filter(r=>r.week%4!==0).slice(-3)
 if(loading.length<2||new Set(loading.map(r=>r.week)).size!==loading.length)return unchanged
 const candidates=loading.map(r=>sameSlot(r.log.snapshot,slot)&&evidence(r.log,increment))
 for(let i=loading.length-1;i>=1;i--){
  const a=candidates[i-1],b=candidates[i]
  if(!a||!b||a.trigger!==b.trigger||loading[i].week!==loading[i-1].week+1)continue
  if(i<loading.length-1&&!candidates.at(-1))continue
  const logged=Math.min(a.next,b.next)
  const proposed=Math.max(retest,logged)
  if(proposed>200||bw+proposed>station)return unchanged
  return {retest,logged,proposed,trigger:a.trigger,weeks:[loading[i-1].week,loading[i].week]}
 }
 return unchanged
}
