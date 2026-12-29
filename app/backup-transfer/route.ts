import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../chatgpt-auth'
import {root,listing,archive} from '../archive/engine'
import {driveGroup,driveName} from '../archive/catalog'
import {ist} from '../ops'

// Unattended, owner-private dispatch only. Require a fresh signed request in
// addition to host authentication. A browser session can never call this route.
const reject=(status=403)=>new Response(null,{status})
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const reply=(data:unknown)=>Response.json(data,{headers})
const utf=new TextEncoder()
export async function POST(req:Request){
 const e:any=env,b:R2Bucket=e.BUCKET
 if(!b||!e.ARCHIVE_SIGNING_KEY||!e.DRIVE_FOLDER_ID||await getChatGPTUser())return reject()
 const at=req.headers.get('x-archive-time')||'',sig=req.headers.get('x-archive-signature')||''
 if(!/^\d{10}$/.test(at)||Math.abs(Date.now()/1000-Number(at))>90||!/^[a-f0-9]{64}$/.test(sig)||Number(req.headers.get('content-length'))>4096)return reject()
 const raw=await req.text()
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(e.ARCHIVE_SIGNING_KEY),v=>v.charCodeAt(0)),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(sig.match(/../g)!,v=>parseInt(v,16)),utf.encode(at+'\n'+raw)))return reject()
 const {op,folder,path,etag,stamp,count}=JSON.parse(raw)
 if(folder!==e.DRIVE_FOLDER_ID)return reject()
 const prefix=root+'archive/'
 if(op==='prepare'){
  await archive(e,true)
  const latest=await b.head(prefix+'Live.json')
  const state:any=await (await b.get(root+'status'))?.json()
  if(!latest||!state||state.missing||Date.now()-latest.uploaded.getTime()>180000)return reject(409)
  const objects=(await listing(b)).filter(o=>!o.key.startsWith(root)||o.key.startsWith(prefix))
  return reply({at:state.at,stamp:latest.etag,records:state.records,files:objects.map(o=>({path:o.key,size:o.size,etag:o.etag,group:driveGroup(o.key),name:driveName(o.key)}))})
 }
 if(op==='receipt'){
  if(!Number.isInteger(count)||count<1||typeof stamp!=='string'||stamp.length>128)return reject(400)
  const result={at:ist(),folder,stamp,count}
  await b.put(root+'delivery',JSON.stringify(result))
  return reply(result)
 }
 if(op!=='read'||typeof path!=='string'||!path||path.startsWith(root)&&!path.startsWith(prefix)||typeof etag!=='string'||!etag)return reject()
 const item=await b.get(path)
 if(!item||item.etag!==etag)return reject(409)
 return new Response(item.body,{headers:{...headers,'Content-Type':'application/octet-stream','Content-Length':String(item.size)}})
}
