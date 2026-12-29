'use client'
import {usePages} from './pages'
import {useState} from 'react'
import {Wallet,Coins,Activity,ArrowUpRight,ArrowDownRight,Minus,CalendarDays,CheckCheck,Clock3,ScanEye,ChartNoAxesCombined} from 'lucide-react'
import {plus,range} from './ops'

const label=(s:string)=>new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
const count=(xs:any[],k:string,a:string,b:string)=>xs.filter(x=>x[k]&&x[k].slice(0,10)>=a&&x[k].slice(0,10)<=b).length
export function Trends({tasks,period,today,dep,D,departments,department,person,setPerson,auth,E,invoices,expenses,leads}:any){
 const [point,setPoint]=useState('')
 const [lo,hi]=range(today,period)
 const last=plus(lo,-1),prev=range(last,period)[0]
 const days=Math.min(Date.parse(today)-Date.parse(lo),Date.parse(last)-Date.parse(prev))/86400000
 const end=plus(lo,days),before=plus(prev,days)
 const team=tasks.filter((x:any)=>!dep||department(x)===dep)
 const owners=Array.from(new Set<string>(team.map((x:any)=>x.owner||'Unassigned'))).sort()
 const xs=team.filter((x:any)=>!person||(x.owner||'Unassigned')===person)
 const done=xs.filter((x:any)=>x.status===3&&x.done)
 const due=xs.filter((x:any)=>x.date>=lo&&x.date<=hi)
 const complete=due.filter((x:any)=>x.status===3).length
 const current=count(done,'done',lo,end),previous=count(done,'done',prev,before)
 const delta=current-previous,Arrow=delta>0?ArrowUpRight:delta<0?ArrowDownRight:Minus
 const monthly=['6 Month','Yearly'].includes(period)
 const bins:{a:string,b:string,tick:string,total:number,finished:number}[]=[]
 for(let a=lo;a<=hi;){
 const b=monthly?range(a,'Monthly')[1]:a
 const date=new Date(a)
 const tick=monthly?date.toLocaleString('en-GB',{month:'short',timeZone:'UTC'}):period==='Weekly'?date.toLocaleString('en-GB',{weekday:'short',timeZone:'UTC'}):period==='Today'?label(a):String(date.getUTCDate())
 bins.push({a,b,tick,total:count(xs,'date',a,b),finished:count(done,'done',a,b)})
 a=plus(b,1)
 }
 const top=Math.max(1,...bins.flatMap(b=>[b.total,b.finished]))
 const selected=bins.find(b=>point===b.a)||bins.find(b=>b.a<=today&&b.b>=today)!
 const cards=[['Due',due.length,CalendarDays,'var(--blue)'],['Overdue',due.filter((x:any)=>x.status!==3&&x.date<today).length,Clock3,'var(--accent)'],['In review',due.filter((x:any)=>x.status===2).length,ScanEye,'#9376e5'],['Done of due',complete,CheckCheck,'var(--green)']] as const
 const amount=(items:any[],date:string,a:string,b:string,key='total')=>items.reduce((n:number,x:any)=>x[date]>=a&&x[date]<=b?n+Number(x[key]||0):n,0)
 const fmt=(n:number)=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:0})
 const finance=(a:string,b:string)=>{
 const bills=invoices.map((x:any)=>({...x,issued:x.bill||x.date,balance:Math.max(0,Number(x.total||0)-Number(x.received||0))}))
 const billed=amount(bills,'issued',a,b)
 return [billed,amount(bills,'issued',a,b,'balance'),amount(leads,'created',a,b),billed-amount(expenses,'date',a,b)]
 }
 const old=finance(prev,before),now=finance(lo,end)
 const sales=bins.map(b=>amount(leads,'created',lo,b.b>today?today:b.b))
 const peak=Math.max(1,...sales)
 const attention=xs.filter((x:any)=>x.status!==3&&(x.date&&x.date<today||x.status===2||x.date&&x.date<=plus(today,2))).sort((a:any,b:any)=>(a.date||'').localeCompare(b.date||''))
 const paging=usePages(attention,attention.map((x:any)=>x.id).join(','))
 const recent=xs.flatMap((x:any)=>(x.events||[]).filter((e:any)=>e.at.slice(0,10)>=lo&&e.at.slice(0,10)<=hi).map((e:any)=>({...e,x}))).sort((a:any,b:any)=>b.at.localeCompare(a.at)).slice(0,4)
 const [expanded,expand]=useState(false)
 const overall=!person&&!dep
 return <div className="analytics">
 <div className="scope503"><strong><ChartNoAxesCombined size={19}/>{person||dep||(auth.founder?'Agency performance':'My workspace')}</strong>
 <select aria-label="Performance department" value={dep} onChange={e=>{D(e.target.value);setPerson('')}}><option value="">All departments</option>{departments.map((k:string)=><option key={k}>{k}</option>)}</select>
 <select aria-label="Performance employee" value={person} onChange={e=>setPerson(e.target.value)}><option value="">All employees</option>{owners.map(k=><option key={k}>{k}</option>)}</select></div>
 {overall&&auth.founder&&<><div className="stat503">{['Invoiced','Receivables','New open pipeline','Billed less expenses'].map((title,i)=>{
 const diff=now[i]-old[i],Icon=[Wallet,Coins,Activity,ArrowUpRight][i]
 return <div key={title}><i style={{color:['var(--accent)','var(--accent)','var(--accent)','var(--accent)'][i]}}><Icon size={18}/></i><span>{title}</span><b>{fmt(now[i])}</b>
 <small title={fmt(old[i])+' · '+prev+' – '+before}><em style={{color:diff===0?'var(--muted)':(i===1?diff<0:diff>0)?'var(--green)':'#d78227'}}>{diff>0?'↗':diff<0?'↘':'–'} {old[i]?Math.abs(diff*100/old[i]).toFixed(1)+'%':diff?'New':'No change'}</em></small></div>})}</div>
 <small>Agency · {lo} – {end} compared with {prev} – {before} · Current balances on invoices issued in each window</small></>}
 <div className="stat503">{cards.map(([title,value,Icon,color])=><div key={title}><i style={{color}}><Icon size={19}/></i><span>{title}</span><b>{value}</b></div>)}</div>
 <div className="chart503"><div className="plot503">
 <div className="scope503"><strong>Delivery trend</strong><small>● Due</small><small style={{color:'var(--green)'}}>● Completed</small></div>
 <div className="axis503"><span>{top}</span><span>0</span><div className="bars503">
 <Curve values={bins.map(b=>120-114*b.total/top)} id="due503" color="var(--accent)"/>
 <Curve slots={bins.length} values={bins.filter(b=>b.a<=today).map(b=>120-114*b.finished/top)} id="done503" color="var(--green)" fill={false}/>
 {bins.map((b,i)=><button key={b.a} aria-label={label(b.a)+' · '+b.total+' due, '+b.finished+' completed'} aria-pressed={b===selected} onMouseEnter={()=>setPoint(b.a)} onFocus={()=>setPoint(b.a)} onClick={()=>setPoint(b.a)}>

 <small>{period==='Monthly'&&i%5!==0?'':b.tick}</small></button>)}</div></div>
 <small>{label(selected.a)}{monthly?' – '+label(selected.b):''} · {selected.total} due · {selected.a>today?'Upcoming':selected.finished+' completed'}</small>
 </div><div className="summary503"><small>Completed by finish date</small><strong>{count(done,'done',lo,today)}</strong>
 <span style={{color:delta<0?'var(--accent)':delta?'var(--green)':'var(--muted)'}}><Arrow size={17}/>{previous?Math.abs(delta*100/previous).toFixed(1)+'%':delta?'+'+delta+' tasks':'No change'}</span>
 <small>{lo} – {end} · {current}<br/>vs {prev} – {before} · {previous}</small>
 <small>Deadline completion · {due.length?Math.round(complete*100/due.length)+'%':'—'}</small>
 <progress value={complete} max={due.length||1}/></div></div>
 {attention.length>0&&<div className="feed503"><div className="scope503"><strong>⚠ Needs your attention · {attention.length}</strong>{attention.length>3&&<button onClick={()=>expand(!expanded)}>{expanded?'Show less':'View all →'}</button>}</div><small>Open deadlines through {label(plus(today,2))} and reviews · All dates</small>
 {(expanded?paging.part:attention.slice(0,3)).map((x:any)=><button key={x.id} onClick={()=>E(x)}><i style={{color:x.date&&x.date<today?'#db5656':'#5085ef'}}>●</i><span>{x.title}<small>{x.owner||'Unassigned'} · {x.date&&x.date<today?'Overdue':x.status===2?'In review':'Due soon'} {x.date}</small></span>↗</button>)}{expanded&&paging.pager}</div>}
 {overall&&auth.sales&&<div className="feed503"><strong>Sales snapshot · {fmt(sales.at(-1)||0)}</strong><br/><small>Current value of open leads created since {lo} · Cumulative</small>
 <div className="axis503"><span>{fmt(Math.max(...sales))}</span><span>₹0</span><div className="bars503"><Curve slots={bins.length} values={sales.filter((_,i)=>bins[i].a<=today).map(v=>120-v*114/peak)} id="sales503" color="var(--accent)"/>
 {bins.map((b,i)=><button key={b.a} title={label(b.a)+' · '+fmt(sales[i])} onClick={()=>setPoint(b.a)} onMouseEnter={()=>setPoint(b.a)}><small>{period==='Monthly'&&i%5!==0?'':b.tick}</small></button>)}</div></div>
 <small>{label(selected.a)} · {selected.a>today?'Upcoming':fmt(sales[bins.indexOf(selected)])}</small></div>}
 {recent.length>0&&<div className="feed503"><strong>Recent activity</strong>{recent.map((e:any,i:number)=><button key={i} onClick={()=>E(e.x)}><i>{e.by?.slice(0,2)}</i><span>{e.by} · {e.action} · {e.x.title}<small>{e.at.replace('T',' ')}</small></span>↗</button>)}</div>}
 {!due.length&&!count(done,'done',lo,today)&&<small>No deadlines or recorded completions in this selection.</small>}
 </div>
}

function Curve({values,id,color,fill=true,slots=values.length}:{slots?:number,values:number[],id:string,color:string,fill?:boolean}){
 if(!values.length||!values.some(y=>y<120))return null
 const step=1000/slots
 let path='M'+step/2+' '+values[0]
 values.slice(1).forEach((v,i)=>{const m=step*(i+1);path+=' C'+m+' '+values[i]+' '+m+' '+v+' '+(m+step/2)+' '+v})
 return <svg aria-hidden="true" viewBox="0 0 1000 120" preserveAspectRatio="none">
 <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity=".21"/><stop offset="1" stopColor={color} stopOpacity=".01"/></linearGradient></defs>
 {fill&&<path d={path+' L'+(1000-step/2)+' 120 L'+step/2+' 120 Z'} fill={'url(#'+id+')'}/>}
 <path d={path} fill="none" strokeWidth="2.6" vectorEffect="non-scaling-stroke" stroke={color}/>
 {values.map((v,i)=><circle key={i} cx={step*(i+.5)} cy={v} r={values.length===1?5:2.5} fill={color}/>)}</svg>
}
