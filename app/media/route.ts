import {env} from 'cloudflare:workers'
import {access} from '../data/permissions'
import {actor,permitted,shared} from './rights'
import {chunk,limit,tooLarge} from '../delivery'
const fail=(message='Access denied.',status=403)=>new Response(message,{status})
const json=(x:any)=>Response.json(x,{headers:{'Cache-Control':'no-store'}})
export async function POST(req:Request){
 const a=await access(req),b=env.BUCKET
 if(!a||!b||req.headers.get('x-lg-media')!=='1')return fail()
 const u=new URL(req.url).searchParams,op=u.get('op'),author=actor(a)
 if(op==='start'){
 const {scope,size,name,mime}=await req.json() as any
 if(typeof scope!=='string'||!permitted(a,scope,true))return fail()
 if(!Number.isSafeInteger(size)||size<1||size>limit)return fail(size>limit?tooLarge:'Empty file.',413)
 if(typeof name!=='string'||!name.length||name.length>200)return fail('Use a shorter file name.',400)
 const image=['image/jpeg','image/png','image/webp','image/gif'].includes(mime)?mime:''
 if(scope==='logo'&&(!image||size>12*1024*1024))return fail('Use a JPG, PNG, WebP or GIF logo under 12 MB.',400)
 const id=crypto.randomUUID(),key='private-media/'+id
 const upload=await b.createMultipartUpload(key,{customMetadata:{scope,author,name:encodeURIComponent(name),mime:image}})
 await b.put('private-system/upload/'+id,JSON.stringify({key,scope,author,size,uploadId:upload.uploadId,until:Date.now()+86400000}))
 return json({id})
 }
 const id=u.get('id')||''
 if(!/^[a-f0-9-]{36}$/.test(id))return fail()
 const session='private-system/upload/'+id
 const s=await (await b.get(session))?.json<any>()
 if(!s||s.author!==author||Date.now()>s.until||!permitted(a,s.scope,true))return fail()
 const upload=b.resumeMultipartUpload(s.key,s.uploadId),count=Math.ceil(s.size/chunk)
 if(op==='part'){
 const n=Number(u.get('n')),expected=n===count?s.size-(n-1)*chunk:chunk
 if(!Number.isInteger(n)||n<1||n>count||Number(req.headers.get('content-length'))>chunk)return fail('Invalid file part.',400)
 const bytes=await req.arrayBuffer()
 if(bytes.byteLength!==expected)return fail('Incomplete file part.',400)
 return json(await upload.uploadPart(n,bytes))
 }
 if(op==='abort'){await upload.abort();await b.delete(session);return json({ok:true})}
 if(op!=='finish')return fail()
 const parts=await req.json() as any
 if(!Array.isArray(parts)||parts.length!==count||parts.some((p,i)=>p.partNumber!==i+1||typeof p.etag!=='string'))return fail('Missing file parts.',400)
 const obj=await upload.complete(parts)
 await b.delete(session)
 if(obj.size!==s.size){await b.delete(s.key);return fail('Upload size mismatch.',400)}
 return json({key:s.key})
}
export async function GET(req:Request){
 const a=await access(req),key=new URL(req.url).searchParams.get('key')||''
 if(!a||!/^private-media\/[a-f0-9-]{36}$/.test(key))return fail()
 const obj=await env.BUCKET!.get(key),m=obj?.customMetadata
 if(!obj||!m||!shared(a,m.scope,key))return fail()
 return new Response(obj.body,{headers:{'Content-Type':m.mime||'application/octet-stream','Content-Length':String(obj.size),'Content-Disposition':(m.mime?'inline':'attachment')+"; filename*=UTF-8''"+m.name.replace(/'/g,'%27'),'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'private, no-store'}})
}
