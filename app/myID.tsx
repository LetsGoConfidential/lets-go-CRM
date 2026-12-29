'use client'
import {useState,useEffect,useContext} from 'react'
import {ImagePlus,UserRoundPen,BadgePlus} from 'lucide-react'
import {Dialog,localPhoto,preference,PortraitContext,type Portrait} from './individual'
import {defaults,detect,render,portraitLayer,type Source} from './portrait'
import {pdf} from './billing'

export async function posePDF(url:string){
 const img=new Image();img.src=url;await img.decode()
 const canvas=document.createElement('canvas')
 canvas.width=1600;canvas.height=640
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1600,640)
 ctx.drawImage(img,0,0,1600,640)
 return pdf([atob(canvas.toDataURL('image/jpeg',.97).split(',')[1])],false,{width:900,height:360,pixelsX:1600,pixelsY:640})
}


export function MyID({children,auth}:any){
 const [current,C]=useState<Portrait|null>(null),[open,O]=useState(false),[loadError,L]=useState(''),[attempt,R]=useState(0),[ready,H]=useState(false)
 useEffect(()=>{
  let live=true
  preference(null).then(v=>{if(live){C(v);H(true)}}).catch(()=>{if(live)L('Unable to load your ID.')})
  return ()=>{live=false}
 },[attempt])
 return <PortraitContext.Provider value={{portrait:current,edit:()=>O(true)}}>
 {children}
 {open&&!ready&&<Dialog title="Ur Let’s Go. ID" close={()=>O(false)}>
 {loadError?<><p>{loadError}</p><button onClick={()=>{L('');R(n=>n+1)}}>Retry</button></>:<p>Loading your portrait…</p>}</Dialog>}
 {open&&ready&&<Editor current={current} name={auth.name} close={()=>O(false)} save={(x:Portrait|null)=>{C(x);O(false)}}/>}
 </PortraitContext.Provider>
}
export function IDButton(){
 const {portrait,edit}=useContext(PortraitContext)
 return <button className={'myID505 '+(portrait?'created':'')} onClick={edit}>
 {portrait?<img src={portrait.image} alt=""/>:<BadgePlus size={25}/>}
 <span><b>{portrait?.name||'Ur Let’s Go. ID'}</b><small>{portrait?'Edit Let’s Go. ID':'Create avatar & stickers'}</small></span></button>
}
function Editor({name,current,close,save}:any){
 const [title,T]=useState<string>((current?.name||name).slice(0,34)),[busy,B]=useState(false),[error,A]=useState(''),[src,F]=useState<Source|null>(null),[adjust,J]=useState(defaults)
 const [compare,Q]=useState(false)
 const [rendered,V]=useState<{src:Source,adjust:typeof defaults,portrait:Portrait}|null>(null)
 useEffect(()=>{
  if(!src)return
  const timer=setTimeout(()=>{
   try{V({src,adjust,portrait:render(src,adjust,'')})}
   catch{A('Could not prepare this photo. Try a smaller waist-up portrait.')}
  },90)
  return ()=>clearTimeout(timer)
 },[src,adjust])
 const pending=!!src&&(rendered?.src!==src||rendered?.adjust!==adjust)
 const draft=src?rendered?.src===src?rendered.portrait:null:current
 const update=async(clear=false)=>{
  if(pending&&!clear)return
  if(clear&&!confirm('Remove your ID? Stickers already sent will stay in the chat.'))return
  B(true);A('')
  try{const value=clear?null:{...draft,name:title.trim()};await preference(null,value);save(value)}catch(e:any){A(e.message)}finally{B(false)}
 }
 return <Dialog title="Ur Let’s Go. ID" busy={busy} close={close}>
 <p>Upload one waist-up photo in a plain T-shirt. Keep both shoulders in frame. Your ID keeps your pose, so cross your arms in the photo if you prefer that look.</p>
 <div className="portrait505">
 <div>{src&&compare?<canvas aria-label="Your original portrait" width={512} height={512} style={{width:'100%',display:'block'}} ref={c=>{if(c){const g=c.getContext('2d')!;g.clearRect(0,0,512,512);g.drawImage(portraitLayer(src,{...adjust,shirt:false,print:false}).g.canvas,0,0)}}}/>:draft?<img src={draft.image} alt="Your avatar preview"/>:<UserRoundPen size={64}/>}</div>
 <div><label>Character name<input type="text" value={title} maxLength={34} onChange={e=>T(e.target.value)}/></label>
 <label className="file505"><ImagePlus size={18}/>{busy?'Working…':draft?'Change photo':'Choose photo'}
 <input type="file" disabled={busy} hidden accept="image/jpeg,image/png,image/webp" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return
 B(true);A('')
 try{const result=await detect(await localPhoto(file,1200));J(defaults);Q(false);F(result)}
 catch(e:any){A(e.message||'Could not read that image. Please try another photo.')}finally{B(false)}
 }}/></label><small>JPG, WebP or PNG · up to 12 MB</small>
 {src&&<>
 <button type="button" aria-pressed={compare} onClick={()=>Q(!compare)}>{compare?'Show my ID':'Compare original'}</button>
 <small role="status">{pending?'Preparing 10 reactions…':'Your original face and body stay together.'}</small>
 {([['shirt','Black T-shirt finish'],['print','Let’s Go. print'],['gestures','Hand gestures in stickers']] as const).map(([key,label])=><label key={key} className="line"><input type="checkbox" checked={adjust[key]} onChange={e=>J({...adjust,[key]:e.target.checked})}/>{label}</label>)}
 <details><summary>Framing & print position</summary>
 {([['x','Left / right',-54,54],['y','Vertical crop',0,54],['scale','Zoom',95,122],['logoX','Print across',-140,30],['logoY','Print height',-38,58]] as const).map(([key,label,min,max])=><label key={key}>{label}<input type="range" min={min} max={max} value={adjust[key]} onChange={e=>J({...adjust,[key]:+e.target.value})}/></label>)}
 <label><input type="checkbox" checked={adjust.mirror} onChange={e=>J({...adjust,mirror:e.target.checked})}/> Mirror photo</label><button onClick={()=>J(defaults)}>Reset</button></details></>}
 </div></div>
 {current&&!src&&<p>To refresh your ID and all 10 reactions, choose your photo again. Your original upload isn’t stored.</p>}
 {busy&&<p role="status">Working on your ID. The first photo may take a moment.</p>}
 <p>Your photo is processed in this browser. Your ID and sticker sheet stay private. Only the stickers you send appear in chat.</p>
 {error&&<p className="notice" role="alert">{error}</p>}
 {draft?.sheet&&<div><img style={{display:'block',width:'100%',margin:'12px 0'}} src={draft.sheet} alt="Your 10 poses in two rows of five"/>
 <button type="button" disabled={busy||pending} onClick={async()=>{
 try{
 const bytes=await posePDF(draft.sheet)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
 a.download=(title.trim().replace(/[^\p{L}\p{N}]+/gu,'_')||'LetsGo')+'_10_Poses.pdf'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{A('Unable to download the sheet. Please try again.')}
 }}>Download 10 poses PDF</button></div>}
 <div className="pills">{current&&<button disabled={busy} onClick={()=>update(true)}>Remove ID</button>}<button className="primary push" disabled={!draft||!title.trim()||busy||pending} onClick={()=>update()}>Save my ID</button></div>
 </Dialog>
}
