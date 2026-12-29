'use client'
import {useState} from 'react'
export function pageRange(n:number,i:number,size:number){
 const last=Math.max(1,Math.ceil(n/size)),page=Math.min(last,Math.max(1,i)),start=(page-1)*size
 return {last,page,start,end:Math.min(n,start+size)}
}
export function usePages(rows:any[],key=''){
 const [size,S]=useState(20),[current,C]=useState({key,i:1})
 const {last,page,start,end}=pageRange(rows.length,key===current.key?current.i:1,size)
 const go=(i:number)=>C({key,i})
 const nums=Array.from({length:last},(_,i)=>i+1).filter(i=>i===1||i===last||Math.abs(i-page)<=2)
 return {part:rows.slice(start,end),pager:!rows.length?null:<div className="pills pager"><small>{rows.length?start+1:0}–{end} of {rows.length}</small><button disabled={page===1} onClick={()=>go(page-1)}>Previous</button>{nums.map((n,i)=><span key={n}>{n>nums[i-1]+1?' … ':''}<button aria-current={page===n?'page':undefined} className={page===n?'chosen':''} onClick={()=>go(n)}>{n}</button></span>)}<button disabled={page===last} onClick={()=>go(page+1)}>Next</button><select aria-label="Rows per page" value={size} onChange={e=>{S(+e.target.value);go(1)}}>{[20,50,100].map(n=><option key={n} value={n}>{n} per page</option>)}</select></div>}
}
export function Paged({rows,render}:any){const {part,pager}=usePages(rows,rows.map((x:any)=>x.id).join(','));return <>{part.map(render)}{pager}</>}
