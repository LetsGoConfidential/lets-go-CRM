import {accessToken,checkFolder,mime} from './connection'
import {driveName,driveGroup} from './catalog'
// Checkpoint large files so a worker can resume after a timeout without loading a full video.
const chunkSize=8*1024*1024
type Progress={id?:string,etag?:string,session?:string,uploadTag?:string,offset?:number}
function safeSession(s:string|null){
 if(!s)throw Error('Missing session')
 const url=new URL(s)
 if(url.origin!=='https://www.googleapis.com'||!url.pathname.startsWith('/upload/drive/'))throw Error('Unexpected upload destination')
 return url.toString()
}
export async function drive(e:any,objects:R2Object[]){
 const b:R2Bucket=e.BUCKET,folder=String(e.DRIVE_FOLDER_ID)
 if(!/^[a-zA-Z0-9_-]+$/.test(folder))throw Error('Folder')
 const access_token=await accessToken(e)
 await checkFolder(folder,access_token)
 const headers={Authorization:'Bearer '+access_token}
 const marker='private-system/sync/'+folder
 const prior=await b.get(marker)
 const ids:Record<string,Progress>=prior?await prior.json():{}
 const save=()=>b.put(marker,JSON.stringify(ids))
 const end=Date.now()+18000
 let requests=0
 const checked=new Set<string>()
 async function destination(group:string){
  const path='@dir/'+group
  let id=ids[path]?.id
  if(id&&checked.has(group))return id
  if(!id){
   const res=await fetch('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',redirect:'error',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({name:group,parents:[folder],mimeType:mime})})
   if(!res.ok)throw Error('Folder')
   id=(await res.json() as any).id
   if(!id)throw Error('Folder')
   ids[path]={id};await save();requests++
  }
  await checkFolder(id,access_token,folder);requests++
  checked.add(group)
  return id
 }
 const pending=objects.filter(o=>!ids[o.key]?.id||ids[o.key].etag!==o.etag)
 for(const o of pending){
 if(requests>=27||Date.now()>end)return false
 const key=o.key,name=driveName(key),prev=ids[key]||{}
 const type=({pdf:'application/pdf',jpg:'image/jpeg',png:'image/png',json:'application/json'} as any)[name.split('.').pop()!]||'application/octet-stream'
 const parent=await destination(driveGroup(key))
 if(prev.id){
  const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(prev.id)+'?fields=parents,trashed,shared,ownedByMe',{headers,redirect:'error'})
  requests++
  if(r.status===404){delete ids[key];await save();return false}
  if(!r.ok)throw Error('Drive metadata')
  const item=await r.json() as any
  if(!item.ownedByMe||item.shared!==false||item.trashed!==false||!item.parents?.includes(parent))throw Error('Folder')
 }
 const meta=prev.id?{name}:{name,parents:[parent]}
 const url='https://www.googleapis.com/upload/drive/v3/files'+(prev.id?'/'+encodeURIComponent(prev.id):'')
 const method=prev.id?'PATCH':'POST'
 const finish=async(reply:Response)=>{
  const {id,size,parents}=await reply.json() as any
  if(!id||Number(size)!==o.size||!parents?.includes(parent))throw Error('Unconfirmed upload')
  ids[key]={id,etag:o.etag};await save()
 }
 const failed=async(r:Response)=>{
  if(r.status===404||r.status===410){
   if(prev.session){delete prev.session;delete prev.uploadTag;delete prev.offset}
   else delete ids[key]
   await save()
  }
  throw Error('Drive upload failed')
 }
 if(o.size<=chunkSize){
  const obj=await b.get(key)
  if(!obj||obj.etag!==o.etag)return false
  const boundary='lg'+crypto.randomUUID()
  const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(meta),'\r\n--'+boundary+'\r\nContent-Type: '+type+'\r\n\r\n',await obj.arrayBuffer(),'\r\n--'+boundary+'--\r\n'])
  const reply=await fetch(url+'?uploadType=multipart&fields=id,size,parents',{method,redirect:'error',headers:{...headers,'Content-Type':'multipart/related; boundary='+boundary},body})
  requests++
  if(!reply.ok)await failed(reply)
  await finish(reply);continue
 }
 let resume=!!prev.session&&prev.uploadTag===o.etag
 if(!resume){
  const session=await fetch(url+'?uploadType=resumable&fields=id,size,parents',{method,redirect:'error',headers:{...headers,'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type,'X-Upload-Content-Length':String(o.size)},body:JSON.stringify(meta)})
  requests++
  if(!session.ok)await failed(session)
  prev.session=safeSession(session.headers.get('location'));prev.uploadTag=o.etag;prev.offset=0;ids[key]=prev;await save()
 }
 while(true){
  if(requests>=27||Date.now()>end)return false
  const start=prev.offset||0,length=Math.min(chunkSize,o.size-start)
  let body=new ArrayBuffer(0)
  if(!resume){
   const part=await b.get(key,{range:{offset:start,length}})
   if(!part||part.etag!==o.etag)return false
   body=await part.arrayBuffer()
   if(body.byteLength!==length)throw Error('Invalid read length')
  }
  const range=resume?'bytes */'+o.size:'bytes '+start+'-'+(start+length-1)+'/'+o.size
  const r=await fetch(safeSession(prev.session!),{method:'PUT',redirect:'manual',headers:{...headers,'Content-Type':type,'Content-Range':range},body})
  requests++
  if(r.ok){await finish(r);break}
  if(r.status!==308)await failed(r)
  const match=r.headers.get('range')?.match(/^bytes=0-(\d+)$/i)
  const next=match?Number(match[1])+1:0
  if(next>=o.size||!resume&&next<=start)throw Error('Upload stalled')
  prev.offset=next;resume=false;await save()
 }
 }
 return true
}
