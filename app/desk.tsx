'use client'
import {useView} from './navigation'
import {useState,useRef,useEffect} from 'react'
import {api} from './api'
import {range,plus,ist} from './ops'
import {targets,channels,sumRows} from './metrics'
const today=()=>ist().slice(0,10)
const fmt=(n:number)=>n.toLocaleString('en-IN')
export const sections=['Weekly growth','Complaint box','Agency chat','Work Toks','Idea inbox']
function useSend(refresh:any){
 const [status,set]=useState(''),[busy,B]=useState(false)
 async function send(body:any,success:string,after?:()=>void){
 if(busy)return
 B(true);set('')
 try{const res=await api('/data',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...body,kind:'Desk'})})
 if(!res.ok)throw Error((await res.json().catch(()=>({})) as any).error||'Check access and retry.')
 await refresh();after?.();set(success)
 }catch(e:any){set(e.message)}finally{B(false)}
 }
 return {send,busy,notice:status&&<p role="status" className="notice">{status}</p>}
}
function Inputs({keys,values,prefix=''}:any){
 return <div className="deskGrid">{keys.map((k:string)=><label key={k}>{k}<input type="number" name={prefix+k} required min={k==='Net followers'?undefined:0} step="1" defaultValue={values?.[k]??''}/></label>)}</div>
}
const read=(form:FormData,keys:string[],prefix='')=>Object.fromEntries(keys.map(k=>[k,Number(form.get(prefix+k))]))
function Score({goal,actual}:any){
 return <div className="deskGrid">{targets.map(k=>{
 const n=actual[k]||0,t=goal?.[k]||0
 return <div className="score" key={k}><small>{k}</small><b>{fmt(n)} / {t?fmt(t):'—'}</b><progress value={Math.min(n,t)} max={t||1}/><small>{t?Math.round(n/t*100)+'% · '+fmt(Math.max(0,t-n))+' remaining':'No target'}</small></div>
 })}</div>
}
export function Goals({auth,refresh}:any){
 const [lane,L]=useView('lane',auth.lanes[0]),[year,Y]=useView('year',false),[date,D]=useView('date',today().slice(0,7))
 const {send,busy,notice}=useSend(refresh),desk=auth.desk
 if(!desk)return null
 const period=year?date.slice(0,4):date
 const people=desk.roster.filter((m:any)=>m.lanes.includes(lane)).sort((a:any,b:any)=>Number(b.id===auth.self)-Number(a.id===auth.self))
 const members=people.map((m:any)=>{
 const goal=desk.goals.find((g:any)=>g.person===m.id&&g.lane===lane&&g.period===period)
 const actual:any={}
 for(const [l,by,month,key,n] of desk.stats)if(l===lane&&by===m.name&&month.startsWith(period))actual[key]=(actual[key]||0)+n
 return {...m,goal,actual}
 })
 return <><div className="pills">{['Monthly','Yearly'].map((k,i)=><button key={k} className={year===!!i?'chosen':''} onClick={()=>Y(!!i)}>{k}</button>)}
 {year?<select aria-label="Target year" value={period} onChange={e=>D(e.target.value+'-01')}>{Array.from({length:11},(_,i)=><option key={i}>{Number(today().slice(0,4))-5+i}</option>)}</select>:<input aria-label="Target month" type="month" value={date} onChange={e=>e.target.value&&D(e.target.value)}/>}
 {auth.lanes.map((k:string)=><button className={lane===k?'chosen':''} key={k} onClick={()=>L(k)}>{k}</button>)}</div>
 <div className="tile"><h3>{lane} · Team target · {period}</h3><p>Team head · {members.filter((m:any)=>m.head).map((m:any)=>m.name).join(', ')||'Unassigned'}　·　{members.filter((m:any)=>m.goal).length}/{members.length} targets set</p>
 <Score goal={sumRows(members.map((m:any)=>m.goal?.values),targets)} actual={sumRows(members.map((m:any)=>m.actual),targets)}/>
 <p>Activity counts use the employee who logged it. Wins and deal value use the current owner and latest win date. Annual goals are set separately.</p></div>
 {notice}{!members.length&&<p>No active Sales members in this queue. Assign the queue in System settings.</p>}
 {members.map((m:any)=><div className="tile" key={m.id+period+lane}><h3>{m.name}{m.id===auth.self?' · You':''}{m.head?' · Team head':''}</h3><Score goal={m.goal?.values} actual={m.actual}/>
 {auth.head&&<details key={m.goal?.rev||0}><summary>{m.goal?'Edit':'Set'} {period} target</summary><form className="deskForm" onSubmit={e=>{e.preventDefault();const values=read(new FormData(e.currentTarget),targets);send({type:'goal',period,lane,person:m.id,values,rev:m.goal?.rev},'Saved target for '+m.name)}}>
 <Inputs keys={targets} values={m.goal?.values||Object.fromEntries(targets.map(k=>[k,0]))}/><button disabled={busy} className="primary">Save target</button>{notice}</form></details>}</div>)}</>
}
export function missingReports(clients:any[],desk:any){
 if(!desk?.manage)return []
 const current=range(today(),'Weekly')[0],missing=[]
 for(let week=current;week>='2026-12-14';week=plus(week,-7)){
 const end=plus(week,6)
 const count=clients.filter(c=>(!c.onboard||c.onboard<=end)&&(!c.end||c.end>=week)&&!desk.weeks.some((x:any)=>x.client===c.id&&x.week===week)).length
 if(count)missing.push({week,count})
 }
 return missing
}
function Weekly({clients,auth,refresh}:any){
 const [week,W]=useView('week',range(today(),'Weekly')[0]),[id,C]=useView('id','')
 const end=plus(week,6),desk=auth.desk
 const list=clients.filter((c:any)=>(!c.onboard||c.onboard<=end)&&(!c.end||c.end>=week))
 const entry=(c:any)=>desk.weeks.find((w:any)=>w.week===week&&w.client===c.id)
 const pending=list.filter((c:any)=>!entry(c)),client=list.find((c:any)=>c.id===id)||pending[0]||list[0]
 return <>{desk.manage&&<div className="pills">{missingReports(clients,desk).map(r=><button key={r.week} onClick={()=>W(r.week)}>Due {plus(r.week,6)} · {r.count} missing</button>)}</div>}<div className="pills"><button onClick={()=>W(plus(week,-7))}>←</button><input aria-label="Reporting week" type="date" max={today()} value={week} onChange={e=>e.target.value&&W(range(e.target.value,'Weekly')[0])}/><button disabled={end>=today()} onClick={()=>W(plus(week,7))}>→</button><b>{week} – {end}</b></div>
 <h3>{pending.length} {end<today()?'overdue':'pending'} of {list.length} · Required each Sunday</h3>
 <div className="pills">{list.map((c:any)=><button key={c.id} onClick={()=>C(c.id)} className={c===client?'chosen':''}>{entry(c)?'✓':'○'} {c.title}</button>)}</div>
 {!client&&<p>No active clients this week.</p>}{client&&<WeekForm key={week+client.id+(entry(client)?.rev||0)} {...{client,week,desk,refresh}} item={entry(client)}/>}</>
}
function WeekForm({client,week,desk,refresh,item}:any){
 const previous=desk.weeks.filter((x:any)=>x.client===client.id&&x.week<week).sort((a:any,b:any)=>b.week.localeCompare(a.week))[0]
 const [selected,S]=useState<string[]>(Object.keys(item?.values||previous?.values||{Instagram:1,Facebook:1}))
 const {send,busy,notice}=useSend(refresh)
 return <div className="tile"><h3>{client.title}</h3><p>{client.deliverables}</p>{item&&<p>Submitted by {item.by} · {item.at.replace('T',' ')}</p>}
 {!desk.manage&&!item?<p>Awaiting manager report</p>:<form className="deskForm" onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),values=Object.fromEntries(selected.map(k=>[k,read(f,channels[k],k)]))
 send({type:'week',week,client:client.id,values,note:f.get('note'),summary:f.get('summary')||'',confirmed:f.has('confirm'),rev:item?.rev},'Weekly report saved')
 }}><fieldset disabled={!desk.manage||busy}>
 <p>Select every account in the agreement. Enter 0 for no activity. Net followers can be negative.</p>
 <div className="pills">{Object.keys(channels).map(k=><button type="button" key={k} aria-pressed={selected.includes(k)} className={selected.includes(k)?'chosen':''} onClick={()=>S(selected.includes(k)?selected.filter(x=>x!==k):[...selected,k])}>{selected.includes(k)?'✓ ':''}{k}</button>)}</div>
 {selected.map(k=><div key={k}><h3>{k}</h3><Inputs keys={channels[k]} values={item?.values[k]} prefix={k}/>{k==='Ads'&&<label>Ad results and next steps<textarea name="summary" required maxLength={3000} defaultValue={item?.summary}/></label>}</div>)}
 <label>Notes / client brief<textarea name="note" rows={3} maxLength={4000} defaultValue={item?.note}/></label>
 {desk.manage&&<><label><input name="confirm" type="checkbox" required/> All contracted accounts included</label><button className="primary" disabled={!selected.length}>{item?'Update':'Submit'} weekly report</button></>}</fieldset>{notice}</form>}</div>
}
export function Growth({auth,id,bounds}:any){
 const weeks=(auth.desk?.weeks||[]).filter((w:any)=>w.client===id&&plus(w.week,6)>=bounds[0]&&plus(w.week,6)<=bounds[1]).sort((a:any,b:any)=>b.week.localeCompare(a.week))
 return <div className="tile"><h3>Account growth · {weeks.length} weekly reports</h3><p>Weeks count in the period their Sunday falls in. Reach is summed across weeks.</p>
 {Object.entries(channels).map(([k,keys])=>{
 const rows=weeks.filter((w:any)=>w.values[k]).map((w:any)=>w.values[k])
 return rows.length?<div key={k}><h4>{k}</h4><div className="deskGrid">{Object.entries(sumRows(rows,keys)).map(([name,n])=><div className="score" key={name}>{name}<b>{fmt(n)}</b></div>)}</div></div>:null
 })}
 {weeks.map((w:any)=><details key={w.id}><summary>{w.week} – {plus(w.week,6)} · {w.by}</summary>{Object.keys(w.values).map(k=><p key={k}>{k} · {channels[k].map(n=>n+' '+w.values[k][n]).join(' · ')}</p>)}<p>{w.summary}</p><p>{w.note}</p></details>)}</div>
}
export default function Desk({v,auth,clients,refresh}:any){
 const type=['week','complaint','agency','work','idea'][v-11],desk=auth.desk
 const [text,T]=useState(''),[at,A]=useState(-1),ref=useRef<HTMLTextAreaElement>(null)
 const {send,busy,notice}=useSend(refresh)
 const chat=type==='agency'||type==='work'
 const names=['all',...new Set<string>(desk?.channels?.[type]||[])]
 const [mentions,only]=useState(false)
 const messages=(desk?.messages||[]).filter((m:any)=>m.type===type).reverse().sort((a:any,b:any)=>b.at.localeCompare(a.at))

 const bottom=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(chat&&bottom.current)bottom.current.scrollTop=bottom.current.scrollHeight},[messages.length,mentions,chat])
 if(!desk||type==='work'&&!desk.ops)return <section>Access restricted</section>
 const insert=(name:string)=>{const value=(at<0?(text?text+' ':''):text.slice(0,at))+'@'+name+' '+(at<0?'':text.slice(ref.current?.selectionStart||text.length));T(value);A(-1);ref.current?.focus()}
 const pattern=new RegExp('(@(?:'+names.sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?=$|[\\s.,!?]))','g')
 return <section className="hub desk"><h1>{sections[v-11]}</h1>
 {type==='week'?<Weekly {...{auth,clients,refresh}}/>:<>
 <p>{chat?type==='work'?'Daily operations · Managers, founders and assigned operations members':'All staff · Office news, weekly offs and festivals':type==='idea'?'Share a thought with founders and managers. Only they and the author see each idea.':auth.primary?'Private founder inbox':'Goes directly to the primary founder with your name and department.'}</p>
 <div className={chat?'conversation':''}><div className="tile composer"><textarea aria-label={chat?'Message':'Problem notes'} ref={ref} rows={chat?2:3} onKeyDown={e=>{if(chat&&e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.parentElement?.querySelector<HTMLButtonElement>('button.primary')?.click()}}} maxLength={3000} placeholder={chat?'Write a message · Type @ for mentions':type==='idea'?'What should we try, and why?':'Describe the problem and the support you need'} value={text} onChange={e=>{const s=e.target.value,pos=e.target.selectionStart,i=s.lastIndexOf('@',pos-1);T(s);A(chat&&i>=0&&!s.slice(i,pos).includes(' ')?i:-1)}}/>
 {at>=0&&<div className="pills">{names.filter(n=>n.toLowerCase().startsWith(text.slice(at+1,ref.current?.selectionStart).toLowerCase())).map(n=><button key={n} onClick={()=>insert(n)}>@{n}</button>)}</div>}
 <div className="pills">{chat&&<button onClick={()=>insert('all')}>@all</button>}<button className="primary push" disabled={busy||!text.trim()} onClick={()=>send({type,text},chat?'Sent':type==='idea'?'Idea shared':'Sent privately to founder',()=>{T('');A(-1)})}>{chat?'Send':type==='idea'?'Share idea':'Submit complaint'}</button></div>{notice}</div>
 {(chat||auth.primary||type==='idea')&&<div ref={bottom} className={chat?'thread':''}>{chat&&<div className="pills"><button className={!mentions?'chosen':''} onClick={()=>only(false)}>All messages</button><button className={mentions?'chosen':''} onClick={()=>only(true)}>Mentions</button></div>}<h3>{messages.length} {chat?'messages':type==='idea'?'ideas':'complaints'}</h3>{(chat?messages.slice().reverse():messages).filter((m:any)=>!mentions||m.text.split(pattern).some((s:string)=>s==='@all'||s==='@'+auth.name)).map((m:any)=><div className={chat?(m.by===auth.name?"bubble mine":"bubble"):"tile"} key={m.id}><b>{m.by} · {m.dept}</b> <small>{m.at.replace('T',' ')} IST</small><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{chat?m.text.split(pattern).map((s:string,i:number)=>i%2?<mark key={i}>{s}</mark>:s):m.text}</p></div>)}</div>}</div></>}
 </section>
}
