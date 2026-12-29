import {chatAuthor,validPicture,canCreateGroup,canChangePicture,inChatWindow} from '../roomTools'
import {inRoom,actor,attachment} from '../media/rights'
import {agents,insert,update,db} from '../flow/core'
import {plus} from '../ops'
import {targets,channels,numbers} from '../metrics'
const ops=(m:any)=>['Manager','Founder'].includes(m?.role)||!!m?.opsChat
const allowed=(a:any)=>a.founder||ops(a.member)
const manage=(a:any)=>a.grants.Clients&&['Manager','Founder'].includes(a.role)
const team=(a:any,d:string)=>agents(a.all,d).filter(m=>m.lanes.some((l:string)=>a.lanes.includes(l)))
export function desk(a:any,at:string){
 const rows=a.all.filter((x:any)=>x.kind==='Desk'),people=a.all.filter((x:any)=>x.kind==='Member'&&!x.suspended)
 const roster=a.sales?team(a,at.slice(0,10)):[]
 const monthly=new Map<string,any[]>()
 function tally(lane:string,by:string,month:string,key:string,n:number){
 const id=JSON.stringify([lane,by,month,key]),row=monthly.get(id)
 if(row)row[4]+=n
 else monthly.set(id,[lane,by,month,key,n])
 }
 if(a.sales)for(const x of a.all){
 if(x.kind!=='Lead'||!a.lanes.includes(x.queue||'Sales'))continue
 const lane=x.queue||'Sales'
 for(const e of x.events||[]){
 const key=({'Call':'Calls','Follow-up':'Follow-ups','Meeting held':'Meetings'} as any)[e.action]
 if(['Calls','Follow-ups','Meetings'].includes(key))tally(lane,e.by,e.at.slice(0,7),key,1)
 }
 if(x.stage==='Won'){
 const win=[...(x.events||[])].reverse().find(e=>e.action==='Stage'&&e.detail==='Won')
 if(win){const date=win.at.slice(0,7);tally(lane,x.owner||win.by,date,'Wins',1);tally(lane,x.owner||win.by,date,'Sales ₹',Number(x.total||0))}
 }
 }
 const groups=rows.filter((x:any)=>x.type==='group'&&inRoom(a,x.id))
 const directory=[{id:'primary',title:'Founder',dept:'Management',ops:true},...people.map((m:any)=>({id:m.id,title:m.title,dept:m.dept,os:m.os,picture:m.picture,jobTitle:m.jobTitle,ops:ops(m)}))]
 const pictures=Object.fromEntries(rows.filter((x:any)=>x.type==='roomLogo'&&inRoom(a,x.room)).map((x:any)=>[x.room,{picture:x.picture,rev:x.rev}]))
 const messages=rows.filter((x:any)=>!['chat','agency','work'].includes(x.type)||inChatWindow(x.at,at)).filter((x:any)=>x.type==='chat'&&inRoom(a,x.room)||x.type==='agency'||x.type==='work'&&allowed(a)||x.type==='complaint'&&a.owner||x.type==='idea'&&(a.founder||a.role==='Manager'||x.sender===a.member?.id&&!!x.sender))
 const deletedCount=a.owner?[...a.map.values()].filter(x=>x.kind==='Desk'&&x.deleted&&x.removal&&chatAuthor(x)).length:undefined
 return {deletedCount,groups,directory,pictures,canCreate:canCreateGroup(a),stats:[...monthly.values()],roster,ops:allowed(a),manage:!!manage(a),messages,channels:{agency:['Founder',...people.map((x:any)=>x.title)],work:allowed(a)?['Founder',...people.filter(ops).map((x:any)=>x.title)]:[]},
 goals:rows.filter((x:any)=>x.type==='goal'&&a.sales&&a.lanes.includes(x.lane)&&roster.some(m=>m.id===x.person)),
 weeks:a.grants.Clients?rows.filter((x:any)=>x.type==='week'&&a.map.get(x.client)?.kind==='Client'&&!a.map.get(x.client)?.deleted):[]}
}
export async function postDesk(a:any,b:any,at:string){
 const fail=(error:string)=>Response.json({error},{status:400})
 const {type,period,person,lane,client,week,values}=b
 const base={kind:'Desk',hidden:true,type,by:a.name,dept:a.dept,at}
 let x:any
 if(type==='deleteChat'){
 const sender=actor(a),room=b.room
 const items=b.items===undefined?[{id:b.messageId,rev:b.rev}]:b.items
 if(b.confirmed!==true)return fail('Confirm deletion first.')
 if(!sender||typeof room!=='string'||!inRoom(a,room)||!Array.isArray(items)||!items.length||
    new Set(items.map(i=>i?.id)).size!==items.length)return fail('Check the selection and group access.')
 for(const item of items){
  const message=a.map.get(item?.id)
  if(message?.kind!=='Desk'||message.deleted||chatAuthor(message)!==sender||
     !inChatWindow(message.at,at)||(message.room||message.type)!==room)
   return fail('Only your own messages in a current group can be deleted.')
  if(message.rev!==item.rev)return fail('A message changed. Refresh before deleting.')
 }
 const group=room==='agency'?'Agency Chat':room==='work'?'Work Toks':a.map.get(room)?.title
 const removal={at,time:Date.now(),by:a.name,actor:sender,group}
 // Materialize the revision check before updating any row, including during concurrent deletes.
 const changed=await db().prepare(`with selected as materialized (
   select r.id from json_each(?) j join records r on r.id=json_extract(j.value,'$.id')
   and r.rev=json_extract(j.value,'$.rev'))
   update records set body=json_set(body,'$.deleted',json('true'),'$.removal',json(?)),rev=rev+1
   where (select count(*) from selected)=? and id in (select id from selected)`)
   .bind(JSON.stringify(items.map(({id,rev})=>({id,rev}))),JSON.stringify(removal),items.length).run()
 return changed.meta.changes===items.length?Response.json({ok:true,id:items[0].id}):fail('Messages changed. Refresh this group.')
 }
 if(type==='roomLogo'){
 if(typeof b.room!=='string'||!canChangePicture(a)||!inRoom(a,b.room)||!validPicture(b.picture))return fail('Only a founder or manager in this group can set its picture.')
 x={...base,id:'desk:logo:'+b.room,room:b.room,picture:b.picture||''}
 }else if(type==='group'){
 if((b.group?!a.founder:!canCreateGroup(a))||!validPicture(b.picture)||b.picture&&!canChangePicture(a)||!Array.isArray(b.members)||typeof b.title!=='string'||!b.title.trim()||b.title.length>70)return fail('Choose members and a group name.')
 const previous=b.group?a.map.get(b.group):null
 if(b.group&&(!previous||previous.type!=='group'||!inRoom(a,b.group)))return fail('Only a founder in this group can edit members.')
 const members=Array.from(new Set([actor(a),'primary',...b.members]))
 if(members.length<2||members.some(id=>id!=='primary'&&(a.map.get(id)?.kind!=='Member'||a.map.get(id).suspended||a.map.get(id).deleted)))return fail('Choose at least one other active member.')
 const logo=b.key?await attachment(a,'logo',b.key):b.remove?null:previous?.logo
 if(b.key&&!logo)return fail('Upload a valid logo.')
 x={...base,id:previous?.id||'desk:group:'+crypto.randomUUID(),title:b.title.trim(),picture:previous?.picture??b.picture,logo,members,admin:previous?.admin||actor(a)}
 }else if(type==='chat'){
 if(typeof b.room!=='string'||!inRoom(a,b.room))return fail('Group access changed. Refresh.')
 if(b.key&&(typeof b.key!=='string'||[...a.map.values()].some(x=>x.kind==='Desk'&&x.type==='chat'&&x.file?.key===b.key)))return fail('Upload a fresh copy of this file.')
 const file=b.key?await attachment(a,b.room,b.key):null
 const text=typeof b.text==='string'?b.text.trim():''
 if(b.key&&!file||!text&&!file||text.length>3000)return fail('Enter a message or attach a file.')
 x={...base,id:'desk:m:'+crypto.randomUUID(),room:b.room,sender:actor(a),text,file,sticker:b.sticker===true&&!!file?.preview,sent:Date.now()}
 }else if(type==='goal'){
 if(!a.sales||!a.head||!a.lanes.includes(lane)||!team(a,at.slice(0,10)).some(m=>m.id===person&&m.lanes.includes(lane))||typeof period!=='string'||!/^20\d\d(-0[1-9]|-1[012])?$/.test(period)||!numbers(targets,values))return fail('Check target, queue and team access.')
 x={...base,id:'desk:g:'+JSON.stringify([period,lane,person]),period,lane,person,values}
 }else if(type==='week'){
 const c=a.map.get(client)
 if(!manage(a)||c?.kind!=='Client'||c.deleted||!/^\d{4}-\d\d-\d\d$/.test(week)||new Date(week).getUTCDay()!==1||week>at.slice(0,10)||c.onboard>plus(week,6)||c.end&&c.end<week)return fail('Choose an active client and a valid reporting week.')
 const keys=Object.keys(values||{})
 if(b.confirmed!==true||!keys.length||keys.some(k=>!Object.hasOwn(channels,k)||!numbers(channels[k],values[k]))||typeof b.note!=='string'||b.note.length>4000||typeof b.summary!=='string'||b.summary.length>3000||values.Ads&&!b.summary.trim())return fail('Complete each selected account and the ads summary.')
 x={...base,id:'desk:w:'+JSON.stringify([client,week]),client,week,values,note:b.note,summary:b.summary}
 }else if(type==='idea'||type==='agency'||type==='complaint'||type==='work'&&allowed(a)){
 if(typeof b.text!=='string'||!b.text.trim()||b.text.length>3000)return fail('Enter up to 3,000 characters.')
 x={...base,sender:type==='agency'||type==='work'?actor(a):a.member?.id,id:'desk:m:'+crypto.randomUUID(),text:b.text.trim()}
 }else return fail('Access denied.')
 const old=a.map.get(x.id)
 if((old?.rev||0)!==(b.rev||0)||old&&old.kind!=='Desk')return fail('This entry changed. Refresh before editing.')
 const result=await (old?update({...x,rev:old.rev}):insert(x)).run()
 return result.meta.changes?Response.json({ok:true,id:x.id}):fail('Refresh to load the latest revision.')
}
