import {env} from '@/lib/workspace'
import {assemble} from '@/lib/upload'
import {access} from '../data/permissions'
const denied=()=>new Response(null,{status:403})
export async function POST(req:Request){
 const a=await access(req)
 if(!a?.boarding||!env.BUCKET)return denied()
 const id=req.headers.get('x-client')||'',slot=req.headers.get('x-slot')||''
 if(!/^[\w-]{1,100}$/.test(id)||!['mou','proof'].includes(slot))return denied()
 const payload=await assemble(req,a.userId,10485760)
 if(payload instanceof Response)return payload
 const bytes=await payload.arrayBuffer()
 if(bytes.byteLength>10485760)return new Response(null,{status:413})
 const b=new Uint8Array(bytes)
 const ext=String.fromCharCode(...b.slice(0,5))==='%PDF-'?'pdf':b[0]===137&&b[1]===80?'png':b[0]===255&&b[1]===216?'jpg':''
 if(!ext||slot==='mou'&&ext!=='pdf')return new Response(null,{status:415})
 const key=id+'/'+slot+'/'+crypto.randomUUID()+'.'+ext
 await env.BUCKET.put(key,bytes)
 return Response.json({key})
}
export async function GET(req:Request){
 const a=await access(req)
 if(!a?.boarding||!env.BUCKET)return denied()
 const key=new URL(req.url).searchParams.get('key')||''
 if(key.startsWith('private-media/')||key.startsWith('private-hr/')||key.startsWith('private-system/'))return denied()
 if(!a.all.some(x=>x.kind==='Client'&&(x.mou===key||x.proof===key)))return denied()
 const obj=await env.BUCKET.get(key)
 if(!obj)return new Response(null,{status:404})
 return new Response(obj.body,{headers:{'Cache-Control':'private, no-store','Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="client-'+key.split('/')[1]+'.'+key.split('.').pop()+'"'}})
}
