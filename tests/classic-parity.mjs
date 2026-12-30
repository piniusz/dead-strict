// Optional comparison with the last published Classic engine. Requires that
// commit in the local repository. No checkouts or production access.
import {api,fixture,levels} from './helpers/training.mjs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const base='17a384f3b4119a9f3a4172884afe43b1af4b877a'
const get=p=>execFileSync('git',['show',base+':web/'+p+'.js'],{encoding:'utf8'})
const code=['engine','workouts','sync','pathways','coach','integrations','track','navigation'].map(get).join('\n')
const stub={addEventListener(){}}
const main=new Function('window','document',code+"\nlet state; const localDate=()=>'2026-12-24', read=(k,fallback)=>fallback, esc=String; return {sessionWeek,testsFor}")(stub,stub)
let count=0,weeks=0
const options=side=>levels.filter(z=>z.side===side).concat({id:'none',level:1})
for(const x of options('push'))for(const y of options('pull'))for(const days of [2,3,4]){
 if(x.id==='none'&&y.id==='none'||days===4&&(x.id==='none'||y.id==='none'))continue
 const s=fixture({push:x.id,p:x.level,pull:y.id,q:y.level,days})
 assert.deepEqual(main.testsFor(s.c),api.testsFor(s.c))
 for(let w=1;w<=16;w++){
   const wanted=JSON.stringify(main.sessionWeek(s,w,true))
   const got=JSON.stringify(api.sessionWeek(s,w,true))
   if(wanted!==got)assert.deepEqual(JSON.parse(got),JSON.parse(wanted),JSON.stringify(s.c)+' week '+w)
   weeks++
 }
 count++

}
assert.equal(count,723)
assert.equal(weeks,11568)
console.log('PASS',count,'Classic plans',weeks,'weekly prescriptions match 17a384f in full')
