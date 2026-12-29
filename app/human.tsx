'use client'
import {useState,useEffect,useContext} from 'react'
import {Letter,EmploymentTemplates} from './documents'
import {Badge} from './badges'
import {api} from './api'
import {personal,choices,slots,ends} from './hrfields'
import {useView,Navigation} from './navigation'
import {ist} from './ops'

const status=(r:any)=>!r?'Form pending':!r.issued?'Awaiting founder':!r.signed?'Signatures pending':'Complete'
const link=(id:string)=>'/hr?id='+encodeURIComponent(id)
async function request(url:string,opts?:RequestInit){
 const r=await api(url,opts)
 if(!r.ok)throw Error((await r.json().catch(()=>({})) as any).error||'Could not open this file.')
 return r
}
export default function Human({auth,data,refresh,E,add,q,v}:any){
 const people=data.filter((x:any)=>x.kind==='Member'),[id,choose]=useView('staffId','',true)
 const [all,A]=useState<any[]>([]),[error,err]=useState(''),[reload,R]=useState(0)
 useEffect(()=>{if(auth.founder)request('/hr').then(r=>r.json()).then((j:any)=>A(j.profiles)).catch(e=>err(e.message))},[reload,auth.founder,data])
 if(v===5&&(auth.admin||auth.role==='HR'))return <EmploymentTemplates {...{auth,all}}/>
 if(v===0&&auth.role==='HR')return <section className="hub"><div className="pills"><h1>HR · People</h1><button className="primary push" onClick={()=>add('Member',0,{role:'Team',dept:'Social Media'})}>+ Add employee</button></div>{auth.desk.directory.filter((m:any)=>m.title.toLowerCase().includes(q.toLowerCase())).map((m:any)=><div className="tile pills" key={m.id}><Badge src={m.picture} title={m.title}/><b>{m.title}</b><small>{m.dept}</small></div>)}</section>
 const own=v===2||!auth.admin
 if(own||id)return <FileView key={own?auth.self:id} id={own?auth.self:id} auth={auth} refresh={async()=>{R(i=>i+1);await refresh()}}/>
 const list=people.filter((x:any)=>[x.title,x.email,x.dept,x.role].join(' ').toLowerCase().includes(q.toLowerCase()))
 return <section className="hub desk"><div className="pills"><h1>HR · People</h1><button className="primary push" onClick={()=>add('Member',0,{role:'Team',dept:'Social Media'})}>+ Add employee</button></div>
 <p>Create a login using the employee’s verified Supabase email. Assign the access role and home department here. The employee completes their joining form after signing in.</p>
 {error&&<p>{error}</p>}
 {auth.founder&&<div className="stat503">{['Form pending','Awaiting founder','Signatures pending','Complete'].map(k=><div key={k}><span>{k}</span><b>{list.filter((m:any)=>status(all.find(x=>x.member===m.id))===k).length}</b></div>)}</div>}
 {!list.length&&<p>No matching employees.</p>}
 {list.map((m:any)=>{const r=all.find(x=>x.member===m.id)
 return <div key={m.id} className="tile pills"><Badge src={m.picture} title={m.title}/><div><b>{m.os} · {m.title}</b><p>{m.dept} · {m.role}{m.suspended?' · Suspended':''}<br/>{m.email}</p></div>
 {auth.founder&&<div><b>{status(r)}</b><p>{r?.salary?'₹'+r.salary.toLocaleString('en-IN')+' / month · Ends '+ends(r.info.joining,r.info.term):r?.info?.job}</p></div>}
 <button className="push" onClick={()=>choose(m.id)}>{auth.founder?'Employee file':'Joining details'}</button><button onClick={()=>E(m)}>Access & department</button></div>})}
 </section>
}
function FileView({id,auth,refresh}:any){
 const [state,S]=useState<any>(null),[msg,A]=useState(''),[editing,F]=useState(false),[busy,B]=useState(false),[doc,D]=useState('')
 async function load(){const r=await request(link(id));S(await r.json())}
 useEffect(()=>{if(id)load().catch(e=>A(e.message))},[id])
 async function submit(e:any,action:string){
 e.preventDefault()
 if(busy)return
 const f=new FormData(e.currentTarget);f.set('action',action);f.set('id',id);f.set('rev',String(state.record?.rev||0))
 if(action==='issue'&&!confirm('Issue the joining letter and contract at ₹'+f.get('salary')+' per month? The first issue also welcomes this employee in Agency chat.'))return
 if(action==='profile'&&state.record?.issued&&!confirm('Archive this version and send the corrected details for founder reissue?'))return
 B(true);A('')
 try{await request('/hr',{method:'POST',headers:{'x-hr-form':'1'},body:f});F(false);D('');await load();await refresh();A(action==='issue'?'Documents issued to the employee.':action==='profile'?'Joining details saved.':'Signed files saved.')}catch(e:any){A(e.message)}finally{B(false)}
 }
 async function download(slot:string,version?:number){
 try{const r=await request(link(id)+'&slot='+slot+(version?'&version='+version:''));const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download=r.headers.get('content-disposition')?.split('"')[1]||slot;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch(e:any){A(e.message)}
 }
 if(!state)return <section>{msg||'Opening joining file…'}</section>
 const {record:r,member:m,privateView}=state,info=r?.info,canEdit=auth.founder||auth.admin&&auth.self!==id
 function upload(k:string){return <label key={k}>{slots[k]}<input name={k} type="file" accept={k==='photo'?'.jpg,.jpeg,.png':'.jpg,.jpeg,.png,.pdf'} required={!r&&k!=='contract'&&k!=='letter'}/></label>}
 return <section className="hub desk"><h1>{m.name} · Joining file</h1><p>{m.email} · {m.dept} · {status(r)}</p>
 {msg&&<p role="status" className="notice">{msg}</p>}
 {!r||editing?<form className="deskForm" onSubmit={e=>submit(e,'profile')}><fieldset disabled={busy}><h3>Personal details & appointment</h3>
 <p>Your email and department come from your login. Contact the founder or admin for corrections. Once submitted, your details will be locked.</p>
 <div className="deskGrid hrFields">{Object.entries(personal).map(([k,label])=><label key={k}>{label}
 {choices[k]?<select name={k} required defaultValue={info?.[k]||''}><option value="">Select</option>{choices[k].map(s=><option key={s}>{s}</option>)}</select>:['address','responsibilities'].includes(k)?<textarea rows={3} name={k} required defaultValue={info?.[k]} maxLength={k==='address'?300:900}/>:<input name={k} required defaultValue={info?.[k]||(k==='fullName'?m.name:'')} type={k==='joining'?'date':k.toLowerCase().includes('phone')?'tel':'text'} maxLength={300}/>}</label>)}</div>
 <h3>Private attachments</h3><p>JPG or PNG photo and one ID (PDF or image), up to 10 MB each. Use a masked copy of Aadhaar. PAN is ID only. If using PAN, include address proof in the same PDF.</p>
 <div className="deskGrid">{upload('proof')}{upload('photo')}</div>
 <label><input required type="checkbox"/> I confirm these details and authorise their use for employment administration.</label>
 <div className="pills"><button className="primary">Submit joining form</button>{editing&&<button type="button" onClick={()=>F(false)}>Cancel</button>}</div></fieldset></form>:<>
 {auth.self===id&&<div className="notice">Welcome to Let’s Go. Digitals, {info.fullName}! {r.signed?'Your signed documents are on file.':r.issued?'Your documents are ready. Print both, collect signatures and the company stamp, then upload the signed copies below.':'Your form is locked and awaiting founder confirmation.'}</div>}
 <div className="tile"><div className="deskGrid hrFields">{Object.entries(personal).map(([k,label])=><div key={k}><small>{label}</small><p>{info[k]}</p></div>)}</div>
 {canEdit&&<button onClick={()=>F(true)}>Correct details</button>}</div>
 {privateView&&<><div className="pills">{Object.keys(r.files).map(k=><button key={k} onClick={()=>download(k)}>Download {slots[k]}</button>)}</div>
 {!r.issued&&auth.founder&&<form className="deskForm" onSubmit={e=>submit(e,'issue')}><h3>Founder approval</h3><p>Confirm the role, department and joining date before issuing. The welcome post includes only display name, job title and department.</p><label>Monthly salary (₹) <input type="number" name="salary" min="1" max="999999999" required/></label><button disabled={busy} className="primary">Issue both documents</button></form>}
 {r.issued&&<><h3>₹{r.salary.toLocaleString('en-IN')} / month · {info.joining} – {ends(info.joining,info.term)}</h3><div className="pills">{['Joining letter','Employment contract'].map(k=><button key={k} onClick={()=>D(k)} className={doc===k?'chosen':''}>{k}</button>)}</div>
 {doc&&<Letter {...{doc,r,brand:state.brand}}/>}
 {!r.signed?<form className="deskForm" onSubmit={e=>submit(e,'signed')}><h3>Return signed copies</h3><p>PDF, PNG or JPG · up to 10 MB per file</p><div className="deskGrid">{!r.files.letter&&upload('letter')}{!r.files.contract&&upload('contract')}</div><label><input type="checkbox" required/> These copies have employee and company signatures and the company stamp.</label><button disabled={busy} className="primary">Save signed copies</button></form>:<p>Both signed copies received · {r.signed.replace('T',' ')}</p>}</>}
 {r.history?.map((h:any)=><details key={h.version}><summary>Archived version {h.version} · {h.issued}</summary><div className="pills">{['letter','contract'].filter(k=>h.files[k]).map(k=><button key={k} onClick={()=>download(k,h.version)}>{slots[k]}</button>)}</div></details>)}</>}
 </>}</section>
}
