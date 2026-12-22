const assert=require('node:assert/strict')
const fs=require('node:fs')
const code=['engine','workouts','sync','pathways','coach','integrations','track','navigation']
 .map(k=>fs.readFileSync('web/'+k+'.js','utf8')).join('\n')
const app=fs.readFileSync('web/app.js','utf8')
const rows=app.slice(app.indexOf('function sessionCue('),app.indexOf('function render(){'))
const fixture=fs.readFileSync('scripts/test-coaching.cjs','utf8').split('function fixture')[1].split('function record')[0]
new Function('assert','window','document',code+'\nfunction fixture'+fixture+'\n'+rows+'\n'+String.raw`
const state=fixture({kg:90,rehab:false,q:3,stationKg:200}),openDays=[0]
const esc=String,ic=()=>'',read=()=>null,readinessBar=()=>''
const day=sessionWeek(state,1)[0]
const renderDay=()=>dayHTML(day,0,1)
const first=renderDay(),before=structuredClone(day)
for(const [i,x] of day.list.entries()){
 if((x.id||x.auxId)&&!x.optionalOff&&!x.replaced){
  assert.match(first,new RegExp('class="tick"[^>]+data-log="1-0-'+i+'"'))
 }
}
assert.doesNotMatch(first,/>Log (exercise|accessory)<|estimated total max|>Baseline</)
assert.match(first,/class="loadTarget">12 cm head target</)
assert.match(first,/class="loadTarget">\+[\d.]+ kg</)
assert.match(dayHTML(day,0,1,true),/estimated total max/)
assert.deepEqual(rowTarget({s:2,note:'Strength · 22 cm deficit · +5 kg vest'}),{labels:['22 cm deficit','+5 kg vest'],detail:'Strength'})
assert.deepEqual(rowTarget({s:0,note:'No added load'}).labels,[])
assert.deepEqual(day,before)
const j=day.list.findIndex(x=>x.auxId),id='1-0-'+j
state.checks[id]=true
assert(renderDay().includes('data-untick="'+id+'"'))
delete state.checks[id]
state.imported={[id]:{}}
assert.match(renderDay(),/>Review synced sets</)
delete state.imported
day.list[j].paused=true
assert.match(renderDay(),/aria-label="Review pause for [^"]+" data-log=/)
assert.match(renderDay(),/>Review pause</)
state.readiness={'1-0':'rest'}
assert.doesNotMatch(renderDay(),/data-log=|data-tick=/)
delete state.readiness
live={cards:trackItems(state,1,0)}
const card=live.cards.find(c=>c.x.slot)
assert.match(trackCard(card,0),/<details class="stepEdit"><summary>Step · /)
assert.match(screenToggle(true),/aria-pressed="true" aria-label="Keep screen on"/)
assert.match(screenToggle(false),/aria-pressed="false".*<svg/)
wakeUnavailable=true
assert.match(screenToggle(true),/aria-pressed="false".*Not available/)
assert.doesNotMatch(screenToggle(true),/M12 6.5|<circle/)
`)(assert,{addEventListener(){}},{addEventListener(){}})

const theme=app.slice(app.indexOf('function setupAppearance('),app.indexOf('const esc='))
const select={value:'system'},meta={},document={documentElement:{dataset:{}}}
const media={matches:true,addEventListener(event,cb){this.change=cb}}
const store=new Map([['setform2-active','untouched']])
const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const setup=new Function('document','window','$','localStorage',theme)
const init=()=>setup(document,{matchMedia:()=>media},s=>s==='#appearance'?select:meta,storage)
init()
const current=()=>document.documentElement.dataset.theme
assert.equal(current(),'dark')
media.matches=false;media.change()
assert.equal(current(),'light')
select.value='dark';select.onchange()
select.value='system';init()
assert.equal(current(),'dark')
select.value='system';select.onchange()
assert.equal(current(),'light')
assert.deepEqual([...store],[['setform2-active','untouched']])
console.log('Train labels, circles, legacy checks, status actions, tracker and local appearance passed')
