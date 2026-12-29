'use client'
import {PastChats} from './archive/chat'
import {Palette,Editor} from './preferences'
import {useEffect,useState} from 'react'
import {Sun,Moon,Monitor,Plus,ShieldCheck,KeyRound,ChevronRight,LockKeyhole,ChevronsRight,LogOut,Check,Settings2,UserRound} from 'lucide-react'
import {profile,roles,modules,captions,departments,queuesList} from './policy'
import {api,unlock} from './api'
export function Theme({compact=false}:{compact?:boolean}){
 const [mode,set]=useState('Auto')
 useEffect(()=>{
 const media=window.matchMedia('(prefers-color-scheme: dark)')
 function change(){
 const value=localStorage.getItem('lgTheme')||'Auto'
 set(value);document.documentElement.dataset.palette=localStorage.lgPalette||'red'
 document.documentElement.dataset.theme=value==='Dark'||value==='Auto'&&media.matches?'dark':'light'
 }
 change();media.addEventListener('change',change);window.addEventListener('lg-theme',change);window.addEventListener('storage',change)
 return()=>{media.removeEventListener('change',change);window.removeEventListener('lg-theme',change);window.removeEventListener('storage',change)}
 },[])
 return <div className={'switcher '+(compact?'compact':'')}>{['Light','Dark','Auto'].map((name,i)=>{const Icon=[Sun,Moon,Monitor][i];return <button type="button" key={name} title={name} aria-label={name+' mode'} aria-pressed={mode===name} onClick={()=>{localStorage.setItem('lgTheme',name);window.dispatchEvent(new Event('lg-theme'))}}><Icon/>{!compact&&name}</button>})}</div>
}
export function Gate({state,refresh}:any){
 const [error,A]=useState(''),[wait,B]=useState(false)
 return <div className="gate"><div className="loginPanel"><h2><i className="brandMark"/> Digitals</h2><Theme compact/>
 {!state?<p>Opening workspace…</p>:state.blocked?<><h1>Access needed</h1><p>Ask the founder to add this account to the site and enable it in HR.</p><form action="/logout" method="post"><button type="submit">Switch account</button></form></>:<form onSubmit={async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget)
 if(state.setup&&f.get('pass')!==f.get('confirm'))return A('Passwords must match.')
 B(true)
 try{
 const r=await api('/unlock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:f.get('login'),setup:state.setup,password:f.get('pass')})})
 const v=await r.json() as any
 if(!v.token)return A(v.error||'Unable to unlock. Reload and try again.')
 unlock(v.token);await refresh()
 }catch{A('Connection failed. Please retry.')}finally{B(false)}
 }}>
 <h1>{state.setup?'Set your password':'Welcome back'}</h1><p>{state.setup?'Choose a separate workspace password with at least 12 characters.':'Unlock your team workspace.'}</p>
 <label>Agency login email<input type="email" required name="login" defaultValue={state.email||''} autoComplete="username"/></label>
 <label>Workspace password<input type="password" name="pass" minLength={12} maxLength={128} required autoComplete={state.setup?'new-password':'current-password'}/></label>
 {state.setup&&<label>Confirm password<input type="password" required name="confirm" autoComplete="new-password"/></label>}
 {error&&<p role="alert">{error}</p>}<button className="primary" disabled={wait}><LockKeyhole/>{wait?'Checking…':state.setup?'Set password and open':'Unlock workspace'}</button>
 </form>}{state&&!state.blocked&&<form action="/logout" method="post"><button type="submit">Switch account</button></form>}</div></div>
}
export function AccessEditor({edit,E,auth}:any){
 const a=profile(edit)
 function patch(v:any){E({...edit,...v})}
 function chips(list:string[],key:'scope'|'lanes'){
 return <div className="choices">{list.map(d=><button key={d} type="button" disabled={key==='scope'&&d===edit.dept} aria-pressed={a[key].includes(d)} onClick={()=>patch({[key]:a[key].includes(d)?a[key].filter((x:string)=>x!==d):[...a[key],d]})}>{a[key].includes(d)&&<Check/>}{d}</button>)}</div>
 }
 return <div className="accessEditor">
 <div className="grid"><label>OS number<input placeholder="Auto" inputMode="numeric" pattern="[0-9]{1,6}" value={edit.os||''} onChange={e=>patch({os:e.target.value})}/></label><label>Team<input value={edit.team||''} onChange={e=>patch({team:e.target.value})}/></label><label>Job title<input placeholder="DOP" value={edit.jobTitle||''} onChange={e=>patch({jobTitle:e.target.value})}/></label></div>
 <label>Invited account email<input required type="email" value={edit.email||''} onChange={e=>patch({email:e.target.value})}/></label>
 <label>Agency login email<input type="email" placeholder={edit.email||'Defaults to invited email'} value={edit.workEmail||''} onChange={e=>patch({workEmail:e.target.value})}/></label>
 <div className="grid"><label>Role<select value={edit.role} onChange={e=>patch({role:e.target.value,grants:undefined,scope:undefined,lanes:undefined,onlyMine:false})}>{roles.filter(r=>auth.founder||!['Admin','Founder'].includes(r)).map(r=><option key={r}>{r}</option>)}</select></label>
 <label>Home department<select value={edit.dept} onChange={e=>patch({dept:e.target.value,scope:a.scope.filter((d:string)=>d!==edit.dept)})}>{departments.map(d=><option key={d}>{d}</option>)}</select></label></div>
 <p>Changing roles loads that role’s defaults. Saving access changes locks any open session.</p>
 {a.founder?<div className="notice">Founder has full access, including finance, signatures and all account settings.</div>:<>
 <label className="check"><input type="checkbox" checked={!!edit.opsChat} onChange={e=>patch({opsChat:e.target.checked})}/>Operations team · Work Toks access</label>
 {auth.founder&&<><h3>Let’s Go. Universe</h3>
 {a.role!=='Manager'&&!(a.role==='Sales'&&edit.head)&&<label className="check"><input type="checkbox" checked={!!edit.teamHead} onChange={e=>patch({teamHead:e.target.checked,groupCreator:false})}/>Designate as department head</label>}
 {(a.role==='Manager'||edit.teamHead||a.role==='Sales'&&edit.head)&&<label className="check"><input type="checkbox" checked={!!edit.groupCreator} onChange={e=>patch({groupCreator:e.target.checked})}/>Allow this person to create groups</label>}</>}
 <h3>Departments</h3><p>The home department is always included. Choose additional teams whose work this member can access.</p>{chips(departments,'scope')}
 <label className="check"><input type="checkbox" checked={a.onlyMine} onChange={e=>patch({onlyMine:e.target.checked})}/>Only work assigned to this employee’s name</label>
 <h3>Module permissions</h3><p>Department filters apply to work and team documents. The client directory and templates are shared across departments. CRM uses the queues below. Sales documents are shared across sales.</p>
 {modules.map(k=><div className="permission" key={k}><span>{k}</span><div className="switcher">{captions.slice(0,k==='Reports'?2:3).map((v,i)=><button type="button" key={v} aria-label={k+' '+v} aria-pressed={a.grants[k]===i} onClick={()=>patch({grants:{...a.grants,[k]:i}})}>{v}</button>)}</div></div>)}
 {!!a.grants.CRM&&<>{edit.role==='Sales'&&<label className="check"><input type="checkbox" checked={!!edit.head} onChange={e=>patch({head:e.target.checked})}/>Sales head · approve sales flow, leave and manage team leads</label>}<h3>Sales queues</h3>{chips(queuesList,'lanes')}</>}
 <div className="notice"><ShieldCheck/>Finance and signatures remain founder-only.</div>
 </>}
 <h3>Account security</h3>
 {auth.founder&&<label>Set workspace password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} value={edit.newPassword||''} placeholder="12+ characters · leave blank to keep existing" onChange={e=>patch({newPassword:e.target.value,reset:false})}/></label>}
 <label className="check"><input type="checkbox" checked={!!edit.suspended} onChange={e=>patch({suspended:e.target.checked})}/>Suspend this account</label>
 {edit.configured&&!edit.newPassword&&<label className="check"><input type="checkbox" checked={!!edit.reset} onChange={e=>patch({reset:e.target.checked})}/>Require a new password at next login</label>}
 </div>
}
export default function Settings({data,auth,E,add,q,refresh}:any){
 const [filter,F]=useState('All')
 const people=data.filter((x:any)=>x.kind==='Member'&&[x.os,x.title,x.email,x.workEmail,x.role,x.dept,x.team].join(' ').toLowerCase().includes(q.toLowerCase()))
 return <section className="settings"><div className="pills"><h1>System settings</h1></div>
 <div className="settingsTop"><div className="tile"><Settings2/><h3>Appearance</h3><p>Auto follows this device’s colour scheme.</p><Theme/><Palette/></div>
 <div className="tile"><UserRound/><h3>{auth.name} · {auth.role}</h3><p>{auth.email}</p>
 <div className="choices">{!auth.primary&&<button onClick={async()=>{await api('/unlock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({logout:true})});location.reload()}}><KeyRound/>Lock workspace</button>}<form action="/logout" method="post"><button type="submit"><LogOut/>Sign out</button></form></div></div></div>
 {auth.admin&&<div className="tile"><div className="pills"><h3>Employee accounts</h3><button className="primary push" onClick={()=>add('Member',0,{role:'Team',dept:'Social Media'})}>+ Add employee</button></div>
 <p>Use the invited work email. Site invitations and mailbox creation are separate. Open an account to edit access or suspend sign-in.</p>
 <div className="pills">{['All','Active','Past'].map(k=><button key={k} className={filter===k?'chosen':''} onClick={()=>F(k)}>{k} · {people.filter((x:any)=>k==='All'||!!x.suspended===(k==='Past')).length}</button>)}</div>
 {people.filter((x:any)=>filter==='All'||!!x.suspended===(filter==='Past')).sort((a:any,b:any)=>+a.os-+b.os).map((m:any)=><div className="permission" key={m.id}><div><b>{m.os} · {m.title} — {m.dept} · {m.jobTitle||m.role}</b><p>{m.workEmail||m.email} · {m.suspended?'Suspended':m.configured?'Active':'Active · setup pending'} · {m.team||m.dept}</p><small>{modules.filter(k=>profile(m).grants[k]).map(k=>k+' '+captions[profile(m).grants[k]]).join(' · ')}</small></div><button onClick={()=>E(m)}>Edit access</button></div>)}</div>}
 {auth.primary&&<StoragePanel/>}
 {auth.flow&&auth.grants.CRM===2&&<Editor key={auth.flow.rev} c={auth.flow} refresh={refresh}/>}{!auth.admin&&<div className="tile"><h3>My access</h3><p>{auth.scope.join(' · ')}</p>{modules.filter(k=>auth.grants[k]).map(k=><div key={k} className="permission">{k}<b>{captions[auth.grants[k]]}</b></div>)}</div>}
 </section>
}
export function StoragePanel({reports=false}:any){
 const [s,S]=useState<any>(null),[busy,B]=useState(false)
 async function load(post=false){B(true);try{const r=await api('/archive',post?{method:'POST',headers:{'content-type':'application/json'},body:'{}'}:{});if(!r.ok)throw Error();S(await r.json())}catch{S({error:'Archive unavailable. Retry.'})}finally{B(false)}}
 useEffect(()=>{load()},[])
 return <details className="tile"><summary>{reports?'Scheduled PDFs':'Backups & Google Drive · '+(s?.configured?s.drive||'Ready':s?.delivery?'Scheduled copies':'Not connected')}</summary>
 <p>Private archive · monthly, half-year and annual PDFs for closed periods. Reports use the records available on generation day.</p>
 {!reports&&<><p>Snapshots every two days, weekly, monthly and yearly. Each Monday’s index groups records by date, department, employee, client and chat. Open a Week file to look up archived messages and attachment names. Files stay in private storage. Drive mirrors uploads and records after saving when configured. Passwords and login tokens are excluded.</p>
 {s?.delivery&&<p>Last verified Google Drive copy · {s.delivery} IST. Scheduled transfers run separately from the private archive.</p>}
 {!s?.configured&&!s?.delivery&&<p>Drive is off. <a href="/drive-setup" target="_blank" rel="noreferrer">Connect Google Drive</a> to a private folder. Backups include HR and financial records.</p>}
 {s?.configured&&<p><a href="/drive-setup" target="_blank" rel="noreferrer">Manage Drive connection</a> · {s.records??0} records · {s.attachments??0} attachments</p>}
 <p>Week starting · {s?.week||'Pending'}　 Last snapshot · {s?.snapshot||'Pending'}　 Last Drive sync · {s?.synced||s?.delivery||'Never'}</p></>}
 {!reports&&<PastChats/>}
 {s?.error&&<p role="alert">{s.error}</p>}<button disabled={busy} onClick={()=>load(true)}>{busy?'Checking…':s?.delivery&&!s?.configured?'Run private archive':'Run archive & sync'}</button>
 <div style={{maxHeight:260,overflow:'auto'}}>{s?.files?.filter((n:string)=>!reports||n.endsWith('.pdf')).map((n:string)=><p key={n}><a href={'/archive?file='+encodeURIComponent(n)} download>{n}</a></p>)}</div></details>
}
