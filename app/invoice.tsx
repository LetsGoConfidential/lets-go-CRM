'use client'
import {api} from './api'
import {useState,useEffect,useMemo} from 'react'
import {issue} from './gst'
import {download,sheets,amount,cents,inr,remaining,paymentState} from './billing'
export function Invoice({x,c,E,auth,notify}:any){
 const [img,I]=useState<any>(null),[busy,B]=useState(false),[failure,F]=useState(false)
 useEffect(()=>{api('/letterhead',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(I).catch(()=>F(true))},[])
 const pages=useMemo(()=>img?sheets(x,c,img).map(s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)):[],[x,c,img])
 const valid=!issue(x)&&x.number?.trim()&&x.bill&&x.due>=x.bill&&(c||x.billingName?.trim())&&amount(x)>0&&!x.lines?.some((l:any)=>!l[0]?.trim()||!(+l[1]>0)||!(+l[2]>=0))
 return <>{auth.founder&&<label className="check"><input type="checkbox" checked={!!x.signed} onChange={e=>E({...x,signed:e.target.checked})}/>Include authorised signature on this document</label>}
 <div className="paper official">{failure?'Letterhead unavailable. Reopen to retry.':!img?'Loading official format…':pages.map((p,i)=><img key={i} alt={'Invoice preview '+(i+1)} src={p}/>)}</div>
 {!valid&&<p>Add client, number, dates and services or total to export.</p>}
 <button type="button" className="primary" disabled={busy||!pages.length||!valid} onClick={async()=>{B(true);try{await download(pages,(x.gstBill?'LetsGo_GST_':'LetsGo_')+x.type+'_'+x.number.replace(/[^a-z0-9-]/gi,'_'),!!x.gstBill)}catch{notify('PDF unavailable. Use Print / PDF instead.')}finally{B(false)}}}>{busy?'Preparing PDF…':'Download PDF'}</button></>
}
export function Payments({x,E,today,notify}:any){
 const [mode,M]=useState(''),[date,D]=useState(today),[ref,R]=useState(''),[value,V]=useState('')
 const due=remaining(x)
 function record(n:number){
 if(!mode||!date||date>today||!(cents(n)>0)||cents(n)>cents(due))return notify('Select Online or Offline, a valid payment date and an amount within the balance.')
 E({...x,payments:[...(x.payments||[]),{date,mode,ref,amount:cents(n)/100}],received:(cents(x.received)+cents(n))/100})
 R('');V('')
 }
 return <div className="settle"><h3>{paymentState(x)} · {inr(due)} remaining</h3>
 <p>Received {inr(+x.received||0)} of {inr(amount(x))}</p>
 {x.payments?.map((p:any,i:number)=><p key={i}>{p.date} · {p.mode} · {inr(+p.amount)} {p.ref}</p>)}
 {due>0&&<><div className="grid"><label>Payment mode<select value={mode} onChange={e=>M(e.target.value)}><option value="">Choose mode</option><option>Online</option><option>Offline</option></select></label><label>Received on<input type="date" max={today} value={date} onChange={e=>D(e.target.value)}/></label>
 <label>Reference / receipt<input value={ref} onChange={e=>R(e.target.value)}/></label><label>Partial amount (₹)<input type="number" min="0" step=".01" value={value} onChange={e=>V(e.target.value)}/></label></div>
 <div className="pills"><button type="button" onClick={()=>record(+value)}>Add partial payment</button><button type="button" className="primary" onClick={()=>record(due)}>Mark as paid</button></div></>}
 <small>Save to confirm payments. Cancel discards unsaved changes.</small></div>
}
