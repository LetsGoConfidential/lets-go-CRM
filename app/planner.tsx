'use client'
import {festival} from './festivals'
import {Badge} from './badges'
import {TaskViews} from './funnel'
import {labels,lane,tones} from './delivery'
import {Paged} from './pages'
import {Navigation,useView} from './navigation'
import {Growth} from './desk'
import {useState,useContext} from 'react'
import {ChevronLeft,ChevronRight,Plus,Paperclip,Download,CalendarDays} from 'lucide-react'
import {range,plus,ist,work,clientState,periods} from './ops'
import {api} from './api'
export const todayIST=()=>ist().slice(0,10)
export const label=(d:string)=>new Date(d+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
export const within=(d:string,bounds:string[])=>!!d&&d.slice(0,10)>=bounds[0]&&d.slice(0,10)<=bounds[1]
export function Dates({d,D,p,P,clientMode=false}:any){
 const [start,end]=range(d,p)
 function step(n:number){if(p==='6 Month'){const dt=new Date(end);D(new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+n*6,1)).toISOString().slice(0,10))}else D(plus(n<0?start:end,n))}
 return <div className="dates"><div className="pills">{(clientMode?[...periods.slice(0,3),"6 Month","Yearly"]:periods).map(k=><button key={k} className={k===p?'chosen':''} onClick={()=>P(k)}>{k}</button>)}</div>
 <div className="line"><button aria-label="Previous period" onClick={()=>step(-1)}><ChevronLeft/></button><input aria-label="Select date" type="date" value={d} onChange={e=>e.target.value&&D(e.target.value)}/><button aria-label="Next period" onClick={()=>step(1)}><ChevronRight/></button><button onClick={()=>{D(todayIST());P('Daily')}}>Today</button></div>
 <p>{!p?'All dates':label(start)}{start!==end?' – '+label(end):''}</p></div>
}
export function Counts({items}:any){return <div className="numbers">{items.map(([k,n]:any)=><button disabled key={k}>{k}<strong>{n}</strong></button>)}</div>}
const done=(x:any)=>x.status===3
function Summary({tasks,bounds}:any){
 const due=tasks.filter((x:any)=>within(x.date,bounds))
 return <Counts items={[[ 'Due',due.length],['Done of due',due.filter(done).length],['Open',due.filter((x:any)=>!done(x)).length],['Overdue',due.filter((x:any)=>!done(x)&&x.date<todayIST()).length]]}/>
}
function WorkList({rows,E}:any){
 return <div className="register">{rows.length?<Paged rows={rows} render={(x:any)=><button key={x.id} onClick={()=>E(x)}><b>{x.title}</b><span>{x.owner||'Unassigned'}</span><span>{x.date}</span><span>{x.kind==='Lead'?x.stage:['To do','In progress','In review','Done'][x.status]}</span></button>}/>:<p>No matching work</p>}</div>
}
export function Calendar({data,E,add,q,auth,save}:any){
 const [d,D]=useView('d',todayIST),[p,P]=useView('p','Monthly'),[client,C]=useView('client',''),[who,W]=useView('who','')
 const bounds=range(d,p),[from,to]=bounds
 const links=data.filter((x:any)=>x.kind==='Client')
 const items=data.filter((x:any)=>(work(x)||x.kind==='Lead')&&(!client||x.client===client)&&(!who||who===x.owner)&&[x.title,x.owner,x.notes].join(' ').toLowerCase().includes(q.toLowerCase()))
 const tasks=items.filter(work)
 const index=new Map<string,any[]>()
 for(const x of items){
 for(const k of new Set<string>([x.date,x.done,...(x.events||[]).filter((v:any)=>v.action==='Rescheduled').map((v:any)=>v.detail.slice(0,10)),x.time?.slice(0,10),...((x.events||[]).map((v:any)=>v.at.slice(0,10)))])){
 if(k)index.set(k,[...(index.get(k)||[]),x])
 }}
 const rows=index.get(d)||[]
 const today=todayIST()
 const month=(day:string,format:Intl.DateTimeFormatOptions={month:'long',year:'numeric'})=>new Date(day+'T12:00Z').toLocaleDateString('en-GB',{...format,timeZone:'UTC'})
 const heading=p==='Weekly'?month(from,{day:'numeric',month:'short'})+' – '+label(to):p==='Daily'?label(d):p==='Yearly'?d.slice(0,4):month(d)
 function grid(a:string,b:string,mini=false){
 const start=range(a,'Weekly')[0],end=range(b,'Weekly')[1]
 return <div className={'calGrid505 '+(mini?'compact505':'')}>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(h=><b key={h}>{mini?h[0]:h}</b>)}
 {Array.from({length:1+(Date.parse(end)-Date.parse(start))/86400000},(_,i)=>{
 const day=plus(start,i),r=index.get(day)||[],outside=day<a||day>b
 const note=festival(day),types=[...new Set(r.map(lane))]
 return <button type="button" key={day} aria-label={day+' · '+r.length+' items'+(note?' · '+note:'')} aria-current={day===today?'date':undefined} aria-pressed={day===d} className={[note?'festival':'',outside?'outside':'',day===today?'today':'',r.length?'busy':''].join(' ')} title={note?undefined:label(day)+(r.length?'\n'+r.map(x=>x.title).join('\n'):'')} onClick={()=>{D(day);if(mini)P('Monthly')}}>
 <span>{Number(day.slice(-2))}</span>
 {note&&<em role="tooltip" className="festNote">{note}</em>}
 {!mini&&!!r.length&&<><strong>{r.length}</strong><div className="signals505">{types.map(t=><i key={t} style={{background:tones[t]||'var(--accent)'}}/>)}</div></>}
 </button>
 })}</div>
 }
 const agenda=<div className="schedule505">
 <div className="dateLine505"><div><small>{month(d,{weekday:'long'})}{d===today?' · Today':''}</small><h3>{label(d)}</h3></div><b>{rows.length} {rows.length===1?'item':'items'}</b></div>
 {festival(d)&&<div className="festBar">{festival(d)}</div>}
 <TaskViews {...{rows,data,E,auth,save}} viewKey="calendar-day" compact={p==='Monthly'?d:''}/>
 {!!rows.some(x=>x.events?.some((v:any)=>v.at.startsWith(d)))&&<details><summary>Activity history</summary>
 {rows.flatMap((x:any)=>(x.events||[]).filter((v:any)=>v.at.startsWith(d)).map((v:any,i:number)=><p key={x.id+i}>{v.at.slice(11)} · {v.by} · {v.action} · {x.title} {v.detail&&v.detail!==x.title?' · '+v.detail:''}</p>))}</details>}</div>
 return <section className="hub cal505">
 <div className="pills"><h1>Content calendar</h1><div className="pills push">{auth.grants.Tasks===2&&<button className="primary" onClick={()=>add('Task',0,{date:d,client})}><Plus size={17}/>Task</button>}{auth.grants.Content===2&&<button onClick={()=>add('Content',0,{date:d,client})}><Plus size={17}/>Content</button>}</div></div>
 <div className="filters505"><div className="segment505">{periods.map((k,i)=><button key={k} aria-pressed={k===p} onClick={()=>P(k)}>{['Day','Week','Month','Year'][i]}</button>)}</div>
 <select aria-label="Calendar client" value={client} onChange={e=>C(e.target.value)}><option value="">All clients</option>{links.map((c:any)=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
 <select value={who} aria-label="Calendar employee" onChange={e=>W(e.target.value)}><option value="">All employees</option>{Array.from(new Set<string>(itemsForPeople(data))).map(o=><option key={o}>{o}</option>)}</select></div>
 <div className={'plan505 '+(p==='Monthly'?'two505':'')}>
 <div className="month505">
 <div className="nav505"><div className="line"><button aria-label="Previous period" onClick={()=>D(plus(from,-1))}><ChevronLeft size={18}/></button><h3>{heading}</h3><button aria-label="Next period" onClick={()=>D(plus(to,1))}><ChevronRight size={18}/></button></div>
 <div className="line"><button onClick={()=>D(today)}>Today</button><label title="Jump to date"><CalendarDays size={18}/><input aria-label="Jump to date" type="date" value={d} onChange={e=>e.target.value&&D(e.target.value)} onClick={e=>{try{e.currentTarget.showPicker()}catch{}}}/></label></div></div>
 {p==='Yearly'?<div className="months">{Array.from({length:12},(_,i)=>{const a=from.slice(0,5)+String(i+1).padStart(2,'0')+'-01';return <div key={a}><button className="monthName505" onClick={()=>{D(a);P('Monthly')}}>{month(a,{month:'long'})}</button>{grid(a,range(a,'Monthly')[1],true)}</div>})}</div>:p!=='Daily'&&grid(from,to)}
 {['Monthly','Weekly'].includes(p)&&<div className="key505">{[...labels,'Sales'].map((v,k)=><span key={v}><i style={{background:tones[k]||'var(--accent)'}}/>{v}</span>)}</div>}
 </div>{agenda}</div>
 <h3>Task overview · {p}</h3><Summary tasks={tasks} bounds={bounds}/><TaskViews {...{data,auth,save}} viewKey="calendar-period" rows={tasks.filter((x:any)=>within(x.date,bounds)||within(x.done||(done(x)?x.date:null),bounds))} E={E}/></section>
}
function itemsForPeople(data:any[]){return data.filter(x=>work(x)||x.kind==='Lead').map(x=>x.owner).filter(Boolean)}
export function ClientsView({data,E,add,auth,q,tab,setTab}:any){
 const {push:remember}=useContext(Navigation)
 const [d,D]=useView('d',todayIST),[p,P]=useView('p','Monthly'),[id,C]=useView('id','')
 const bounds=range(d,p)
 const clients=data.filter((x:any)=>x.kind==='Client'&&[x.title,x.contact,x.phone,x.email].join(' ').toLowerCase().includes(q.toLowerCase()))
 const tasks=data.filter((x:any)=>work(x)&&x.client&&clients.some((c:any)=>c.id===x.client)&&(!id||x.client===id))
 const pending=data.filter((x:any)=>x.handoff&&!x.deleted&&x.status!==3)
 return <section className="hub"><div className="pills"><h1>Clients overview</h1>{auth.boarding&&<button className="primary push" onClick={()=>add('Client',0,{onboard:todayIST()})}><Plus/>New client</button>}</div>
 <div className="pills">{['Work tracker','Business details',...(auth.boarding?['Onboarding']:[])].map(v=><button key={v} className={tab===v?'chosen':''} onClick={()=>setTab(v)}>{v}</button>)}</div>
 {tab==='Business details'?<>{clients.map((c:any)=><details className="tile" key={c.id}><summary><Badge src={c.picture} title={c.title} size={28}/> {c.title} · {c.contact||'Business details'}</summary><div className="pills">{c.phone&&<a href={'tel:'+c.phone}>{c.phone}</a>}{c.email&&<a href={'mailto:'+c.email}>{c.email}</a>}<button onClick={()=>E(c)}>Open client</button><button onClick={()=>{C(c.id);setTab('Work tracker')}}>Track growth</button></div><div className="deskGrid">{Object.entries({'PO No.':c.po,Industry:c.industry,Website:c.website,GSTIN:c.gst,Address:c.address,Onboarded:c.onboard,Ends:c.end,Deliverables:c.deliverables,Brief:c.briefing}).map(([k,s])=><div key={k}><small>{k}</small><p>{s||'—'}</p></div>)}</div></details>)}</>:tab==='Onboarding'?<><h3>Manager handoffs · {pending.length}</h3><div className="register">{pending.map((x:any)=><button key={x.id} onClick={()=>{const c=clients.find((v:any)=>v.lead===x.handoff||v.id===x.client);if(c)E(c);else if(auth.boarding)add('Client',0,{...x.brief,onboard:todayIST(),lead:x.handoff});else E(x)}}><b>{x.title}</b><span>{x.owner}</span><span>Due {x.date}</span><span>{x.client?'Continue':'Start'}</span></button>)}{!pending.length&&<p>No pending handoffs</p>}</div>
 <h3>Contracts and signatures</h3><div className="register">{clients.map((c:any)=><button key={c.id} onClick={()=>E(c)}><b><Badge src={c.picture} title={c.title} size={28}/> {c.title}</b><span>{c.contact}</span><span>{c.sent?'Sign by '+plus(c.sent,4):c.onboard}</span><span>{clientState(c,todayIST())}</span></button>)}</div></>:<>
 <Dates clientMode {...{d,D,p,P}}/><Summary {...{tasks,bounds}}/><div className="register">{clients.map((c:any)=>{
 const due=tasks.filter((x:any)=>x.client===c.id&&within(x.date,bounds))
 return <button key={c.id} onClick={()=>{if(c.id!==id)remember();C(c.id===id?'':c.id)}}><b><Badge src={c.picture} title={c.title} size={28}/> {c.title}</b><span>{c.industry||c.contact}</span><span>{id&&id!==c.id?'Select':due.filter(done).length+' / '+due.length+' done'}</span><span>{id===c.id?'Show all':'View work'}</span></button>})}</div>
 <div className="pills"><h3>{clients.find((x:any)=>x.id===id)?.title||'All clients'}</h3>{id&&clients.some((c:any)=>c.id===id)&&<button onClick={()=>E(clients.find((x:any)=>x.id===id))}>Client details</button>}</div>{id&&clients.some((c:any)=>c.id===id)&&<Growth {...{auth,id,bounds}}/>}<WorkList E={E} rows={tasks.filter((x:any)=>within(x.date,bounds)||within(x.done||(done(x)?x.date:null),bounds))}/></>}
 </section>
}
export function ClientFields({x,E,auth,notify}:any){
 const [busy,B]=useState('')
 function field(k:string,title:string,required=false,type='text',options?:string[]){
 const props={disabled:k==='cycle'&&auth.role==='Manager',required,value:x[k]||'',onChange:(e:any)=>E({...x,[k]:e.target.value})}
 return <label>{title}{required?' *':''}{options?<select {...props}><option value="">Select</option>{options.map(o=><option key={o}>{o}</option>)}</select>:type==='area'?<textarea rows={3} {...props}/>:<input {...props} type={type}/>}</label>
 }
 function file(slot:string,label:string){
 return <div className="upload" data-uploading={busy||undefined}><label><Paperclip/>{label}<input type="file" disabled={!!busy} accept={slot==='mou'?'.pdf':'.pdf,.jpg,.jpeg,.png'} onChange={async e=>{
 const f=e.target.files?.[0];if(!f)return
 if(f.size>10485760)return notify('Maximum file size is 10 MB.')
 B(slot)
 try{const r=await api('/files',{method:'POST',headers:{'x-client':x.id,'x-slot':slot},body:f});if(!r.ok)throw Error()
 const {key}=await r.json() as any
 E((prev:any)=>prev?.id===x.id?({...prev,[slot]:key,[slot+'Name']:f.name}):prev)
 }catch{notify('Upload failed. Check the file type and try again.')}finally{B('')}
 }}/></label>{busy===slot?'Uploading…':x[slot]&&<button type="button" onClick={async()=>{const r=await api('/files?key='+encodeURIComponent(x[slot]));if(!r.ok)return notify('Save the record before downloading.');const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download=x[slot+'Name'];a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}}><Download/>{x[slot+'Name']}</button>}</div>
 }
 return <div className="accessEditor">
 <div className="grid">{field('industry','Industry')}{field('contact','Client name',true)}{field('email','Email',true,'email')}{field('phone','Contact number',true,'tel')}{field('gst','GSTIN')}{field('website','Website')}</div>
 {field('address','Billing address',true,'area')}
 {auth.boarding&&<><h3>Contract & delivery</h3><div className="grid">{field('duration','Contract duration',true,'text',['One time','Months','Quarterly','Year'])}{field('onboard','Onboarding date',true,'date')}{field('end','End date',false,'date')}{field('cycle','Billing cycle · Sales')}</div>
 {field('deliverables','Deliverables',true,'area')}{field('briefing','Project brief and client needs',false,'area')}{field('discussion','Final discussion',false,'area')}
 <h3>MOU & confirmation</h3><p>Attach a PDF up to 10 MB. Leave the sent date blank until the MOU is sent. Collect a signed copy or stamp within 3–4 days.</p>
 {file('mou','MOU contract · PDF')}{field('sent','MOU sent on',false,'date')}
 {x.sent&&<div className="notice">{clientState(x,todayIST())} · Target {label(plus(x.sent,4))}</div>}
 {file('proof','Client stamp or signature · PDF, JPG or PNG')}
 {field('signedOn','Signed on',false,'date')}
 <label className="check"><input type="checkbox" checked={!!x.confirmed} onChange={e=>E({...x,confirmed:e.target.checked})}/>Confirm project with signed MOU</label></>}
 </div>
}
