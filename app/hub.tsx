'use client'
import {StoragePanel} from './settings'
import {report,teamOf} from './report'
import {Paged} from './pages'
import {useView} from './navigation'
import {missingReports} from './desk'
import {Trends} from './trends'
import {range} from './ops'
import {Tag} from './preferences'
import {stageLabel} from './pipeline'
import {paymentState,remaining,inr} from './billing'
import {useState} from 'react'
import {Plus,Phone,Users,ClipboardList,CalendarDays,Wallet,ChartNoAxesCombined} from 'lucide-react'
export const areas=['Overview','Sales & CRM','Operations','Finance','Reports & KPI','System settings','Clients overview','HR','Let’s Go. Universe','Help & Support']
export const queues=['Online BDE','Sales','Calling']
export const stages=['New','Contacted','Qualified','Meeting','Proposal','Negotiation','Won','Lost']
export const depts=['Sales','Social Media','Design','Production','Video Editing','Performance Marketing','Management','HR','Automation']
export const money=(n:number)=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})
const sum=(xs:any[],key:string)=>xs.reduce((s,x)=>s+Number(x[key]||0),0)
const pct=(a:number,b:number)=>b?Math.round(a/b*100)+'%':'—'
export default function Hub({data,area,open,add,E,client,today,q,auth}:any){
const [team,Team]=useView('team','')
const [tab,T]=useView('tab',area===4?'Employee':'All',true),[dep,D]=useView('dep','',true),[cid,C]=useView('cid',''),[owner,W]=useView('owner',''),[period,P]=useView('period','Monthly'),[day,Y]=useView('day',today),[stage,S]=useView('stage','')
const [lo,hi]=range(today,period)
const inside=(v?:string)=>!!v&&v.slice(0,10)>=lo&&v.slice(0,10)<=hi
const g=auth.grants||{},lanes=auth.lanes||queues
const all=(kind:string)=>data.filter((x:any)=>x.kind===kind)
const people=all('Member'),clients=all('Client'),docs=all('Document'),leads=all('Lead'),expenses=all('Expense'),invoices=docs.filter((x:any)=>x.type==='Invoice')
const missing=area===0?missingReports(clients,auth.desk):[]
const tasks=data.filter((x:any)=>['Task','Content','Follow-ups','Operations','Hiring','Project'].includes(x.kind))
const live=tasks.filter((x:any)=>x.status!==3),late=(x:any)=>x.date&&x.date<today
const active=leads.filter((x:any)=>!['Won','Lost'].includes(x.stage))
const match=(x:any)=>[x.title,x.owner,x.phone,x.number,x.notes,client(x.client)?.title,x.dept,x.email].join(' ').toLowerCase().includes(q.toLowerCase())
const tabs=(a:string[])=><div className="pills">{a.map(t=><button className={tab===t?'chosen':''} key={t} onClick={()=>T(t)}>{t}</button>)}</div>
const select=(label:string,arr:string[],val:string,set:any)=><select aria-label={label} value={val} onChange={e=>set(e.target.value)}>{label!=='Period'&&<option value="">{label}</option>}{arr.map(x=><option key={x}>{x}</option>)}</select>
const metrics=(a:any[])=><div className="numbers">{a.map(([k,v,go],i)=>{const Icon=[ClipboardList,CalendarDays,Users,ChartNoAxesCombined][i];return <button key={k} disabled={!go} onClick={go}><Icon size={19}/>{k}<strong>{v}</strong></button>})}</div>
function rows(xs:any[]){return <div className="register"><Paged rows={xs.filter(match)} render={(x:any)=><button key={x.id} onClick={()=>E(x)}><span><b>{x.title}</b><small>{[client(x.client)?.title,x.owner,x.phone,x.email,x.number].filter(Boolean).join(' · ')||x.kind}</small></span><span>{x.gstBill?'GST · '+x.type:x.queue||(['Document','Template'].includes(x.kind)?x.type:x.dept||x.category||x.contact)}</span><span className={late(x)&&x.status!==3&&!x.stage?'High':''}>{x.type==='Invoice'?'Due '+(x.due||'—'):x.date||x.role}</span><span>{x.stage?<Tag a={auth} i={0} n={x.stage} label={stageLabel(x.stage)}/>:(x.kind==='Member'?x.role:x.kind==='Client'?x.phone:x.kind==='Expense'?money(+x.total):x.type==='Invoice'?<b style={{color:remaining(x)?'#a74919':'#08775c'}}>{paymentState(x)}<small>{inr(remaining(x))} due</small></b>:x.total&&!tasks.includes(x)?money(+x.total):['To do','In progress','In review','Done'][x.status])}</span></button>}/>{!xs.some(match)&&<p>No matching records</p>}</div>}
const work=tasks.filter((x:any)=>inside(x.date)&&match(x))
const openWork=work.filter((x:any)=>x.status!==3).sort((a:any,b:any)=>a.date.localeCompare(b.date))
const department=(x:any)=>x.dept||people.find((m:any)=>m.title===x.owner)?.dept||'Unassigned'
const departments=Array.from(new Set<string>([...(auth.scope||[]),...tasks.map(department)]))
const opportunities=active.filter((x:any)=>match(x)&&[x.created,x.date,x.time,...(x.events||[]).map((e:any)=>e.at)].some(inside))
const create=(k:string,meta={})=><button className="primary" onClick={()=>add(k,0,meta)}><Plus size={17}/>Add {k.toLowerCase()}</button>
const [from,to]=range(day||today,period)
const inPeriod=(d:string)=>d>=from&&d<=to
const dates=<div className="pills">{select('Period',['Daily','Weekly','Monthly','6 Month','Yearly'],period,P)}<input type="date" value={day} onChange={e=>Y(e.target.value)}/><small>{from} – {to}</small></div>
const bills=invoices.filter((x:any)=>inPeriod(x.bill||x.date)),costs=expenses.filter((x:any)=>inPeriod(x.date))
const filtered=tasks.filter((x:any)=>match(x)&&inPeriod(x.date)&&(!team||teamOf(data,x)===team)&&(!dep||x.dept===dep)&&(!owner||x.owner===owner)&&(!cid||x.client===cid))
function score(xs:any[]){let done=xs.filter(x=>x.status===3),rated=done.filter(x=>+x.quality)
return [done.length+'/'+xs.length,pct(done.length,xs.length),pct(done.filter(x=>x.done&&x.done<=x.date).length,done.filter(x=>x.done).length),xs.filter(x=>x.status!==3&&late(x)).length,rated.length?(sum(rated,'quality')/rated.length).toFixed(1)+'/5':'—']}
const key=(x:any)=>tab==='Team'?teamOf(data,x):tab==='Client'?client(x.client)?.title:tab==='Department'?x.dept:x.owner
const groups=Array.from(new Set<string>(filtered.map((x:any)=>key(x)||'Unassigned')))
const line=(name:string,a:any[])=> <tr key={name}><td>{name}</td>{score(a).map((s,i)=><td key={i}>{s}</td>)}</tr>
return <section className={area===0?"hub home503":"hub"}><div className="pills"><h1>{area===0?<>{'Good '+(['morning','afternoon','evening'][new Date(Date.now()+19800000).getUTCHours()<12?0:new Date(Date.now()+19800000).getUTCHours()<17?1:2])+', '+(auth.name||'team').split(' ')[0]} <span style={{color:'#e6a440'}}>✦</span></>:areas[area]}</h1><div className="push"/>{area===0&&g.Tasks===2&&create('Task')}{area===3&&<>{<button className="primary" onClick={()=>add('Document',0,{type:'Invoice',title:'Invoice',bill:today})}>+ Final invoice</button>}{create('Expense')}</>}{area===5&&create('Member',{role:'Team',dept:depts[0]})}</div>
{area===0&&<><p>{new Date(today).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})} · {auth.founder?'Agency overview':auth.dept} · {auth.name}</p>
<div className="pills">{['Today','Weekly','Monthly','6 Month','Yearly'].map(k=><button key={k} aria-pressed={period===k} className={period===k?'chosen':''} onClick={()=>P(k)}>{k}</button>)}<small>{lo} – {hi} · IST</small></div>
{missing.length>0&&<button className="notice" onClick={()=>open(2,11)}>Weekly growth · {missing.reduce((s,x)=>s+x.count,0)} required reports pending →</button>}
{auth.primary&&auth.desk?.messages.some((x:any)=>x.type==='complaint')&&<button className="notice" onClick={()=>open(2,12)}>Private complaint inbox · {auth.desk.messages.filter((x:any)=>x.type==='complaint').length} →</button>}
{(auth.founder||auth.role==='Manager')&&auth.desk?.messages.some((x:any)=>x.type==='idea')&&<button className="notice" onClick={()=>open(2,15)}>Team ideas · {auth.desk.messages.filter((x:any)=>x.type==='idea').length} →</button>}
{auth.self&&<button className="notice"  onClick={()=>open(7,2)}>My joining file · Form, letters & signed copies →</button>}
<Trends key={period} {...{E,invoices:invoices.filter(match),expenses:expenses.filter(match),leads:active.filter(match),tasks:tasks.filter(match),period,today,dep,D,departments,department,person:owner,setPerson:W,auth}}/>
<h3>Departments · {work.length} tasks</h3>
<div className="deptGrid">{departments.map(k=>{
 const team=work.filter((x:any)=>department(x)===k),done=team.filter((x:any)=>x.status===3).length
 return <button className={dep===k?'chosen':''} key={k} aria-expanded={dep===k} onClick={()=>{W('');D(dep===k?'':k)}}><b>{k}</b><span>{done}/{team.length} done <strong>{team.length?Math.round(100*done/team.length)+"%":"—"}</strong></span><progress value={done} max={team.length||1}/><small>{team.length-done} open · {team.filter((x:any)=>x.status!==3&&late(x)).length} overdue</small></button>
})}</div>
{dep&&<div className="tile"><div className="pills"><h3>{dep} · Employee tasks</h3><button className="push" onClick={()=>{D('');W('')}}>Close</button></div>
{Array.from(new Set<string>(work.filter((x:any)=>department(x)===dep).map((x:any)=>x.owner||'Unassigned'))).map(name=>{
 const jobs=work.filter((x:any)=>department(x)===dep&&(x.owner||'Unassigned')===name)
 return <div key={name}><h4><button className={owner===name?"chosen":""} onClick={()=>{W(name);document.querySelector(".analytics")?.scrollIntoView({behavior:"smooth"})}}><ChartNoAxesCombined size={16}/>{name}</button> · {jobs.filter((x:any)=>x.status===3).length}/{jobs.length} done</h4>{rows(jobs)}</div>})}
{!work.some((x:any)=>department(x)===dep)&&<p>No matching tasks due in this period.</p>}</div>}
<div className="split"><div><h3>Open deadlines</h3>{rows(openWork.slice(0,6))}
<details><summary>Older overdue work · {live.filter((x:any)=>x.date&&x.date<lo&&match(x)).length}</summary>{rows(live.filter((x:any)=>x.date&&x.date<lo))}</details></div>
<div><h3>Open work by client</h3>{clients.map((c:any)=>[c,openWork.filter((x:any)=>x.client===c.id).length]).filter(([,n]:any)=>n).sort((a:any,b:any)=>b[1]-a[1]).map(([c,n]:any)=><button className="meter" key={c.id} onClick={()=>open(2,0,c.id)}>{c.title}<b className="push">{n}</b><i style={{width:100*n/openWork.length+'%'}}/></button>)}
{auth.founder&&<button className="balance" onClick={()=>open(3)}>Balance · invoices issued in period <b className="push">{money(invoices.filter((x:any)=>inside(x.bill||x.date)&&match(x)).reduce((n:number,x:any)=>n+remaining(x),0))}</b></button>}</div></div>
{auth.sales&&<><h3>Active leads with activity or bookings · {opportunities.length}</h3><p>Follow-ups scheduled in this period</p>{rows(opportunities.filter((x:any)=>inside(x.date)))}</>}</>}
{area===3&&<>{dates}{metrics([['Invoiced',money(sum(bills,'total'))],['Received on bills',money(sum(bills,'received'))],['Outstanding',money(sum(bills,'total')-sum(bills,'received'))],['Expenses',money(sum(costs,'total'))]])}
{tabs(['All','GST invoices','Unpaid','Partly paid','Paid','Overdue','Payments','Expenses','Proforma invoice','Invoice draft','Payment follow-up'])}
{tab==='Payments'?<PaymentsList invoices={invoices.filter(match)} period={inPeriod}/>:<><p>Grouped by bill date. Only final invoices count toward billing totals.</p>{rows(tab==='Expenses'?costs:['Proforma invoice','Invoice draft','Payment follow-up'].includes(tab)?docs.filter((x:any)=>x.type===tab&&inPeriod(x.bill||x.date)):bills.filter((x:any)=>tab==='All'||tab==='GST invoices'&&x.gstBill||paymentState(x)===tab||tab==='Overdue'&&remaining(x)>0&&x.due&&x.due<today))}</>}</>}
{area===4&&<>{dates}<div className="pills">{select('All departments',auth.scope||depts,dep,D)}<select value={cid} onChange={e=>C(e.target.value)}><option value="">All clients</option>{clients.map((x:any)=><option key={x.id} value={x.id}>{x.title}</option>)}</select>{select('All employees',Array.from(new Set(tasks.map((x:any)=>x.owner).filter(Boolean))),owner,W)}</div>
<div className="pills">{select('All teams',Array.from(new Set<string>(tasks.map((x:any)=>teamOf(data,x)))),team,Team)}
<button className="primary" onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([report(data,filtered,from,to,[period,owner||'All employees',dep,team,client(cid)?.title,q].filter(Boolean).join(' / '),today)],{type:'application/pdf'}));a.download='LetsGo-KPI-'+from+'_'+to+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}}>Download PDF</button></div>
{auth.primary&&<StoragePanel reports/>}
{tabs(['Employee','Department','Team','Client'])}<div style={{overflow:'auto'}}><table><thead><tr>{[tab==='All'?'Employee':tab,'Done / due','Completion','On time','Overdue','Quality'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{groups.map(g=>line(g,filtered.filter((x:any)=>(key(x)||'Unassigned')===g)))}{line('Total',filtered)}</tbody></table></div><p>Grouped by deadline. On-time rate uses dated completions. Quality averages reviewed work only.</p><h3>Work records</h3>{rows(filtered)}</>}
{area===5&&<><p>Use the same email as the employee’s site invitation. Site invitations are managed separately. Founders see finance. Sales can access all three sales queues. Team members see their department’s work and the client directory.</p>{rows(people)}</>}
</section>}

function PaymentsList({invoices,period}:any){
const entries=invoices.flatMap((x:any)=>(x.payments||[]).map((p:any)=>({...p,invoice:x.number}))).filter((p:any)=>period(p.date)).sort((a:any,b:any)=>b.date.localeCompare(a.date))
return <><p>By receipt date · Online {inr(sum(entries.filter((p:any)=>p.mode==='Online'),'amount'))} · Offline {inr(sum(entries.filter((p:any)=>p.mode==='Offline'),'amount'))}</p>
<div style={{overflow:'auto'}}><table><thead><tr>{['Received','Invoice','Mode','Reference','Amount'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{entries.map((p:any,i:number)=><tr key={i}><td>{p.date}</td><td>{p.invoice}</td><td>{p.mode}</td><td>{p.ref}</td><td>{inr(p.amount)}</td></tr>)}<tr><td colSpan={4}>Total received</td><td>{inr(sum(entries,'amount'))}</td></tr></tbody></table></div></>
}
