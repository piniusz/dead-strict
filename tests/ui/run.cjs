// From the app root, install once with npm ci --prefix tests/ui.
// This suite uses local scripts and isolated, fictional, in-memory plans.
const {spawnSync}=require('node:child_process')
const files=['smoke','progression','weighted-retests','load','cancel','supersets','readable','nav','reload','comparison','order','safety','writes','calendar','access','timing','device','backup','protocol','pulling','retest','modular','baseline','adaptive-setup','classic-setup','classic2-setup','classic2-calibration','classic2-sets','adaptive-cycle','adaptive-skills','adaptive-nutrition','adaptive-effort']
let passed=0
for(const f of files){
 const flags=f==='modular'?['--experimental-vm-modules']:[]
 const result=spawnSync(process.execPath,[...flags,'tests/ui/'+f+'.cjs'],{stdio:'inherit'})
 if(result.status===0)passed++
 else console.error('Failed: '+f,result.error?.message||'')
}
console.log(passed+' / '+files.length+' interaction suites passed. No visual browser or training data used.')
if(passed!==files.length)process.exitCode=1
