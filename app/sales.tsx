'use client'
import {usePages} from './pages'
import {useView} from './navigation'
import {Goals} from './desk'
import {gstDefaults} from './gst'
import {useState} from 'react'
import {api} from './api'
import {Dates,Counts,todayIST,within} from './planner'
import {campaign,groups,range,active} from './ops'
import {stageLabel,names} from './pipeline'
import {Tag} from './preferences'
import {readExcel} from './importer'
import {Plus,Phone,FileSpreadsheet,Users,CheckCircle,FolderPlus} from 'lucide-react'
export function groupList(data:any[]){return Array.from(new Set([...groups,...data.filter(x=>x.kind==='Campaign').map(x=>x.title),...data.filter(x=>x.kind==='Lead').map(campaign)]))}
export function SalesSide({v,group,salesPage,data}:any){
 return <div className="subnav">
 <button className={v===0?'active':''} onClick={()=>salesPage(0)}>Sales overview</button>
 <h4>Live pipelines</h4>
 <select aria-label="Lead group" value={v===1?group:'__select'} onChange={e=>salesPage(1,e.target.value)}>
 <option disabled value="__select">Select lead group</option><option value="">All groups</option>{groupList(data).map(k=><option key={k}>{k}</option>)}</select>
 <button className={v===2?'active':''} onClick={()=>salesPage(2)}>Targets</button>
 </div>
}
export function Resources({auth,data,add}:any){
 const g=auth.grants
 return g['Sales documents']===2?<><h3>Sales resources</h3><div className="pills">
 {g['Sales documents']===2&&['Quotation','Proforma invoice','MOU','Invoice draft','GST billing'].map(type=><button key={type} onClick={()=>{
 const t=data.find((x:any)=>x.kind==='Template'&&(type==='GST billing'?x.gstBill:x.type===type&&!x.gstBill))
 const {id,kind,rev,...defaults}=t||{}
 add('Document',0,{...(type==='GST billing'?gstDefaults:{}),...defaults,title:type,type:type==='GST billing'?auth.founder?'Invoice':'Invoice draft':type,bill:todayIST(),...(type==='GST billing'?{gstBill:true,due:new Date(Date.parse(todayIST())+432000000).toISOString().slice(0,10)}:{})})
 }}><Plus/>{type}</button>)}
 </div></>:null
}
export function LeadFields({x,E,data,auth}:any){
 return <div className="accessEditor"><div className="grid">
 <label>Campaign group<select value={campaign(x)} onChange={e=>E({...x,group:e.target.value})}>{groupList(data).map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Campaign name<input value={x.campaign||''} onChange={e=>E({...x,campaign:e.target.value})}/></label>
 <label>Owner<select disabled={!auth.head} value={x.owner||''} onChange={e=>E({...x,owner:e.target.value})}><option value="">Auto assign</option>{Array.from(new Set<string>([x.owner,...auth.team.filter((m:any)=>m.lanes.includes(x.queue)&&m.leave!=='Approved').map((m:any)=>m.name)].filter(Boolean))).map(k=><option key={k}>{k}</option>)}</select></label>
 <label>First follow-up notes<textarea rows={2} value={x.followNote||''} onChange={e=>E({...x,followNote:e.target.value})}/></label><label>Meeting notes<input value={x.meetingNote||''} onChange={e=>E({...x,meetingNote:e.target.value})}/></label></div>
 <div className="choices">{[['logCall','Call made'],['logMeeting','Meeting held'],['logFollow','Follow-up done']].map(([k,v])=><button type="button" key={k} aria-pressed={!!x[k]} onClick={()=>E({...x,[k]:!x[k]})}>{x[k]?'✓ ':''}{v}</button>)}</div>
 <p>Select completed activities, then save. Won deals create an onboarding task.</p>
 {x.extra&&<details><summary>Original spreadsheet fields</summary>{Object.entries(x.extra).map(([k,v])=><p key={k}>{k} · {String(v)}</p>)}</details>}
 {x.events?.length>0&&<details><summary>Activity history</summary>{[...x.events].reverse().map((v:any,i:number)=><p key={i}>{v.at.replace('T',' ')} · {v.by} · {v.action} {v.action==='Stage'?stageLabel(v.detail):v.detail}</p>)}</details>}</div>
}
export default function Sales({auth,add,data,q,v,group,salesPage,E,refresh,save,saving}:any){
 const goals=v===2
 const [board,setBoard]=useView('board',false),[hover,setHover]=useState('')
 const [p,P]=useView('p','Monthly'),[d,D]=useView('d',todayIST),[name,N]=useState(''),[queue,Q]=useView('queue',''),[who,W]=useView('who',''),[rows,R]=useState<any[]>([]),[msg,A]=useState(''),[busy,B]=useState(false),[panel,F]=useView('panel','',true),[due,U]=useView('due',false),[target,T]=useView('target',''),[lane,L]=useState(auth.lanes[0]||'Sales'),[allTime,H]=useView('allTime',false)
 const movable=auth.grants.CRM===2&&!busy&&!saving
 const list=groupList(data),bounds=range(d,p),team=auth.team||[],me=team.find((m:any)=>m.id===auth.self)
 const leads=data.filter((x:any)=>x.kind==='Lead'&&(!group||campaign(x)===group)&&(!queue||x.queue===queue))
 const hits=(x:any)=>allTime||within(x.created||x.date,bounds)||within(x.time,bounds)||within(x.date,bounds)||x.events?.some((e:any)=>within(e.at,bounds))
 const byOwner=leads.filter((x:any)=>!who||x.owner===who||who==='__none'&&!x.owner)
 const current=byOwner.filter((x:any)=>due?active(x)&&x.date&&x.date<=todayIST():hits(x))
 const events=leads.flatMap((x:any)=>x.events||[]).filter((e:any)=>(allTime||within(e.at,bounds))&&(!who||e.by===who))
 const wins=byOwner.filter((x:any)=>x.stage==='Won'&&(allTime||within([...(x.events||[])].reverse().find((e:any)=>e.action==='Stage'&&e.detail==='Won')?.at,bounds)))
 const count=(k:string)=>events.filter((e:any)=>e.action===k).length
 const visible=byOwner.filter((x:any)=>(due?active(x)&&x.date&&x.date<=todayIST():hits(x))&&[x.title,x.phone,x.email,x.owner,x.notes,x.followNote,x.campaign].join(' ').toLowerCase().includes(q.toLowerCase())).sort((a:any,b:any)=>(a.date||'').localeCompare(b.date||''))
 async function request(action:string,fields:any={}){
 const res=await api('/flow',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,...fields})})
 const val=await res.json() as any;if(!res.ok)throw Error(val.error||'Unable to update.');return val
 }
 async function run(fn:()=>Promise<any>){B(true);A('');try{await fn();await refresh()}catch(e:any){A(e.message)}finally{B(false)}}
 function action(action:string,member?:string){run(()=>request(action,{member}))}
 async function upload(){
 const sums:any={added:0,duplicates:0,invalid:0,unassigned:0}
 for(let i=0;i<rows.length;i+=50){const v=await request('import',{rows:rows.slice(i,i+50),queue:lane});for(const k in sums)sums[k]+=v[k];A('Processed '+Math.min(i+50,rows.length)+' / '+rows.length)}
 A(sums.added+' added · '+sums.duplicates+' duplicates skipped · '+sums.invalid+' invalid · '+sums.unassigned+' unassigned');R([]);H(true);Q('');W('');U(false)
 }
 const breakdown=list.map((k:string)=>{
 const xs=visible.filter((x:any)=>campaign(x)===k)
 return {k,xs,active:xs.filter(active),converted:wins.filter((x:any)=>campaign(x)===k).length}
 })
 const toggle=(k:string)=>F(panel===k?'':k)
 const calls=visible.filter((x:any)=>active(x)&&x.date&&x.date<=todayIST())
 const {part,pager}=usePages(v===0?calls:visible,JSON.stringify([v,q,group,queue,who,p,d,due,allTime]))
 if(goals)return <section className="hub desk"><div className="pills"><h1>Sales & CRM · Targets</h1></div><Goals {...{auth,refresh}}/></section>
 return <section className="hub"><div className="pills"><h1>{v===0?'Sales overview':group||'All groups'}{v===1?' · Live pipelines':''}</h1><div className="push"/>
 {auth.grants.CRM===2&&auth.lanes.length>0&&<button className="primary" onClick={()=>add('Lead',0,{stage:'New',owner:auth.head?'':auth.name,queue:queue||auth.lanes[0],group:group||'Other'})}><Plus/>Add lead</button>}
 {auth.head&&auth.grants.CRM===2&&<><button onClick={()=>toggle('group')}><FolderPlus/>Group</button><button onClick={()=>toggle('import')}><FileSpreadsheet/>Import Excel</button><button onClick={()=>toggle('team')}><Users/>Team</button></>}</div>
 {me&&<div className="pills"><button disabled={busy||!!me.checked||me.leave==='Approved'} onClick={()=>action('check')}><CheckCircle/>{me.checked?'Checked in '+me.checked.slice(11):'Check in today'}</button><button disabled={busy||['Approved','Requested'].includes(me.leave)} onClick={()=>action('leave')}>{me.leave?'Leave · '+me.leave:'Request leave today'}</button></div>}
 {panel==='group'&&<div className="pills"><input placeholder="Campaign group name" value={name} onChange={e=>N(e.target.value)}/><button disabled={busy||!name.trim()} onClick={()=>run(async()=>{await request('group',{group:name});N('');F('')})}>Create group</button></div>}
 {panel==='import'&&<div className="tile"><h3>Import leads</h3><p>Use .xlsx or CSV with name, phone or email. Meta campaign, lead ID, created time and extra fields are preserved. The first worksheet is used.</p>
 <div className="pills"><select aria-label="Import queue" value={lane} onChange={e=>L(e.target.value)}>{auth.lanes.map((k:string)=><option key={k}>{k}</option>)}</select><select aria-label="Import group" value={target} onChange={e=>{T(e.target.value);R([])}}><option value="">Group by campaign column</option>{list.map(k=><option key={k}>{k}</option>)}</select>
 <input type="file" accept=".xlsx,.csv,.tsv" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;R([]);A('');try{R(await readExcel(file,target))}catch(e:any){A(e.message)}}}/></div>
 {!!rows.length&&<><p>{rows.slice(0,3).map(x=>[x.title,x.phone,x.group].join(' · ')).join(' / ')}</p><button className="primary" disabled={busy} onClick={()=>run(upload)}>Import {rows.length} rows</button></>}</div>}
 {panel==='team'&&<div className="tile"><h3>Attendance · {todayIST()} IST</h3><p>At noon open leads move to checked-in staff in the same queue. Approved leave transfers open leads. With no eligible colleague, leads wait for coverage.</p>
 {!team.length&&<p>Add Sales members in HR to enable automatic distribution.</p>}
 {team.map((m:any)=><div className="permission" key={m.id}><b>{m.name}</b><span>{m.checked?.slice(11)||'Not checked in'} · {m.leave||'Working day'}</span>{m.id!==auth.self&&<div className="choices"><button disabled={busy} onClick={()=>action(m.leave==='Approved'?'restore':'approve',m.id)}>{m.leave==='Approved'?'Return to work':'Approve leave'}</button>{m.leave==='Requested'&&<button disabled={busy} onClick={()=>action('reject',m.id)}>Decline</button>}</div>}</div>)}</div>}
 {msg&&<div className="notice">{msg}</div>}
 <Dates clientMode d={d} D={(v:string)=>{D(v);H(false);U(false)}} p={allTime?'':p} P={(v:string)=>{P(v);H(false);U(false)}}/>
 <div className="pills"><button onClick={()=>{H(true);U(false)}} className={allTime?'chosen':''}>All dates</button>{['',...auth.lanes].map((k:string)=><button key={k} className={queue===k?'chosen':''} onClick={()=>Q(k)}>{k||'All queues'}</button>)}<button className={due?'chosen':''} onClick={()=>U(!due)}>Due calls</button>
 {auth.head?<select value={who} aria-label="Assigned employee" onChange={e=>W(e.target.value)}><option value="">All employees</option><option value="__none">Unassigned</option>{Array.from(new Set<string>([...team.map((m:any)=>m.name),...leads.map((x:any)=>x.owner)].filter(Boolean))).map(k=><option key={k}>{k}</option>)}</select>:<small>{auth.name} · My leads</small>}
 </div>
 <Counts items={[[ 'New leads',byOwner.filter((x:any)=>allTime||within(x.created||x.date,bounds)).length],['Calls',count('Call')],['Meetings held',count('Meeting held')],['Won',wins.length]]}/>
 <p>{allTime?'All dates':p} · {current.filter(active).length} active · {count('Follow-up')} follow-ups · {current.filter((x:any)=>x.time&&(allTime||within(x.time,bounds))).length} meetings scheduled · Pipeline ₹{current.filter(active).reduce((n:number,x:any)=>n+Number(x.total||0),0).toLocaleString('en-IN')}</p>
 {auth.head&&<details className="tile"><summary>Team performance</summary>{team.map((m:any)=>{const logs=events.filter((v:any)=>v.by===m.name);return <div className="permission" key={m.id}><b>{m.name}</b><span>{current.filter((x:any)=>x.owner===m.name).length} leads · {logs.filter((v:any)=>v.action==='Call').length} calls · {logs.filter((v:any)=>v.action==='Meeting held').length} meetings</span></div>})}</details>}
 {v===0?<><div className="tile"><h3>Lead groups · {visible.length} leads</h3><p>Select a group to open its full stage board.</p>
 <div className="deptGrid">{breakdown.map(({k,xs,active:ongoing,converted}:any)=><button key={k} onClick={()=>salesPage(1,k)}><b>{k} ↗</b><span>{xs.length} leads · {ongoing.length} open · {converted} won</span><strong>₹{ongoing.reduce((n:number,x:any)=>n+Number(x.total||0),0).toLocaleString('en-IN')}</strong><small>Open pipeline</small></button>)}</div>
 <button onClick={()=>salesPage(1)}>View all pipelines →</button></div>
 <h3>Stage breakdown</h3><div className="deskGrid">{names(auth,0).map(k=><div className="score" key={k}><Tag a={auth} i={0} n={k} label={stageLabel(k)}/><b>{visible.filter((x:any)=>(x.stage||'New')===k).length}</b></div>)}</div>
 <h3>Calls due through today</h3><div className="register">{part.map((x:any)=><button key={x.id} onClick={()=>E(x)}><b>{x.title}</b><span>{x.owner}</span><span>{campaign(x)}</span><span>{x.date}</span></button>)}{!visible.some((x:any)=>active(x)&&x.date&&x.date<=todayIST())&&<p>No calls due in this selection.</p>}</div></>:<>
 <h3>{due?'Calls due through today' :'Leads · created, scheduled or updated'} ({visible.length})</h3>
 <div className="pills">{['Board','List'].map((v,i)=><button key={v} className={board===!i?'chosen':''} onClick={()=>setBoard(!i)}>{v}</button>)}
 {board&&<small>{movable?'Drag to move or open a card to edit stage and notes.':'Open a card for details.'}</small>}</div>
 {board?<div className="funnel" onDragOver={e=>{const el=e.currentTarget,r=el.getBoundingClientRect();if(e.clientX>r.right-55)el.scrollLeft+=35;else if(e.clientX<r.left+55)el.scrollLeft-=35}}>{Array.from(new Set<string>([...names(auth,0),...visible.map((x:any)=>x.stage||'New')])).map((k,i)=>{
 const totals=visible.filter((x:any)=>(x.stage||'New')===k)
 const cards=part.filter((x:any)=>(x.stage||'New')===k)
 return <div className={'salesLane '+(hover===k?'over':'')} key={k}
 onDragOver={e=>{if(movable){e.preventDefault();setHover(k)}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setHover('')}}
 onDrop={e=>{e.preventDefault();setHover('');const id=e.dataTransfer.getData('text/plain'),x=visible.find((r:any)=>r.id===id)
 if(movable&&x&&x.stage!==k&&names(auth,0).includes(k))save({...x,stage:k})}}>
 <div className="line"><small>{k==='Lost'?'×':String(i+1).padStart(2,'0')}</small><Tag a={auth} i={0} n={k} label={stageLabel(k)}/><b className="push">{totals.length}</b></div>
 <p>₹{totals.reduce((n:number,x:any)=>n+Number(x.total||0),0).toLocaleString('en-IN')}</p>
 {cards.map((x:any)=><button className="deal" key={x.id} draggable={movable} onDragStart={e=>{e.dataTransfer.setData('text/plain',x.id);e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>setHover('')} onClick={()=>E(x)}>
 <b>{x.title}</b><small>{x.phone||x.email} · {campaign(x)}</small>
 <span>{x.owner||'Unassigned'} · ₹{Number(x.total||0).toLocaleString('en-IN')}</span>
 {active(x)&&<small className={x.date&&x.date<todayIST()?'High':''}>{x.date?'Next · '+x.date:'No follow-up set'}</small>}
 {(x.followNote||x.notes)&&<small>{String(x.followNote||x.notes).slice(0,95)}</small>}</button>)}
 {!cards.length&&<small>{movable?'Drop a lead here':'No leads'}</small>}</div>})}</div>:<div className="register">{part.map((x:any)=><button key={x.id} onClick={()=>E(x)}><span><b>{x.title}</b><small>{x.phone||x.email} · {campaign(x)}</small></span><span>{x.owner||'Unassigned'}<small>{x.queue}</small></span><span>{active(x)&&x.date?<Tag a={auth} i={2} n={x.date<todayIST()?'Overdue':x.date===todayIST()?'Today':'Upcoming'} label={x.date}/>:x.date}</span><span><Tag a={auth} i={0} n={x.stage} label={stageLabel(x.stage)}/>{x.outcome&&<Tag a={auth} i={1} n={x.outcome}/>}</span></button>)}{!visible.length&&<p>No matching leads</p>}</div>}</>}{pager}</section>
}
