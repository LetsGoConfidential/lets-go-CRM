'use client'
import {useState} from 'react'
import {cash,terms} from './mou/documentLayout'
import {amount} from './billing'
import {ist} from './ops'
import {Letter} from './hr/letter'
export {Letter}
import {choices} from './hrfields'

export function MouForm({x,c,E,tpl}:any){
 const patch=(v:any)=>E({...x,...v}),m=x.mouTerms||{},app=m.variant==='app'
 const set=(key:string,value:string)=>patch({mouTerms:{...m,[key]:value}})
 const input=(k:string,label:string,fallback='',type='area')=>{
 const props={value:m[k]??fallback,onChange:(e:any)=>set(k,e.target.value)}
 return <label key={k}>{label}{type==='area'?<textarea rows={3} {...props}/>:<input type={type} {...props}/>}</label>
 }
 const fees:any[][]=x.lines||[],feeTotal=amount(x)
 const fields=[['objective','Project overview & objectives'],['scope','Social media scope and monthly deliverables',c?.deliverables],...(app?[['meta','Meta advertising & app promotion'],['budget','Advertising budget & payer']]:[['automation','WhatsApp Business API & automation'],['web','Website development & handover']]),['payment','Payment milestones & dates',c?.cycle],['notice','Commitment and notice period'],['review','Review window and included revisions'],['contact','Approval contact',c?.contact]]
 return <div className="documentForm">
 <h3>Client service agreement</h3>
 {tpl?<p>Client details and dates fill in when you use this template.</p>:c?.title&&<p>Prepared for {c.title}</p>}
 <label>Agreement format<select value={app?'app':'digital'} onChange={e=>set('variant',e.target.value)}><option value="digital">Social media, WhatsApp automation & website</option><option value="app">Social media, app promotion & Meta ads</option></select></label>
 {!tpl&&<div className="deskGrid">{input('start','Service starts',c?.onboard,'date')}{input('end','Service ends',c?.end,'date')}</div>}
 <div className="deskGrid">{input('project','Project name','','text')}{input('commitment','Project commitment','','text')}</div>
 {!tpl&&input('designation','Client signatory designation','','text')}
 {fields.map(([k,label,f])=>input(k,label,tpl?'':f))}
 <h3>Commercial schedule</h3>
 {fees.map((row,i)=><div className="feeRow" key={i}>{['Service','Units','Rate (₹)'].map((key,j)=><label key={j}>{key}<input type={j?'number':'text'} min={j===1?1:0} step="any" value={row[j]} onChange={e=>patch({lines:fees.map((r,n)=>n===i?r.map((v,p)=>p===j?e.target.value:v):r)})}/></label>)}
 <button type="button" aria-label="Remove service" onClick={()=>patch({lines:fees.filter((_,n)=>n!==i),total:0})}>×</button></div>)}
 <div className="pills"><button type="button" onClick={()=>patch({lines:[...fees,['',1,0]]})}>+ Add service</button><label>GST %<input type="number" min="0" max="100" step="any" value={x.tax??0} onChange={e=>patch({tax:e.target.value})}/></label><b>Total {cash(feeTotal)}</b></div>
 <details><summary>Review or customise agreement clauses</summary>{terms.map(([k,label,text])=>input(k,label,text))}</details>
 <label>Additional agreed terms<textarea rows={3} value={x.notes||''} onChange={e=>patch({notes:e.target.value})}/></label>
 </div>
}

export function EmploymentTemplates({auth,all}:any){
 const [id,M]=useState(''),[doc,D]=useState('Joining letter'),[changes,C]=useState<any>({})
 const members=auth.desk.directory.filter((x:any)=>x.id!=='primary'),m=members.find((x:any)=>x.id===id)
 const saved=auth.founder?all.find((r:any)=>r.member===id):null
 const fields:any={fullName:saved?.info.fullName||m?.title||'',job:saved?.info.job||m?.jobTitle||'',dept:m?.dept||'',joining:'',address:'',phone:'',email:saved?.email||'',employer:'Let’s Go. Digitals',manager:'',responsibilities:'',term:'2 years',salary:saved?.salary||'',issued:ist().slice(0,10),hours:'10:00 AM to 7:00 PM',notice:45,location:'Let’s Go. Digitals, Surat, and assigned client locations',...saved?.info,...changes}
 return <section className="hub documentForm"><h1>HR · Templates</h1>
 <div className="segment505">{['Joining letter','Employment contract'].map(t=><button key={t} onClick={()=>D(t)} aria-pressed={doc===t}>{t}</button>)}</div>
 <p>Preview a draft or save it as PDF. To issue both documents, the founder approves the employee’s joining file in People.</p>
 <label>Employee<select value={id} onChange={e=>{M(e.target.value);C({})}}><option value="">Blank template</option>{members.map((x:any)=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
 <div className="deskGrid">{[['fullName','Full name'],['dept','Department'],['job','Job title'],['issued','Issue date','date'],['joining','Joining date','date'],['term','Initial term'],['salary','Monthly salary (₹)','number'],['hours','Office hours'],['location','Work location'],['notice','Notice after term (days)','number'],...(doc==='Employment contract'?[['employer','Employer name'],['phone','Phone'],['email','Email','email'],['manager','Reporting manager'],['address','Address','area']]:[]),['responsibilities','Responsibilities','area']].map(([key,label,type])=>{
 const props={value:fields[key],onChange:(e:any)=>C({...changes,[key]:e.target.value})}
 return <label key={key}>{label}{key==='term'?<select {...props}>{choices.term.map(t=><option key={t}>{t}</option>)}</select>:type==='area'?<textarea {...props}/>:<input type={type||'text'} min={type==='number'?0:undefined} {...props}/>}</label>
 })}</div>
 <Letter doc={doc} r={{...fields,info:fields}} draft/></section>
}
