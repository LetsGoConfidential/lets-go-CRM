import {changeHiring,hiringStages} from '../hiring'
import {access} from '../data/permissions'
import {db,stamp} from '../flow/core'
import {ist} from '../ops'
const clean=(v:any)=>typeof v==='string'?v.trim().slice(0,250):''
const lines=(v:any)=>Array.from(new Set<string>(String(v||'').split('\n').map(clean).filter(Boolean)))
export async function POST(req:Request){
 const a=await access(req),fail=(s:string)=>new Response(s,{status:400})
 if(!a||req.headers.get('content-type')!=='application/json')return new Response(null,{status:403})
 const b:any=await req.json(),at=ist(),day=at.slice(0,10),batch:any[]=[]
 if(b.action==='project'){
 const {client,time,date,dept,project}=b,owner=clean(b.owner),title=clean(b.title),old=a.map.get(project)
 if(!a.grants.Clients||a.map.get(client)?.kind!=='Client'||a.map.get(client).deleted||!a.scope.includes(dept)||!owner||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time)||!/^\d{4}-\d\d-\d\d$/.test(date)||date<time.slice(0,10)||!Array.isArray(b.tasks)||!b.tasks.length||b.tasks.length>50||b.tasks.some((x:any)=>!clean(x)))return fail('Check project, dates and 1–50 tasks.')
 if(project?(!old||old.deleted||old.kind!=='Project'||old.client!==client||!a.write(old)):!title)return fail('Select an editable project or enter a title.')
 const id=project||crypto.randomUUID(),base={client,owner,dept,date,time,status:0,priority:'Medium'}
 if(!project)batch.push({...base,kind:'Project',title,id})
 for(const task of b.tasks)batch.push({...base,kind:'Task',title:clean(task),project:id,id:crypto.randomUUID()})
 }else if(a.grants.Hiring===2){
 const id='hiring:config',cfg=a.map.get(id)
 if(b.action==='config'){
 const groups=lines(b.groups),stages=lines(b.stages),group=clean(b.group)
 if((cfg?.rev||0)!==b.rev)return fail('The funnel changed. Refresh before editing.')
 if(group&&!cfg?.groups?.includes(group)&&!a.all.some(x=>x.kind==='Hiring'&&(x.group||'Other')===group))return fail('Select an existing group.')
 if(!group&&cfg?.groups?.some((g:string)=>!groups.includes(g)&&a.all.some(x=>x.kind==='Hiring'&&(x.group||'Other')===g)))return fail('Move candidates before removing a group.')
 const next=changeHiring(cfg,group,groups,stages,b.inherit===true)
 if(next.groups.length>200||JSON.stringify(next).length>150000)return fail('Reduce the number or length of group and stage names.')
 if(!stages.length||stages.length>50||groups.length>200)return fail('Use 1–50 stages and up to 200 groups.')
 const res=await db().prepare('insert into records values(?,?,1) on conflict(id) do update set body=excluded.body,rev=records.rev+1 where records.rev=?').bind(id,JSON.stringify(next),b.rev).run()
 return res.meta.changes?Response.json({ok:true}):fail('Reload before editing.')
 }
 if(b.action!=='import'||!Array.isArray(b.rows)||!b.rows.length||b.rows.length>500)return fail('Import 1–500 candidates per file.')
 const keys=(x:any)=>[clean(x.phone).replace(/\D/g,''),clean(x.email).toLowerCase()].filter(Boolean).map(k=>[x.group||'Other',k].join('|'))
 const seen=new Set(a.all.filter(x=>x.kind==='Hiring').flatMap(keys))
 for(const row of b.rows){
 const group=clean(b.group)||clean(row.group)||'Other',stages=hiringStages(cfg,group)
 const x={kind:'Hiring',id:crypto.randomUUID(),dept:a.scope.includes('HR')?'HR':a.dept,owner:a.name,status:0,priority:'Medium',date:day,stage:stages.includes(b.stage)?b.stage:stages[0],title:clean(row.title),phone:clean(row.phone),email:clean(row.email),group,notes:clean(row.notes),created:clean(row.created)||day}
 if(!x.title||keys(x).some(k=>seen.has(k)))continue
 keys(x).forEach(k=>seen.add(k));batch.push(x)
 }
 }else return fail('Access denied.')
 for(const x of batch){if(!a.write(x))return fail('Check department and assignment access.');stamp(x,null,a.name,at)}
 if(batch.length)await db().batch(batch.map(x=>db().prepare('insert into records values(?,?,1)').bind(x.id,JSON.stringify(x))))
 return Response.json({message:b.action==='import'?batch.length+' imported · '+(b.rows.length-batch.length)+' empty or duplicate rows skipped':'Saved'})
}
