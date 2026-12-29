'use client'
import {useState} from 'react'
import {UploadCloud,CheckCheck,Copy,ArrowRight} from 'lucide-react'
import {Attachment,Picker,upload,useTransfer} from './mediaUI'
import {reviewer,validURL} from './delivery'
export function Review({x,auth,client,save,busy,readonly}:any){
 const [link,L]=useState(''),[file,F]=useState<File|null>(null),[note,N]=useState(''),[copied,C]=useState(false)
 const transfer=useTransfer(),wait=busy||transfer.busy,versions=x.versions||[],last=versions.at(-1),can=reviewer(auth)
 const apply=(action:string)=>transfer.run(async(signal,progress)=>{
 const key=action==='submit'&&file?await upload(file,'task:'+x.id,progress,signal):undefined
 await save({...x,delivery:{action,note,link,key}})
 })
 const message='Hi '+(client?.contact||client?.title||'team')+', please review “'+x.title+'”'+(last?.link?' here — '+last.link:'. The final file is attached.')+' Please confirm approval or share changes. Thank you, Let’s Go.'
 return <div className="review504" data-final-draft={file||link||note?'true':undefined}>
 <div className="pills"><UploadCloud size={19}/><b>Final file & approval</b>{x.review&&<strong className="push">{x.review}</strong>}</div>
 <>
 {last&&<><p>Version {versions.length} · {last.by} · {last.at.replace('T',' ')} IST</p>
 {last.file&&<Attachment file={last.file}/>}{last.link&&<a href={last.link} rel="noreferrer" target="_blank">Open final link ↗</a>}
 {last.note&&<p>{last.note}</p>}{x.feedback&&<p className="notice">Feedback · {x.feedback}</p>}
 <details><summary>Version & approval history</summary>{[...versions].reverse().map((v:any,i:number)=><div key={i}><p>v{versions.length-i} · {v.at.replace('T',' ')} · {v.by} · {v.note}</p>{v.link&&<a href={v.link} target="_blank" rel="noreferrer">Open link ↗</a>}{v.file&&<Attachment file={v.file}/>}{v.history.map((h:any,j:number)=><p key={j}>{h.stage} · {h.by} · {h.at.replace('T',' ')} · {h.note}</p>)}</div>)}</details></>}
 {!readonly&&<>
 {last&&can&&x.review==='Client approval'&&<div className="request504"><p>{message}</p><button type="button" onClick={()=>navigator.clipboard.writeText(message).then(()=>C(true)).catch(()=>C(false))}><Copy size={14}/>{copied?'Copied':'Copy client request'}</button><small>Send separately. Attach the download or use a client-accessible link.</small></div>}
 {(can||x.review!=='Approved')&&<label>Notes or change requests<textarea rows={2} maxLength={1500} value={note} onChange={e=>N(e.target.value)}/></label>}
 {can&&last&&x.review!=='Changes requested'&&<div className="pills">
 {x.review==='Manager review'&&<button type="button" disabled={wait} className="primary" onClick={()=>apply('client')}>Approve for client <ArrowRight size={15}/></button>}
 {x.review==='Client approval'&&<button type="button" disabled={wait} className="primary" onClick={()=>apply('approved')}><CheckCheck size={15}/>Client approved · Done</button>}
 <button type="button" disabled={wait||!note.trim()} onClick={()=>apply('return')}>{x.review==='Approved'?'Reopen with notes':'Request changes'}</button></div>}
 {x.review!=='Approved'&&<details open={!last||x.review==='Changes requested'}><summary>{last?'Submit a new version':'Upload final file or share a link'}</summary>
 <Picker file={file} set={F} busy={wait}/><label>Final link<input placeholder="https://…" onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} value={link} onChange={e=>L(e.target.value.trim())}/></label>
 <button data-send-final className="primary" type="button" disabled={wait||(!file&&!link)||!!link&&!validURL(link)} onClick={()=>apply('submit')}>Submit for manager review</button>
 <p>Submission saves this task, moves it to review and notifies managers with access.</p></details>}
 {transfer.notice}</>}</>
 </div>
}
