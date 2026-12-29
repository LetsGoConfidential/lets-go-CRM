let ticket=''
export function unlock(key:string){ticket=key}
export async function api(url:string,opts:RequestInit={}){
 const headers=new Headers(opts.headers)
 if(ticket)headers.set('x-workspace-key',ticket)
 if(opts.method==='POST'&&(url==='/hr'||url==='/files')&&opts.body){
  const payload=new Request(new URL(url,location.href),{method:'POST',body:opts.body})
  const blob=await payload.blob(),step=4*1024*1024
  if(blob.size>step){
   const id=crypto.randomUUID()
   for(let i=0;i<blob.size;i+=step){
    headers.set('x-upload-id',id)
    headers.set('x-upload-index',String(i/step))
    headers.set('x-upload-count',String(Math.ceil(blob.size/step)))
    headers.set('content-type',payload.headers.get('content-type')||'application/octet-stream')
    const result=await fetch(url,{...opts,headers,body:blob.slice(i,i+step),cache:'no-store'})
    if(!result.ok||i+step>=blob.size)return result
   }
  }
 }
 return fetch(url,{...opts,headers,cache:'no-store'})
}
