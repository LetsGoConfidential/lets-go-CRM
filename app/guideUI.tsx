'use client'
import {useEffect,useRef,useState} from 'react'
import {ChevronRight,Search,BookOpen,Maximize2,X,ArrowRight,PlayCircle,HelpCircle,Globe2} from 'lucide-react'
import {api} from './api'
import Hub,{areas} from './hub'
import {Calendar,ClientsView} from './planner'
import {Review} from './reviewUI'
import {TaskFunnel} from './funnel'
import {Hiring,Overview} from './operations'
import {AccessEditor,Theme} from './settings'
import {Palette} from './preferences'
import {Navigation} from './navigation'
import Sales,{Resources} from './sales'
import Universe from './universe'
import Desk from './desk'
import {ist} from './ops'
import {personal} from './hrfields'
import {defaults} from './pipeline'
import {useView} from './navigation'

type Topic={key:string,title:string,category:string,area:number,view:number,steps:string[],departments:string[],tour:boolean}
const noop=()=>{}
export function SampleScreen({topic,user}:any){
 const date=ist().slice(0,10),client={kind:'Client',id:'example',title:'Example Studio',contact:'Client team',onboard:date}
 const member={kind:'Member',id:'member',title:'Asha',role:'Team',dept:'Design',os:'01'}
 const rows=['Campaign script','Launch artwork','Product reel','Story layout','Event photos'].map((title,i)=>({id:'demo'+i,kind:'Task',title,date,dept:user.dept,client:client.id,owner:'Asha',status:[0,1,2,2,3][i],review:i===3?'Client approval':undefined}))
 const auth={...user,briefs:[],name:'Asha',email:'demo@example.invalid',self:'demo',primary:false,team:[],flow:{live:defaults},desk:{ops:user.desk.ops,manage:user.desk.manage,groups:[],directory:[{title:'Asha',id:'demo',ops:true},{title:'Dev',id:'dev'}],channels:{agency:['Asha','Dev'],work:['Asha']},weeks:[],goals:[],stats:[],roster:[],messages:[{id:'m',by:'Dev',dept:'Design',at:date+'T10:00',type:'agency',text:'The launch artwork is ready for review.'}]}}
 const data:any[]=[client,member,...rows,{id:'lead',kind:'Lead',title:'Launch enquiry',stage:'New',date,owner:'Asha',queue:'Sales'}]
 const props={auth,data,client:()=>client,today:date,q:'',add:noop,open:noop,E:noop,refresh:noop,save:noop}
 const k=topic.key
 if(k==='chat'||k==='groups')return <Universe {...props}/>
 if(k==='sales'||k==='import'||k==='targets')return <Sales {...props} v={k==='targets'?2:0} group=""/>
 if(k==='finance'||k==='reports'||k==='home')return <Hub {...props} area={topic.area}/>
 if(k==='preview'||k==='projects'||k.startsWith('dept-'))return <Overview {...props} preview={k==='preview'}/>
 if(k==='hiring')return <Hiring {...props}/>
 if(k==='clients')return <ClientsView {...props} tab="Work tracker"/>
 if(k==='calendar')return <Calendar {...props}/>
 if(k==='growth'||k==='idea'||k==='complaint')return <Desk {...props} clients={[client]} v={topic.view}/>
 if(k==='upload'||k==='review')return <Review auth={auth} client={client} x={{...rows[2],rev:2,...(k==='review'?{review:'Manager review',versions:[{by:'Asha',at:date+'T11:00',history:[],note:'Final cut · 30 seconds'}]}:{})}}/>
 if(k==='access'||k==='people')return <AccessEditor auth={auth} edit={member} E={noop}/>
 if(k==='settings')return <div className="tile"><h3>Appearance</h3><Theme/><Palette/></div>
 if(k==='joining')return <div className="tile"><h3>Personal details & appointment</h3><div className="grid">{Object.values(personal).slice(0,6).map(label=><label key={label}>{label}<input readOnly/></label>)}</div></div>
 if(k==='templates'||k==='docs')return <div className="tile"><h3>{areas[2]} / {k==='docs'?'Documents':'Templates'}</h3><Resources {...props}/><div className="pills">{(auth.grants.Documents?['Client document','Team document']:['Quotation','MOU']).map(t=><button key={t}>{t}</button>)}</div></div>
 if(k==='archive')return <div className="tile"><h3>Backups & Google Drive</h3><p>Last snapshot · {date}</p><button>Run archive & sync</button></div>
 if(k==='support')return <div className="tile"><h3>Help & Support</h3><input placeholder="Search by task, problem or department"/><div className="pills"><button>All departments</button><button>Replay tour</button></div></div>
 return <div className="hub"><div className="pills"><button>List</button><button className="chosen">Board</button></div><TaskFunnel {...props} part={rows} rows={rows}/></div>
}
// Capture only the isolated, non-interactive example. No workspace records or chat history are copied.
function Screen({topic,user}:any){
 const ref=useRef<HTMLDivElement>(null),[picture,P]=useState(''),[zoom,Z]=useState(false)
 const w=topic.key==='tasks'?1440:900
 useEffect(()=>{
 const node=ref.current
 if(!node)return
 let disposed=false
 const frame=requestAnimationFrame(()=>{
 try{
 const clone=node.cloneNode(true) as HTMLElement
 const h=Math.min(Math.max(node.scrollHeight,140),630)
 const css=Array.from(document.styleSheets).map(sheet=>{try{return Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\n')}catch{return ''}}).join('\n')
 const html=document.createElement('div'),style=document.createElement('style')
 style.textContent=css.replace(/url\([^)]+\)/g,'none')+'\n.demo504{background:var(--bg);color:var(--ink);font:16px Arial,sans-serif;padding:20px;box-sizing:border-box}.demo504 section{padding:6px;margin:0}.demo504 .salesLane{min-width:0}.demo504 *{animation:none!important}'
 html.appendChild(style);html.appendChild(clone)
 const svg='<svg xmlns="http://www.w3.org/2000/svg" data-theme="'+(document.documentElement.dataset.theme||'dark')+'" data-palette="'+(document.documentElement.dataset.palette||'red')+'" width="'+w+'" height="'+h+'"><foreignObject width="100%" height="100%">'+new XMLSerializer().serializeToString(html)+'</foreignObject></svg>'
 const img=new Image()
 img.onload=()=>{if(disposed)return;try{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d')?.drawImage(img,0,0);P(c.toDataURL('image/png'))}catch{P(img.src)}}
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 }catch{}
 })
 return()=>{disposed=true;cancelAnimationFrame(frame)}
 },[topic.key])
 return <div className={'guideShot504 '+(zoom?'zoom':'')}>
 <div className="line"><small>Screen guide · sample data</small><button className="push" aria-label={zoom?'Close preview':'Enlarge preview'} onClick={()=>Z(!zoom)}>{zoom?<X size={16}/>:<Maximize2 size={16}/>}</button></div>
 {picture&&<img src={picture} alt={topic.title+' example screen'}/>}
 <div className={picture?'shotSource504':'shotFallback504'} inert><div className="demo504" ref={ref} style={{width:w}}>
 <Navigation.Provider value={{state:{},push:noop}}><SampleScreen topic={topic} user={user}/></Navigation.Provider>
 </div></div></div>
}
function useTopics(a:any,enabled:boolean){
 const [items,T]=useState<Topic[]>([]),[error,A]=useState(false),[n,N]=useState(0)
 const key=JSON.stringify([a.self,a.role,a.scope,a.grants,a.desk?.ops])
 useEffect(()=>{
 if(!enabled)return
 let ok=true;A(false);T([])
 api('/guide').then(r=>{if(!r.ok)throw Error();return r.json() as Promise<Topic[]>}).then(rows=>{if(ok)T(rows)}).catch(()=>{if(ok)A(true)})
 return()=>{ok=false}
 },[enabled,key,n])
 return {items,wait:error?<button onClick={()=>N(n+1)}>Reload guide</button>:<p>Loading your guide…</p>}
}
export function Tour({auth,replay,close}:any){
 const [i,I]=useState(0),[dismissed,D]=useState(false)
 const active=replay||auth.showTour&&!dismissed
 const {items,wait}=useTopics(auth,active)
 const pages=items.filter(x=>x.tour||['projects','hiring','finance','reports','access','support','clients'].includes(x.key)||x.key==='dept-'+auth.dept),topic=pages[i]||pages[0]
 useEffect(()=>{if(active)I(0)},[active])
 if(!active)return null
 const finish=async()=>{D(true);close();I(0);try{await api('/guide',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})}catch{}}
 return <div className="tourShade504"><div className="tour504" role="dialog" aria-modal="true" aria-label="Workspace tour">
 <div className="line"><i className="brandMark"/><small>Workspace tour</small><button className="push" onClick={finish}>Skip tour</button></div>
 {!topic?wait:<><progress max={pages.length} value={i+1}/><small>{i+1} / {pages.length} · {areas[topic.area]}</small>
 <h2>{topic.title}</h2><ol>{topic.steps.map(s=><li key={s}>{s}</li>)}</ol>
 <p>Replay this tour anytime from Help & Support.</p>
 <div className="pills"><button disabled={!i} onClick={()=>I(i-1)}>Back</button><button className="primary push" onClick={()=>i+1<pages.length?I(i+1):finish()}>{i+1<pages.length?'Next':'Start working'}<ArrowRight size={16}/></button></div></>}
 </div></div>
}
export default function Help({auth,open,replay,q}:any){
 const {items,wait}=useTopics(auth,true)
 const [search,S]=useView('guideQuery',''),[dept,D]=useView('guideDept',''),[key,K]=useView('guideKey','home')
 const words=(search+' '+q).trim().toLowerCase().split(/\s+/)
 const results=items.filter(t=>(!dept||!t.departments.length||t.departments.includes(dept))&&words.every((word:string)=>[t.category,t.title,...t.steps,...t.departments,areas[t.area]].join(' ').toLowerCase().includes(word)))
 const topic=results.find(t=>t.key===key)||results[0]
 return <section className="hub guide504"><div className="pills"><h1>Help & Support</h1><button className="push" onClick={replay}><PlayCircle size={16}/>Replay tour</button></div>
 <div className="pills"><label className="searchGuide504"><Search size={17}/><input type="search" placeholder="Search by task, problem or department" value={search} onChange={e=>S(e.target.value)}/></label><select value={dept} onChange={e=>D(e.target.value)} aria-label="Help department"><option value="">All my departments</option>{auth.scope.map((d:string)=><option key={d}>{d}</option>)}</select></div>
 <div className="guideLayout504"><div className="guideNav504">{!items.length?wait:!results.length?<p>No matches. Clear the search and check your filters.</p>:Array.from(new Set(results.map(t=>t.category))).map(k=><div key={k}><h4>{k}</h4>{results.filter(t=>t.category===k).map(t=><button key={t.key} className={t===topic?'chosen':''} onClick={()=>K(t.key)}>{t.title}<ChevronRight size={14}/></button>)}</div>)}</div>
 <div className="guideBody504">{topic&&<><small><BookOpen size={15}/> {areas[topic.area]} / {topic.category}</small><h2>{topic.title}</h2><ol>{topic.steps.map(s=><li key={s}>{s}</li>)}</ol>
 {topic.area!==9&&<button className="primary" onClick={()=>open(topic.area,topic.view)}>Open {areas[topic.area]} <ArrowRight size={16}/></button>}
 <Screen key={topic.key} topic={topic} user={auth}/></>}
 <h3>Still need help?</h3><div className="pills"><button onClick={()=>open(8)}><Globe2 size={16}/>Ask your team</button><button onClick={()=>open(2,12)}><HelpCircle size={16}/>Private complaint</button></div>
 </div></div></section>
}
