import {gstCalc,breakdown,issue,nextBill} from './gst'
import {inr} from './billing'
export default function GstForm({x,E,tpl,exists}:any){
 const t=gstCalc(x),p=breakdown(x)
 function field(key:string,label:string,n=false){return <label>{label}<input type={n?'number':'text'} min={n?0:undefined} step={n?'.01':undefined} value={x[key]??''} onChange={e=>E({...x,[key]:e.target.value})}/></label>}
 function rows(key:string,name:string,unit:string){
 const a=x[key]||[]
 return <div><h4>{name}</h4>{a.map((r:any,i:number)=><div className="gstrow" key={i}>{[name,unit].map((title,j)=><input key={j} placeholder={title} aria-label={title} type={j&&key==='milestones'?'number':'text'} step="any" value={r[j]} onChange={e=>E({...x,[key]:a.map((v:any,k:number)=>i===k?j?[v[0],e.target.value]:[e.target.value,v[1]]:v)})}/>)}<button type="button" aria-label={'Remove '+name} onClick={()=>E({...x,[key]:a.filter((_:any,k:number)=>k!==i)})}>×</button></div>)}<button type="button" onClick={()=>E({...x,[key]:[...a,['','']]})}>+ Add {name.toLowerCase()}</button></div>
 }
 return <div className="settle"><h3>GST billing</h3>
 {exists&&!tpl&&x.bill&&<button type="button" onClick={()=>E(nextBill(x))}>Create next month’s copy</button>}
 <p>Check the client, tax split, dates and late-payment terms before issuing.</p>
 <div className="grid"><label>Tax split<select value={x.igst?'i':'s'} onChange={e=>E({...x,igst:e.target.value==='i'})}><option value="s">CGST + SGST</option><option value="i">IGST</option></select></label>
 {field('rateGST','GST rate (%)',true)}
 <label>Amount basis<select value={x.exclusive?'e':'i'} onChange={e=>E({...x,exclusive:e.target.value==='e'})}><option value="i">Including GST</option><option value="e">Before GST</option></select></label>
 {field('gstAmount',x.exclusive?'Taxable value (₹)':'Invoice total (₹)',true)}
 {field('sac','SAC / service code')}{field('place','Place of supply')}{!tpl&&field('pan','Client PAN')}{field('period','Billing period')}</div>
 <p>Taxable {inr(t.base)} · {x.igst?'IGST':'CGST and SGST each'} {inr(t.part)} · Rounding {inr(t.round)}</p><strong>Invoice total {inr(t.gross)}</strong>
 {rows('serviceRows','Service item','Quantity')}
 {!tpl&&<><h4>Project payment summary</h4><p>Leave project value blank for a standalone monthly bill. Earlier receipts are for the summary only.</p>
 <div className="grid">{field('contract','Project incl. GST (₹)',true)}{field('prior','Total received before (₹)',true)}{field('lastNumber','Last invoice no.')}{field('lastPaid','Last receipt (₹)',true)}</div>
 <p>Before {inr(p.before)} · After {inr(p.after)}</p></>}
 {rows('milestones','Milestone','%')}<p>Applied in order. Remove all milestones to omit this section.</p>
 {rows('scopeRows','Project scope','Quantity')}<p>Leave empty to reuse service items.</p>
 {!tpl&&issue(x)&&<p role="alert">{issue(x)}</p>}</div>
}
