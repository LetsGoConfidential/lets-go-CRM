// Local regression tests. No network, no persistent credentials or connected workspace data.
// Run from the repository root with Node 24 after npm ci.
import {build} from "esbuild"
import {DatabaseSync} from "node:sqlite"
import {createRequire} from "node:module"
import {readFileSync,existsSync} from "node:fs"
import assert from "node:assert/strict"
import {createElement} from "react"
import {renderToStaticMarkup} from "react-dom/server"
const db=new DatabaseSync(":memory:")
db.exec(readFileSync("drizzle/0000_early_doomsday.sql","utf8"))
const memory=new Map(),uploads=new Map()
const bucket={
 list({prefix=""}){return {objects:[...memory.entries()].filter(([k])=>k.startsWith(prefix)).map(([key,obj])=>({key,size:obj.size})),truncated:false}},
 get:k=>memory.get(k), head:k=>memory.get(k),delete:k=>memory.delete(k),
 put(k,v,options={}){const record={...options,size:Buffer.byteLength(v),body:v,json:()=>JSON.parse(v)};memory.set(k,record);return record},
 createMultipartUpload(k,opt){
  const parts=[]
  const op={uploadId:k,uploadPart(i,bytes){parts[i-1]=Buffer.from(bytes);return {etag:'ok',partNumber:i}},
   complete:()=>bucket.put(k,Buffer.concat(parts),opt),abort:()=>uploads.delete(k)}
  uploads.set(k,op);return op
 },
 resumeMultipartUpload:k=>uploads.get(k)
}
globalThis.workspaceFixture={BUCKET:bucket,DB:{
 read(scope,id){
  const where={all:"1",workspace:"id not glob 'hr:*'",staff:"id glob 'hr:*'",one:"id=?",brief:"id not glob 'hr:*' and id not glob 'desk:*'"}[scope]
  return {results:db.prepare('select * from records where '+where).all(...(scope==='one'?[id]:[]))}
 },
 write({mode,id,rev,body,dependent}){
  const args=[id,JSON.stringify(body)]
  const stmt=mode==='update'?['update records set body=?,rev=rev+1 where id=? and rev=?',[args[1],id,rev]]:
   mode==='save'?['insert into records values(?,?,1) on conflict(id) do update set body=excluded.body,rev=rev+1 where rev=?',[...args,rev]]:
   ['insert '+(mode==='ignore'?'or ignore ':'')+'into records values(?,?,1)',args]
  return {run(previous=1){return {meta:dependent&&!previous?{changes:0}:db.prepare(stmt[0]).run(...stmt[1])}}}
 },
 batch(stmts){let n=1;return stmts.map(s=>{const r=s.run(n);n=r.meta.changes;return r})},
 rpc(op,{items,removal}){
  assert.equal(op,'remove')
  if(items.some(x=>!db.prepare('select id from records where id=? and rev=?').get(x.id,x.rev)))return 0
  for(const {id} of items)db.prepare("update records set body=json_set(body,'$.deleted',json('true'),'$.removal',json(?)),rev=rev+1 where id=?").run(JSON.stringify(removal),id)
  return items.length
 }
}}
const routes=["letterhead","weekly","data","guide","unlock","batch","flow","personal","media","hr","brief","archive","files"]
const files={transfer:'backup-transfer/route',connect:'drive-connect/route',connection:'archive/connection',mou:'mou/documentLayout',fit:"portraitFit",hrLetter:"hr/letter",...Object.fromEntries(routes.map(k=>[k,k+"/route"])),rooms:"roomTools",fest:"festivals",docs:"documents",catalog:"archive/catalog",drive:"archive/drive",perms:"data/permissions",schedule:"brief/build",roles:"policy",pages:"pages",guideUI:"guideUI",ops:"ops",wall:"wallpapers",hire:"hiring",notice:"alerts",billing:"billing",report:"report",metrics:"metrics",hrfields:"hrfields"}
const result=await build({stdin:{contents:Object.entries(files).map(([name,path])=>'export * as '+name+' from "./app/'+path+'"').join('\n'),resolveDir:process.cwd()},
 platform:"node",format:"cjs",jsx:"automatic",write:false,bundle:true,packages:'external',
 plugins:[{name:"local-fixture",setup(b){
 b.onResolve({filter:/^(@\/lib\/(workspace|session))$/},args=>({path:args.path,namespace:'fixture'}))
 b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:"export const env=globalThis.workspaceFixture; export const scheduled=()=>!globalThis.fixtureUser; export async function currentUser(){return globalThis.fixtureUser}"}))
 }}]})
const mod={exports:{}}
new Function('exports','module','require',result.outputFiles[0].text)(mod.exports,mod,createRequire(import.meta.url))
const api=mod.exports
let count=0,screens=0
function check(cond,msg){assert.ok(cond,msg);count++}
function same(a,b){assert.deepEqual(a,b);count++}
const profiles=new Map()
const as=role=>{globalThis.fixtureUser=profiles.get(role)}
profiles.set("Founder",{email:api.perms.primary,userId:"test-owner"})
async function call(path,data,expected=200){
 const get=data===undefined
 const key=path.split('?')[0],method=get?'GET':'POST'
 const headers={'content-type':'application/json','x-lg-personal':'1','x-lg-media':'1','x-workspace-key':globalThis.fixtureUser?.token||''}
 const r=await api[key][method](new Request("https://example.invalid/"+path,{method,headers,body:get?undefined:Buffer.isBuffer(data)?data:JSON.stringify(data)}))
 if(r.status!==expected)throw Error([path,data?.kind,data?.action,r.status,'expected',expected,(await r.text()).slice(0,160)].join(' '))
 count++
 if(r.headers.get('content-type')?.includes('json'))return r.json()
 return Buffer.from(await r.arrayBuffer())
}
const getData=()=>call('data')
const row=async id=>(await getData()).records.find(x=>x.id===id)
const msg=(type,data,status)=>call('data',{kind:'Desk',type,...data},status)
const today=api.ops.ist().slice(0,10)
{
 const task={kind:'Task',id:'r',title:'Edit',owner:'Test',status:1,date:'2026-12-28'}
 const remind=(hour,rows=[task])=>api.notice.notices(rows,{name:'Test',clock:'2026-12-28T'+hour}).items.find(x=>x.reminder)
 same(remind('09:59'),undefined)
 same(remind('10:00',[task,{...task,owner:'Other'},{...task,status:3},{...task,deleted:true},{...task,date:'2026-12-29'}]).list,[task])
 same(remind('17:59').id,remind('10:00').id)
 check(remind('18:00').id!==remind('10:00').id,'Evening reminder')
 const event={at:'2026-12-28T18:12',by:'Test',action:'Updated'}
 const updated={...task,events:[event]}
 same(remind('18:59',[updated]).list.length,1)
 same(remind('19:00',[updated]),undefined)
 same(remind('19:00',[task,updated]).list,[task])
 same(remind('19:00',[{...task,events:[{...event,by:'Boss'}]}]).list.length,1)
 same(remind('19:00',[{...task,versions:[{...event,history:[]}]}]),undefined)
 same(remind('19:00',[{...task,events:[{...event,at:'2026-12-27T19:30'}]}]).list.length,1)
 same(remind('08:00',[{...task,date:'2026-12-26'}]).list.length,1)
}
await call('data',undefined,403);await call('personal?room=agency',undefined,403)
as("Founder")
for (const role of api.roles.roles.filter(r=>r!=='Founder')){
 const email=role.toLowerCase()+'@example.invalid',userId='fixture-'+role
 profiles.set(role,{email,userId})
 await call('data',{id:userId,title:'Test '+role,kind:'Member',email,role,dept:['Sales','HR'].includes(role)?role:'Design'})
}
const allTopics=new Set()
for(const [role,profile] of profiles){
 as(role)
 if(role!=='Founder'){
  check((await call('unlock')).setup,role+' first login')
  await call('data',undefined,403)
  profile.token=(await call('unlock',{setup:true,email:profile.email,password:crypto.randomUUID()})).token
 }
 const user=await getData()
 same(user.role,role)
 check(!user.records.some(r=>r.lock),'No login state returned')
 const topics=await call('guide')
 for(const topic of topics){
  try{
   const html=renderToStaticMarkup(createElement(api.guideUI.SampleScreen,{topic,user}))
   check(html.length>40,'Empty preview');screens++;allTopics.add(topic.key)
  }catch(e){console.error(role,topic.key);throw e}
 }
 await call('guide',{});same((await getData()).showTour,false)
}
console.log('Role and screen renders',screens,'across',allTopics.size,'topics in',profiles.size,'roles')
as('Founder')
const briefs=[]
for(const [time,expected] of [['09:00',0],['10:59',0],['11:00',1],['11:01',1],['19:59',1],['20:00',2],['20:59',2]]){
 await api.schedule.ensureBrief(briefs,'2040-05-01T'+time);same(briefs.length,expected)
}
same(api.ops.range('2028-02-18','Monthly'),['2028-02-01','2028-02-29'])
same(api.ops.range('2027-01-01','Weekly'),['2026-12-28','2027-01-03'])
for(const size of [20,50,100]){
 same(api.pages.pageRange(103,100,size).end,103)
 same(api.pages.pageRange(0,0,size).start,0)
 same(api.pages.pageRange(103,2,size).start,size)
}
await call('data',{kind:'Client',id:'qc',title:'Sample Studio'},406)
await call('data',{kind:'Client',id:'qc',title:'Sample Studio',email:'qc@example.invalid',contact:'Test',address:'Example',phone:'1112223333',duration:'Monthly',deliverables:'Clips',onboard:today})
for(let i=0;i<2;i++)await call('batch',{action:'project',client:'qc',title:'Example '+i,dept:'Design',time:today+'T11:15',date:today,owner:'Test Team',tasks:Array.from({length:50},(_,j)=>'Clip '+i+'-'+j)})
const tasks=(await getData()).records.filter(r=>r.client==='qc'&&r.kind==='Task')
same(tasks.length,100);same(new Set(tasks.map(t=>t.project)).size,2)
const t=tasks[0]
as('Team')
await call('data',{...t,status:3},406)
await call('data',{...t,delivery:{action:'submit',link:'https://example.invalid/demo'}})
await call('data',{...t,delivery:{action:'submit',link:'https://example.invalid/demo'}},409)
as('Manager')
const manager=await getData()
check(api.notice.notices(manager.records,manager).items.some(x=>x.urgent&&x.task?.id===t.id),'Review alert')
for(const action of ['client','approved'])await call('data',{...await row(t.id),delivery:{action}})
same((await row(t.id)).status,3)
as('Founder')
for(const kind of ['Content','Operations','Follow-ups','Template','Expense'])await call('data',{id:'test-'+kind,kind,title:'Review',date:today,status:0,dept:'Production',owner:'Founder',total:48})
const leads=Array.from({length:30},(_,i)=>({title:'Enquiry '+i,email:i+'@example.invalid'}))
const imp=await call('flow',{action:'import',queue:'Sales',rows:[...leads,leads[3],{}]})
same([imp.added,imp.duplicates,imp.invalid],[30,1,1])
const lead=(await getData()).records.find(r=>r.kind==='Lead'&&r.email===leads[4].email)
await call('data',{...lead,stage:'Won'})
check(!!await row('onboard:'+lead.id),'Won lead handoff')
const bill={id:'test-bill',kind:'Document',type:'Invoice',title:'Content',client:'qc',bill:today,due:today,number:'TEST-1',lines:[['Design',2,500]],payments:[{mode:'Online',date:today,amount:300}]}
await call('data',bill)
const invoice=await row(bill.id)
same([invoice.total,invoice.received],[1000,300])
await call('data',{...invoice,payments:[...bill.payments,{mode:'Offline',amount:701,date:today}]},400)
await call('data',{...invoice,payments:[...bill.payments,{mode:'Offline',amount:700,date:today}]})
same((await row(bill.id)).status,3)
as('Team')
same(await row(bill.id),undefined);await call('data',bill,403);await call('hr?id=fixture-Sales',undefined,403)
check((await call('hr?id=fixture-Team')).privateView,'Own employee file')
await call('batch',{action:'config'},400)
as('HR')
const cfg={action:'config',groups:'Design\nSales',stages:'New\nFinal',rev:0}
await call('batch',cfg)
await call('batch',{...cfg,group:'Sales',rev:1,stages:'Screen\nCall\nHired'})
await call('batch',cfg,400)
const a={title:'One',group:'Sales',phone:'1112223333'}
await call('batch',{action:'import',rows:[a,a,{...a,group:'Design'}]})
const people=(await getData()).records.filter(x=>x.kind==='Hiring'&&x.phone===a.phone)
same(people.length,2)
same(people.map(x=>x.stage).sort(),['New','Screen'])
await call('batch',{...cfg,group:'Sales',rev:2,stages:'Phone\nFinal'})
const hire=await row('hiring:config')
same(api.hire.hiringStages(hire,'Design'),['New','Final'])
same(api.hire.hiringOptions(hire,'Sales',people),['Phone','Final','Screen'])
await call('batch',{...cfg,groups:'Design',rev:3},400)
await call('batch',{...cfg,group:'Sales',rev:3,inherit:true})
same(api.hire.hiringStages(await row('hiring:config'),'Sales'),['New','Final'])
console.log('Timing, pagination, clients, 100 tasks, 30 leads, reviews, finance and hiring passed',count)
as('Founder')
same((await call('hr')).profiles.length,0)
const room=(await msg('group',{members:['fixture-Team'],title:'Production'})).id
same(api.wall.defaultPaper('agency','Agency Chat'),'hq')
same(api.wall.defaultPaper(room,'Production'),'production-studio')
same(api.wall.wallpapers.length,17)
for(const {id} of api.wall.wallpapers)check(existsSync('public'+api.wall.wallpaperUrl(id)),id)
const emoji=JSON.parse(readFileSync('public/emoji.json','utf8'))
for(const g of [0,1,3,4,5,6,7,8,9])check(emoji.some(e=>e[1]===g),'Emoji category '+g)
const path='personal?room='+room
const agency='personal?room=agency'
const photo=readFileSync('public/universe/hq.webp')
const image='data:image/webp;base64,'+photo.toString('base64')
await call(agency,{image:'social-space'})
await call(path,{image})
await call('personal',{image,name:'Guide',sheet:image})
same((await call('personal')).sheet,image)
await call('personal',{image,name:'Guide',sheet:'invalid'},400)
await call('personal',{image:'bad',name:'Guide'},400)
await call(path,{image:'not-a-wallpaper'},400)
same((await call(path)).image,image)
same((await call(agency)).image,'social-space')
as('Team')
same(await call('personal'),null)
same(await call(path),null)
same(await call(agency),null)
await call(agency,{image:'design-studio'})
await call(path,{image:'team-space'})
same((await call(agency)).image,'design-studio')
same((await call(path)).image,'team-space')
await call(path,null);same(await call(path),null)
await msg('chat',{room:'agency',text:'Hello 👋🏽 🚀'})
await msg('complaint',{text:'Private test'})
const {id}=await call('media?op=start',{name:'Test sticker.webp',mime:'image/webp',size:photo.length,scope:room})
const part=await call('media?op=part&n=1&id='+id,photo)
const {key}=await call('media?op=finish&id='+id,[part])
await msg('chat',{room,key,sticker:true})
const media='media?key='+encodeURIComponent(key)
as('Sales');await call(path,undefined,403);await call(media,undefined,403)
const other=await getData()
check(!other.desk.messages.some(m=>m.type==='complaint'||m.room===room),'Group and complaint visibility')
as('Founder')
same((await call(agency)).image,'social-space')
same((await call('personal')).name,'Guide')
await call('personal',null);same(await call('personal'),null)
const messages=(await getData()).desk.messages
check(messages.some(x=>x.room===room&&x.file?.key===key&&x.sticker),'Sticker delivery')
check(messages.some(x=>x.text==='Hello 👋🏽 🚀'),'Unicode round trip')
check(messages.some(x=>x.type==='complaint'),'Founder complaint inbox')
check((await call(media)).equals(photo),'File round trip')
// Universe removal and founder archive, including stale attachment links.
{
 as('Team')
 const {id}=await call('media?op=start',{name:'Private.webp',mime:'image/webp',size:photo.length,scope:room})
 const part=await call('media?op=part&n=1&id='+id,photo)
 const {key}=await call('media?op=finish&id='+id,[part])
 const url='media?key='+encodeURIComponent(key)
 const item=(await msg('chat',{room,text:'Hidden caption',key})).id
 const del={messageId:item,room,rev:1,confirmed:true}
 const history='archive?deletedChats=1',download=history+'&attachment='+encodeURIComponent(item)
 for(const override of [{confirmed:false},{confirmed:undefined},{room:'agency'},{rev:0},{messageId:room}]){
  await msg('deleteChat',{...del,...override},400)
 }
 as('Founder')
 await msg('deleteChat',del,400)
 await call(download,undefined,404)
 check((await call(url)).equals(photo),'File available before confirmation')
 as('Team')
 await msg('deleteChat',del)
 await msg('deleteChat',del,400)
 await msg('chat',{room,key},400)
 const text=(await msg('chat',{room:'agency',text:'Delete text'})).id
 await msg('deleteChat',{...del,room:'agency',messageId:text})
 for(const role of profiles.keys()){
  as(role)
  const desk=(await getData()).desk
  check(!desk.messages.some(m=>m.id===item||m.id===text),'Removed for '+role)
  await call(url,undefined,403)
  if(role!=='Founder'){
   same(desk.deletedCount,undefined)
   await call(history,undefined,403)
   await call(download,undefined,403)
  }
 }
 as('Founder')
 same((await getData()).desk.deletedCount,2)
 same((await call(history)).total,2)
 const files=await call(history+'&files=1&q=hidden&room='+room)
 same(files.total,1)
 const original=files.items[0]
 same(original.text,'Hidden caption')
 same(original.group,'Production')
 same(original.removal.actor,'fixture-Team')
 same(original.by,original.removal.by)
 check((await call(download)).equals(photo),'Founder retrieves original bytes')
 await call('archive?chats=1&attachment='+encodeURIComponent(item),undefined,404)
 for(const type of ['work','agency']){
  const sent=await msg(type,{text:'Archive '+type})
  await msg('deleteChat',{...del,room:type,messageId:sent.id})
 }
 same((await call(history+'&q=Archive')).total,2)
}
{
 const first=await msg('chat',{room:'agency',text:'Multi one'})
 const second=await msg('chat',{room:'agency',text:'Multi two'})
 const items=[first,second].map(({id})=>({id,rev:1}))
 const batch={room:'agency',confirmed:true,items}
 await msg('deleteChat',{...batch,items:[items[0],items[0]]},400)
 await msg('deleteChat',{...batch,items:[items[0],{...items[1],rev:2}]},400)
 await msg('deleteChat',{...batch,room:'work'},400)
 as('Team')
 const other=await msg('chat',{room:'agency',text:'Other author'})
 await msg('deleteChat',{...batch,items:[{id:other.id,rev:1},items[1]]},400)
 as('Founder')
 same((await getData()).desk.messages.filter(m=>m.text?.startsWith('Multi ')).length,2)
 await msg('deleteChat',batch)
 same((await getData()).desk.messages.filter(m=>m.text?.startsWith('Multi ')).length,0)
 same((await call('archive?deletedChats=1&q=Multi')).total,2)
}
// Further isolation and workflow checks, still against the same disposable database.
const week=api.ops.range(today,'Weekly')[0]
const measure=keys=>Object.fromEntries(keys.map(k=>[k,5]))
await msg('week',{client:'qc',week,confirmed:true,note:'OK',summary:'OK',values:{Instagram:measure(api.metrics.channels.Instagram)}})
await msg('goal',{period:today.slice(0,7),person:'fixture-Sales',lane:'Sales',values:measure(api.metrics.targets)})
await call('flow',{action:'group',group:'Mock campaign'})
as('Sales')
await call('flow',{action:'check'})
await call('flow',{action:'leave'})
await msg('idea',{text:'Idea from Sales'})
same((await getData()).desk.goals.length,1)
const flow=(await getData()).flow
flow.live[0][0].color='#ace123'
await call('flow',{action:'submit',rev:flow.rev,list:flow.live})
as('Founder')
await call('flow',{action:'approve',rev:(await getData()).flow.rev})
same((await getData()).flow.live[0][0].color,'#ace123')
// Resolve the separate sales leave record via a manager action.
await call('flow',{action:'reject',member:'fixture-Sales'})
const leaveState=async()=> (await getData()).team.find(m=>m.id==='fixture-Sales').leave
same(await leaveState(),'Rejected')
await call('flow',{action:'approve',member:'fixture-Sales'})
same(await leaveState(),'Approved')
await call('flow',{action:'restore',member:'fixture-Sales'})
same(await leaveState(),'')
same((await getData()).flow.live[0][0].color,'#ace123')
as('Manager')
check((await getData()).desk.messages.some(m=>m.text==='Idea from Sales'),'Manager ideas')
same((await getData()).desk.weeks.length,1)
await call('archive',undefined,403)
const pdf=Buffer.from(api.report.report((await getData()).records,tasks,today,today,'Local QA',today))
same(pdf.slice(0,5).toString(),'%PDF-')
const documents={}
for(const slot of ['mou','proof']){
 const res=await api.files.POST(new Request('https://example.invalid/files',{method:'POST',headers:{'x-client':'qc','x-slot':slot,'x-workspace-key':globalThis.fixtureUser.token},body:pdf}))
 same(res.status,200);documents[slot]=(await res.json()).key
}
await call('data',{...await row('qc'),...documents,confirmed:true,sent:today,signedOn:today})
check((await call('files?key='+documents.mou)).equals(pdf),'Attached MOU')
as('Team')
await call('files?key='+documents.mou,undefined,403)
await call('archive',{},403)
const person='fixture-Team'
async function onboarding(action,rev,fields,expected=200){
 const form=new FormData()
 for(const [name,value] of Object.entries({id:person,action,rev:String(rev),...fields}))form.set(name,value)
 const res=await api.hr.POST(new Request('https://example.invalid/hr',{method:'POST',body:form,headers:{'x-hr-form':'1','x-workspace-key':globalThis.fixtureUser?.token||''}}))
 same(res.status,expected)
}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
const fields=Object.fromEntries(Object.keys(api.hrfields.personal).map(k=>[k,api.hrfields.choices[k]?.[0]||'Sample']))
await onboarding('profile',0,{...fields,joining:today,phone:'1234567890',emergencyPhone:'1234567890',proof:new Blob([pdf]),photo:new Blob([png])})
await onboarding('issue',1,{salary:'100'},403)
as('Founder')
await onboarding('issue',1,{salary:'100'})
as('Team')
await onboarding('signed',2,{letter:new Blob([pdf]),contract:new Blob([pdf])})
check(!!(await call('hr?id='+person)).record.signed,'Signed record marked complete')
as('Founder')
// Room policy and inline mentions. Existing selections and neighboring text survive.
same(api.rooms.mentionAt('a@example.com',13),null)
same(api.rooms.mentionAt('Hello @De',9),{start:6,end:9,query:'de'})
same(api.rooms.chooseMention('Hi @D there',api.rooms.mentionAt('Hi @D there',5),'Dev Patel'),{text:'Hi @Dev Patel there',caret:14})
same(api.rooms.mentionAt('Hi @',4).query,'')
same(api.rooms.inChatWindow('2027-12-27T09:00','2028-12-27T23:59'),true)
same(api.rooms.inChatWindow('2027-12-27T09:00','2028-12-28T00:00'),false)
same(api.rooms.inChatWindow('2028-02-29','2029-02-28'),true)
same(api.rooms.inChatWindow('2028-02-29','2029-03-01'),false)
same(api.fest.festival('2026-12-25'),'Christmas')
same(api.fest.festival('2027-10-29'),'Diwali')
same(api.fest.festival('2027-03-23'),'Holi · Dhuleti')
same(api.fest.festival('2030-01-26'),'Republic Day')
same(api.fest.festival('2027-01-02'),'')
const pic='data:image/png;base64,'+png.toString('base64')
as('HR')
const staff={kind:'Member',id:crypto.randomUUID(),title:'Sample Person',role:'Team',email:'newstaff@example.invalid',dept:'Design',picture:pic}
await call('data',{...staff,role:'Manager'},403)
await call('data',{...staff,groupCreator:true},403)
await call('data',staff)
same((await getData()).desk.directory.find(x=>x.id===staff.id).picture,pic)
await call('data',{...staff,picture:''},403)
const plain=await call('letterhead?plain=1')
check(plain.logo&&!plain.signature&&!plain.gstSign,'HR gets letterhead without signature')
const bands=await call('letterhead?employment=1')
same(bands.length,5)
same(new Set(bands).size,5)
for(const src of bands){
 const b=Buffer.from(src.split(',')[1],'base64')
 same(b.subarray(1,4).toString(),'PNG')
 same(b.readUInt32BE(16),2382)
}
await call('letterhead',undefined,403)
const groupBody={title:'Delegated room',members:['fixture-Team']}
for(const role of ['Team','HR','Sales','Manager','Admin']){
 as(role)
 same((await getData()).desk.canCreate,false)
 await msg('group',groupBody,400)
 await msg('roomLogo',{room:role==='Manager'?room:'agency',picture:pic},400)
}
as('Manager')
await msg('roomLogo',{room:'agency',picture:pic})
await msg('roomLogo',{room:'agency',picture:'http://example.invalid'},400)
same((await getData()).desk.pictures.agency.picture,pic)
as('Founder')
await msg('roomLogo',{room:'agency',picture:'',rev:1})
same((await getData()).desk.pictures.agency.picture,'')
const temp={kind:'Member',id:'grp-manager',title:'Sample Manager',email:'grpmgr@example.invalid',role:'Manager',dept:'Management',groupCreator:true}
await call('data',temp)
profiles.set('Temp',{email:temp.email,userId:temp.id})
as('Temp')
profiles.get('Temp').token=(await call('unlock',{setup:true,email:temp.email,password:crypto.randomUUID()})).token
same((await getData()).desk.canCreate,true)
const created=(await msg('group',{...groupBody,picture:pic})).id
const groupState=(await getData()).desk.groups.find(g=>g.id===created)
check(groupState.members.includes('primary')&&groupState.members.includes(temp.id)&&groupState.picture===pic,'Founder included and round picture retained')
await msg('group',{...groupBody,group:created,rev:1},400)
await msg('roomLogo',{room:created,picture:pic})
as('Founder')
await call('data',{...await row(temp.id),groupCreator:false})
as('Temp');await call('data',undefined,403)
as('Founder')
await call('data',{...await row('qc'),po:'PO-25',picture:pic})
same((await row('qc')).picture,pic)
await call('data',{kind:'Document',id:'test-po',type:'Invoice',number:'QA-1',title:'Sale',bill:today,due:today,client:'qc',total:25})
same((await row('test-po')).po,'PO-25')
await call('data',{kind:'Template',id:'no-invoice',type:'Invoice',title:'Invoice'},406)
await call('data',{kind:'Template',id:'no-follow',type:'Sales follow-up',title:'Sales'},406)
check((await getData()).records.some(x=>x.kind==='Template'&&x.gstBill),'GST template kept')
const mouArt=await call('letterhead?mou=1')
check(mouArt.length===2&&mouArt.every(x=>x.startsWith('data:image/png;base64,')),'Unsigned MOU stationery')
for(const weight of [400,500,600,700])for(const subset of ['latin','devanagari']){
 same(readFileSync('public/mou-type/'+subset+'-'+weight+'.woff2').toString('ascii',0,4),'wOF2')
}
for(const variant of ['app','digital']){
 const terms={kind:'Document',type:'MOU',title:'MOU',id:'mou-'+variant,client:'qc',mouTerms:{variant,scope:'five posts'},tax:18,lines:[['Posts',2,500]]}
 await call('data',terms)
 const x=await row(terms.id)
 same(x.mouTerms.scope,'five posts')
 const html=renderToStaticMarkup(createElement(api.docs.MouForm,{x,c:await row('qc'),E(){}}))
 check(html.includes('1,180')&&html.includes('Sample Studio')&&html.includes(variant==='app'?'Meta advertising':'Website development'),'Agreement '+variant)
 check(!/Puja Partner|DP Institute/.test(html),'No sample company in MOU')
 const measure=(s,pt)=>s.length*pt*.5
 const layout=(doc,c)=>api.mou.layout(doc,c,measure)
 const pages=layout(x,x.billingSnapshot)
 const marks=pages.flat().filter(m=>m.value)
 same(marks[0].size,variant==='app'?13:12)
 same(marks.find(m=>m.value==='five posts').size,variant==='app'?10:9.5)
 same(marks.filter(m=>/^\d\d\. /.test(m.value)).length,16)
 check(marks.some(m=>m.value.includes('₹1,180')),'MOU total with GST')
 const many=layout({...x,mouTerms:{variant,scope:'• Content work\n'.repeat(150)+'Last item'},lines:Array.from({length:70},(_,i)=>['Work '+i,1,20])},null)
 check(many.length>pages.length&&many.flat().some(m=>m.value==='Last item'),'Long scope reflows across pages')
 same(many.flat().filter(m=>/^Work \d+/.test(m.value)).length,70)
 check(many.every(page=>page.slice(0,-2).every(m=>m.y>=150&&m.y+(m.height||0)<=738)),'Letterhead and footer stay clear')
 check(many.every((page,i)=>page.at(-1).value==='Page '+String(i+1).padStart(variant==='app'?1:2,'0')),'MOU page numbers')
 same(many.at(-1).filter(m=>m.value?.includes('Signature & Company Stamp')).length,2)
 check(!/Sample Studio|Puja Partner|DP Institute|undefined|Invalid Date/.test(JSON.stringify(layout({mouTerms:{variant}},null))),'Blank template contains no client')
}
for(const doc of ['Joining letter','Employment contract']){
 const html=renderToStaticMarkup(createElement(api.docs.Letter,{doc,r:{dept:'Production',info:{fullName:staff.title,job:'Producer',joining:today,term:'1 year'},issued:today,salary:12111},brand:{}}))
 check(html.includes(staff.title)&&html.includes('12,111')&&html.includes('iPhone')&&!html.includes('Chirag'),'HR document '+doc)
 same((html.match(/class="hrPaper stationery"/g)||[]).length,doc==='Joining letter'?1:3)
}
const blankLetter=api.hrLetter.letterCopy('Employment contract',{info:{},dept:'Sales'},true)
same(blankLetter.length,3)
check(!/Chirag|iPhone|undefined|Invalid Date|\{\w+\}/.test(JSON.stringify(blankLetter)), 'No sample data and no production-specific terms for office roles')
check(blankLetter.every(p=>p.tag.includes('DRAFT')),'Template previews identified')
const role=api.hrLetter.letterCopy('Employment contract',{info:{fullName:'Sample User',job:'Coordinator',term:'1 year',joining:'2026-12-23'},dept:'Sales',manager:'Assigned Manager',notice:30},false)
check(role.every(p=>!p.tag.includes('DRAFT'))&&role[0].blocks.join(' ').includes('Assigned Manager')&&role[2].blocks.join(' ').includes('22 December 2027'),'Issued dates and reporting manager')
// The same affine scale must carry the head, shoulders and waist through every crop.
function silhouette(shoulder,waist,h=380){
 const w=250,data=new Uint8ClampedArray(w*h*4)
 for(let y=24;y<h;y++){
  const span=y<124?30:y<160?21:y<210?shoulder:waist
  for(let x=125-span;x<125+span;x++)data.set(y<160?[165,110,80,255]:[66,98,145,255],4*(y*w+x))
 }
 const marks=Array.from({length:68},()=>({x:125,y:72}))
 marks[0].x=95;marks[16].x=155;marks[8].y=124
 const frame={data,width:w,height:h}
 const fit=api.fit.framePhoto(frame,marks)
 const orig=data.slice()
 api.fit.blackFabric(frame,fit,[165,110,80])
 check(data.every((v,i)=>i%4!==3||v===orig[i]),'Colouring preserves the silhouette')
 check(data.slice(0,w*160*4).every((v,i)=>v===orig[i]),'Face and neck are preserved')
 check(data[(170*w+125)*4+2]<70,'Colour changes on the garment')
 for(const zoom of [95,100,122]){
  const {scale}=api.fit.placement(fit,zoom)
  check(Math.abs(fit.width*scale/(fit.jaw*scale)-(2*shoulder-1)/60)<1e-8,'Head to shoulder ratio unchanged at zoom '+zoom)
 }
 return fit
}
const fits=[silhouette(78,57),silhouette(91,74),silhouette(112,106)]
check(fits[0].width<fits[1].width&&fits[1].width<fits[2].width,'Preserve different builds')
assert.throws(()=>silhouette(70,65,165),/waist-up/)
for(const f of ['matte/portrait.onnx','matte/ort-wasm-simd.wasm','matte/ort.wasm.min.js','gestures.webp'])check(existsSync('public/portrait/'+f),'Local portrait asset '+f)
check(!/tee\.webp|actions\.webp/.test(readFileSync('app/portrait.ts','utf8')),'No stock body loaded')
// Hide a two-year-old attachment in chat but retain it in the backup.
const oldMessage=messages.find(m=>m.room===room&&m.file?.key===key)
db.prepare("update records set body=json_set(body,'$.at','2015-12-27T12:00') where id=?").run(oldMessage.id)
check(!(await getData()).desk.messages.some(m=>m.id===oldMessage.id),'Chat archive boundary')
await call(media,undefined,403)
check(!!(await row('test-po'))&&!!(await row('qc')),'Other modules remain available')
const historic='archive?attachment='+encodeURIComponent(oldMessage.id)
const past=await call('archive?chat=1&room='+encodeURIComponent(room)+'&start=2015-01-01&end=2015-12-31&q=sticker')
same(past.total,1)
same(past.items[0].id,oldMessage.id)
check((await call(historic)).equals(photo),'Archived original available to owner')
as('Manager');await call('archive?chat=1',undefined,403)
as('Team');await call(historic,undefined,403)
as('Founder')
await call('weekly',{},403)
await call('weekly',undefined,403)
as('Unattended')
const firstReceipt=await call('weekly',{})
same(firstReceipt.stored,true)
same(firstReceipt.drive,'Not connected')
same((await call('weekly')).week,api.catalog.weekOf(today))
same(firstReceipt.missing,0)
as('Founder')
const backup=await call('archive?file=Week-'+firstReceipt.week+'.json')
check(backup.index.byGroup.Production.includes(oldMessage.id),'Old room item archived')
check(backup.index.byEmployee['Test Team'].includes(oldMessage.id),'Employee archive index')
check(backup.index.byClient['Sample Studio'].includes('test-po'),'Client archive index')
check(backup.index.byDepartment.Design.length>0,'Department archive index')
check(backup.files.some(x=>x.key===key&&x.driveName&&x.name==='Test sticker.webp'),'Original file metadata')
same(backup.missing.length,0)
check(!JSON.stringify(backup).includes(profiles.get('Temp').token),'No login key in backup')
const limit=500*1024*1024
await call('media?op=start',{name:'Big test',size:limit+1,scope:room},413)
const maxFile=await call('media?op=start',{name:'Test',size:limit,scope:room})
check(!!maxFile.id,'Exactly 500 MB accepted')
// Offline Drive test, refusing any unrecognised requests. Simulate an interrupted 500 MB file.
const realFetch=globalThis.fetch
const meta={key:'large-attachment',etag:'rev1',size:limit}
let progress=0,sessions=0,resumes=0,interrupted=false,cache
const env={DRIVE_FOLDER_ID:'mock-folder',DRIVE_CLIENT_ID:'client',DRIVE_CLIENT_SECRET:'secret',DRIVE_REFRESH_TOKEN:'refresh',BUCKET:{
 get(k,{range}={}){if(!range)return cache?{json:()=>JSON.parse(cache)}:null
 check(range.length<=8388608,'bounded read')
 return {...meta,arrayBuffer:()=>new ArrayBuffer(range.length)}},
 put(k,body){cache=body}
}}
const mockFolder=(id,shared=false)=>Response.json({id,mimeType:'application/vnd.google-apps.folder',trashed:false,ownedByMe:true,shared,parents:['mock-folder'],capabilities:{canAddChildren:true}})
globalThis.fetch=async(url,opts)=>{
 if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'fixture'})
 if(url.includes('/files/mock-folder?'))return mockFolder('mock-folder')
 if(url.includes('/files/mock-sub?'))return mockFolder('mock-sub')
 if(url.includes('/drive/v3/files?fields=id')&&opts.method==='POST')return Response.json({id:'mock-sub'})
 if(opts.method==='POST'&&url.includes('uploadType=resumable')){sessions++;return new Response(null,{headers:{location:'https://www.googleapis.com/upload/drive/v3/files?upload_id=fixture'}})}
 if(opts.method!=='PUT'||!url.endsWith('upload_id=fixture'))throw Error('Unexpected request')
 const range=opts.headers['Content-Range']
 if(range.startsWith('bytes *'))resumes++
 else{
  const [start,end,size]=range.match(/\d+/g).map(Number)
  same(size,limit);same(start,progress);same(opts.body.byteLength,end-start+1)
  progress=end+1
  if(!interrupted){interrupted=true;throw Error('simulated outage')}
 }
 return progress===limit?Response.json({id:'stored',size:limit,parents:['mock-sub']}):new Response(null,{status:308,headers:{Range:'bytes=0-'+(progress-1)}})
}
try{
 await assert.rejects(api.drive.drive(env,[meta]),/simulated outage/)
 let complete=false
 for(let i=0;i<5&&!complete;i++)complete=await api.drive.drive(env,[meta])
 check(complete&&progress===limit&&resumes>=2&&sessions===1,'500MB resumable transfer confirmed by server')
 same(await api.drive.drive(env,[meta]),true);same(sessions,1)
}finally{globalThis.fetch=realFetch}

// The owner alone can grant an offline connection and only to the original private destination.
const workspace=globalThis.workspaceFixture
const origin='https://example.invalid'
Object.assign(workspace,{DRIVE_WRAP_KEY:Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64'),DRIVE_FOLDER_ID:'mock-folder',DRIVE_APP_ORIGIN:origin})
const connect=async(data,from=origin)=>api.connect.POST(new Request(origin+'/drive-connect',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(data)}))
const start={op:'start',web:{client_id:'12345-example.apps.googleusercontent.com',client_secret:crypto.randomUUID(),redirect_uris:[origin+'/drive-connect']}}
as('Team')
same((await connect(start)).status,403)
as('Founder')
same((await connect(start,'https://other.invalid')).status,403)
same((await connect({...start,web:{...start.web,redirect_uris:[]}})).status,400)
const authURL=new URL((await (await connect(start)).json()).url)
same(authURL.searchParams.get('access_type'),'offline')
same(authURL.searchParams.get('scope'),'https://www.googleapis.com/auth/drive.file')
const state=authURL.searchParams.get('state')
check(!memory.get('private-system/google/start-'+state).body.includes(start.web.client_secret),'Encrypted at rest')
const callback=()=>api.connect.GET(new Request(origin+'/drive-connect?state='+state+'&code=sample'))
const fixtureRefresh=crypto.randomUUID()
let sharedFolder=true,uploadsSent=0
globalThis.fetch=async(url,opts)=>{
 if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'short',scope:authURL.searchParams.get('scope'),refresh_token:fixtureRefresh})
 if(url.includes('/files/mock-folder?'))return mockFolder('mock-folder',sharedFolder)
 if(url.includes('/files/mock-sub?'))return mockFolder('mock-sub')
 if(url.includes('/drive/v3/files?fields=id')&&opts.method==='POST')return Response.json({id:'mock-sub'})
 if(url.includes('uploadType=multipart')){
  uploadsSent++
  return Response.json({id:'upload-id',parents:['mock-sub'],size:3})
 }
 throw Error('Unexpected connection request')
}
try{
 const redirect=await callback()
 const ticket=new URL(redirect.headers.get('location')).searchParams.get('pick')
 check(!!ticket,'OAuth exchange')
 same((await callback()).headers.get('location'),origin+'/drive-setup?retry')
 const picker=await (await connect({op:'picker',ticket})).json()
 same(picker,{access:'short',app:'12345'})
 same((await connect({op:'connect',ticket,folder:'other'})).status,400)
 same((await connect({op:'connect',ticket,folder:'mock-folder'})).status,400)
 same(await api.connection.configured(workspace),false)
 same(uploadsSent,0)
 sharedFolder=false
 const saved=await connect({op:'connect',ticket,folder:'mock-folder'})
 same(saved.status,200)
 check(await api.connection.configured(workspace),'Owner credential saved')
 check(!memory.get('private-system/google/grant').body.includes(fixtureRefresh),'Refresh token encrypted')
 same((await connect({op:'picker',ticket})).status,400)
 const item={key:'private-hr/mock/scan.pdf',etag:'abc',size:3}
 const local=new Map([[item.key,{...item,arrayBuffer:()=>new Uint8Array([1,2,3]).buffer}]])
 const mock={...env,BUCKET:{get:k=>local.get(k),put:(k,v)=>local.set(k,{json:()=>JSON.parse(v)})}}
 same(await api.drive.drive(mock,[item]),true)
 same(await api.drive.drive(mock,[item]),true)
 same(uploadsSent,1)
 sharedFolder=true
 await assert.rejects(api.drive.drive(mock,[item]),/Folder/)
 same(uploadsSent,1)
 check(!memory.get('private-system/archive/Live.json').body.includes(fixtureRefresh),'OAuth secret excluded from exports')
}finally{globalThis.fetch=realFetch;await api.connection.forget(workspace,'grant')}
const archive=await call('archive',{})
check(archive.files.includes('Live.json'),'Latest workspace snapshot maintained even before Drive is connected')
same(archive.error,'')
same(archive.files.filter(name=>name.endsWith('.pdf')).length,3)
for(const name of archive.files){
 const bytes=await call('archive?file='+name)
 if(name.endsWith('.pdf'))same(bytes.slice(0,5).toString(),'%PDF-')
 else{
  const backup=bytes
  same(backup.version,'V5.05')
  check(!backup.files.some(f=>f.key.startsWith('private-system/')),'No personal wallpapers or portraits in shared backups')
  check(!backup.data.some(x=>x.lock),'No member login secrets in backup')
 }
}
const signingKey=crypto.getRandomValues(new Uint8Array(32))
workspace.ARCHIVE_SIGNING_KEY=Buffer.from(signingKey).toString('base64')
const mac=await crypto.subtle.importKey('raw',signingKey,{name:'HMAC',hash:'SHA-256'},false,['sign'])
async function transfer(data,age=0,invalid=false){
 const at=String(Math.floor(Date.now()/1000)-age)
 const body=JSON.stringify({folder:workspace.DRIVE_FOLDER_ID,...data})
 const proof=await crypto.subtle.sign('HMAC',mac,new TextEncoder().encode(at+'\n'+body))
 return api.transfer.POST(new Request(origin+'/backup-transfer',{method:'POST',body,headers:{'x-archive-time':at,'x-archive-signature':invalid?'0'.repeat(64):Buffer.from(proof).toString('hex')}}))
}
same((await transfer({op:'prepare'})).status,403)
as('Unattended')
same((await transfer({op:'prepare'},1000)).status,403)
same((await transfer({op:'prepare'},0,true)).status,403)
same((await transfer({op:'prepare',folder:'different'})).status,403)
same((await transfer({op:'read',path:'private-system/google/grant',etag:'fake'})).status,403)
same((await transfer({op:'read',path:'private-system/preferences/portrait',etag:'fake'})).status,403)
same((await transfer({op:'read',path:'private-system/archive/Live.json',etag:'stale'})).status,409)
same((await transfer({op:'receipt',count:0,stamp:'fake'})).status,400)
as('Team');await call('unlock',{logout:true});await call('data',undefined,403)
console.log('PASS',count,'assertions including',screens,'render checks.',emoji.length,'base emoji entries')
db.close()
