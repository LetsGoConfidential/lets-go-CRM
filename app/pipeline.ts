export const stageLabel=(s:string)=>s==='Contacted'?'First calling':s==='Qualified'?'Lead qualified':s
export const key='config:sales:v1'
export const defaults=[
 ['New','Contacted','First follow-up','Qualified','Meeting','Proposal','Negotiation','Won','Lost'],
 ['Pending','No answer','Call back','Interested','Not interested','Meeting booked','Follow-up'],
 ['Today','Overdue','Upcoming']
].map((list,i)=>list.map((name,j)=>({name,color:[
 ['#53baff','#ffbe44','#ffa16d','#54dfbd','#be91ff','#ee99ca','#73cbff','#45dfad','#ff6571'],
 ['#ffbf49','#ff7979','#ffc34a','#51dbc1','#ff6571','#ba92ff','#ffbe44'],
 ['#ffbf49','#ff5964','#59bcff']][i][j]})))
export function valid(v:any){
 return Array.isArray(v)&&v.length===3&&v.every((l:any,i:number)=>Array.isArray(l)&&l.length<=32&&l.length>0&&
 l.every((r:any)=>typeof r?.name==='string'&&r.name.trim()===r.name&&r.name.length>0&&r.name.length<=32&&typeof r.color==='string'&&/^#[a-f0-9]{6}$/i.test(r.color))&&
 new Set(l.map((r:any)=>r.name.toLowerCase())).size===l.length&&
 (i===2?l.length===3&&l.every((r:any,j:number)=>r.name===defaults[2][j].name):i===1||['New','Won','Lost'].every(n=>l.some((r:any)=>r.name===n))))
}
export function config(a:any){
 const x=a.map.get(key)
 let live=x?.live||defaults
 if(live[0].map((r:any)=>r.name).join('|')==='New|Contacted|Qualified|Meeting|Proposal|Negotiation|Won|Lost'){
 const stages=live[0].slice()
 stages.splice(2,0,defaults[0][2])
 live=[stages,...live.slice(1)]
 }
 return {live,rev:x?.rev||0,pending:x?.pending,approve:a.founder||a.role==='Sales'&&!!a.member?.head}
}
export function change(c:any,b:any,name:string){
 if(b.rev!==c.rev)return null
 if(b.action==='submit'&&!c.pending&&valid(b.list))return {live:c.live,pending:{by:name,list:b.list}}
 if(!c.approve)return null
 if(b.action==='publish'&&!c.pending&&valid(b.list))return {live:b.list}
 if(c.pending&&['approve','reject'].includes(b.action))return {live:b.action==='approve'?c.pending.list:c.live}
 return null
}
export function names(a:any,i:number,current?:string){
 const list:string[]=(a.flow?.live||defaults)[i].map((r:any)=>r.name)
 return current&&!list.includes(current)?[...list,current]:list
}
