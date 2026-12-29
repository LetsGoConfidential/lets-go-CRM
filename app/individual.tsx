'use client'
import {createContext,useContext,useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {X,ImagePlus,Trash2,Images} from 'lucide-react'
import {wallpapers,wallpaperUrl,defaultPaper} from './wallpapers'
import {api} from './api'
export type Portrait={image:string,name:string,sheet?:string}
export const PortraitContext=createContext<{portrait:Portrait|null,edit:()=>void}>({portrait:null,edit:()=>{}})
export async function preference(room:string|null,value?:any){
 const r=await api('/personal'+(room===null?'':'?room='+encodeURIComponent(room)),value===undefined?{}:{
  method:'POST',headers:{'Content-Type':'application/json','x-lg-personal':'1'},body:JSON.stringify(value)
 })
 if(!r.ok)throw Error(r.status===413?'Try a smaller photo.':'Could not access your settings. Please retry.')
 return await r.json() as any
}
export function Dialog({title,close,children,busy=false}:any){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const d=ref.current!
  d.showModal()
  return ()=>d.close()
 },[])
 return createPortal(<dialog ref={ref} className="dialog505" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
  <div className="line"><h2>{title}</h2><button disabled={busy} className="push" onClick={close} aria-label="Close dialog"><X size={18}/></button></div>
  {children}
 </dialog>,document.body)
}
export async function localPhoto(file:File,max:number){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12582912)throw Error('Choose a JPG, PNG or WebP under 12 MB.')
 const img=await createImageBitmap(file)
 const c=document.createElement('canvas'),ratio=Math.min(1,max/Math.max(img.width,img.height))
 c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio))
 c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);img.close()
 return c
}
export function Wallpaper({room,change,current,disabled}:any){
 const [open,O]=useState(false),[draft,D]=useState(''),[error,A]=useState(''),[busy,B]=useState(false)
 const initial=defaultPaper(room.id,room.title)
 const close=()=>{O(false);D('');A('')}
 async function save(){
  B(true)
  try{await preference(room.id,draft?{image:draft}:null);change(draft);close()}catch(e:any){A(e.message)}finally{B(false)}
 }
 return <><button title="Chat wallpaper" aria-label="Chat wallpaper" disabled={disabled} onClick={()=>{D(current);O(true)}}><Images size={18}/></button>
 {open&&<Dialog title="Chat wallpaper" close={close} busy={busy}>
 <p>Only you see this background in <b>{room.title}</b>. Your other chats keep their own wallpapers.</p>
 <div className="wallPreview505" style={backdrop(draft||initial)}><span>How does this look?</span><span>Ready to go ✨</span></div>
 <div className="wallOptions505" aria-label="Team wallpapers">
 {wallpapers.map(w=><button key={w.id} disabled={busy} aria-pressed={(draft||initial)===w.id} onClick={()=>D(w.id)}>
 <img alt="" loading="lazy" src={wallpaperUrl(w.id)}/><span>{w.label}</span></button>)}</div>
 <div className="pills"><label className="file505"><ImagePlus size={17}/> Choose photo<input type="file" hidden accept="image/jpeg,image/webp,image/png" disabled={busy} onChange={async e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return
  B(true);A('')
  try{const c=await localPhoto(f,1700);let url=c.toDataURL('image/jpeg',.84);if(url.length>2350000)url=c.toDataURL('image/jpeg',.5);D(url)}catch(e:any){A(e.message)}finally{B(false)}
 }}/></label>
 <button onClick={()=>D('')} disabled={busy||!draft}><Trash2 size={16}/>Reset</button>
 <button className="primary push" onClick={save} disabled={busy||current===draft}>{busy?'Working…':'Save wallpaper'}</button></div>
 {error&&<p role="alert">{error}</p>}</Dialog>}</>
}
export function backdrop(image:string){
 return image?{backgroundImage:'linear-gradient(#06081242,#06081257),url("'+wallpaperUrl(image)+'")'}:{}
}
export function useWallpaper(room:string,demo:boolean){
 const [url,U]=useState(''),[loaded,L]=useState(false),[error,A]=useState('')
 useEffect(()=>{
  if(demo){L(true);return}
  let alive=true
  preference(room).then(v=>{if(alive)U(v?.image||'')}).catch(e=>{if(alive)A(e.message)}).finally(()=>{if(alive)L(true)})
  return ()=>{alive=false}
 },[room,demo])
 return {url,change:(s:string)=>{U(s);A('')},loaded,error}
}
