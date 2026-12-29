'use client'
import {SoundControl} from './sounds'
import {createPortal} from 'react-dom'
import {useState,useEffect} from 'react'
import {Bell,Copy,X,Check,Sun,Inbox} from 'lucide-react'
import {isJob,reviewer,stage} from './delivery'
import {ist} from './ops'
// Server clock and task event timestamps both use IST. Only the assignee's activity counts.
export function taskReminder(mine:any[],auth:any){
 if(!auth.name||auth.primary)return
 const at=auth.clock||ist(),day=at.slice(0,10),time=at.slice(11,16)
 const due=mine.filter(t=>!t.deleted&&t.owner===auth.name&&t.status!==3&&(!t.date||t.date<=day))
 const closing=time>='19:00',evening=time>='18:00',morning=time>='10:00'
 const active=(e:any)=>e.by===auth.name&&e.at?.slice(0,10)===day
 const list=due.filter(t=>{
  if(closing)return !t.events?.some((e:any)=>active(e)&&['Updated','Status','Rescheduled','Completed'].includes(e.action))
    && !t.versions?.some((v:any)=>active(v)||v.history?.some(active))
  return morning||(t.date&&t.date<day)
 })
 if(!list.length)return
 const hour=closing?'19':evening?'18':morning?'10':'00'
 const count=list.length+(list.length===1?' task':' tasks')
 return {id:'task-reminder-'+day+'-'+hour,at:day+'T'+hour+':00',list,reminder:true,
  title:closing?'Before you leave':evening?'Evening check-in':morning?'Morning priorities':'Overdue work',
  text:closing?count+' without your update today. Add a progress note or change the status before signing off.':count+' still open. Review your list and update your progress.'}
}
export function notices(data:any[],auth:any){
 const today=(auth.clock||ist()).slice(0,10)
 const jobs=data.filter(x=>isJob(x)&&!x.deleted),mine=jobs.filter(x=>x.owner===auth.name&&x.status!==3).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
 const client=(x:any)=>data.find(c=>c.kind==='Client'&&c.id===x.client)?.title||(!x.client?'Internal':'Client work')
 const items:any[]=[]
 const reminder=taskReminder(mine,auth)
 if(reminder)items.push(reminder)
 if(auth.founder)items.push(...(auth.briefs||[]))
 if(!auth.founder){
 const assigned=mine.filter(x=>x.created===today||x.events?.some((e:any)=>e.action==='Assigned'&&e.at.startsWith(today)))
 items.push({id:'today'+today+':'+mine.length+':'+assigned.length+':'+(assigned.at(-1)?.id||''),at:today+'T00:00',title:'Your work · '+today,text:assigned.length+' new today · '+mine.filter(x=>x.date===today).length+' due today · '+mine.filter(x=>x.date&&x.date<today).length+' overdue · '+mine.length+' open',list:mine})
 }
 for(const x of jobs){
 const versions=x.versions||[]
 versions.forEach((v:any,n:number)=>{
 const subject=client(x)+' · '+x.title+' · v'+(n+1)
 if(reviewer(auth)){
 const last=n===versions.length-1
 const action=last?(x.review==='Manager review'?'Review the file, then request client approval.':x.review==='Client approval'?'Follow up with the client and record their decision.':stage(x)):'Newer version available'
 items.push({id:x.id+'-v'+n,at:v.at,title:v.by+' submitted a final '+(v.file?'file':'link'),text:subject+'\n'+x.dept+' · '+(v.file?.name||'Shared link')+'\n'+action,task:x,urgent:last&&x.status===2})
 }
 if(x.owner===auth.name||reviewer(auth))v.history.forEach((event:any,i:number)=>items.push({id:x.id+'-v'+n+'-'+i,at:event.at,title:event.stage+' · '+event.by,text:subject+(event.note?'\n'+event.note:''),task:x}))
 })
 }
 return {mine,client,items:items.sort((a,b)=>b.at.localeCompare(a.at))}
}
export function Alerts({auth,data,E,home=false}:any){
 const [open,O]=useState(false),[seen,S]=useState<string[]>([]),[copy,C]=useState('')
 const {mine,items,client}=notices(data,auth)
 const key='lg.alerts.'+(auth.self||auth.email)
 useEffect(()=>{try{S(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}},[key])
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape')O(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[])
 const unread=items.filter(x=>!seen.includes(x.id)).length
 const mark=(ids:string[])=>{const next=Array.from(new Set([...ids,...seen])).slice(0,1500);S(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{}}
 const show=(x:any)=>{O(false);E(x)}
 const row=(x:any)=><button className="taskAlert504" key={x.id} onClick={()=>show(x)}><b>{x.title}</b><small>{client(x)} · {x.date||'No deadline'} · {stage(x)}</small></button>
 const reminder=items.find(x=>x.reminder)
 const [loaded,ready]=useState('')
 useEffect(()=>{ready(key)},[key])
 const waiting=items.filter(x=>x.urgent)
 if(home)return !auth.founder||waiting.length?<div className="daily504">
 {!auth.founder&&<details open><summary><Sun size={18}/> Your assignments · {items.find(x=>x.list&&!x.reminder)?.text}</summary><div>{mine.slice(0,3).map(row)}{mine.length>3&&<details><summary>Show {mine.length-3} more</summary>{mine.slice(3).map(row)}</details>}</div></details>}
 {!!waiting.length&&<details open><summary><Inbox size={18}/> Final files awaiting review or client approval · {waiting.length}</summary><div>{waiting.map(x=><button className="taskAlert504" key={x.id} onClick={()=>show(x.task)}><b>{x.title}</b><small>{x.text}</small></button>)}</div></details>}</div>:null
 return <><button className="bell504" aria-label={'Notifications · '+unread+' unread'} onClick={()=>O(!open)}><Bell size={19}/>{unread>0&&<b>{unread>99?'99+':unread}</b>}</button>
 {loaded===key&&reminder&&!open&&!seen.includes(reminder.id)&&createPortal(
 <div className="taskPrompt" role="status">
 <div className="line"><Bell size={18}/><strong>{reminder.title}</strong>
 <button className="push" aria-label="Dismiss task reminder" onClick={()=>mark([reminder.id])}><X size={16}/></button></div>
 <p>{reminder.text}</p>
 <button className="primary" onClick={()=>{mark([reminder.id]);O(true)}}>Review tasks ({reminder.list.length})</button>
 </div>,document.body)}
 {createPortal(<div hidden={!open}><div className="dim504" onClick={()=>O(false)}/><div role="dialog" aria-label="Notifications" className="alerts504">
 <div className="line"><h3>Notifications</h3><button className="push" onClick={()=>mark(items.map(x=>x.id))}>Mark all read</button><button onClick={()=>O(false)} aria-label="Close notifications"><X size={18}/></button></div>
 <SoundControl {...{auth,items,open}}/>
 {auth.founder&&<p>Daily summaries · 11 AM and 8 PM IST</p>}
 {!items.length&&<p>No notifications yet.</p>}
 {!auth.primary&&<p>Task reminders · 10 AM and 6 PM IST · Missing updates at 7 PM</p>}
 {open&&[...items].sort((a,b)=>Number(!!b.reminder)-Number(!!a.reminder)).map(x=><div key={x.id} className={'alertItem504 '+(seen.includes(x.id)?'':'new')} onClick={()=>mark([x.id])}>
 <b>{x.title}</b><small>{x.at.replace('T',' ')} IST</small><p>{x.text}</p>
 {x.list?.map(row)}{x.task&&<button onClick={()=>show(x.task)}>Open task ↗</button>}
 {x.kind==='DailyBrief'&&<button onClick={async()=>{try{await navigator.clipboard.writeText(x.text);C(x.id)}catch{C('failed')}}}>{copy===x.id?<Check/>:<Copy/>}{copy===x.id?'Copied':copy==='failed'?'Select text to copy':'Copy update'}</button>}</div>)}
 </div></div>,document.body)}</>
}
