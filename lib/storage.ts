import 'server-only'
import {admin,rpc} from './workspace'

type Asset={path:string,object_key:string,metadata:{custom:Record<string,string>,sizes:number[]},uploaded:string,bytes:number,etag:string}
const files=()=>admin().storage.from('workspace-private')
const head=(path:string):Promise<Asset|null>=>rpc('head',{path})
const info=(a:Asset)=>({key:a.path,etag:a.etag,size:a.bytes,uploaded:new Date(a.uploaded),customMetadata:a.metadata.custom})
async function remove(a?:Asset){
 if(!a?.object_key)return
 const {error}=await files().remove(a.metadata.sizes.map((_,i)=>a.object_key+'/'+(i+1)))
 if(error)console.error('Storage cleanup failed',error.message)
}
async function save(path:string,key:string,sizes:number[],custom={},onlyIf?:R2Conditional){
 const etag=crypto.randomUUID(),bytes=sizes.reduce((a,b)=>a+b,0)
 const result=await rpc('put',{path,key,bytes,etag,metadata:{custom,sizes},match:onlyIf?.etagMatches,absent:onlyIf?.etagDoesNotMatch})
 if(result.conflict){await files().remove([key+'/1']);return null}
 await remove(result.previous)
 return {key:path,etag,size:bytes,uploaded:new Date(),customMetadata:custom}
}
async function upload(path:string,data:Uint8Array){
 const {error}=await files().upload(path,data,{contentType:'application/octet-stream'})
 if(error)throw error
}
function stream(a:Asset,offset=0,length=a.bytes){
 let part=0,start=0
 return new ReadableStream<Uint8Array>({async pull(controller){
  while(part<a.metadata.sizes.length&&start<offset+length){
   const begin=start
   start+=a.metadata.sizes[part++]
   if(start<=offset)continue
   const {data,error}=await files().download(a.object_key+'/'+part)
   if(error)throw error
   controller.enqueue(new Uint8Array(await data.slice(Math.max(0,offset-begin),offset+length-begin).arrayBuffer()))
   return
  }
  controller.close()
 }})
}
// Keep the existing file interface for reports, Drive sync and attachments.
// Multipart uploads stay split so large videos never have to fit in one function.
export function bucket():R2Bucket{
 return {
  async list({prefix=''}={}){return {objects:(await rpc('list',{prefix})).map(info),truncated:false}},
  async head(path:string){const a=await head(path);return a&&info(a)},
  async get(path:string,options?:{range:{offset:number,length:number}}){
   const a=await head(path)
   if(!a)return null
   const response=new Response(stream(a,options?.range.offset,options?.range.length))
   return {...info(a),body:response.body,json:()=>response.json(),arrayBuffer:()=>response.arrayBuffer(),text:()=>response.text()}
  },
  async put(path:string,value:BodyInit,options?:R2PutOptions){
   const bytes=new Uint8Array(await new Response(value).arrayBuffer()),key=crypto.randomUUID()
   await upload(key+'/1',bytes)
   return save(path,key,[bytes.length],options?.customMetadata,options?.onlyIf as R2Conditional)
  },
  async delete(path:string){await remove((await rpc('delete',{path})).previous)},
  async createMultipartUpload(path:string,options:R2MultipartOptions){
   return {uploadId:JSON.stringify({key:crypto.randomUUID(),custom:options.customMetadata})}
  },
  resumeMultipartUpload(path:string,id:string){
   const {key,custom}=JSON.parse(id)
   return {
    async uploadPart(partNumber:number,data:ArrayBuffer){
     const target=key+'/'+partNumber
     const {error}=await files().upload(target,data,{upsert:true,contentType:'application/octet-stream'})
     if(error)throw error
     return {partNumber,etag:String(data.byteLength)}
    },
    async abort(){
     const {data,error}=await files().list(key,{limit:200})
     if(error)throw error
     if(data.length)await files().remove(data.map(x=>key+'/'+x.name))
    },
    async complete(parts:R2UploadedPart[]){
     const {data,error}=await files().list(key,{limit:200})
     if(error)throw error
     const sizes=parts.map(p=>{
      const size=data.find(x=>x.name===String(p.partNumber))?.metadata?.size
      if(!Number.isInteger(size)||String(size)!==p.etag)throw Error('Incomplete upload')
      return size as number
     })
     return save(path,key,sizes,custom)
    }
   }
  }
 } as unknown as R2Bucket
}
