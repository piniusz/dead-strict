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
  jointCaps: { elbow: 12 }, weeks: { 1: { dose: { 'vertical-push': 8 } } }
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
  const window = {}, navigator = { onLine: true }, document = {}
  const $ = id => id === '#track' || id === '#dialog' ? { open: false } :
    id === '#cloud' || id === '#cloudLabel' ? { dataset: {} } : null
  let state = { c: {} }, draft = {}, saved = [], openDays = []
  function controls() {}
  function render() {}
  function toast() {}
  ${localFunctions}
  ${cloudFunctions}
  return { write, sync, localDoc }
`)

function device(dirty) {
  const values = new Map([['setform2-cloud', JSON.stringify({ owner, dirty, revision: 0 })]])
  return buildClient({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  }, request)
}

const active = { c: { kg: 100 }, checks: {}, logs: {}, week: 1, learning: settings }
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

// New plan creation is separate from persistence. Pin the observed behavior
// so later settings work must explicitly distinguish defaults from history.
const review = new Function(['engine', 'workouts', 'coach'].map(source).join('\n') + `
  return { defaults, prepareBlockReview }
`)()
const plan = { ...active, c: review.defaults, week: 16, tests: {}, reviews: {} }
const result = { tests: {}, reviews: {}, bw: 100, preview: { memory: {}, findings: [] } }
const { archive, next } = review.prepareBlockReview(plan, 17, [], [], result, new Map())
assert.deepEqual(archive.learning, settings)
assert.equal(next.learning, undefined)
console.log('Verified local and cross-device settings sync. Rollover retains settings only on the archive.')
