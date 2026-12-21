import { wallPartialSlots as slots } from '../web/learning-variations.js'

export const weeks=[1,2,3,5,6,7]
export function fixture(growing=['shallow'],names=['wall','shallow','deep']) {
  const plan={c:{kg:100},learning:{jointCaps:{shoulder:15,wrist:15,elbow:15}},logs:{}}
  for (const w of weeks) for (const [day,name] of names.entries()) {
    const wall=name==='wall', arms=name==='arms', depth=name==='deep'?22:11
    const n=wall?'Wall HSPU partials':arms?'Cable pressdown':'Box HSPU'
    const testKey=wall?n+' • 12 cm head target · Hands on floor':arms?n:n+' • '+depth+' cm deficit · No vest'
    const reps=10+(growing.includes(name)?weeks.indexOf(w):0)
    plan.logs[w+'-'+day+'-0']={
      workoutDate:new Date(Date.UTC(2026,0,5+(w-1)*7+day)).toISOString().slice(0,10),
      actual:[reps,reps,reps].join(','),firstRir:'2',lastRir:'2',standardSet:'on',
      form:'yes',complete:'yes',joints:'ok',discomfort:0,slow:'no',
      modelValue:wall?12:0,...(arms?{actualLoad:20,aux:true}:{}),
      snapshot:{n,testKey,s:3,rir:2,...slots[name],...(wall?{handHeight:0}:arms?{}:{boxSetup:'tape'}),
        model:{key:wall?'wall-floor':arms?'cable':'box-'+depth,kind:wall?'depth':'box',partial:wall,rate:2,bw:100}}
    }
  }
  return plan
}
