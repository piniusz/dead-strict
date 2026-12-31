// Optional local comparison. Requires the reviewed Adaptive commit in Git.
import {api,fixture,levels} from './helpers/training.mjs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const get=p=>execFileSync('git',['show','93d7de558385c3e9ebdaeea7946f8b49e071125b:web/'+p+'.js'],{encoding:'utf8'})
const code=['engine','adaptive','workouts','sync','pathways','coach','integrations','track','navigation'].map(get).join('\n')
const stub={addEventListener(){}}
const live=new Function('window','document',code+"\nlet state; const localDate=()=>'2026-12-24', read=(k,fallback)=>fallback, esc=String; return {sessionWeek,testsFor}")(stub,stub)
let count=0,weeks=0
const options=side=>levels.filter(z=>z.side===side).concat({id:'general',level:1},{id:'none',level:1})
for(const x of options('push'))for(const y of options('pull')){
 if(x.id==='none'&&y.id==='none')continue
 const s=fixture({push:x.id,p:x.level,pull:y.id,q:y.level,days:3,adaptive:true,focus:['arms','shoulders'],raiseSets:6})
 assert.deepEqual(live.testsFor(s.c),api.testsFor(s.c))
 for(let w=1;w<=16;w++){
   const wanted=JSON.stringify(live.sessionWeek(s,w,true))
   const got=JSON.stringify(api.sessionWeek(s,w,true))
   if(wanted!==got)assert.deepEqual(JSON.parse(got),JSON.parse(wanted),JSON.stringify(s.c)+' week '+w)
   weeks++
 }
 count++
}
assert.equal(count,284)
assert.equal(weeks,4544)
console.log('PASS',count,'Adaptive plans',weeks,'weekly prescriptions match 93d7de5 in full')
