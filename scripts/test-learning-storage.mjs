import { compactLab } from '../web/lab-attachment.js'
import { withPreferences } from '../web/learning-review.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { localDB } from './local-db.mjs'
import site from '../dist/server/index.js'

// Exercise the real read, write, sync, replace and Worker paths entirely
// in memory. The Worker uses the repository's local SQLite D1 test double.
const DB = localDB()
const source = name => readFileSync('web/' + name + '.js', 'utf8')
const settings = {
  priority: ['vertical-push'], sessionMinutes: 45, availableDays: 3,
  planId: 'original', sessions: { '1-1': { patterns: ['vertical-push'] } }, jointCaps: { elbow: 12 }, weeks: { 1: { dose: { 'vertical-push': 8 } } }
}

function request(path, options = {}) {
  const headers = { ...options.headers, 'oai-authenticated-user-id': 'fictional-test-owner' }
  return site.fetch(new Request('https://localhost' + path, { ...options, headers }), { DB })
}

const { owner } = await (await request('/api/storage', { headers: { 'X-Setform': 'plans' } })).json()
assert.ok(owner)
const app = source('app')
const cloud = source('cloud')
const localFunctions = app.slice(app.indexOf('function read('), app.indexOf('let state=read('))
const cloudFunctions = cloud.slice(cloud.indexOf('const endpoint='), cloud.indexOf('function schedule('))
const buildClient = new Function('localStorage', 'fetch', `
  let exported
  const window = {}, navigator = { onLine: true }, document = {createElement:()=>({click(){}})}
  const URL={createObjectURL(blob){exported=blob;return 'blob:test'},revokeObjectURL(){}}
  const $ = id => id === '#track' || id === '#dialog' ? { open: false } :
    id === '#cloud' || id === '#cloudLabel' ? { dataset: {} } : null
  let state = { c: {} }, draft = {}, saved = [], openDays = []
  function controls() {}
  function render() {}
  function toast() {}
  ${source('engine')}
  ${localFunctions}
  ${cloudFunctions}
  function schedule() {}
  ${cloud.slice(cloud.indexOf('window.planChanged='),cloud.indexOf('window.blockOldTab='))}
  return { write, sync, localDoc, normalizeDoc, async download(){exportDoc(localDoc());return JSON.parse(await exported.text())} }
`)

function device(dirty) {
  const values = new Map([['setform2-cloud', JSON.stringify({ owner, dirty, revision: 0 })]])
  return buildClient({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  }, request)
}

const lab=compactLab({count:2,mode:'pull',loss:20,reps:[{up:.8},{up:1}],prediction:{range:[1,3]}},2)
const logs={'1-1-0':{snapshot:{n:'Weighted pull-up',s:2},actual:'4,4',firstRir:'2',lastRir:'1',lab,labs:[{...lab,setIndex:1},lab]}}
const active = { c: { kg: 100 }, checks: {}, logs, week: 1, learning: settings }
const saved = [{ title: 'Archived plan', state: { ...active, learning: { sessionMinutes: 60 } } }]
const expected = {
  v: 1,
  active: { ...active, v: 1 },
  saved: saved.map(copy => ({ ...copy, state: { ...copy.state, v: 1 } }))
}
const phone = device(true)
assert.ok(phone.write('active', active))
assert.ok(phone.write('saved', saved))
assert.deepEqual(phone.localDoc(), expected)
await phone.sync()
const laptop = device(false)
await laptop.sync()
assert.deepEqual(laptop.localDoc(), expected)
assert.deepEqual(laptop.localDoc().active.logs,logs)
const backup=await laptop.download()
assert.equal(backup.format,'Setform 1')
assert.deepEqual(laptop.normalizeDoc(backup),expected)

const edited=withPreferences(active,['vertical-pull','vertical-push'],{
  sessionMinutes:'55',availableDays:'4',shoulder:'14.25',elbow:'0',wrist:'13'
})
assert.deepEqual(edited.learning.sessions,settings.sessions)
assert.ok(laptop.write('active',edited))
await laptop.sync()
await phone.sync()
assert.deepEqual(phone.localDoc().active.learning,edited.learning)
assert.deepEqual(phone.localDoc().saved,expected.saved)

const review = new Function(['engine', 'workouts', 'coach'].map(source).join('\n') + `
  return { defaults, prepareBlockReview }
`)()
const plan = { ...active, c: review.defaults, week: 16, tests: {}, reviews: {} }
const result = { tests: {}, reviews: {}, bw: 100, preview: { memory: {}, findings: [] } }
const { archive, next } = review.prepareBlockReview(plan, 17, [], [], result, new Map())
assert.deepEqual(archive.logs,logs)
assert.deepEqual(next.logs,{})
assert.deepEqual(archive.learning, settings)
const {planId,sessions,weeks,...preferences}=settings
assert.deepEqual(next.learning,preferences)
next.learning.priority.push('dip')
next.learning.jointCaps.elbow=1
assert.deepEqual(archive.learning,settings)
const legacy={...plan}
delete legacy.learning
assert.equal(review.prepareBlockReview(legacy,17,[],[],result,new Map()).next.learning,undefined)
assert.ok(laptop.write('active',legacy))
assert.equal(laptop.localDoc().active.learning,undefined)
console.log('Verified local and cross-device settings sync. Rollover carries preferences without cycle history.')
