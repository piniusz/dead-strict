const assert=require('node:assert/strict')
const fs=require('node:fs')
const code=['engine','navigation'].map(name=>fs.readFileSync('web/'+name+'.js','utf8')).join('\n')
const api=new Function('window',code+'\nconst esc=String;return {defaults,movements,liftSeries,goalHeadline,strengthPanel,trainingPoints,boxDay,pullTrend}')({})
const s={c:{...api.defaults,kg:112,rehab:false,q:3},week:5,tests:{1:{},5:{}},logs:{},checks:{}}
const lifts=api.movements(s,1)
const pull=lifts.find(t=>t.name==='Weighted pull-up'),index=lifts.indexOf(pull)
const grip='Overhand fixed bar'
const first={date:'2027-01-01',bw:90,kg:20,max:6,grip}
const retest={...first,date:'2027-01-25',bw:89.5,kg:22.5,testRir:'2'}
s.tests[1][pull.key]=first
s.tests[5][pull.key]=retest
s.benchmarks={['4-'+index]:{...retest,confirmed:true}}
const log={actual:'4,4,4',modelValue:'15',workoutDate:'2027-01-05',complete:'yes',standardSet:'on',
 firstRir:'2',joints:'ok',form:'yes',slow:'no',snapshot:{n:pull.name,testKey:pull.key,grip,
 model:{kind:'pull',key:pull.name+' '+grip,bw:91,predicted:6,next:15,rate:2.5}}}
s.logs['1-0-1']=log
{
 const state={...s,week:2,tests:{1:s.tests[1]},logs:{...s.logs},benchmarks:{}}
 const headline=()=>api.goalHeadline(state,[pull],api.trainingPoints(state))
 assert.match(headline(),/Awaiting comparable results/)
 const next=state.logs['2-0-1']={...log,workoutDate:'2027-01-13'}
 assert.match(headline(),/No change in training this block/)
 assert.doesNotMatch(headline(),/0 reps/)
 next.firstRir='3'
 assert.match(headline(),/\+1 rep in training this block/)
 next.firstRir='0'
 assert.match(headline(),/-2 reps in training this block/)
 state.logs={}
 state.benchmarks['2-'+index]={...first,date:'2027-01-13',confirmed:true}
 assert.match(headline(),/No change in tests this block/)
}
s.logs['2-0-1']={...log,workoutDate:'2027-01-13',snapshot:{...log.snapshot,grip:'Neutral handles'}}
for(const [i,bad] of [{joints:''},{joints:'worse'},{standardSet:''},{firstRir:''},{form:'no'},{discomfort:1},
 {snapshot:{...log.snapshot,model:{...log.snapshot.model,bw:undefined}}}].entries()){
 s.logs['3-'+i+'-1']={...log,...bad}
}
s.logs['4-0-1']=log
s.tests[9]={[pull.key]:{...first,bw:undefined,point:{bw:112},date:'2027-02-25'}}
s.tests[13]={[pull.key]:{...first,max:9,date:'2027-03-25'}}
const before=structuredClone(s)
const grips=new Map()
api.liftSeries(s,pull,api.trainingPoints(s),grips)
assert.deepEqual([...grips.keys()],[grip,'Neutral handles'])
assert.deepEqual(grips.get(grip).map(r=>[r.test,r.total.toFixed(1)]),[[true,'132.0'],[true,'134.4'],[true,'143.0'],[false,'127.2']])
const html=api.strengthPanel(s)
assert.equal(html.match(/class="pullTrend"/g).length,2)
const trend=html.split('<section class="pullTrend">')[1].split('</section>')[0]
assert.match(trend,/W13 best.*143\.0 kg.*\+53\.0 kg added at 90 kg bodyweight/)
assert.match(trend,/W13 · 2027-03-25 · Test.*\+20 kg × 9 reps/)
assert.match(trend,/W4 · 2027-01-25 · Test.*89\.5 kg BW.*134\.4 kg.*\+44\.9 kg added/)
assert.equal(trend.match(/<rect /g).length,3)
assert.equal(trend.match(/<polyline points="([^"]+)"/)[1].split(' ').length,3)
assert.match(trend,/Results · 4/)
// A lower test is still visible. The latest week's best beats its later, lighter set,
// even though both are below the previous week's best.
const weekly=api.pullTrend(grip,[
 {w:2,date:'2027-01-09',bw:90,kg:15,max:6,total:126,test:false},
 {w:1,date:'2027-01-01',bw:90,kg:30,max:5,total:140,test:false},
 {w:2,date:'2027-01-07',bw:89,kg:20,max:6,total:130.8,test:false},
 {w:2,date:'2027-01-08',bw:90,kg:10,max:6,total:120,test:true}
])
assert.match(weekly,/W2 best.*130\.8 kg.*\+41\.8 kg added at 89 kg bodyweight/)
assert.equal(weekly.match(/<polyline points="([^"]+)"/)[1].split(' ').length,2)
assert.equal(weekly.match(/<circle /g).length,2)
assert.equal(weekly.match(/<rect /g).length,1)
assert.match(weekly,/Results · 4/)
assert.equal(weekly.match(/class="pullPoint"/g).length,4)
assert.match(weekly,/W2 · 2027-01-08 · Test.*120\.0 kg/)
// Keep an equal test on top of a training estimate. Never invent
// intermediate points for skipped weeks or reorder the source history.
const one=Object.freeze([{w:1,date:'2027-01-01',bw:90,kg:20,max:6,total:132,test:true},
 {w:1,date:'2027-01-02',bw:90,kg:20,max:6,total:132,test:false}])
const single=api.pullTrend(grip,one)
assert.equal(single.match(/<polyline points="([^"]+)"/)[1].split(' ').length,1)
assert.match(single,/<rect .*W1<\/text>.*Results · 2/)
assert.doesNotMatch(single,/<circle |NaN|undefined/)
const sparse=api.pullTrend(grip,[16,8,7,6,1].map(w=>({...one[1],w})))
assert.equal(sparse.match(/<polyline points="([^"]+)"/)[1].split(' ').length,5)
const ticks=Array.from(sparse.matchAll(/<text x="([\d.]+)" y="115" text-anchor="middle">W(\d+)<\/text>/g))
assert.equal(ticks[0][2],'1')
assert.equal(ticks.at(-1)[2],'16')
assert(ticks.slice(1).every((m,i)=>+m[1]-ticks[i][1]>=26))
assert.match(html,/<details class="pullDetails"><summary>By added weight<\/summary>.*\+22\.5 kg.*\+15 kg/)
assert.doesNotMatch(html,/undefined|NaN/)
assert.deepEqual(s,before)
for(const t of lifts.filter(t=>api.boxDay(t)||t.name==='Wall HSPU partials')){
 const box=api.boxDay(t)
 s.tests[1][t.key]={date:'2027-01-01',max:5,...(box?{vest:0}:{depth:12})}
 s.tests[5][t.key]={date:'2027-01-26',max:5,...(box?{vest:5}:{depth:-5,handHeight:22})}
 assert.equal(api.liftSeries(s,t,[]).length,2)
}
console.log('Weighted trends by grip, eligibility, historical bodyweight, source markers and HSPU variants passed')
