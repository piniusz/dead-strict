import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveExerciseId } from '../web/catalog.js'
import { fixture } from './shadow-fixture.mjs'
import { reviewModel, reviewHTML, withPreferences, settingsHTML } from '../web/learning-review.js'
import { variationCatalog } from '../web/learning-variations.js'
import { variationPrior } from '../web/learning-priors.js'
import { relationshipsHTML } from '../web/learning-relationships.js'

const source=file=>readFileSync('web/'+file,'utf8')
const bindings=source('learning-ui.js').match(/const rules=({[^}]+})/)[1]
const {rules,defaults,plan}=new Function(source('engine.js')+'\nreturn {rules:'+bindings+',defaults,plan}')()
const date='2026-03-02'
const answers={equipment:true,schedule:true,recovered:true,trial:true,reps:'5',reserve:'2',targetCm:'16'}
function sample(...args) {
  const s=fixture(...args)
  return {...s,week:8,tests:{1:{}},checks:{},c:{...defaults,kg:100,pull:'none',rehab:false}}
}
const review=(s,a=answers)=>reviewModel(s,rules,date,a)
const active=sample(), original=structuredClone(active)
const prescribed=plan(active,7)
const model=review(active)
assert.equal(model.decision.status,'shadow',model.decision.reason)
const html=reviewHTML(model)
for(const part of ['Box bottom pause','3 sets','RIR spread','reps/block','Parameter SD','familiarization','calibration',
  'Shoulder','Elbow','Wrist','unproven','cooldown','next morning','18 exercise logs','Week 11','prior only'])
  assert.ok(html.toLowerCase().includes(part.toLowerCase()),part)
assert.match(html,/Logged · 10,10,10 reps/)
assert.match(html,/First set · 2 RIR/)
assert.equal(html.match(/<table/g).length,1)
assert.ok(!/apply swap|adopt trial/i.test(html))
const wall=reviewHTML(review(sample(['deep','shallow'])))
assert.match(wall,/16 cm head target/)
assert.match(wall,/7.5 → 8.25/)
const cable=reviewHTML(review(sample([],['wall','arms'])))
assert.match(cable,/Direct calibration/)
assert.match(cable,/cable load/)
const productive=review(sample(['wall','deep','shallow']))
assert.match(reviewHTML(productive),/Keep current program/)
assert.ok(reviewHTML(productive).includes(productive.decision.reason))
for(const key of ['equipment','schedule','recovered','trial'])
  assert.equal(review(active,{...answers,[key]:false}).decision.status,'keep')
for(const [change,reason] of [
  [s=>delete s.logs['7-0-0'].joints,/morning/],
  [s=>s.carryPauses={push:true},/pause/],
  [s=>{s.c.rehab=true;s.c.pull='chin'},/return/],
  [s=>s.athleteMemory={trials:[{cycle:0,start:5}]},/cooldown/],
  [s=>s.elbow={q:{screen:'urgent'}},/hold/],
  [s=>delete s.learning.jointCaps.wrist,/caps/],
  [s=>s.learning.availableDays=2,/schedule/],
  [s=>s.learning.jointCaps.wrist=1,/budget/]
]) {
  const s=sample()
  change(s)
  assert.match(review(s).decision.reason,reason)
}
// Move both clean blocks forward by four weeks, preserving the date gaps.
const late=sample()
late.week=12
late.logs=Object.fromEntries(Object.entries(late.logs).map(([key,log])=>{
  const [week,day,slot]=key.split('-')
  log.workoutDate=new Date(Date.parse(log.workoutDate)+28*86400000).toISOString().slice(0,10)
  return [[Number(week)+4,day,slot].join('-'),log]
}))
late.logs['1-0-0']={workoutDate:'2026-01-05',snapshot:{n:'Pulling rehab',s:0},actual:'',discomfort:0,joints:''}
const week13=s=>reviewModel(s,rules,'2026-03-30',answers)
const clean=week13(late)
assert.equal(clean.nextWeek,13)
assert.equal(clean.decision.status,'shadow',clean.decision.reason)
for(const change of [
  s=>s.logs['1-0-0'].discomfort=1,
  s=>s.logs['1-0-0']={...active.logs['1-0-0'],joints:''},
  s=>delete s.logs['11-0-0'].joints,
  s=>s.elbow={q:{},rows:[{morning:''}]}
]) {
  const pending=structuredClone(late)
  change(pending)
  const {decision}=week13(pending)
  assert.equal(decision.status,'keep')
  assert.match(decision.reason,/pending morning checks/)
}
const legacy=sample()
delete legacy.learning
for(const {snapshot} of Object.values(legacy.logs))
  for(const key of ['goalId','stageId','slotId','slotPurpose']) delete snapshot[key]
assert.match(review(legacy).decision.reason,/cannot be inferred/)
assert.match(reviewHTML(review({c:defaults,checks:{}})),/Keep current program/)
assert.ok(!settingsHTML({priority:['<img>']}).includes('<img>'))
const updated=withPreferences(active,['vertical-pull','dip'],{availableDays:'4',sessionMinutes:'50',shoulder:'14',wrist:'0'})
assert.deepEqual(updated.learning,{priority:['vertical-pull','dip'],availableDays:4,sessionMinutes:50,jointCaps:{shoulder:14,wrist:0}})
assert.deepEqual(withPreferences(updated,[],{}).learning,{})
assert.deepEqual(withPreferences(updated,[],{
  availableDays:'  ',sessionMinutes:'\t',shoulder:' ',elbow:'  ',wrist:'\n'
}).learning,{})
assert.deepEqual(withPreferences(updated,[],{elbow:' 0 ',wrist:' '}).learning,{jointCaps:{elbow:0}})
assert.throws(()=>withPreferences(active,[],{availableDays:'8'}))
assert.throws(()=>withPreferences(active,[],{wrist:'-1'}))
assert.deepEqual(active,original)
assert.deepEqual(updated.logs,original.logs)
assert.deepEqual(plan(updated,7),prescribed)
assert.deepEqual(plan(active,7),prescribed)
for(const file of ['learning-ui.js','learning-review.js','learning-shadow.js','learn.js','catalog.js',
  'learning-priors.js','learning-relationships.js'])
  assert.ok(source('sw.js').includes("'/"+file+"'"))
console.log('Verified shadow rendering, eligibility, settings and unchanged prescriptions and logs.')

// Exercise the browser entry point with a minimal dialog and form adapter.
// Reopening or submitting a preview must never call persist.
const controls={}, writes=[]
let rendered=''
const order={replaceChildren(){},append(){}}
const form={elements:{pattern:{options:[{value:'vertical-push'}],value:'vertical-push'}}}
const fields={reps:{},reserve:{}}
function show(title,html) {
  rendered=html
  controls['#learnCheck']=html.includes('id="learnCheck"')?{elements:fields}:null
}
const query=id=>controls[id]??(controls[id]={})
Object.assign(controls,{'#learnPrefs':form,'#learnOrder':order,'#dialog':{close(){}}})
class TestData extends Map {
  constructor(node){super(Object.entries(node.values))}
}
const window={}
let repaints=0
const document={body:{dataset:{screen:'progress'}},createElement:()=>({append(){},setAttribute(){}})}
const ui=source('learning-ui.js').replace(/^import .*$/gm,'')
const bootstrap=new Function('state','$','show','persist','localDate','document','FormData','toast',
  'reviewModel','reviewHTML','settingsHTML','withPreferences','window','resolveExerciseId','paintScreen',
  'relationshipsHTML',source('engine.js')+'\n'+ui)
bootstrap(active,query,show,value=>{writes.push(value);return true},()=>date,document,TestData,()=>{},
  reviewModel,reviewHTML,settingsHTML,withPreferences,window,resolveExerciseId,()=>repaints++,relationshipsHTML)
assert.equal(window.exerciseIdForProgress,resolveExerciseId)
assert.equal(repaints,1)
assert.match(source('index.html'),/id="relationships"[^>]*data-page="progress"/)
controls['#relationships'].onclick()
const expected={
  'wall-reduced-range':[0,1.5,'0 reps','−1.5 to +1.5 reps'],
  'box-bottom-pause':[-2,2,'−2 reps','−4 to 0 reps'],
  'box-slow-lowering':[-2,2,'−2 reps','−4 to 0 reps'],
  'pull-dead-stop':[0.88,0.08,'88% of total','80% to 96%'],
  'chin-mid-pause':[0.88,0.08,'88% of total','80% to 96%'],
  'dip-bottom-pause':[0.88,0.08,'88% of total','80% to 96%']
}
const rows=[...rendered.matchAll(/<details data-variation="([^"]+)">([\s\S]*?)<\/details>/g)]
assert.deepEqual(rows.map(m=>m[1]),Object.keys(expected))
for(const [,id,row] of rows){
  const [mean,sd,value,range]=expected[id]
  const item=variationCatalog.find(v=>v.id===id)
  assert.deepEqual(variationPrior(item),{mean,sd})
  assert.notEqual(variationPrior(item),variationPrior(item))
  for(const label of [value,range,'No personal comparison yet','Coaching default, no direct evidence',
    'https://doi.org/','Evidence review'])assert.ok(row.includes(label),id+' '+label)
}
assert.equal(variationPrior(variationCatalog.find(v=>v.id==='pressdown-pause')),null)
assert.doesNotMatch(rendered,/<(?:input|button|form|select)|<details[^>]*\bopen\b|pressdown-pause/)
assert.match(rendered,/Overhead cable triceps extension → Cable pressdown → Overhead dumbbell triceps extension/)
assert.match(rendered,/Growth evidence only, not proven to improve your press/)
const gaps=rendered.split('class="relRows relGaps"')[1].replace(/<[^>]+>/g,'')
assert.match(gaps,/Carryover[\s\S]*No good evidence yet[\s\S]*Pull-up vs chin-up/)
assert.doesNotMatch(gaps,/\d/)
assert.equal(writes.length,0)
assert.deepEqual(active,original)
assert.deepEqual(plan(active,7),prescribed)
console.log('Verified six read-only defaults, assumed ranges, sources, accessory order and evidence gaps.')
const event={preventDefault(){}}
controls['#shadowReview'].onclick()
assert.match(rendered,/Keep current program/)
controls['#learnCheck'].values=answers
controls['#learnCheck'].onsubmit(event)
assert.match(rendered,/One trial to consider/)
assert.equal(writes.length,0)
controls['#learningSettings'].onclick()
controls['#addPattern'].onclick()
form.values={sessionMinutes:'55',availableDays:'3',elbow:'0',shoulder:'15',wrist:'14.5'}
form.onsubmit(event)
assert.equal(writes.length,1)
assert.deepEqual(writes[0].learning,{priority:['vertical-push'],availableDays:3,sessionMinutes:55,
  jointCaps:{shoulder:15,elbow:0,wrist:14.5}})
assert.deepEqual(writes[0].logs,original.logs)
assert.deepEqual(active,original)
assert.match(source('index.html'),/type="module" src="learning-ui.js"/)
console.log('Verified review and preference handlers write only on an explicit settings save.')
