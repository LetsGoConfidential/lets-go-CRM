import {active} from '../ops'
import {isJob} from '../delivery'
import {insert} from '../flow/core'
export function daily(all:any[],at:string){
 const today=at.slice(0,10),evening=at.slice(11)>='20:00'
 const tasks=all.filter(x=>isJob(x)&&!x.deleted&&!x.hidden)
 const live=tasks.filter(x=>x.status!==3)
 const due=live.filter(x=>x.date===today||x.time?.slice(0,10)===today)
 const assigned=tasks.filter(x=>x.owner&&(x.created===today||x.events?.some((e:any)=>e.action==='Assigned'&&e.at.startsWith(today))))
 const done=tasks.filter(x=>x.status===3&&x.done===today)
 const names=new Map(all.filter(x=>x.kind==='Client').map(x=>[x.id,x.title]))
 const leads=all.filter(x=>x.kind==='Lead'&&!x.deleted)
 const calls=leads.flatMap(l=>(l.events||[]).filter((e:any)=>e.action==='Call'&&e.at.startsWith(today)))
 const pending=leads.filter(l=>active(l)&&l.date&&l.date<=today)
 const rows=evening?[...live,...done]:Array.from(new Set([...due,...assigned]))
 const lines=[(evening?'Evening update':'Morning assignments')+' · '+today+' · '+at.slice(11)+' IST']
 function group(title:string,get:(x:any)=>string){
 const buckets=new Map<string,any[]>()
 for(const x of rows){const label=get(x)||'Unassigned';if(!buckets.has(label))buckets.set(label,[]);buckets.get(label)!.push(x)}
 lines.push('',title)
 for(const [label,xs] of buckets){
 const count=xs.filter(x=>x.status===3).length
 lines.push(label+' · '+(evening?(xs.length-count)+' pending / '+count+' completed today':xs.length+' tasks'))
 }
 if(!buckets.size)lines.push('No tasks')
 }
 if(evening)lines.push(done.length+' completed today · '+live.length+' pending across all dates',live.filter(x=>x.date&&x.date<today).length+' overdue · '+live.filter(x=>x.status===2).length+' in review')
 else lines.push(rows.length+' distinct tasks · '+assigned.length+' assigned today · '+due.length+' open on today’s schedule',live.filter(x=>x.date&&x.date<today).length+' overdue from previous days')
 group('Departments',x=>x.dept);group('Employees',x=>x.owner);group('Clients',x=>names.get(x.client)||'Internal')
 if(evening){
 lines.push('','Sales · '+calls.length+' logged calls · '+pending.length+' open contacts due through today')
 const people=new Set([...calls.map(e=>e.by),...pending.map(l=>l.owner),...all.filter(x=>x.kind==='Member'&&x.role==='Sales'&&!x.suspended).map(x=>x.title)])
 for(const p of people)lines.push((p||'Unassigned')+' · '+calls.filter(e=>e.by===p).length+' calls / '+pending.filter(l=>l.owner===p).length+' due')
 lines.push(leads.filter(l=>active(l)&&!l.date).length+' open leads without a next date')
 }
 return {kind:'DailyBrief',hidden:true,id:'system:notice:'+today+(evening?':pm':':am'),at,title:lines[0],text:lines.join('\n')}
}
export async function ensureBrief(all:any[],at:string){
 if(at.slice(11)<'11:00')return
 const id='system:notice:'+at.slice(0,10)+(at.slice(11)>='20:00'?':pm':':am')
 if(all.some(x=>x.id===id))return
 const item=daily(all,at)
 if((await insert(item).run()).meta.changes)all.push(item)
}
