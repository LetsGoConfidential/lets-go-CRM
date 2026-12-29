import {useState} from 'react'
import {api} from './api'
import {valid,defaults} from './pipeline'
export function Palette(){
 const [id,set]=useState(()=>typeof window==='undefined'?'red':localStorage.lgPalette||'red')
 return <><h3>Colour theme</h3><div className="palettes">{['Black & Red','Original · Navy & Orange','Black & Green'].map((label,i)=>{
 const v=['red','classic','green'][i]
 return <button key={v} aria-pressed={id===v} onClick={()=>{localStorage.lgPalette=v;set(v);window.dispatchEvent(new Event('lg-theme'))}}><i style={{background:'linear-gradient(120deg,'+(i===1?'#14203b':'black')+' 50%, '+['#fa2437','#ff662f','#18c68a'][i]+' 50%)'}}/>0{i+1}　{label}{id===v?'  ✓':''}</button>
 })}</div><small>Saved on this device</small></>
}
export function Tag({a,i,n,label}:{a:any,i:number,n:string,label?:string}){
 const color=(a.flow?.live||defaults)[i].find((x:any)=>x.name===n)?.color||'#999999'
 return <span className="flowTag" style={{'--tag':color} as any}>{label||n}</span>
}
export function Editor({c,refresh}:any){
 const [list,set]=useState(c.pending?.list||c.live),[msg,M]=useState(''),[busy,B]=useState(false)
 async function save(action:string){
 B(true)
 try{const res=await api('/flow',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,rev:c.rev,list})})
 if(!res.ok)M((await res.json() as any).error||'Refresh and retry.')
 else await refresh()}catch{M('Check your connection and refresh.')}finally{B(false)}
 }
 return <div className="tile flowEdit"><h3>Sales & CRM · Follow-up settings</h3>
 <p>{c.pending?'Awaiting approval · Submitted by '+c.pending.by:c.approve?'Publishing updates the flow for the whole sales team.':'The Founder or Sales Head must approve your changes.'} Existing leads keep retired labels. New, Won and Lost are required for automation.</p>
 {['Pipeline stages','Follow-up & call outcomes','Next contact colours'].map((title,i)=>{
 const rows=list[i],update=(l:any)=>set(list.map((x:any,j:number)=>i===j?l:x))
 return <fieldset key={i} disabled={!!c.pending||busy}><legend>{title}</legend>
 {rows.map((r:any,j:number)=>{
 const patch=(x:any)=>update(rows.map((v:any,k:number)=>j===k?{...v,...x}:v))
 const fixed=i===2||i===0&&['New','Won','Lost'].includes(r.name)&&c.live[0].some((v:any)=>v.name===r.name)&&list[0].findIndex((v:any)=>v.name===r.name)===j
 return <div className="flowRow" key={j}><input type="color" aria-label={r.name+' colour'} value={r.color} onChange={e=>patch({color:e.target.value})}/><input aria-label={title+' '+(j+1)} maxLength={32} readOnly={fixed} value={r.name} onChange={e=>patch({name:e.target.value})}/>
 {!fixed&&<button aria-label={'Remove '+r.name} onClick={()=>update(rows.filter((_:any,k:number)=>j!==k))}>×</button>}</div>})}
 {i<2&&rows.length<32&&<button onClick={()=>update([...rows,{name:'',color:'#53baff'}])}>+ Add option</button>}</fieldset>})}
 {c.pending&&<details><summary>Compare with active options</summary>{c.live.map((l:any,i:number)=><p key={i}>{l.map((r:any)=><Tag key={r.name} a={{flow:c}} i={i} n={r.name}/>)}</p>)}</details>}
 {!valid(list)&&<p>Use unique names without blank spaces at either end. Keep New, Won and Lost.</p>}
 <div className="choices">{c.pending?c.approve&&<><button disabled={busy} className="primary" onClick={()=>save('approve')}>Approve & publish</button><button disabled={busy} onClick={()=>save('reject')}>Reject</button></>:<><button className="primary" disabled={busy||!valid(list)||JSON.stringify(list)===JSON.stringify(c.live)} onClick={()=>save(c.approve?'publish':'submit')}>{c.approve?'Publish changes':'Submit for approval'}</button><button onClick={()=>set(c.live)}>Undo edits</button></>}</div>{msg}</div>
}
