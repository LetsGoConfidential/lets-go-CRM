import {env} from 'cloudflare:workers'
import {profile} from '../policy'
import {active,ist,plus,keyPhone} from '../ops'
export const db=()=>env.DB!
export const insert=(x:any)=>db().prepare(x.handoff?'insert or ignore into records select ?,?,1 where changes()=1':'insert or ignore into records values(?,?,1)').bind(x.id,JSON.stringify(x))
export function update(x:any){
 const {id,rev,...body}=x
 return db().prepare('update records set body=?,rev=rev+1 where id=? and rev=?'+(x.handoff?' and changes()=1':'')).bind(JSON.stringify(body),id,rev)
}
export const attendance=(all:any[],m:any,d:string)=>all.find(x=>x.id==='shift:'+d+':'+m.id)
export function agents(all:any[],d:string){
 return all.filter(m=>m.kind==='Member'&&m.role==='Sales'&&!m.suspended&&profile(m).grants.CRM===2).map(m=>{
 const t=attendance(all,m,d)
 return {id:m.id,name:m.title,lanes:profile(m).lanes,checked:t?.checked||'',leave:t?.leave||'',head:!!m.head}
 }).sort((a,b)=>a.name.localeCompare(b.name))
}
export function pick(all:any[],queue:string,at:string,exclude='',strict=false){
 const pool=agents(all,at.slice(0,10)).filter(m=>m.name!==exclude&&m.lanes.includes(queue)&&m.leave!=='Approved')
 const available=pool.filter(m=>m.checked)
 const list=strict||at.slice(11)>='12:00'&&available.length?available:pool
 const loads=new Map(list.map(m=>[m.name,0]))
 for(const l of all)if(active(l)&&l.queue===queue&&loads.has(l.owner))loads.set(l.owner,loads.get(l.owner)!+1)
 const totals=new Map(list.map(m=>[m.name,0]))
 for(const l of all)if(active(l)&&totals.has(l.owner))totals.set(l.owner,totals.get(l.owner)!+1)
 return list.sort((a,b)=>loads.get(a.name)!-loads.get(b.name)!||totals.get(a.name)!-totals.get(b.name)!)[0]?.name||''
}
export function changes(all:any[],at=ist()){
 const day=at.slice(0,10),after=at.slice(11)>='12:00',team=agents(all,day)
 const moves=[]
 for(const x of all.filter(active)){
 const m=team.find(t=>t.name===x.owner)
 const leave=m?.leave==='Approved'
 const absent=after&&m&&!m.checked&&x.manualDay!==day
 const inactive=x.owner&&all.some(v=>v.kind==='Member'&&v.title===x.owner&&v.suspended)
 if(x.owner&&!leave&&!absent&&!inactive)continue
 const dest=pick(all,x.queue||'Sales',at,x.owner,!!absent&&!leave)
 if(!dest&&(!x.owner||!leave&&!inactive))continue
 const reason=leave?'Approved leave':absent?'Noon check-in':inactive?'Suspension':'Auto assignment'
 x.events=[...(x.events||[]),{at,by:'System',action:reason,detail:(x.owner||'Unassigned')+' → '+(dest||'Unassigned')}]
 x.owner=dest;moves.push(x)
 }
 return moves
}
export async function routeLeads(all:any[],at=ist()){
 const moves=changes(all,at)
 for(let i=0;i<moves.length;i+=50){
 const batch=moves.slice(i,i+50)
 const rs=await db().batch(batch.map(update))
 rs.forEach((r,j)=>{if(r.meta.changes)batch[j].rev++;else batch[j].hidden=true})
 }
 return moves.length
}
export function handoff(all:any[],lead:any,at:string){
 const managers=all.filter(m=>m.kind==='Member'&&m.role==='Manager'&&!m.suspended&&profile(m).grants.Clients===2&&profile(m).grants.Tasks===2)
 const load=(m:any)=>all.filter(x=>x.handoff&&x.owner===m.title&&x.status!==3).length
 const manager=managers.sort((a,b)=>load(a)-load(b))[0]
 return {kind:'Task',id:'onboard:'+lead.id,handoff:lead.id,title:'Onboard · '+lead.title,dept:manager?.dept||'Management',owner:manager?.title||'Founder',date:plus(at.slice(0,10),1),priority:'High',status:0,created:at.slice(0,10),notes:lead.service||'',brief:{title:lead.business||lead.title,contact:lead.title,email:lead.email,phone:lead.phone,deliverables:lead.service}}
}
export function duplicate(all:any[],x:any){
 const phone=keyPhone(x),mail=x.email?.trim().toLowerCase()
 return all.some(l=>l.kind==='Lead'&&l.id!==x.id&&(phone&&phone===keyPhone(l)||mail&&mail===l.email?.trim().toLowerCase()||x.metaId&&l.metaId===x.metaId))
}
export function stamp(x:any,old:any,by:string,at:string){
 x.created=old?.created||at.slice(0,10)
 x.events=old?.events||[]
 const push=(action:string,detail='')=>x.events=[...x.events,{at,by,action,detail}]
 if(!old)push('Created',x.title)
 if(x.kind==='Lead'){
 if(old?.stage!==x.stage)push('Stage',x.stage)
 if(old?.date!==x.date)push('Next contact',x.date||'Cleared')
 if(old?.followNote!==x.followNote&&x.followNote)push('First follow-up note',x.followNote)
 if(old?.outcome!==x.outcome&&x.outcome)push('Outcome',x.outcome)
 if(old&&old.owner!==x.owner)push('Assigned',x.owner)
 if(old?.time!==x.time&&x.time)push('Meeting scheduled',x.time)
 if(x.logCall)push('Call',x.outcome||'Called')
 if(x.logMeeting)push('Meeting held',x.meetingNote||x.title)
 if(x.logFollow)push('Follow-up',x.notes||'')
 if(old&&old.notes!==x.notes&&!x.logFollow)push('Note',x.notes)
 delete x.logCall;delete x.logMeeting;delete x.logFollow
 }else if(old){
 if(x.status!==old.status)push(x.status===3?'Completed':'Status',String(x.status))
 if(x.date!==old.date)push('Rescheduled',old.date+' → '+x.date)
 if(x.notes!==old.notes||x.title!==old.title||x.owner!==old.owner)push('Updated',x.title)
 }
}
