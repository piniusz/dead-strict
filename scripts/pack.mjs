import {createHash} from 'node:crypto'
import fs from 'node:fs'
const assets={}
for (const name of fs.readdirSync('web')) {
 const type={js:'text/javascript',html:'text/html',css:'text/css',ttf:'font/ttf',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'}[name.split('.').pop()]
 if(!type)throw Error('Unexpected public asset '+name)
 assets['/'+name]=[type,fs.readFileSync('web/'+name,'base64')]
}
const hash=createHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0,16)
assets['/sw.js'][1]=Buffer.from(fs.readFileSync('web/sw.js','utf8').replace('__BUILD__',hash)).toString('base64')
fs.writeFileSync('dist/server/index.js','const files='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker/storage.js','utf8')+'\n'+fs.readFileSync('worker/index.js','utf8'))
