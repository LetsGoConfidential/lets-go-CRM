'use client'
import {useState} from 'react'
import {api} from '../api'

export function PastChats(){
 const [state,Set]=useState<any>({}),[query,Q]=useState(''),[room,G]=useState(''),[start,S]=useState(''),[end,E]=useState(''),[busy,B]=useState(false)
 async function find(page:number){
  B(true)
  try{
   const params=new URLSearchParams({chat:'1',q:query,room,start,end,page:String(page)})
   const response=await api('/archive?'+params)
   if(!response.ok)throw Error()
   Set(await response.json())
  }catch{Set({error:'Archive unavailable. Retry.'})}finally{B(false)}
 }
 return <details className="tile" onToggle={e=>{if(e.currentTarget.open&&!state.groups&&!busy)find(0)}}>
 <summary>Universe · Archived messages and files</summary>
 <p>Messages appear here after their first anniversary. Only the primary founder can open this archive.</p>
 <form className="pills" onSubmit={e=>{e.preventDefault();find(0)}}>
 <select value={room} aria-label="Archived group" onChange={e=>G(e.target.value)}><option value="">All groups</option>
 {state.groups?.map((g:any)=><option key={g.id} value={g.id}>{g.title}</option>)}</select>
 <input type="search" aria-label="Search older messages" placeholder="Name, department, message or file" value={query} onChange={e=>Q(e.target.value)}/>
 <label>From <input type="date" value={start} onChange={e=>S(e.target.value)}/></label>
 <label>To <input min={start} type="date" value={end} onChange={e=>E(e.target.value)}/></label>
 <button disabled={busy}>Search archive</button></form>
 {state.error&&<p role="alert">{state.error}</p>}
 {state.items?.map((x:any)=><div className="tile" key={x.id}><small>{x.group} · {x.at.replace('T',' ')} IST</small><p><b>{x.by}</b> · {x.dept}</p>
 {x.text&&<p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{x.text}</p>}
 {x.file&&<a href={'/archive?attachment='+encodeURIComponent(x.id)} download>{x.file.name}</a>}</div>)}
 {state.items&&<div className="pills"><small>{state.total} archived messages</small>{state.page>0&&<button disabled={busy} onClick={()=>find(state.page-1)}>Previous</button>}{state.more&&<button disabled={busy} onClick={()=>find(state.page+1)}>Next</button>}</div>}
 </details>
}
