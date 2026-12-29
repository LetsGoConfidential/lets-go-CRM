// Run using node --env-file=.env scripts/restore-workspace.mjs <private backup folder>
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createClient} from '@supabase/supabase-js'
import assert from 'node:assert/strict'

const folder=process.argv[2]
assert(folder,'Supply the folder containing Live.json and the original media files')
const backup=JSON.parse(readFileSync(join(folder,'Live.json'),'utf8'))
const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,
 {auth:{persistSession:false,autoRefreshToken:false}})
async function rpc(op,args){
 const {data,error}=await client.rpc('lgd_workspace',{op,args})
 if(error)throw error
 return data
}
const logo=backup.data.find(x=>x.id==='desk:logo:agency')
if(logo){
 const {id,rev,...body}=logo
 assert(body.kind==='Desk'&&body.type==='roomLogo'&&body.room==='agency'&&rev===1)
 assert(body.picture.length<48000&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(body.picture))
 const [created]=await rpc('write',[{mode:'ignore',id,body}])
 console.log(created?'Restored agency logo':'Kept existing agency logo')
}
const bucket=client.storage.from('workspace-private')
const records=await rpc('read',{scope:'workspace'})
for(const {body} of records){
 const path=body.file?.key
 if(body.kind!=='Desk'||body.type!=='chat'||!/^private-media\/[0-9a-f-]{36}$/.test(path)||await rpc('head',{path}))continue
 const file=backup.files.find(f=>f.key===path)
 const local=join(folder,path.replace('/','__'))
 if(!file||!existsSync(local)){
  console.warn('Missing original file or metadata:',path)
  process.exitCode=1
  continue
 }
 const bytes=readFileSync(local)
 assert(bytes.length===body.file.size&&bytes.length===file.size)
 assert(file.metadata.scope===body.room&&decodeURIComponent(file.metadata.name)===body.file.name)
 assert(['','image/jpeg','image/png','image/webp','image/gif'].includes(file.metadata.mime))
 const key=crypto.randomUUID()
 const {error}=await bucket.upload(key+'/1',bytes,{contentType:'application/octet-stream'})
 if(error)throw error
 const result=await rpc('put',{path,key,metadata:{custom:file.metadata,sizes:[bytes.length]},bytes:bytes.length,etag:crypto.randomUUID(),absent:'*'})
 if(result.conflict)await bucket.remove([key+'/1'])
 else console.log('Restored chat attachment')
}
