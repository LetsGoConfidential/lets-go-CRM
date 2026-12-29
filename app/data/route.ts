import {validPicture} from '../roomTools'
import {hiringStages} from '../hiring'
import {ensureBrief} from '../brief/build'
import {reviewChange} from './review'
import {derive} from '../password'
import {desk,postDesk} from "./desk"
import {config,key,names} from '../pipeline'
import {env} from 'cloudflare:workers'
import {agents,routeLeads,handoff,pick,duplicate,stamp,insert,update} from '../flow/core'
import {ist,work,clientError,active} from '../ops'
import {roles,departments} from '../policy'
import {access,primary} from './permissions'
import {issue} from '../gst'
import {amount,cents} from '../billing'
const deny=()=>new Response(null,{status:403})
export async function GET(req?:Request){
 const a=await access(req);if(!a)return deny()
 const at=ist()
 if(a.sales)await routeLeads(a.all,at)
 if(a.founder)await ensureBrief(a.all,at)
 const briefs=a.founder?a.all.filter(x=>x.kind==='DailyBrief').sort((a,b)=>b.at.localeCompare(a.at)).slice(0,30):[]
 const team=a.sales?agents(a.all,at.slice(0,10)).filter(m=>a.head||m.id===a.member?.id):[]
 const records=a.all.filter(x=>!x.hidden&&a.allowed(x)).map(x=>{
 if(x.kind==='Member'){
 const {lock,...visible}=x
 return {...visible,configured:!!lock?.hash}
 }
 if(x.kind==='Client'&&!a.boarding){
 const {id,rev,title,kind,color,phone,email,contact,address,gst,website,industry,onboard,end,deliverables,briefing,picture,po}=x
 return {id,rev,title,kind,color,phone,email,contact,address,gst,website,industry,onboard,end,deliverables,briefing,picture,po}
 }
 if(a.founder)return x
 const visible={...x,payments:undefined,signed:undefined,received:undefined,quality:x.owner===a.name?x.quality:undefined}
 if(!a.grants.Clients)delete visible.billingSnapshot
 return visible
 })
 return Response.json({...a.auth,showTour:!a.map.has('system:tour:'+(a.owner?'primary':a.member?.id)),briefs,desk:desk(a,at),flow:a.sales?config(a):undefined,team,self:a.member?.id,clock:at,email:a.email,primary:a.owner,records},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 if(req.headers.get('content-type')!=='application/json')return deny()
 const a=await access(req);if(!a)return deny()
 const {id,rev=0,newPassword,...body}=await req.json() as any
 const old=a.map.get(id),at=ist()
 if(body.kind==='Desk')return postDesk(a,{...body,rev},at)
 if(typeof id==='string'&&(id.startsWith('system:')||id.startsWith('desk:')||id.startsWith('hr:')))return deny()
 if(id===key||id==='hiring:config')return deny()
 const err=(error:string)=>Response.json({error},{status:406})
 if(!['Task','Project','Content','Lead','Client','Document','Template','Member','Expense','Hiring','Operations','Follow-ups'].includes(body.kind))return deny()
 if(!old&&body.kind==='Lead'&&a.grants.CRM===2&&!a.head)body.owner=a.name
 const newHR=a.role==='HR'&&body.kind==='Member'&&!old&&typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)&&rev===0
 if(newHR){
 if(newPassword||body.role!=='Team'||body.groupCreator||body.teamHead||body.grants||body.deleted)return deny()
 const {title,email,picture,dept,jobTitle}=body
 for(const k of Object.keys(body))delete body[k]
 Object.assign(body,{title,email,picture,dept,jobTitle,kind:'Member',role:'Team'})
 }
 if(['Member','Client'].includes(body.kind)&&!validPicture(body.picture))return err('Choose a smaller profile photo.')
 if(body.kind==='Template'&&(body.type==='Sales follow-up'||body.type==='Invoice'&&!body.gstBill)&&!body.deleted)return err('This template has retired. Use GST Billing for invoices.')
 if(typeof id!=='string'||!newHR&&!a.write(body)||old&&(!a.write(old)||old.deleted||old.kind!==body.kind&&!(['Task','Follow-ups','Hiring','Operations','Project','Content'].includes(old.kind)&&['Task','Follow-ups','Hiring','Operations','Project','Content'].includes(body.kind))))return deny()
 if(!a.founder){
 if(old?.quality&&(body.owner!==old.owner||body.status!==old.status)||body.deleted)return deny()
 delete body.payments;delete body.signed;body.received=old?.received;body.quality=old?.quality
 }
 if(old&&(old.rev||0)!==rev)return new Response(null,{status:409})
 if(body.kind==='Hiring'&&!body.deleted){
 const cfg=a.map.get('hiring:config')
 body.group=typeof body.group==='string'&&body.group.trim()||'Other'
 const stages=hiringStages(cfg,body.group)
 body.stage=body.stage||stages[0]
 if(!stages.includes(body.stage)&&!(old?.kind==='Hiring'&&(old.group||'Other')===body.group&&(old.stage||'New')===body.stage))return err('This group’s stages changed. Choose a current stage.')
 }
 const reason=await reviewChange(a,id,body,old,at);if(reason)return err(reason)
 const extra:D1PreparedStatement[]=[]
 if(body.kind==='Lead'){
 const ctx={flow:config(a)};if(!names(ctx,0,old?.stage).includes(body.stage)||body.outcome&&!names(ctx,1,old?.outcome).includes(body.outcome))return err('Sales options changed. Refresh and choose a current option.')
 if(!a.lanes.includes(body.queue||'Sales'))return deny()
 if(!a.head&&old&&old.owner!==body.owner)return deny()
 if(!a.head&&!old&&agents(a.all,at.slice(0,10)).some(m=>m.id===a.member?.id&&m.leave==='Approved'))return err('Approved leave is active today.')
 if(duplicate(a.all,{...body,id}))return err('Duplicate phone, email or Meta lead ID. Check existing leads first.')
 if(!body.owner)body.owner=pick(a.all,body.queue||'Sales',at)
 if(body.owner&&body.owner!==old?.owner&&a.head){
 const agent=agents(a.all,at.slice(0,10)).find(m=>m.name===body.owner&&m.lanes.includes(body.queue||'Sales')&&m.leave!=='Approved')
 if(!agent&&body.owner!==a.name)return err('Select an active employee for this queue.')
 if(at.slice(11)>='12:00'&&!old&&agent&&!agent.checked)body.owner=pick(a.all,body.queue||'Sales',at)
 }
 body.manualDay=old?.manualDay
 if(old&&a.head&&old.owner!==body.owner)body.manualDay=at.slice(0,10)
 stamp(body,old,a.name,at)
 if(body.stage==='Won'&&!body.deleted&&!a.map.has('onboard:'+id))extra.push(insert(handoff(a.all,{...body,id},at)))
 }
 if(body.kind==='Client'){
 if(!a.boarding)return deny()
 if(a.role==='Manager')body.cycle=old?.cycle||''
 if(!body.deleted){
 const msg=clientError(body);if(msg)return err(msg)
 for(const k of ['mou','proof'])if(body[k]&&body[k]!==old?.[k]&&(!body[k].startsWith(id+'/'+k+'/')||!await env.BUCKET?.head(body[k])))return err('Upload the file again.')
 if(body.lead){
 if(body.lead!==old?.lead&&a.map.get(body.lead)?.stage!=='Won')return err('Save the lead as Won first.')
 if(a.all.some(x=>x.kind==='Client'&&x.id!==id&&x.lead===body.lead))return err('This deal already has a client record.')
 const task=a.map.get('onboard:'+body.lead)
 if(task&&!task.deleted){
 const status=body.confirmed?3:1
 const next={...task,client:id,status,done:status===3?task.done||at.slice(0,10):null};stamp(next,task,a.name,at);extra.push(update(next))
 }
 }
 }
 }
 if(work(body)){
 if(old?.handoff){body.handoff=old.handoff;body.brief=old.brief;if(body.status===3&&!a.map.get(old.client)?.confirmed)return err('Confirm the signed MOU in Clients overview first.')}
 else{delete body.handoff;delete body.brief}
 stamp(body,old,a.name,at)
 if(old&&body.owner!==old.owner)body.events.push({at,by:a.name,action:'Assigned',detail:body.owner||'Unassigned'})
 }
 const invalid=()=>new Response(null,{status:400})
 if(body.kind==='Document'){
 if(['Invoice','Invoice draft','Proforma invoice','Quotation'].includes(body.type)&&body.client&&a.grants.Clients&&(!old||old.client!==body.client)&&!body.po){
 const client=a.map.get(body.client)
 if(client?.kind==='Client'&&!client.deleted)body.po=client.po||''
 }
 if(body.gstBill&&(!['Invoice','Invoice draft'].includes(body.type)||issue(body)))return invalid()
 if(!body.title?.trim())return invalid()
 if(body.type==='MOU'){
 const c=a.grants.Clients?a.map.get(body.client):null
 if(c?.kind==='Client'&&!c.deleted){
 const {title,contact,address,phone,email,gst,onboard,end,deliverables,cycle,website}=c
 body.billingSnapshot=old?.type==='MOU'&&old.client===body.client&&old.billingSnapshot?old.billingSnapshot:{title,contact,address,phone,email,gst,onboard,end,deliverables,cycle,website}
 }else delete body.billingSnapshot
 if(body.lines?.length)body.total=amount(body)
 }
 const isFinal=body.type==='Invoice'
 if(old?.type==='Invoice'&&!isFinal)return invalid()
 if(isFinal||body.type==='Proforma invoice'){
 if(!body.number?.trim()||!body.bill||!body.due||body.due<body.bill||!(body.client||body.billingName?.trim())||!(amount(body)>0)||amount(body)>99999999999)return invalid()
 if(body.lines?.some((l:any)=>!l[0]?.trim()||!(+l[1]>0)||!(+l[2]>=0)))return invalid()
 body.total=amount(body)
 const c=a.grants.Clients?a.map.get(body.client):null
 if(c?.kind==='Client'){
 const {title,address,email,website,phone,gst}=c
 body.billingSnapshot=old?.client===body.client&&old.billingSnapshot?old.billingSnapshot:{title,address,email,website,phone,gst}
 }else delete body.billingSnapshot
 if(old?.received>0&&old.type==='Invoice'&&(cents(old.total)!==cents(body.total)||body.client!==old.client||body.number!==old.number))return invalid()
 }
 if(isFinal){
 const ledger=old?.payments||[]
 const payments=body.payments||[]
 if(!Array.isArray(payments)||payments.length<ledger.length||ledger.some((p:any,i:number)=>JSON.stringify(payments[i])!==JSON.stringify(p)))return invalid()
 let paid=cents(old?.type==='Invoice'?old.received:0)
 for(const p of payments.slice(ledger.length)){
 if(p.date>new Date(Date.now()+19800000).toISOString().slice(0,10)||!['Online','Offline'].includes(p.mode)||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!(cents(p.amount)>0))return invalid()
 paid+=cents(p.amount)
 }
 if(paid>cents(body.total)||!Number.isSafeInteger(paid)||paid&&body.deleted)return invalid()
 body.received=paid/100
 body.status=paid===cents(body.total)?3:0
 }else if(body.type!=='Payment follow-up'){delete body.payments;delete body.received}
 }
 if(body.kind==='Member'){
 if(!a.founder){
 body.teamHead=old?.teamHead===true
 body.groupCreator=old?.groupCreator===true&&body.role===old?.role&&body.email===old?.email
 }
 body.groupCreator=body.groupCreator===true&&(body.role==='Manager'||!!body.teamHead||body.role==='Sales'&&!!body.head)
 if(typeof body.email!=='string'||typeof body.title!=='string'||body.title.length>80||!body.title.trim()||!departments.includes(body.dept)||!roles.includes(body.role))return deny()
 body.email=body.email.trim().toLowerCase()
 if(old&&(body.deleted||old.email!==body.email)&&await env.DB!.prepare('select id from records where id=?').bind('hr:'+id).first())return err('An employee file is linked. Suspend this login to retain the private record.')
 body.title=body.title.trim()
 if(!body.deleted&&a.all.some(x=>x.kind==='Member'&&x.id!==id&&x.title.trim().toLowerCase()===body.title.toLowerCase()))return new Response(null,{status:412})
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)||body.email===primary||body.email===a.email||a.all.some(x=>x.kind==='Member'&&x.id!==id&&x.email.toLowerCase()===body.email))return deny()
 if(!a.founder&&['Admin','Founder'].includes(old?.role))return deny()
 body.lock=body.reset||old?.email!==body.email?null:old?.lock?{...old.lock,key:null,expires:0}:null
 const others=a.all.filter(x=>x.kind==='Member'&&x.id!==id)
 body.workEmail=String(body.workEmail||'').trim().toLowerCase()
 if(body.workEmail&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.workEmail)||others.some(x=>[x.email,x.workEmail].filter(Boolean).some(v=>v===body.email||v===body.workEmail)))return err('Use a unique agency email address.')
 const os=String(body.os||old?.os||Math.max(0,...others.map(x=>Number(x.os)||0))+1)
 if(!/^\d{1,6}$/.test(os)||!+os||others.some(x=>+x.os===+os))return err('Enter a unique OS number.')
 body.os=String(+os).padStart(2,'0')
 if(newPassword){
 if(!a.founder||typeof newPassword!=='string'||newPassword.length<12||newPassword.length>128)return err('Founder only. Choose a 12–128 character password.')
 const salt=crypto.randomUUID()
 body.lock={salt,hash:await derive(newPassword,salt)}
 }
 delete body.reset;delete body.configured
 }else{delete body.lock}
 if(body.kind==='Document'&&body.number&&a.all.some(x=>x.kind==='Document'&&x.id!==id&&x.type===body.type&&x.number===body.number))return new Response(null,{status:422})
 body.done=body.status===3?old?.done||new Date(Date.now()+19800000).toISOString().slice(0,10):null
 if(body.status!==3)delete body.quality
 const statement=env.DB!.prepare("insert into records values(?,?,?) on conflict(id) do update set body=excluded.body,rev=excluded.rev where records.rev=?").bind(id,JSON.stringify(body),rev+1,rev)
 const res=extra.length?(await env.DB!.batch([statement,...extra]))[0]:await statement.run()
 return new Response(null,{status:res.meta.changes?200:409})
}
