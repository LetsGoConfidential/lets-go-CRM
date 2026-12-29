'use client'
import {useState,useEffect,useRef} from 'react'
import {Paperclip,Download,LoaderCircle} from 'lucide-react'
import {api} from './api'
import {chunk,limit,tooLarge,sizeText,type Media} from './delivery'
export async function upload(file:File,scope:string,progress:(n:number)=>void,signal?:AbortSignal){
 if(file.size>limit)throw Error(tooLarge)
 if(!file.size)throw Error('Choose a non-empty file.')
 async function send(op:string,body:any,abort=false){
 const binary=body instanceof Blob
 const r=await api('/media?op='+op,{method:'POST',headers:{'x-lg-media':'1','Content-Type':binary?'application/octet-stream':'application/json'},body:binary?body:JSON.stringify(body),signal:abort?undefined:signal})
 if(!r.ok)throw Error(r.status===413?tooLarge:r.status>=500?'Upload interrupted. Try again.':(await r.text()).slice(0,200)||'Please sign in again.')
 return r.json() as Promise<any>
 }
 const {id}=await send('start',{scope,name:file.name,size:file.size,mime:file.type})
 try{
 const parts=[]
 for(let i=0;i<file.size;i+=chunk){
 const op='part&id='+id+'&n='+(parts.length+1),part=file.slice(i,i+chunk)
 let receipt
 try{receipt=await send(op,part)}catch(e){if(signal?.aborted)throw e;receipt=await send(op,part)}
 parts.push(receipt);progress(Math.min(99,Math.floor((i+part.size)*100/file.size)))
 }
 const result=await send('finish&id='+id,parts)
 progress(100);return result.key as string
 }catch(e){await send('abort&id='+id,{},true).catch(()=>{});throw e}
}
export function Picker({file,set,logo=false,busy=false}:any){
 const [warning,W]=useState('')
 return <div className="pick504"><label><Paperclip size={17}/>{logo?'Choose logo':'Attach file'}<input disabled={busy} type="file" hidden accept={logo?'image/jpeg,image/webp,image/png,image/gif':undefined} onChange={e=>{
 const f=e.target.files?.[0];e.target.value='';if(!f)return
 const error=f.size>limit?tooLarge:!f.size?'File is empty.':logo&&f.size>12*1024*1024?'Choose a logo under 12 MB.':''
 W(error);set(error?null:f)
 }}/></label>{file?<button type="button" disabled={busy} onClick={()=>set(null)}>{file.name} · {sizeText(file.size)} ×</button>:logo&&<small>JPG, PNG, GIF or WebP · 12 MB</small>}{warning&&<span className="notice" role="alert">{warning}</span>}</div>
}
export function useTransfer(){
 const [pct,P]=useState(-1),[error,A]=useState(''),controller=useRef<AbortController|null>(null)
 useEffect(()=>()=>controller.current?.abort(),[])
 const run=async (f:(signal:AbortSignal,progress:(n:number)=>void)=>Promise<void>)=>{
 if(controller.current)return
 const ac=new AbortController();controller.current=ac;A('');P(0)
 try{await f(ac.signal,P)}catch(e:any){A(ac.signal.aborted?'Upload cancelled.':e.message||'Try again.')}finally{controller.current=null;P(-1)}
 }
 return {run,busy:pct>=0,notice:<>{pct>=0&&<div data-uploading className="pills"><progress value={pct} max={100}/><small>{pct===100?'Saving…':pct+'%'}</small>{pct<100&&<button type="button" onClick={()=>controller.current?.abort()}>Cancel upload</button>}</div>}{error&&<p role="alert" className="notice">{error}</p>}</>}
}
export function Attachment({file,logo=false}:{file:Media,logo?:boolean}){
 const [url,U]=useState(''),[busy,B]=useState(false),[error,A]=useState(false),ref=useRef<HTMLButtonElement>(null)
 const load=async()=>{const r=await api('/media?key='+encodeURIComponent(file.key));if(!r.ok)throw Error();return URL.createObjectURL(await r.blob())}
 useEffect(()=>{
 let active=true,src=''
 U('');A(false)
 if(!file.preview)return
 const fetchImage=()=>load().then(s=>{if(!active)URL.revokeObjectURL(s);else{src=s;U(s)}}).catch(()=>A(true))
 const io=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io?.disconnect();fetchImage()}}):null
 if(io&&ref.current)io.observe(ref.current);else fetchImage()
 return()=>{active=false;io?.disconnect();if(src)URL.revokeObjectURL(src)}
 },[file.key])
 return <button ref={ref} type="button" className={logo?'logo504':'attachment504'} disabled={busy} onClick={async e=>{e.stopPropagation();B(true);A(false);try{const link=document.createElement('a');link.href=await load();link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)}catch{A(true)}finally{B(false)}}}>
 {url&&<img alt={file.name} src={url}/>}{!logo&&<span>{busy?<LoaderCircle size={16}/>:<Download size={16}/>}{error?'Retry download':file.name} · {sizeText(file.size)}</span>}</button>
}
