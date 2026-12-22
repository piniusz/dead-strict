import { reviewHTML, reviewModel, settingsHTML, withPreferences } from './learning-review.js'
import { resolveExerciseId } from './catalog.js'
import { relationshipsHTML } from './learning-relationships.js'

// The production script policy requires the mobile Progress hook in an external module.
window.exerciseIdForProgress=resolveExerciseId
if(document.body.dataset.screen==='progress')paintScreen()

// Bind the same classic engine rules as the offline analysis adapter.
const rules={observationReason,strain,reserveDrop,recovery,blockStart,bodyAt,inReturn,
  elbowHold,benchmarkCapacity,recoveryGroup,returnStatus,needsReentry,needsPullBridge,
  movements,bench,weakSafety,pullAllowed,vestAllowed,wallCeiling}

function openReview(answers={}) {
  try {
    const model=reviewModel(state,rules,localDate(),answers)
    show('Shadow review',reviewHTML(model,answers))
  } catch(error) {
    console.error(error)
    show('Shadow review','<h3>Keep current program</h3><p>Unable to verify this plan’s records. No changes were made.</p>')
    return
  }
  $('#editLearning').onclick=()=>openSettings(true)
  const form=$('#learnCheck')
  if(form) {
    for(const field of ['reps','reserve']) form.elements[field].required=true
    form.onsubmit=e=>{
      e.preventDefault()
      const fields=new FormData(form)
      const input=Object.fromEntries(fields)
      for(const key of ['recovered','equipment','schedule','trial']) input[key]=fields.has(key)
      openReview(input)
    }
  }
}

function openSettings(back=false) {
  const original=state
  const priority=[...(state.learning?.priority??[])]
  show('Learning settings',settingsHTML(state.learning??{}))
  const form=$('#learnPrefs'), select=form.elements.pattern
  function renderOrder() {
    const order=$('#learnOrder')
    order.replaceChildren()
    priority.forEach((value,i)=>{
      const row=document.createElement('li')
      const title=value.replaceAll('-',' ')
      row.textContent=title
      for(const [caption,action] of [['Move up',()=>priority.splice(i-1,0,...priority.splice(i,1))],['Remove',()=>priority.splice(i,1)]]) {
        const button=document.createElement('button')
        button.type='button'
        button.textContent=caption
        button.setAttribute('aria-label',caption+' '+title)
        button.disabled=caption==='Move up' && i===0
        button.onclick=()=>{action();renderOrder()}
        row.append(button)
      }
      order.append(row)
    })
    for(const option of select.options) option.disabled=priority.includes(option.value)
    select.selectedIndex=[...select.options].findIndex(x=>!x.disabled)
    $('#addPattern').disabled=select.selectedIndex<0
  }
  renderOrder()
  $('#addPattern').onclick=()=>{priority.push(select.value);renderOrder()}
  form.onsubmit=e=>{
    e.preventDefault()
    if(original!==state) return $('#learnError').textContent='Plan changed. Reopen settings before saving.'
    try {
      const next=withPreferences(state,priority,Object.fromEntries(new FormData(form)))
      if(!persist(next)) return $('#learnError').textContent='Unable to save. Check device storage and sync.'
      if(back) openReview()
      else $('#dialog').close()
      toast('Learning settings saved')
    } catch(error) { $('#learnError').textContent=error.message }
  }
}
$('#shadowReview').onclick=()=>openReview()
$('#relationships').onclick=()=>show('Relationships',relationshipsHTML(weakMap,accessorySlots))
$('#learningSettings').onclick=()=>openSettings()
