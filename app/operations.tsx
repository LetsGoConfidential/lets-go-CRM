'use client'
import {hiringStages,hiringOptions} from './hiring'
import {List,Columns3} from 'lucide-react'
import {TaskViews} from './funnel'
import {useState} from 'react'
import {api} from './api'
import {Dates,Counts,todayIST,within} from './planner'
import {range} from './ops'
import {usePages} from './pages'
import {departments,profile,roles,modules,captions} from './policy'
import {readExcel} from './importer'
import {useView} from './navigation'
const unique=(a:any[])=>Array.from(new Set<string>(a.filter(Boolean)))
const status=['To do','In progress','In review','Done']
export function selectBox(label:string,values:string[],value:string,set:any){
 return <select aria-label={label} value={value} onChange={e=>set(e.target.value)}><option value="">{label}</option>{values.map(k=><option key={k}>{k}</option>)}</select>
}
function usePeriod(){
 const [d,D]=useView('date',todayIST),[p,P]=useView('span','Monthly')
 return {dates:<><Dates {...{d,D,p,P}} clientMode/><button className={!p?'chosen':''} onClick={()=>P('')}>All dates</button></>,fits:(x:any)=>!p||within(x.date,range(d,p)),key:d+p}
}
export async function submit(body:any){
 const res=await api('/batch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error((await res.text())||'Save failed. Check access.')
 return res.json() as Promise<any>
}
function Batch({auth,clients,data,cid,project,refresh,close}:any){
 const [client,C]=useState(cid||clients[0]?.id||''),[title,T]=useState(''),[text,X]=useState(''),[owner,O]=useState(auth.name),[dept,D]=useState(auth.dept),[start,S]=useState(todayIST()+'T10:00'),[date,Y]=useState(todayIST()),[busy,B]=useState(false),[err,A]=useState('')
 const tasks=text.split('\n').map(t=>t.trim()).filter(Boolean)
 return <div className="tile batch"><h3>{project?'Add tasks to '+project.title:'New client project'}</h3>
 <div className="grid"><label>Client<select disabled={!!project} value={client} onChange={e=>C(e.target.value)}>{clients.map((x:any)=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
 {!project&&<label>Project name<input value={title} onChange={e=>T(e.target.value)} placeholder="Annual function"/></label>}
 <label>Department<select value={dept} onChange={e=>D(e.target.value)}>{auth.scope.map((k:string)=><option key={k}>{k}</option>)}</select></label>
 <label>Assigned to<input list="staff" value={owner} onChange={e=>O(e.target.value)}/><datalist id="staff">{unique([...auth.desk.channels.agency,...data.map((x:any)=>x.owner)]).map(n=><option key={n}>{n}</option>)}</datalist></label>
 <label>Start · IST<input type="datetime-local" value={start} onChange={e=>S(e.target.value)}/></label><label>Deadline<input type="date" value={date} min={start.slice(0,10)} onChange={e=>Y(e.target.value)}/></label></div>
 <label>One task per line · shared schedule, editable individually<textarea rows={5} value={text} onChange={e=>X(e.target.value)} placeholder={'Opening reel\nStage graphics\nBehind the scenes'}/></label>
 <div className="pills"><button disabled={busy} onClick={close}>Cancel</button><button className="primary" disabled={busy||!client||(!project&&!title.trim())||!tasks.length||tasks.length>50||!owner.trim()||!start||date<start.slice(0,10)} onClick={async()=>{B(true);try{await submit({action:'project',client,title,tasks,project:project?.id,owner,dept,time:start,date});await refresh();close()}catch(e:any){A(e.message);B(false)}}}>Save {tasks.length} tasks</button><small>Up to 50 at once</small></div>{err}</div>
}
export function Overview({data,auth,q,E,add,refresh,save,cid='',preview=false}:any){
 const {dates,fits,key}=usePeriod(),[client,C]=useView('client',cid),[pid,J]=useView('project',''),[dept,D]=useView('dept',''),[role,R]=useView('role',''),[name,N]=useView('person',''),[team,H]=useView('team',''),[batch,B]=useState(false)
 const clients=data.filter((x:any)=>x.kind==='Client'),members=data.filter((x:any)=>x.kind==='Member'),person=(n:string)=>members.find((m:any)=>m.title===n)
 const projects=data.filter((x:any)=>x.kind==='Project'&&(!client||client===x.client)),project=projects.find((x:any)=>x.id===pid)
 const staff=members.filter((m:any)=>(!dept||dept===m.dept)&&(!role||role===m.role)&&(!team||team===m.team))
 const jobs=data.filter((x:any)=>['Task','Operations','Content','Follow-ups'].includes(x.kind)&&(!client||x.client===client)&&(!pid||x.project===pid)&&(!dept||x.dept===dept)&&(!role||person(x.owner)?.role===role)&&(!team||person(x.owner)?.team===team)&&fits(x)&&[x.title,x.owner,x.category,clients.find((c:any)=>c.id===x.client)?.title].join(' ').toLowerCase().includes(q.toLowerCase()))
 const rows=jobs.filter((x:any)=>!name||x.owner===name).sort((a:any,b:any)=>(a.date||'').localeCompare(b.date||''))
 const done=(xs:any[])=>xs.filter(x=>x.status===3).length
 const people=unique([...staff.map((m:any)=>m.title),...jobs.map((x:any)=>x.owner)])
 const grants=name&&person(name)?profile(person(name)).grants:role?profile({role,dept}).grants:null
 const can=auth.grants.Tasks===2&&auth.grants.Projects===2&&clients.length>0
 return <section className="hub desk"><div className="pills"><h1>{preview?'Employee preview':'Workspace Overview'}</h1>{!preview&&auth.grants.Tasks===2&&<button className="primary push" onClick={()=>add('Task',0,{client,project:pid})}>+ Add task</button>}</div>
 {dates}
 {preview?<><div className="pills">{selectBox('All departments',departments,dept,(v:string)=>{D(v);N('')})}{selectBox('All roles',roles,role,(v:string)=>{R(v);N('')})}{selectBox('All teams',unique(members.map((m:any)=>m.team)),team,(v:string)=>{H(v);N('')})}{selectBox('All employees',people,name,N)}</div>
 <p>{name?'Individual permissions':role?'Default role permissions':'Select an employee to inspect access. All departments are available even without tasks.'}</p>
 {grants&&<div className="deskGrid">{modules.map(k=><div className="score" key={k}>{k}<small>{captions[grants[k]]}</small></div>)}</div>}</>:<div className="pills"><select aria-label="All clients" value={client} onChange={e=>{C(e.target.value);J('');B(false)}}><option value="">All clients</option>{clients.map((c:any)=><option key={c.id} value={c.id}>{c.title}</option>)}</select>{selectBox('All departments',auth.scope,dept,D)}{selectBox('All employees',unique([...auth.desk.channels.agency,...jobs.map((x:any)=>x.owner)]),name,N)}</div>}
 <Counts items={[[ 'Scheduled',rows.length],['In progress',rows.filter((x:any)=>x.status===1).length],['Review',rows.filter((x:any)=>x.status===2).length],['Done',done(rows)],['Overdue',rows.filter((x:any)=>x.status!==3&&x.date<todayIST()).length]]}/>
 {preview?<><h3>Team performance</h3><div className="deptGrid">{unique([...staff.filter((m:any)=>!name||m.title===name).map((m:any)=>m.team||m.dept),...rows.map((x:any)=>person(x.owner)?.team||x.dept)]).map(k=>{const xs=rows.filter((x:any)=>(person(x.owner)?.team||x.dept)===k);return <button key={k} disabled><b>{k}</b><span>{done(xs)} / {xs.length} done</span></button>})}</div><h3>Employee performance</h3><div className="deskGrid">{people.filter(n=>!name||name===n).map(n=>{const xs=rows.filter((x:any)=>x.owner===n);return <div className="score" key={n}>{person(n)?.os} {n}<small>{done(xs)} / {xs.length} done</small></div>})}</div><h3>My workspace</h3></>:<>
 <h3>Client projects</h3><div className="pills"><select aria-label="Project" value={pid} onChange={e=>{J(e.target.value);B(false)}}><option value="">All projects</option>{projects.map((x:any)=><option key={x.id} value={x.id}>{clients.find((c:any)=>c.id===x.client)?.title} · {x.title}</option>)}</select>{project&&<button onClick={()=>E(project)}>Project details</button>}{can&&<button onClick={()=>B(true)}>{project?'+ Batch tasks':'+ New project'}</button>}</div>
 {batch&&<Batch {...{clients,auth,data,project,refresh}} cid={project?.client||client} close={()=>B(false)}/>}<h3>Client work</h3></>}
 <TaskViews {...{rows,data,auth,E,save,preview}} viewKey="workspace" filter={JSON.stringify([key,client,pid,dept,role,name,team,q])}/></section>
}
export function Hiring({data,auth,q,refresh,E,add}:any){
 const {dates,fits,key}=usePeriod(),cfg=data.find((x:any)=>x.id==='hiring:config')||{},[group,G]=useState(''),[stage,S]=useState(''),[busy,B]=useState(false),[notice,A]=useState(''),[imported,I]=useState<any[]>([]),[board,F]=useState(false)
 const all=data.filter((x:any)=>x.kind==='Hiring'),groups=unique([...(cfg.groups||[]),...all.map((x:any)=>x.group||'Other')]),stages=hiringStages(cfg,group),options=hiringOptions(cfg,group,all),custom=!!cfg.funnels?.some((f:any)=>f.group===group)
 const rows=all.filter((x:any)=>fits(x)&&(!stage||(x.stage||'New')===stage)&&(!group||(x.group||'Other')===group)&&[x.title,x.phone,x.email,x.notes].join(' ').toLowerCase().includes(q.toLowerCase()))
 const {part,pager}=usePages(rows,key+group+stage+q)
 async function send(b:any){B(true);try{const r=await submit(b);await refresh();I([]);S('');A(r.message||'Saved')}catch(e:any){A(e.message)}finally{B(false)}}
 const tone=(stage:string)=>/hired|selected|accepted/i.test(stage)?'#31bc91':/reject|declin/i.test(stage)?'#ef6a72':['#579dff','#aa8aff','#ed9a47','#3ac5c8','#db79ba','#8db866'][Math.max(0,options.indexOf(stage))%6]
 const card=(x:any)=><button draggable={board&&auth.grants.Hiring===2&&!busy} onDragStart={e=>e.dataTransfer.setData('application/x-lg-candidate',x.id)} style={{'--stage':tone(x.stage||'New')} as any} className={board?'deal':''} key={x.id} onClick={()=>E(x)}><span><b>{x.title}</b><small>{x.phone||x.email}</small></span><span>{x.group||'Other'}</span><span>{x.date}</span><span className="hireStage">{x.stage||'New'}</span></button>
 return <section className="hub"><div className="pills"><h1>Hiring</h1>{auth.grants.Hiring===2&&<button className="primary push" onClick={()=>add('Hiring',0,{group:group||groups[0]||'Other',stage:group&&stages.includes(stage)?stage:hiringStages(cfg,group||groups[0]||'Other')[0]})}>+ Candidate</button>}</div>{dates}
 <div className="pills">{selectBox('All hiring groups',groups,group,(g:string)=>{G(g);S('');A('');I([])})}{selectBox('All stages',options,stage,S)}<div className="segment505"><button aria-pressed={!board} onClick={()=>F(false)}><List size={16}/>List</button><button aria-pressed={board} onClick={()=>F(true)}><Columns3 size={16}/>Board</button></div></div>
 {auth.grants.Hiring===2&&<details key={JSON.stringify([cfg.rev,group])} className="tile hire505"><summary>Manage groups, funnel & import</summary><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);send({action:'config',group,rev:cfg.rev||0,groups:f.get('groups'),stages:f.get('stages')})}}>
 <h3>{group?group+' funnel':'Groups & default funnel'}</h3>
 <p>{group?'Changes here apply only to '+group+'. Candidates in removed stages keep their existing stage until you move them.':'Select a group above to customise its stages. New groups use the default funnel.'}</p>
 <div className="deskGrid">{!group&&<label>Hiring groups · one per line<textarea rows={6} name="groups" defaultValue={groups.join('\n')} placeholder={'Video editors\nBDE'}/></label>}
 <label>Funnel order · one stage per line<textarea required rows={6} name="stages" defaultValue={stages.join('\n')}/></label></div>
 <div className="pills"><button disabled={busy} className="primary">{group?'Save group funnel':'Save groups & default'}</button>{group&&custom&&<button type="button" disabled={busy} onClick={()=>send({action:'config',group,rev:cfg.rev,stages:stages.join('\n'),inherit:true})}>Use default stages</button>}</div></form>
 <p>CSV or XLSX · Name, Phone, Email, Group, Notes. Select a group above to override the file group. Follow-up defaults to today.</p>
 <input type="file" accept=".csv,.xlsx,.tsv" onChange={async e=>{const f=e.target.files?.[0];I([]);if(f)try{I(await readExcel(f,''));A('')}catch(e:any){A(e.message)}}}/>{!!imported.length&&<button className="primary" disabled={busy} onClick={()=>send({action:'import',rows:imported,group,stage:group?stage:''})}>Import {imported.length} · {group||'File groups'}</button>}</details>}
 <p role="status">{notice}</p>{board?<div className="funnel">{options.filter(k=>!stage||k===stage).map(k=><div className="salesLane hireLane" onDragOver={e=>{if(auth.grants.Hiring===2&&!busy)e.preventDefault()}} onDrop={async e=>{
 e.preventDefault()
 const candidateId=e.dataTransfer.getData('application/x-lg-candidate')
 const x=rows.find((r:any)=>r.id===candidateId)
 if(!x||busy||auth.grants.Hiring!==2||k===(x.stage||'New'))return
 if(!hiringStages(cfg,x.group||'Other').includes(k))return A('Choose a stage in this candidate’s hiring group.')
 B(true)
 try{const response=await api('/data',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...x,stage:k})})
 if(!response.ok)throw Error('Could not move this candidate. Check the group and refresh.')
 await refresh();A('Moved '+x.title+' to '+k)
 }catch(err:any){A(err.message)}finally{B(false)}
 }} style={{'--stage':tone(k)} as any} key={k}><h3>{k} · {rows.filter((x:any)=>(x.stage||'New')===k).length}</h3>{part.filter(x=>(x.stage||'New')===k).map(card)}</div>)}</div>:<div className="register">{part.map(card)}</div>}{!rows.length&&<p>No matching candidates.</p>}{pager}</section>
}
