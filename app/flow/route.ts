import {config,key as configKey,change} from '../pipeline'
import {access} from '../data/permissions'
import {db,update,insert,pick,duplicate,stamp,routeLeads,agents} from './core'
import {ist} from '../ops'
const json=(v:any,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}})
export async function POST(req:Request){
 const a=await access(req)
 if(!a||req.headers.get('content-type')!=='application/json'||a.grants.CRM!==2)return json({error:'CRM editing required.'},403)
 const at=ist(),d=at.slice(0,10),all=a.all
 const b=await req.json() as any, {action,member,rows,queue,group}=b
 // Attendance decisions carry a member ID. Pipeline decisions carry a config revision.
 if(member===undefined&&["submit","publish","approve","reject"].includes(action)){
 const c=config(a),next=change(c,b,a.name)
 if(!next)return json({error:"Invalid options, permission or stale revision. Refresh and check the flow."},409)
 const row={id:configKey,kind:"SalesConfig",hidden:true,rev:c.rev,...next}
 const result=await (c.rev?update(row):insert(row)).run()
 return result.meta.changes?json({ok:true}):json({error:"Refresh before editing."},409)
 }
 if(action==='import'){
 if(!a.head||!Array.isArray(rows)||rows.length>50||!a.lanes.includes(queue))return json({error:'Sales head access required.'},403)
 const added:any[]=[];let duplicates=0,invalid=0
 for(const item of rows){
 if(!item.title?.trim()||!(item.phone||item.email||item.metaId)){invalid++;continue}
 const x:any={id:crypto.randomUUID(),title:item.title,phone:item.phone,email:item.email,group:item.group||group||'Other',source:item.source||'Excel',service:item.service,campaign:item.campaign,metaId:item.metaId,extra:item.extra,notes:item.notes,kind:'Lead',stage:'New',date:d,queue}
 if(duplicate(all,x)){duplicates++;continue}
 x.owner=pick(all,queue,at)
 stamp(x,null,a.name,at)
 if(/^\d{4}-\d{2}-\d{2}$/.test(item.created))x.created=item.created
 added.push(x);all.push(x)
 }
 if(added.length)await db().batch(added.map(insert))
 return json({added:added.length,duplicates,invalid,unassigned:added.filter(x=>!x.owner).length})
 }
 if(action==='group'&&a.head&&group?.trim()){
 await insert({kind:'Campaign',id:'group:'+group.trim().toLowerCase(),title:group.trim()}).run()
 return json({ok:true})
 }
 const approval=['approve','reject','restore'].includes(action)
 const id=approval?member:a.member?.id
 if(!agents(all,d).some(m=>m.id===id)||approval&&!a.head)return json({error:'Not authorised.'},403)
 const key='shift:'+d+':'+id
 const old=a.map.get(key)
 const shift:any=old?{...old}:{kind:'Shift',id:key,day:d,member:id}
 if(action==='check'&&shift.leave!=='Approved')shift.checked=shift.checked||at
 else if(action==='leave'&&shift.leave!=='Approved')shift.leave='Requested'
 else if(approval&&member!==a.member?.id){shift.leave=action==='approve'?'Approved':action==='reject'?'Rejected':'';shift.approvedBy=a.name}
 else return json({error:'Ask another sales head to review leave.'},400)
 const r=await (old?update(shift):insert(shift)).run()
 if(!r.meta.changes)return json({error:'Attendance changed. Refresh.'},409)
 if(old)Object.assign(old,shift);else all.push(shift)
 await routeLeads(all,at)
 return json({ok:true})
}
