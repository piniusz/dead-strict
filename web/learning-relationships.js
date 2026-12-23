import { variationCatalog } from './learning-variations.js'
import { variationPrior } from './learning-priors.js'

// Pin context to the reviewed documentation, independently of the app release.
const evidence='https://github.com/piniusz/dead-strict/blob/f785d83d42484d1c3fc0575743b84e63d3406fb7/docs/research/02-evidence.md'
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true"> ↗</span></a>`
const review=anchor=>link(evidence+'#'+anchor,'Evidence review')
const study=(doi,label)=>link('https://doi.org/'+doi,label)
const text=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

const variations={
  'wall-reduced-range':{
    name:'Higher head target', meaning:'Shorten the press without changing hand height.',
    why:'A shorter press may feel easier. The default assumes no extra reps. The bench study can’t tell us how much a higher wall target helps.',
    source:study('10.5114/jhk/185524','Bench range study')
  },
  'box-bottom-pause':{
    name:'Bottom pause', meaning:'Pause for two seconds at the bottom of a deep Box rep.',
    why:'Holding the bottom removes momentum at the turnaround. The pause studies used a bench press, so they cannot tell us how many Box reps you lose.',
    source:study('10.1186/s13102-026-02311-6','Bench pause study')
  },
  'box-slow-lowering':{
    name:'Slow lowering', meaning:'Lower for three seconds on each shallow Box rep.',
    why:'A longer descent keeps you under load longer. Bench studies tested different tempos and found different changes in reps.',
    source:study('10.2478/hukin-2019-0055','Bench tempo study')
  },
  'pull-dead-stop':{
    name:'Dead stop', meaning:'Come to a still hang before each pull-up.',
    why:'If you already start each rep from rest, there may be little difference. A static-start bench test cannot measure the effect on your pull-up.',
    source:study('10.1123/ijspp.2017-0158','Static bench study')
  },
  'chin-mid-pause':{
    name:'Midpoint pause', meaning:'Hold halfway up for two seconds on each chin-up.',
    why:'The hold adds time under tension. The climbing study combined holds at several angles with explosive pulls, so it cannot isolate this pause.',
    source:study('10.3390/bioengineering11010085','Climbing study')
  },
  'dip-bottom-pause':{
    name:'Bottom pause', meaning:'Pause for one second at your usual dip depth.',
    why:'The pause changes how you start pressing up. A longer pause with the bar resting on the chest is a different task from supporting yourself on dip bars.',
    source:study('10.1177/1941738120977861','Bench pause study')
  }
}

function variationRow(item) {
  const {name,meaning,why,source}=variations[item.id]
  const {mean,sd}=variationPrior(item)
  const weighted=item.calibration==='total-system-load'
  const format=n=>weighted ? Math.round(100*n)+'%' : (n>0?'+':'')+String(n).replace('-','−')
  const range=format(mean-sd)+' to '+format(mean+sd)
  return `<details data-variation="${item.id}">
    <summary>
      <span class="relName">${name}</span>
      <span class="relMeaning">${meaning}</span>
      <span class="relValues">
        <span>Default<b>${format(mean)}${weighted?' of total':' reps'}</b></span>
        <span>Assumed range<b>${range}${weighted?'':' reps'}</b></span>
      </span>
      <span class="relStatus">No personal comparison yet</span>
      <span class="relBasis">Coaching default, no direct evidence</span>
    </summary>
    <div class="relWhy"><p>${why}</p>${source}${review('a--what-changes-on-the-day')}</div>
  </details>`
}

const accessories=[
  ['Push Lockout','Triceps · press lockout',
    'The growth studies disagree. Neither tested press lockout. A paused pressdown needs separate calibration on your cable.',
    study('10.1080/17461391.2022.2100279','Volume study')+study('10.3390/jfmk3020028','Thickness study')],
  ['wall-transfer','Chest · wall progress',
    'Floor push-ups give a stable surface for practising body position. No study ranked these options for wall HSPU progress.',
    study('10.1519/JSC.0000000000000589','Push-up study')],
  ['deep-lag','Chest · bottom of the press',
    'Handles allow a deeper turnaround. We have no direct comparison of these options for improving deep Box reps.',
    study('10.1519/JSC.0000000000002735','Suspension study')],
  ['Pull Middle','Biceps · midpoint or finish',
    'Hammer curls use a neutral grip. Curl and row studies do not establish which curl helps you finish a pull-up or chin-up.',
    study('10.1519/JSC.0000000000003234','Curl and row study')]
]

// Read the engine's default order only. Do not rank options against a plan or its history.
function accessoryRow([key,name,why,source],weakMap,slots) {
  const [,slot,order]=weakMap[key]
  const choices=order.map(i=>text(slots[slot].choices[i][0])).join(' → ')
  return `<details>
    <summary>
      <span class="relName">${name}</span>
      <span class="relOrder">${choices}</span>
      ${key==='Push Lockout'?`<span class="relNote"><b>Overhead cable vs pressdown</b>Growth evidence only, not proven to improve your press</span>`:''}
    </summary>
    <div class="relWhy"><p>${why}</p>${source}${review('b--do-the-accessory-choices-predict-a-better-primary-lift')}</div>
  </details>`
}

export function relationshipsHTML(weakMap,slots) {
  const groups=[['wall-hspu','Wall HSPU'],['box-hspu','Box HSPU'],['pull-up','Pull-up'],['chin-up','Chin-up'],['dip','Dip']]
  return `<div class="relationships">
    <p class="relIntro">Compare each variation with the regular lift. A minus sign means fewer reps. Your plan stays the same.</p>
    ${groups.map(([id,name])=>`<section><h3>${name}</h3>
      ${id==='pull-up'?'<p>For pull-ups, chin-ups and dips, total load means bodyweight plus added weight.</p>':''}
      <div class="relRows">${variationCatalog.filter(item=>item.baseId===id && variations[item.id]).map(variationRow).join('')}</div>
    </section>`).join('')}
    <p>Each range shows one assumed standard deviation either side of the default. It describes uncertainty before any safety buffer.</p>
    <section><h3>Default accessory order</h3>
      <p>Listed from first to last choice. Your past results and joint checks can change the order.</p>
      <div class="relRows">${accessories.map(row=>accessoryRow(row,weakMap,slots)).join('')}</div>
    </section>
    <section class="relRows relGaps">
      <details>
        <summary><span class="relName">Carryover and pull-up vs chin-up</span><span class="relMeaning">No good evidence yet</span></summary>
        <div class="relWhy">
          <h3>Carryover</h3>
          <p>We can’t predict how much strength transfers from Box to wall, shallow to deep Box, or paused and partial reps to the regular lift.</p>
          ${review('c--what-improved-after-training')}
          <h3>Pull-up vs chin-up</h3>
          <p>We lack matched strength tests on the same bar with both grips and total load recorded.</p>
          ${review('d--weighted-pull-up-vs-chin-up')}
        </div>
      </details>
    </section>
  </div>`
}
