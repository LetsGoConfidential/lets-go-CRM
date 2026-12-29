'use client'
import {MyID,IDButton} from './myID'
import Help,{Tour} from './guideUI'
import {hiringStages} from './hiring'
import {Alerts} from './alerts'
import Universe from './universe'
import {Orbit,CircleHelp} from 'lucide-react'
import {Review} from './reviewUI'
import {acceptsFinal} from './delivery'
import {Overview,Hiring} from './operations'
import {usePages} from './pages'
import {names as flowNames} from './pipeline'
import {stageLabel} from "./pipeline"
import Desk,{sections} from './desk'
import {MouForm} from './documents'
import {MouPreview} from './mou/preview'
import {PhotoInput,Badge} from './badges'
import {departments as hrDepartments} from './policy'
import Human from './human'
import Sales,{Resources,SalesSide,LeadFields} from './sales'
import {Calendar as Planner,ClientsView,ClientFields} from './planner'
import {clientError} from './ops'
import {ArrowLeft} from 'lucide-react'
import {Navigation} from './navigation'
import {useState,useEffect,useLayoutEffect,useRef} from 'react'
import {PanelsTopLeft,CalendarDays,CalendarCheck,MessagesSquare,Users,BriefcaseBusiness,Files,LayoutTemplate,Search,Columns3,List,SlidersHorizontal,Plus,Ellipsis,Flag,Clock3,CircleDashed,CircleCheck,Loader,Menu,X,Languages,ChevronsRight,PanelLeft,ChevronDown,Calendar,Check} from 'lucide-react'
import Settings,{Theme,Gate,AccessEditor} from './settings'
import {api,unlock} from './api'
import {level} from './policy'
import Hub,{areas,queues,stages,depts,money} from './hub'
import {LayoutDashboard,PhoneCall,Wallet,ChartColumn,ShieldCheck} from 'lucide-react'
import GstForm from './gstform'
import {gstDefaults,issue} from './gst'
import {Invoice,Payments} from './invoice'
import {amount,official,terms,remaining} from './billing'
import {types} from './seed'
const names=['Workspace Overview','Today','Content calendar','Follow-ups','Hiring','Operations','Documents','Templates','To do','In progress','In review','Done','Add task','Clients','Board','List','Filter','Operations','Save','Cancel','Search']
const gu='વર્કસ્પેસ ઝાંખી|આજે|કન્ટેન્ટ કેલેન્ડર|ફોલો-અપ|ભરતી|આંતરિક કામ|દસ્તાવેજો|નમૂનાઓ|બાકી|ચાલુ|સમીક્ષા|પૂર્ણ|કામ ઉમેરો|ક્લાયન્ટ|બોર્ડ|યાદી|ફિલ્ટર|ઓપરેશન્સ|સાચવો|રદ કરો|શોધો'.split('|')
const hi='वर्कस्पेस अवलोकन|आज|कंटेंट कैलेंडर|फ़ॉलो-अप|भर्ती|आंतरिक कार्य|दस्तावेज़|टेम्पलेट|बाकी|जारी|समीक्षा|पूर्ण|कार्य जोड़ें|क्लाइंट|बोर्ड|सूची|फ़िल्टर|ऑपरेशन्स|सहेजें|रद्द करें|खोजें'.split('|')
const icons=[PanelsTopLeft,CalendarCheck,CalendarDays,MessagesSquare,Users,BriefcaseBusiness,Files,LayoutTemplate,CircleDashed,Loader,Clock3,CircleCheck]
const colors=['#197661','#7455bc','#ad5e18','#d64c32','#325bc7','#478029','#b5397a','#136d91','#735240']
const initials=(s:string)=>s?.split(' ').slice(0,2).map(a=>a[0]).join('').toUpperCase()||'?'
const day=(n=0)=>new Date(Date.now()+19800000+n*86400000).toISOString().slice(0,10)

const pretty=(s:string)=>!s?'No date':new Date(s+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:s.slice(0,4)==day().slice(0,4)?undefined:'numeric'})
const balance=remaining
const kinds=['Task','Follow-ups','Hiring','Operations','Document','Template','Client']
export default function Home(){
const today=day(),end=day(6-(new Date(today).getUTCDay()+6)%7)
const [stage,S]=useState(''),[clientTab,setClientTab]=useState('Work tracker')
const [docFilter,setDocFilter]=useState('')
const [replay,Replay]=useState(false)
const [gate,setGate]=useState<any>(null)
const [area,R]=useState(0),[auth,U]=useState<any>({})
const g=auth.grants||{}
const accessList=[g.Tasks,1,1,g['Follow-ups'],g.Hiring,g.Operations,Math.max(g.Documents||0,g['Sales documents']||0),Math.max(g.Templates||0,g["Sales documents"]===2?1:0),g.Clients,g.Projects,g.Content]
function open(a:number,i=0,id=''){if(a===7&&!auth.admin&&auth.role!=='HR'&&i===0)i=2;if(a===4&&!g.Reports||a===1&&!g.CRM||a===3&&!auth.founder)return;if(a===6)setClientTab(i===1?'Onboarding':'Work tracker');go(a===2&&i<11&&!accessList[i]?accessList.findIndex(Boolean):i,id,a)}
const [data,set]=useState<any[]>([]),[v,V]=useState(0),[cid,C]=useState(''),[q,Q]=useState(''),[list,L]=useState(true),[lang,G]=useState(0),[raw,setRaw]=useState<any>(null),[filter,F]=useState(false),[who,W]=useState(''),[priority,P]=useState(''),[menu,M]=useState(false),[busy,B]=useState(false),[error,A]=useState(''),[loaded,H]=useState(false)
const [local,setLocal]=useState<Record<string,any>>({}),[generation,bump]=useState(0)
const requests=useRef(0)
const historyStack=useRef<any[]>([]),forms=useRef<any[]>([]),restore=useRef<any>(null),original=useRef('')
const scrollTargets=()=>Array.from(document.querySelectorAll<HTMLElement>('main .board,main .funnel,main .register,aside'))
function push(){
 const h=historyStack.current
 h.push({area,v,cid,q,list,filter,who,priority,clientTab,stage,docFilter,local:{...local},top:window.scrollY,offsets:scrollTargets().map(e=>[e.scrollLeft,e.scrollTop])})
 if(h.length>60)h.shift()
}
useLayoutEffect(()=>{
 const saved=restore.current;if(!saved)return
 restore.current=null
 window.scrollTo(0,saved.top)
 scrollTargets().forEach((el,i)=>{const pair=saved.offsets[i];if(pair){el.scrollLeft=pair[0];el.scrollTop=pair[1]}})
},[generation])
function E(next:any){
 if(next===null){forms.current=[];original.current=''}
 else if(typeof next!=='function'&&next.id!==raw?.id){
 if(raw)forms.current.push({raw,original:original.current,top:document.querySelector('.overlay form')?.scrollTop||0})
 original.current=JSON.stringify(next)
 }
 setRaw(next)
}
function back(){
 if(busy)return
 if(menu){M(false);return}
 if(raw){
 if(document.querySelector('[data-uploading]'))return A('Wait for the upload to finish.')
 if((JSON.stringify(raw)!==original.current||document.querySelector('[data-final-draft]'))&&!confirm('Discard unsaved changes and go back?'))return
 const last=forms.current.pop()
 if(!last)E(null)
 else{setRaw(last.raw);original.current=last.original;requestAnimationFrame(()=>{const el=document.querySelector('.overlay form');if(el)el.scrollTop=last.top})}
 A('');return
 }
 const h=historyStack.current.pop();if(!h)return
 restore.current=h;setLocal(h.local);bump(n=>n+1)
 R(h.area);V(h.v);C(h.cid);Q(h.q);L(h.list);F(h.filter);W(h.who);P(h.priority);setClientTab(h.clientTab);S(h.stage);setDocFilter(h.docFilter);A('')
}
const backButton=<button type="button" className="goBack" title="Back" aria-label="Back" disabled={busy||(!raw&&!historyStack.current.length)} onClick={back}><ArrowLeft/><span>{['Back','પાછળ','वापस'][lang]}</span></button>
const edit=raw?{...raw}:null
const t=[names,gu,hi][lang],clients=data.filter(x=>x.kind=='Client'),client=(id:string)=>clients.find(x=>x.id==id),owners=Array.from(new Set([...(auth.desk?.channels?.agency||[]),...data.map(x=>x.kind=="Member"?x.title:x.owner).filter(Boolean)]))
async function refresh(){const token=++requests.current;try{const r=await api('/data',{cache:'no-store'});if(token!==requests.current)return;if(!r.ok){if(r.status!==403&&r.status!==401)throw Error();historyStack.current=[];setLocal({});E(null);Q('');W('');C('');set([]);U({});H(false);R(0);M(false);unlock('');const info=await api('/unlock');setGate(await info.json());return}const {records,...access}=await r.json() as any;if(token!==requests.current)return;setGate(null);U(access);set(records);A('');H(true)}catch{A('Could not load records. Refresh to retry.')}}
useEffect(()=>{refresh();G([0,1,2].includes(Number(localStorage.lang))?Number(localStorage.lang):0)},[])
useEffect(()=>{
 if(!loaded)return
 let active=true,running=false,timer:ReturnType<typeof setTimeout>
 const schedule=()=>{if(active)timer=setTimeout(tick,document.hidden?30000:area===8?4000:15000)}
 const tick=async()=>{
  if(running||!active)return
  running=true
  try{await refresh()}finally{running=false;schedule()}
 }
 const resume=()=>{clearTimeout(timer);if(!running){if(document.hidden)schedule();else void tick()}}
 schedule();document.addEventListener('visibilitychange',resume)
 return()=>{active=false;clearTimeout(timer);document.removeEventListener('visibilitychange',resume)}
},[loaded,area,v])
async function save(x:any){if(busy)return;if(x.kind==='Client'&&!x.deleted&&clientError(x))return A(clientError(x));if(level(auth,x)<2&&!(auth.role==='HR'&&x.kind==='Member'&&!x.rev&&x.role==='Team')){A('This record is view only.');return}if(x.kind==='Document'&&issue(x)){A(issue(x));return}B(true);try{let r=await api('/data',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(x)});if(r.status===406)throw Error((await r.json() as any).error);if(!r.ok)throw Error(r.status===412?'Use a unique employee name so assignments stay separate.':r.status===400?'Check billing name, number, dates, amounts and payment details. Paid invoices cannot be deleted.':r.status==422?'This document number already exists.':r.status==403?'Check your access, department and unique email.':r.status==409?'Someone edited this record. Close and reopen it to see changes.':'Could not save. Try again.');E(null);await refresh()}catch(e:any){A(e.message)}finally{B(false)}}
function salesPage(next:number,group=''){
 if(area===1&&v===next&&stage===group){M(false);return}
 push();restore.current={top:0,offsets:[]};setLocal({p:local.p||'Monthly',d:local.d||today});bump(n=>n+1)
 R(1);S(group);V(next);C('');Q('');M(false)
}
function go(i:number,id='',dest=2){
 if(area===dest&&v===i&&cid===id){M(false);return}
 push();restore.current={top:0,offsets:[]};setLocal({});bump(n=>n+1)
 R(dest);if(dest===1)S('');setDocFilter('');V(i);C(id);Q('');W('');P('');F(false);M(false)
}
function add(kind=v>=8?['Client','Project','Content'][v-8]:v>=3&&v<=5?names[v]:v==6?'Document':v==7?'Template':'Task',status=0,m?:any){E({id:crypto.randomUUID(),kind,status,client:cid,date:day(),priority:'Medium',color:clients.length%9,type:kind==='Document'?docFilter||(g.Documents===2?'Client document':'Quotation'):types[0],owner:auth.onlyMine?auth.name:'',bill:day(),due:day(m?.gstBill?5:8),dept:kind==='Hiring'&&auth.scope?.includes('HR')?'HR':auth.dept||depts[1],...(kind==='Client'?{onboard:day()}:{}),...m,...(kind==='Document'?{po:m?.po||client(m?.client||cid)?.po||''}:{}),...(kind==='Document'&&official(m?.type)?{notes:m?.notes||(m?.gstBill?gstDefaults.notes:terms)}:{} )});M(false)}
const follow=(x:any)=>x.kind=='Follow-ups'
const items=data.filter(x=>x.kind!=='Template'||x.type!=='Sales follow-up'&&(x.type!=='Invoice'||x.gstBill)).filter(x=>v>=8?x.kind===['Client','Project','Content'][v-8]:v==0?x.kind=='Task':v===6?x.kind==='Document'&&(!docFilter||x.type===docFilter)&&!['Invoice','Payment follow-up'].includes(x.type):v<3?x.kind!=='Hiring'&&([...kinds.slice(0,4),'Content','Project'].includes(x.kind)||follow(x))&&x.status!=3&&x.date&&x.date<=(v==1?today:end):v==3?follow(x):x.kind==(v==6?'Document':v==7?'Template':names[v])).filter(x=>(!cid||x.client==cid)&&(!who||x.owner==who)&&(!priority||x.priority==priority)&&[x.title,client(x.client)?.title,x.owner,x.category,x.number,x.notes,x.type&&x.kind=='Document'?x.type:''].join(' ').toLowerCase().includes(q.toLowerCase())).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
const {part,pager}=usePages(items,JSON.stringify([area,v,cid,q,who,priority,docFilter]))
const heading=v>=11?sections[v-11]:client(cid)?.title||(v>=8?['Clients','Projects','Content'][v-8]:t[v]),table=list||v>=6
function badge(c:any){if(c?.picture)return <Badge src={c.picture} title={c.title} size={28}/>;let color=colors[c?.color]||'#737781';return <b className="badge" style={{color,background:color+'19'}}>{['SC','SF','SG','PH','DP','TM','PP','VG','PJ'][Number(c?.id?.slice(1))]||initials(c?.title)}</b>}
const statuses=t.slice(8,12)
function card(x:any){const c=client(x.client),color=colors[x.owner?x.owner.charCodeAt(0)%9:8]
return <article key={x.id} tabIndex={0} draggable={!table&&level(auth,x)===2} onDragStart={e=>e.dataTransfer.setData('text/plain',x.id)} onKeyDown={e=>{if(e.key=='Enter')E(x)}} onClick={()=>E(x)}>
<div className="line meta">{badge(c)}{c?.title||x.kind}<Ellipsis className="push"/></div>
<strong>{x.title}</strong>
<div className="line tags"><small>{x.gstBill?'GST · '+x.type:x.kind=='Document'||x.kind=='Template'?x.type:x.category||x.kind}</small>{x.priority&&<span className={x.priority}><Flag size={13} fill="currentColor"/>{x.priority}</span>}</div>
{table&&x.kind!='Template'&&<span>{statuses[x.status]} {x.number?' · '+x.number:''}</span>}
{x.kind=='Template'&&g['Sales documents']===2?<button onClick={e=>{e.stopPropagation();add('Document',0,{...(x.gstBill?{...gstDefaults,serviceRows:x.serviceRows,scopeRows:x.scopeRows,milestones:x.milestones,rateGST:x.rateGST,exclusive:x.exclusive,igst:x.igst,sac:x.sac,place:x.place,gstAmount:x.gstAmount}:{}),title:x.title,mouTerms:x.mouTerms,type:x.type==='Invoice'&&!auth.founder?'Invoice draft':x.type==='Payment follow-up'&&!auth.founder?'Sales follow-up':x.type,notes:x.gstBill?x.notes||gstDefaults.notes:official(x.type)?x.notes||terms:x.notes,total:x.total,po:undefined,lines:x.lines,tax:x.tax,supplier:x.supplier})}}>Use template</button>:<footer className="line"><Calendar size={15}/>{x.date==today?t[1]:pretty(x.date)}<b title={x.owner||'Unassigned'} className="avatar push" style={{background:color+'22',color}}>{initials(x.owner)}</b></footer>}
</article>}
const doc=['Document','Template'].includes(edit?.kind),tpl=edit?.kind=='Template',cl=edit?.kind=='Client'
const mou=doc&&edit.type==='MOU'
const mouClient=mou&&!tpl?(edit.billingSnapshot||client(edit.client)):null
const invoice=doc&&!tpl&&official(edit?.type),resource=doc&&['Client document','Team document'].includes(edit?.type)
const options=types.filter(type=>tpl?!['Invoice','Sales follow-up','Invoice draft','Client document','Team document'].includes(type):['Client document','Team document'].includes(type)?g.Documents:!!g['Sales documents']&&!['Payment follow-up','Invoice'].includes(type))
function field(key:string,label:string,opt?:string[]|string){const props={disabled:!!readonly||key==='status'&&!!edit.versions?.length||key==='total'&&!!edit.lines?.length||key==='owner'&&auth.onlyMine,value:edit[key]??'',onChange:(e:any)=>{const value=e.target.value;E({...edit,[key]:key=='status'?+value:value,...(edit.kind==='Hiring'&&key==='group'?{stage:hiringStages(data.find(x=>x.kind==='HiringConfig'),value)[0]}:{}),...(key==='queue'&&auth.head?{owner:''}:{}),...(key==='type'&&official(value)&&!edit.notes?{notes:terms}:{}),...(key==='client'?{...(edit.kind==='Document'?{po:client(value)?.po||''}:{}),billingSnapshot:undefined,billingName:client(value)?.title,billingAddress:client(value)?.address,billingPhone:client(value)?.phone,pan:undefined,billingGST:client(value)?.gst,billingEmail:client(value)?.email,website:client(value)?.website}:{}),...(key==='bill'&&value&&Number.isFinite(Date.parse(value))?{due:new Date(new Date(value).getTime()+(edit.gstBill?5:8)*86400000).toISOString().slice(0,10)}:{})})},required:key=='title'||key==='dept'||invoice&&['number','bill','due'].includes(key)||edit.kind==='Member'&&key==='email'}
return <label key={key}>{label}{Array.isArray(opt)?<select {...props}>{(key=='outcome'||key=='dept'||key=='client'||key=='project'||key=='quality')&&<option value="">Unassigned</option>}{opt.map((s,i)=><option key={s} value={key=='status'?i:s}>{key=='project'?data.find(x=>x.id===s)?.title:key=='client'?client(s)?.title:key==='stage'&&edit.kind==='Lead'?stageLabel(s):s}</option>)}</select>:['notes','billingAddress'].includes(key)?<textarea rows={6} {...props}/>:<input type={opt||'text'} list={key=='owner'?'people':undefined} min={opt=='number'?0:undefined} step="any" {...props}/>}</label>}
const subtotal=edit?.lines?.reduce((s:number,l:any)=>s+l[1]*l[2],0)||0
if(edit?.gstBill||edit?.lines?.length)edit.total=amount(edit)
const message=edit?.notes?.replaceAll('{client}',client(edit.client)?.title||'').replaceAll('{number}',edit.number||'').replaceAll('{balance}',String(balance(edit))).replaceAll('{due}',pretty(edit.due))
const hrCreate=auth.role==='HR'&&edit?.kind==='Member'&&!edit.rev
const readonly=edit&&!hrCreate&&level(auth,edit)!==2
if(!loaded)return <><Gate state={gate} refresh={refresh}/>{error&&<button className="toast" onClick={()=>location.reload()}>{error} · Reload</button>}</>
return <MyID key={auth.primary?"primary":auth.self} auth={auth}><div className="shell">
<Tour key={auth.self||auth.email} auth={auth} replay={replay} close={()=>Replay(false)}/>
{menu&&<div className="shade" onClick={()=>M(false)}/>}
<aside className={menu?'open':''}><h2><i className="brandMark"/></h2>
<h4>Agency · V5.05</h4>{[0,6,1,2,8,7,3,4,5,9].map(i=>{const label=areas[i];const Icon=[LayoutDashboard,PhoneCall,BriefcaseBusiness,Wallet,ChartColumn,ShieldCheck,Users,PanelsTopLeft,Orbit,CircleHelp][i];return (i===6&&!g.Clients||i===3&&!auth.founder||i===1&&!auth.sales||i===4&&!g.Reports)?null:<div key={label} className={i===9?"last504":""}><button className={area===i?'active':''} onClick={()=>open(i)}><Icon/>{label}</button>
{area===1&&i===1&&<SalesSide {...{v,group:stage,salesPage,data}}/>}
{area===7&&i===7&&<div className="subnav">{[['People',0,auth.admin||auth.role==='HR'],['Templates',5,auth.founder||auth.role==='HR'||auth.admin],['My joining file',2,auth.self],['Hiring',4,g.Hiring],['Employee preview',3,auth.founder]].map(([label,n,show])=>!!show&&<button key={label} className={v===n?'active':''} onClick={()=>open(7,n)}>{label}</button>)}</div>}
{area===2&&i===2&&<>{icons.slice(0,8).map((Icon,i)=>i!==4&&i!==5&&!!accessList[i]&&<div key={i}>{(i==6)&&<h4>{i?'Resources':t[17]}</h4>}<button className={v==i?'active':''} onClick={()=>go(i)}><Icon/>{t[i]}</button></div>)}
<h4>Team</h4>{sections.map((k,j)=>(j!==0||g.Clients>0)&&j!==2&&j!==3&&<button key={k} className={v===11+j?'active':''} onClick={()=>go(11+j)}>{k}{j===4&&(auth.founder||auth.role==='Manager')?' · '+(auth.desk?.messages.filter((m:any)=>m.type==='idea').length||0):''}{j===1&&auth.primary?' · '+(auth.desk?.messages.filter((m:any)=>m.type==='complaint').length||0):''}</button>)}</>}</div>})}<IDButton/></aside>
<main><header className="line"><button aria-label="Open menu" className="mobile" onClick={()=>M(true)}><Menu/></button>{backButton}<span className="desktop">{area===2?t[17]:'Let’s Go.'}　 /　 <b>{area===2?heading:areas[area]}</b></span>
<div className="line search push"><Search/><input placeholder={t[20]+'…'} value={q} onChange={e=>Q(e.target.value)}/></div>
<Alerts {...{auth,data,E}}/><Theme compact/><Languages className="desktop"/><select aria-label="Language" value={lang} onChange={e=>{G(+e.target.value);localStorage.lang=e.target.value}}><option value="0">EN</option><option value="1">ગુજરાતી</option><option value="2">हिन्दी</option></select><button aria-label="My settings" title={auth.name} onClick={()=>open(5)} className="avatar brand">{initials(auth.name)}</button></header>
{area===0&&<Alerts home {...{auth,data,E}}/>}<Navigation.Provider key={generation} value={{state:local,push}}>{!loaded?<section>Loading workspace…</section>:area===9?<Help {...{auth,open,q}} replay={()=>Replay(true)}/>:area===8?<Universe {...{auth,refresh,q}}/>:area===1?<Sales {...{auth,add,data,q,v,group:stage,salesPage,E,refresh,save,saving:busy}}/>:area===6?<ClientsView {...{data,E,add,auth,q,setTab:(k:string)=>{if(k!==clientTab)push();setClientTab(k)}}} tab={clientTab}/>:area===2&&v===0?<Overview {...{auth,data,q,E,add,refresh,save,cid}}/>:area===7&&v===3&&auth.founder?<Overview preview {...{auth,data,q}}/>:area===7&&v===4?<Hiring {...{auth,data,q,E,add,refresh}}/>:area===2&&v>=11?<Desk key={v} {...{v,auth,clients,refresh}}/>:area===2&&v===2?<Planner {...{auth,add,data,E,q,save}}/>:area===5?<Settings {...{data,auth,E,add,q,refresh}}/>:area===7&&v!==4?<Human {...{auth,data,refresh,E,add,q,v}}/>:area!==2&&area!==7?<Hub key={area} {...{data,area,open,add,E,client,today,q,auth}}/>:<section><div className="line"><h1>{heading}</h1>{cid&&<button onClick={()=>E(client(cid))}><Ellipsis/></button>}{(accessList[v]===2||[1,2].includes(v)&&g.Tasks===2)&&<button className="primary push" onClick={()=>v===6&&docFilter?add("Document",0,{type:docFilter}):add()}><Plus/>{v>=8?'Add '+['client','project','content'][v-8]:v==6?'New document':v==7?'New template':t[12]}</button>}</div>
<p>{items.length} {v>=6?'records':'tasks'}　·　{new Date(today+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p>
{v===7&&<Resources {...{auth,add,data}}/>}{v===6&&<div className="pills">{['',...(g.Documents?['Client document','Team document']:[]),...(g['Sales documents']?['Quotation','MOU','Proforma invoice','Invoice draft']:[])].map(type=><button key={type} className={docFilter===type?'chosen':''} onClick={()=>setDocFilter(type)}>{type||'All documents'}</button>)}</div>}
<div className="line bar">{v<6&&<><button className={!list?'sel':''} onClick={()=>L(false)}><Columns3/>{t[14]}</button><button className={list?'sel':''} onClick={()=>L(true)}><List/>{t[15]}</button></>}
{!!g.Clients&&!cid&&v!=7&&v!=8&&<select className="push" aria-label="Client" value={cid} onChange={e=>C(e.target.value)}><option value="">All clients</option>{clients.map(c=><option value={c.id} key={c.id}>{c.title}</option>)}</select>}
{cid&&<button className="push" onClick={()=>C('')}>All clients</button>}
{v!=7&&<button onClick={()=>F(!filter)}><SlidersHorizontal/>{t[16]}{who||priority?' •':''}</button>}</div>
{filter&&<div className="line filters"><select value={who} onChange={e=>W(e.target.value)}><option value="">All team members</option>{owners.map(o=><option key={o}>{o}</option>)}</select><select value={priority} onChange={e=>P(e.target.value)}><option value="">All priorities</option>{['High','Medium','Low'].map(o=><option key={o}>{o}</option>)}</select><button onClick={()=>{W('');P('')}}>Reset</button></div>}
{!loaded?'Loading…':table?<div className="table">{items.length?part.map(card):'No matching records'}</div>:<div className="board">{statuses.map((s,i)=>{const a=part.filter(x=>x.status==i),Icon=icons[i+8];return <div className="lane" key={s} onDragOver={e=>e.preventDefault()} onDrop={e=>{const id=e.dataTransfer.getData('text/plain'),x=items.find(y=>y.id==id);if(x&&level(auth,x)===2)save({...x,status:i})}}>
<div className="line cap"><Icon color={['#777d89','#337aea','#aa59cf','#12a477'][i]}/>{s}<em>{a.length}</em>{(accessList[v]===2||[1,2].includes(v)&&g.Tasks===2)&&<button className="push" aria-label={'Add '+s} onClick={()=>add(undefined,i)}><Plus/></button>}</div>{a.map(card)}{(accessList[v]===2||[1,2].includes(v)&&g.Tasks===2)&&<button className="more" onClick={()=>add(undefined,i)}><Plus/>{t[12]}</button>}</div>})}</div>}
{pager}</section>}</Navigation.Provider></main>
{edit&&<div className="overlay"><form className={mou?'mouEditor':undefined} key={edit.id} onSubmit={e=>{e.preventDefault();if(e.currentTarget.querySelector('[data-uploading]'))return;if(e.currentTarget.querySelector('[data-final-draft]')){const send=e.currentTarget.querySelector<HTMLButtonElement>('[data-send-final]');if(send&&!send.disabled)send.click();else A('Use a review action or clear the final file, link and notes to save other changes.');return}save(edit)}}>
<div className="line">{backButton}<h3>{edit.gstBill?'GST Billing · '+edit.kind:edit.kind}</h3><button type="button" className="push" onClick={back}><X/></button></div>
{readonly&&<div className="notice">View only</div>}<fieldset disabled={!!readonly&&!acceptsFinal(edit)}>
{(cl||edit.kind==='Member')&&<PhotoInput value={edit.picture} title={edit.title} label={cl?'Client logo':'Profile photo'} change={(picture:string)=>E((prev:any)=>prev?.id===edit.id?{...prev,picture}:prev)}/>}
{field('title',cl?'Business name *':edit.kind==='Member'?'Employee name':edit.kind==='Lead'?'Lead / company':'Title')}
<div className="grid">
{edit.kind==='Member'?hrCreate?<>{field('email','Invited account email','email')}{field('dept','Home department',hrDepartments)}{field('jobTitle','Job title')}<small>Team access. Only a founder can delegate group creation.</small></>:<AccessEditor {...{edit,E,auth}}/>:edit.kind==='Expense'?<>{field('date','Expense date','date')}{field('dept','Department',auth.scope)}{!['Project','Hiring'].includes(edit.kind)&&field('project','Project',data.filter(x=>x.kind==='Project'&&(!edit.client||x.client===edit.client)).map(x=>x.id))}{auth.founder&&edit.status===3&&field('quality','Founder rating / 5',['1','2','3','4','5'])}{field('category','Category')}{field('total','Amount (₹)','number')}{field('owner','Paid to')}</>:edit.kind==='Lead'?<>
{field('phone','Phone')}{field('email','Email','email')}{field('source','Lead source')}{field('queue','Sales queue',auth.lanes)}{field('stage','Pipeline stage',flowNames(auth,0,edit.stage))}{field('service','Service')}{field('total','Deal value (₹)','number')}{field('date','Next contact','date')}{field('time','Meeting','datetime-local')}{field('outcome','Follow-up status',flowNames(auth,1,edit.outcome))}{field('client','Linked client',clients.map(x=>x.id))}
{edit.phone&&<a href={'tel:'+edit.phone}>Call lead</a>}<LeadFields x={edit} {...{E,data,auth}}/>{edit.stage==='Won'&&<p>Saving a win creates a manager onboarding task.</p>}
</>:cl?<>{field('po','Client PO No.')}<ClientFields x={edit} {...{E,auth}} notify={A}/></>:<>
{edit.kind==='Hiring'?<>{field('group','Hiring group',Array.from(new Set([edit.group||'Other',...(data.find(x=>x.kind==='HiringConfig')?.groups||[]),...data.filter(x=>x.kind==='Hiring').map(x=>x.group||'Other')] )))}{field('stage','Funnel stage',Array.from(new Set([...hiringStages(data.find(x=>x.kind==='HiringConfig'),edit.group||'Other'),...(edit.stage?[edit.stage]:[])])))}{field('phone','Phone')}{field('email','Email','email')}</>:doc?field('type','Type',edit.gstBill||!tpl&&['Invoice','Payment follow-up'].includes(edit.type)?[edit.type]:options):field('kind','View',[...kinds.slice(0,4),'Project','Content'].filter(k=>k===edit.kind||level(auth,{...edit,kind:k})===2))}
{!tpl&&<>{edit.kind!=='Hiring'&&!!g.Clients&&field('client',t[13],clients.map(x=>x.id))}{field('owner','Responsible team member')}<datalist id="people">{owners.map(o=><option key={o}>{o}</option>)}</datalist>{edit.type!=='Invoice'&&<>{field('date',edit.type==='Payment follow-up'||follow(edit)?'Next follow-up':'Deadline','date')}{field('status','Status',edit.review==='Client approval'?[statuses[0],statuses[1],'Client approval',statuses[3]]:statuses)}{field('priority','Priority',['High','Medium','Low'])}</>}</>}
{resource?<>{field('dept','Department',auth.scope)}{field('link','File or folder URL','url')}{field('category','Document category')}{field('project','Project',data.filter(x=>x.kind==='Project').map(x=>x.id))}</>:doc?<>{!tpl&&<>{field('number','Document number')}{field('bill',mou?'Agreement date':'Bill date','date')}{!mou&&field('due','Due date','date')}</>}{field('po','PO number')}{!mou&&!edit.gstBill&&field('total','Total (₹)','number')}{invoice&&<>{field('billingName','Billed to / override client name')}{field('billingAddress','Billing address override')}{field('billingEmail','Billing email')}{field('billingPhone','Billing phone')}{field('website','Website')}{field('billingGST','Client GSTIN')}</>}</>:<>{field('dept','Department',auth.scope)}{!['Project','Hiring'].includes(edit.kind)&&field('project','Project',data.filter(x=>x.kind==='Project'&&(!edit.client||x.client===edit.client)).map(x=>x.id))}{auth.founder&&edit.status===3&&field('quality','Founder rating / 5',['1','2','3','4','5'])}{field('category','Category')}{field('deliverable','Deliverables / quantity')}{field('shoot','Shoot plan / location')}{field('time','Scheduled start · IST','datetime-local')}{!acceptsFinal(edit)&&field('approval','Approval',['Not required','Pending','Changes requested','Approved'])}{field('link','Reference / work link')}</>}
</>}</div>
{acceptsFinal(edit)&&data.some(x=>x.id===edit.id)&&<Review x={edit} {...{auth,save,busy,readonly}} client={client(edit.client)}/>}
{edit.handoff&&auth.boarding&&<button type="button" onClick={()=>{const c=clients.find(x=>x.lead===edit.handoff);if(c)E(c);else add('Client',0,{...edit.brief,lead:edit.handoff})}}>Open onboarding</button>}
{cl&&!!g.Tasks&&clients.some(c=>c.id===edit.id)&&<button type="button" onClick={()=>{E(null);open(2,0,edit.id)}}>Client projects & tasks · {data.filter(x=>x.kind==='Project'&&x.client===edit.id).length} projects</button>}
{cl&&g['Sales documents']===2&&clients.some(c=>c.id===edit.id)&&<button type="button" onClick={()=>add('Document',0,{type:'MOU',client:edit.id,title:'MOU · '+edit.title,notes:edit.discussion||'',mouTerms:data.find(x=>x.kind==='Template'&&x.type==='MOU')?.mouTerms})}>Draft MOU from client details</button>}
{edit.kind==='Lead'&&<div className="pills">{auth.boarding&&data.some(x=>x.id===edit.id&&x.stage==='Won')&&!clients.some(c=>c.lead===edit.id)&&<button type="button" onClick={()=>add('Client',0,{title:edit.title,phone:edit.phone,contact:edit.title,email:edit.email,deliverables:edit.service,lead:edit.id})}>Create client</button>}{g['Sales documents']===2&&<button type="button" onClick={()=>add('Document',0,{title:edit.title,type:'Quotation',bill:today,total:edit.total,client:edit.client||clients.find(x=>x.lead===edit.id)?.id,notes:edit.service})}>Draft quotation</button>}</div>}
{resource&&/^https?:\/\//i.test(edit.link||'')&&<a href={edit.link} target="_blank" rel="noreferrer">Open document</a>}
{edit.gstBill&&doc&&<><GstForm x={edit} E={E} tpl={tpl} exists={data.some(x=>x.id===edit.id)}/>{!tpl&&auth.founder&&edit.type==='Invoice draft'&&<button type="button" onClick={()=>E({...edit,type:'Invoice',signed:false})}>Approve as final invoice</button>}</>}
{doc&&!mou&&!edit.gstBill&&!resource&&<><div className="grid">{field('supplier','Agency address / GSTIN')}{field('tax','Tax %','number')}</div>
{(edit.lines||[]).map((l:any,i:number)=><div key={i} className="pills">{['Service','Qty','Rate'].map((k,j)=><input style={{width:j?'20%':'40%'}} aria-label={k} key={k} placeholder={k} type={j?'number':'text'} min={0} step="any" value={l[j]} onChange={e=>E({...edit,lines:edit.lines.map((a:any,n:number)=>n===i?a.map((b:any,h:number)=>h===j?e.target.value:b):a)})}/>)}<button type="button" onClick={()=>E({...edit,total:edit.lines.length===1?'':edit.total,lines:edit.lines.filter((_:any,n:number)=>n!==i)})}>×</button></div>)}
<div className="pills"><button type="button" onClick={()=>E({...edit,lines:[...(edit.lines||[]),['',1,0]]})}>Add service</button>{!tpl&&auth.founder&&edit.type==='Invoice draft'&&<button type="button" onClick={()=>E({...edit,type:'Invoice',signed:false})}>Approve as final invoice</button>}{!tpl&&['Quotation','Proforma invoice'].includes(edit.type)&&<button type="button" onClick={()=>add('Document',0,{...edit,id:crypto.randomUUID(),rev:0,number:'',bill:today,received:0,payments:[],signed:false,due:day(8),notes:edit.type==='Quotation'?terms:edit.notes,type:edit.type==='Quotation'?'Proforma invoice':auth.founder?'Invoice':'Invoice draft'})}>Convert to {edit.type==='Quotation'?'proforma':auth.founder?'invoice':'invoice draft'}</button>}</div></>}
{mou?<MouForm x={edit} c={mouClient} E={E} tpl={tpl}/>:field('notes',resource?'Document content':invoice?'Terms and conditions':doc?'Scope, terms & payment details':'Notes')}
{auth.founder&&!tpl&&edit.type==='Invoice'&&<Payments key={edit.id} x={edit} E={E} today={today} notify={A}/>}
{doc&&!tpl&&!mou&&<>{invoice?<Invoice x={edit} c={edit.billingSnapshot||client(edit.client)} E={E} auth={auth} notify={A}/>:<div className="paper"><h3>Let’s Go. Digitals · {edit.type}</h3>{edit.supplier}<hr/><b>{client(edit.client)?.title}</b><br/>{client(edit.client)?.address} {client(edit.client)?.gst}<br/>{edit.title}<br/>{edit.number&&'No. '+edit.number} {edit.po&&' PO '+edit.po} {edit.bill&&' Billed '+edit.bill} {edit.due&&' Due '+edit.due}<hr/>{edit.lines?.map((l:any,i:number)=><p key={i}>{l[0]} · {l[1]} × {money(+l[2])} = {money(l[1]*l[2])}</p>)}{!!edit.lines?.length&&<>Subtotal {money(subtotal)} · Tax {edit.tax||0}% {money(edit.total-subtotal)}</>}<p>{message}</p>{edit.total&&'Total '+money(+edit.total)+(edit.type==='Invoice'?'   Received '+money(+edit.received||0)+'   Remaining '+money(balance(edit)):'')}</div>}
<div className="line"><button type="button" onClick={()=>window.print()}>Print / PDF</button><button type="button" onClick={()=>navigator.clipboard.writeText(message||'').then(()=>A('Copied')).catch(()=>A('Select the text to copy manually'))}>Copy text</button>
{auth.founder&&edit.type==='Invoice'&&data.some(x=>x.id==edit.id)&&<button type="button" onClick={()=>add('Document',0,{...edit,id:crypto.randomUUID(),rev:0,title:'Follow up '+(edit.number||edit.title),date:today,bill:today,status:0,type:types[3],gstBill:false,notes:data.find(x=>x.kind=='Template'&&x.type==types[3])?.notes||''})}>Create reminder</button>}</div></>}
</fieldset>{mou&&<MouPreview x={edit} c={mouClient} tpl={tpl}/>}<div className="line actions">{auth.founder&&edit.email!==auth.email&&!(edit.type==='Invoice'&&+edit.received>0)&&data.some(x=>x.id==edit.id)&&<button type="button" className="High" onClick={()=>{if(cl&&data.some(x=>x.client==edit.id))return A('Reassign linked records first.');if(confirm('Delete this record?')){if(cl)go(0);save({...edit,deleted:true})}}}>Delete</button>}<button className="push" type="button" onClick={back}>{t[19]}</button>{!readonly&&<button className="primary" disabled={busy}>{t[18]}</button>}</div></form></div>}
{error&&<button className="toast" onClick={()=>A('')}>{error}<X/></button>}</div></MyID>}
