import {env} from '@/lib/workspace'

// The route has already authenticated the member. Never use a client-supplied storage path.
export async function assemble(req:Request,userId:string,limit:number){
 const id=req.headers.get('x-upload-id')
 if(!id)return req
 const index=Number(req.headers.get('x-upload-index')),count=Number(req.headers.get('x-upload-count'))
 const step=4*1024*1024
 const fail=()=>Response.json({error:'Incomplete upload or file too large.'},{status:413})
 if(!/^[a-f0-9-]{36}$/.test(id)||!Number.isInteger(count)||count<2||count>Math.ceil(limit/step)||
    !Number.isInteger(index)||index<0||index>=count)return fail()
 const bytes=await req.arrayBuffer()
 const last=index===count-1
 if(!bytes.byteLength||bytes.byteLength>step||!last&&bytes.byteLength!==step||index*step+bytes.byteLength>limit)return fail()
 const bucket=env.BUCKET
 const prefix='private-system/staging/'+userId+new URL(req.url).pathname+'/'+id+'/'
 if(!last){
  await bucket.put(prefix+index,bytes)
  return new Response(null,{status:204})
 }
 const parts:ArrayBuffer[]=[]
 for(let i=0;i<index;i++){
  const obj=await bucket.get(prefix+i)
  if(!obj||obj.size!==step)return fail()
  parts.push(await obj.arrayBuffer())
  await bucket.delete(prefix+i)
 }
 const headers=new Headers(req.headers)
 headers.delete('content-length')
 return new Request(req.url,{method:'POST',headers,body:new Blob([...parts,bytes])})
}
