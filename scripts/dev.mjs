import {localDB} from './local-db.mjs'
const DB=localDB()
import http from 'node:http'
import site from '../dist/server/index.js'
const arg=k=>process.argv[process.argv.indexOf(k)+1]
const port=arg('--port')
http.createServer(async(req,res)=>{
 const response=await site.fetch(new Request('http://localhost'+req.url,{headers:{...req.headers,'oai-authenticated-user-id':'local-demo'},method:req.method,...(['POST','PUT'].includes(req.method)?{body:req,duplex:'half'}:{})}),{DB})
 res.writeHead(response.status,Object.fromEntries(response.headers))
 res.end(Buffer.from(await response.arrayBuffer()))
}).listen(+port,arg('--host'))
