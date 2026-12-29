'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {Download,LockKeyhole,Trash2,X} from 'lucide-react'
import {api} from './api'
import {sizeText} from './delivery'

function Modal({children,wide=false,close,busy=false}:{children:ReactNode,wide?:boolean,close:()=>void,busy?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const el=ref.current!
  el.showModal()
  return ()=>el.close()
 },[])
 return createPortal(<dialog className={'chatDialog'+(wide?' chatHistory':'')} aria-labelledby="chatDialogTitle" ref={ref}
  onCancel={e=>{e.preventDefault();if(!busy)close()}}>{children}</dialog>,document.body)
}
export function ConfirmRemoval({messages,group,close,remove}:any){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const message=messages[0],multiple=messages.length>1
 const item=message.sticker?'sticker':message.file?message.text?'file and caption':'file':'message'
 return <Modal close={close} busy={busy}>
  <h2 id="chatDialogTitle">Delete {multiple?messages.length+' messages':'this '+item} for everyone?</h2>
  <div className="chatExcerpt"><strong>{group}</strong>
   <div style={{maxHeight:'25vh',overflow:'auto'}}>{messages.map((m:any)=><p key={m.id}>{[m.file?.name,m.text].filter(Boolean).join(' · ')}</p>)}</div></div>
  <p>Everyone in this group will lose access to the selected content. The primary founder will keep a private copy in Deleted Chats &amp; Files.</p>
  {messages.some((m:any)=>m.file)&&<p>Copies already downloaded will remain on devices.</p>}
  {error&&<p role="alert">{error}</p>}
  <div className="chatActions"><button type="button" disabled={busy} onClick={close}>Cancel</button>
   <button type="button" className="confirmRemoval" disabled={busy} onClick={async()=>{
    if(busy)return
    setBusy(true);setError('')
    try{await remove()}catch(err){setBusy(false);setError(err instanceof Error?err.message:'Could not delete. Try again.')}
   }}><Trash2/>{busy?'Deleting…':'Delete for everyone'}</button></div>
 </Modal>
}
const date=(s:string)=>s.replace('T',' ')+' IST'
export function DeletedChats({count,close}:{count:number,close:()=>void}){
 const [q,search]=useState(''),[room,group]=useState(''),[files,filter]=useState(false),[page,move]=useState(0)
 const [data,set]=useState<any>(),[error,fail]=useState(false),[busy,wait]=useState(true),[retry,again]=useState(0)
 const list=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const controller=new AbortController(),signal=controller.signal
  wait(true);fail(false)
  const timer=setTimeout(async()=>{
   const params=new URLSearchParams({deletedChats:'1',room,q,files:files?'1':'0',page:String(page)})
   try{
    const r=await api('/archive?'+params,{signal})
    if(!r.ok)throw Error()
    const result=await r.json()
    if(!signal.aborted){set(result);if(list.current)list.current.scrollTop=0}
   }catch{if(!signal.aborted)fail(true)}finally{if(!signal.aborted)wait(false)}
  },q?200:0)
  return ()=>{clearTimeout(timer);controller.abort()}
 },[q,room,files,page,retry,count])
 return <Modal wide close={close}>
  <div className="line"><h2 id="chatDialogTitle">Deleted Chats &amp; Files</h2>
   <button className="push" aria-label="Close deleted chats" onClick={close}><X/></button></div>
  <div className="chatPrivate"><LockKeyhole/>Only visible to the primary founder</div>
  <div className="chatFilters">
   <input type="search" aria-label="Search deleted messages and files" placeholder="Search sender, message or file" value={q} onChange={e=>{search(e.target.value);move(0)}}/>
   <select aria-label="Filter deleted chats by group" value={room} onChange={e=>{group(e.target.value);move(0)}}>
    <option value="">All groups</option>{data?.groups.map((g:any)=><option key={g.id} value={g.id}>{g.title}</option>)}
   </select>
   <label><input type="checkbox" checked={files} onChange={e=>{filter(e.target.checked);move(0)}}/> Files only</label>
  </div>
  <div className="removedRows" ref={list} aria-live="polite" aria-busy={busy}>
   {busy?<p>Loading…</p>:error?<div role="alert">Could not load deleted chats. <button onClick={()=>again(retry+1)}>Retry</button></div>:
    !data?.items.length?<p>{q||room||files?'No matching items.':'No deleted messages or files yet.'}</p>:
    data.items.map((m:any)=><div className="removedRow" key={m.id}>
      <strong>{m.group}</strong><div>{m.by} · {m.dept}</div>
      <small>Sent {date(m.at)}</small>
      {m.text&&<p>{m.text}</p>}
      {m.file&&<a download href={'/archive?deletedChats=1&attachment='+encodeURIComponent(m.id)}><Download/>{m.file.name} · {sizeText(m.file.size)}</a>}
      <small>Deleted by {m.removal.by} · {date(m.removal.at)}</small>
    </div>)}
  </div>
  {data&&!error&&<div className="chatActions"><span>{data.total} {data.total===1?'item':'items'}</span>
   {page>0&&<button disabled={busy} onClick={()=>move(page-1)}>Previous</button>}
   {data.more&&<button disabled={busy} onClick={()=>move(page+1)}>Next</button>}</div>}
 </Modal>
}
