import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','39763'],{stdio:['ignore','pipe','inherit']})
try{
 for await(const chunk of server.stdout){if(chunk.toString().includes('Ready'))break}
 const base='http://127.0.0.1:39763'
 for(const [path,status] of [['/',307],['/login',200],['/data',403],['/hr',403],['/weekly',403],['/jobs/weekly',403],['/jobs/noon',403],['/brief',403],['/noon',403],['/drive-setup',307]]){
 const r=await fetch(base+path,{redirect:'manual',headers:{'oai-authenticated-user-email':'letsgoconfidential@gmail.com','oai-authenticated-user-id':'fake'}})
 console.log(path,r.status,r.headers.get('location'))
 assert.equal(r.status,status)
 if(status===307)assert(new URL(r.headers.get('location'),base).href.startsWith(base+'/login'))
 if(path==='/login')assert.match(await r.text(),/Sign in to your workspace/)
 }
}finally{server.kill()}
