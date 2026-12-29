'use client'
import {useState,useEffect} from 'react'
import {List,Columns3,Clock3,Paperclip,UserRound,AlertCircle} from 'lucide-react'
import {creative,lane,stage,tones,labels,initials} from './delivery'
import {level} from './policy'
import {ist} from './ops'
import {usePages} from './pages'
export function Stage({index,title}:{index:number,title?:string}){
 return <span className="stage504" style={{'--tone':tones[index]||'#53baff'} as any}><i/>{title||labels[index]}</span>
}
export function TaskFunnel({part,rows,data,E,auth,save}:any){
 const [hover,H]=useState(-1),today=ist().slice(0,10)
 const lanes=rows.some((x:any)=>x.kind==='Lead')?[...labels,'Sales activity']:labels
 const change=(x:any,i:number)=>{
 if(!x||lane(x)===i)return
 if(i===5||x.kind==='Lead'||x.versions?.length||i===3||creative(x)&&i>=2||!save)return E(x)
 save({...x,status:i===4?3:i})
 }
 return <div className="funnel taskFunnel" onDragOver={e=>{const el=e.currentTarget,r=el.getBoundingClientRect();if(e.clientX>r.right-55)el.scrollLeft+=35;else if(e.clientX<r.left+55)el.scrollLeft-=35}}>
 {lanes.map((k,i)=>{
 const all=rows.filter((x:any)=>lane(x)===i),cards=part.filter((x:any)=>lane(x)===i)
 const late=all.filter((x:any)=>x.date&&x.date<today&&x.status!==3).length
 return <div key={k} className={'salesLane '+(hover===i?'over':'')} onDragOver={e=>{e.preventDefault();H(i)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))H(-1)}} onDrop={e=>{e.preventDefault();H(-1);const id=e.dataTransfer.getData('text/plain');change(part.find((x:any)=>x.id===id),i)}}>
 <div className="line"><small>0{i+1}</small><Stage index={i} title={k}/><b className="push">{all.length}</b></div>
 <div className="laneSummary">{i===4?'Completed':i===3?'Awaiting client confirmation':i===5?'Open lead for details':late?late+' overdue':i===2?'Awaiting internal review':all.length?'On schedule':'No tasks'}</div>
 {cards.map((x:any)=>{
 const client=data.find((c:any)=>c.id===x.client)?.title,project=data.find((p:any)=>p.id===x.project)?.title
 const movable=!!save&&i!==5&&level(auth,x)===2&&!x.versions?.length
 return <button key={x.id} className="deal" onClick={()=>E(x)} draggable={movable} onDragStart={e=>e.dataTransfer.setData('text/plain',x.id)} onDragEnd={()=>H(-1)}>
 <span className="taskClient">{client||x.dept||x.kind}{x.priority==='High'&&<AlertCircle size={15} className="push High"/>}</span>
 <b>{x.title}</b><small>{[project,x.category||x.kind].filter(Boolean).join(' · ')}</small>
 <span className="line"><i className="taskAvatar">{x.owner?initials(x.owner):<UserRound size={12}/>}</i>{x.owner||'Unassigned'}{x.versions?.length>0&&<small className="push"><Paperclip size={13}/> v{x.versions.length}</small>}</span>
 {x.review==='Changes requested'&&<Stage index={3} title="Changes requested"/>}
 <span className={'taskDate '+(x.date<today&&i!==4?'High':'')}><Clock3 size={14}/>{i===4?'Done '+(x.done||''):x.date||'No deadline'}{i!==4&&x.time?.slice(0,10)===x.date?' · '+x.time.slice(11,16):''}</span>
 </button>})}
 {!cards.length&&<small>{all.length?'On another page':i===3?'Approve a submission to move it here.':i===2?'Submit a final file or link.':'No items on this page'}</small>}</div>})}</div>
}
export function TaskViews({rows,data,auth,E,save,viewKey,filter='',preview=false,compact=''}:any){
 const key='lg.view.'+(auth.self||auth.email||'me')+'.'+viewKey
 const [board,B]=useState(false),[expanded,expand]=useState('')
 const fold=!board&&!!compact&&rows.length>3
 useEffect(()=>{try{B(!preview&&localStorage.getItem(key)==='Board')}catch{}},[key,preview])
 const {part,pager}=usePages(rows,filter||rows.map((x:any)=>x.id).join(','))
 return <div className="views504">
 {!preview&&<div className="pills">{['List','Board'].map((k,i)=>{const Icon=i?Columns3:List;return <button key={k} aria-pressed={board===!!i} className={board===!!i?'chosen':''} onClick={()=>{B(!!i);try{localStorage.setItem(key,k)}catch{}}}><Icon size={16}/>{k}</button>})}
 {board&&<small>Drag a task to change status. Open a card for file review and approvals.</small>}</div>}
 {board&&!preview?<TaskFunnel {...{rows,part,data,auth,E,save}}/>:<div className="register">{(fold&&expanded!==compact?part.slice(0,3):part).map((x:any)=><button key={x.id} disabled={preview} onClick={()=>E(x)}><span><b>{x.title}</b><small>{[data.find((c:any)=>c.id===x.client)?.title,data.find((p:any)=>p.id===x.project)?.title||x.kind].filter(Boolean).join(' · ')}</small></span><span>{x.owner||'Unassigned'}<small>{x.dept}</small></span><span>{x.date}<small>{x.time?.replace('T',' ')}</small></span><Stage index={lane(x)} title={stage(x)}/></button>)}</div>}
 {!rows.length&&<p>No matching work in this period.</p>}{fold&&<button className="agendaToggle505" onClick={()=>expand(expanded===compact?'':compact)}>{expanded===compact?'Show fewer':'View all '+rows.length+' items'}</button>}{(!compact||board||rows.length>20&&expanded===compact)&&pager}</div>
}
