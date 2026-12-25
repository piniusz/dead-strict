const {run,assert}=require('./dom.cjs')
const initial=process.env.TZ
const dates={
 'Pacific/Kiritimati':'2027-01-01',
 'Asia/Kathmandu':'2026-12-31',
 'Europe/Warsaw':'2026-12-31',
 'America/Los_Angeles':'2026-12-31',
 'Pacific/Pago_Pago':'2026-12-30'
}
for(const [zone,date] of Object.entries(dates)){
 process.env.TZ=zone
 const t=run('start')
 t.exec('const OriginalDate=Date; Date=class extends OriginalDate{constructor(...a){super(...(a.length?a:["2026-12-31T10:15:00Z"]))}}')
 assert.equal(t.exec('localDate()'),date)
 assert.equal(t.exec('localStamp("2026-12-31T10:15:00Z").slice(0,10)'),date)
 assert.equal(t.exec('Object.keys(morningGroups({logs:{x:{loggedAt:"2026-12-31T10:15:00Z"}}},localDate())).length'),0)
 assert.equal(t.exec('morningTitle("2026-12-31",1,"2027-01-01")'),"Yesterday's workout · 1 exercise")
 t.close()
}
if(initial===undefined)delete process.env.TZ
else process.env.TZ=initial
{
 const t=run('start',s=>{
  s.logs={
   '1-0-0':{actual:'2',complete:'no',joints:'',workoutDate:'2026-06-02',snapshot:{n:'Wall HSPU partials',s:3,r:2}},
   '1-0-1':{actual:'2',complete:'no',joints:'',workoutDate:'2026-06-02',snapshot:{n:'Weighted pull-up',s:3,r:2}}
  }
 })
 const {click,change,save,data,close}=t
 click('[data-flag="2026-06-02"]')
 click('#morningForm [name=flag0]')
 change('[name=area0]','Shoulder')
 change('[name=pain0]','4')
 save('#morningForm')
 assert.equal(data().logs['1-0-0'].joints,'worse')
 assert.equal(data().logs['1-0-1'].joints,'')
 click('[data-ok="2026-06-02"]')
 assert.equal(data().logs['1-0-1'].joints,'ok')
 assert.equal(data().logs['1-0-0'].joints,'worse')
 close()
}
console.log('Five time zones across a year boundary, local timestamp conversion and independent responses passed')
