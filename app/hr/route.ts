import {env} from 'cloudflare:workers'
import {access} from '../data/permissions'
import {personal,choices,slots} from '../hrfields'
import {ist} from '../ops'
import parts from '../letterhead/parts'
const db=()=>env.DB!
const reply=(value:any,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(error='Access denied.',status=403)=>reply({error},status)
const idOf=(id:string)=>'hr:'+id
async function find(id:string){
 const row=await db().prepare('select body,rev from records where id=?').bind(idOf(id)).first<any>()
 return row?{...JSON.parse(row.body),rev:row.rev}:null
}
function eligible(a:any,id:string){
 const m=a.map.get(id)
 return m?.kind==='Member'&&!m.deleted&&(a.founder||a.member?.id===id||a.admin&&!['Founder','Admin'].includes(m.role))?m:null
}
export async function GET(req:Request){
 const a=await access(req);if(!a)return fail()
 const q=new URL(req.url).searchParams,id=q.get('id')||'',slot=q.get('slot')
 if(!id&&a.founder){
 const rows=await db().prepare("select body,rev from records where id glob 'hr:*'").all<any>()
 return reply({profiles:rows.results.map(r=>({...JSON.parse(r.body),rev:r.rev}))})
 }
 const m=eligible(a,id);if(!m)return fail()
 const record=await find(id),privateView=a.founder||a.member?.id===id&&m.email===a.email
 if(record&&record.email!==m.email&&!a.founder)return fail()
 if(slot){
 if(!privateView||!Object.hasOwn(slots,slot)||!record)return fail()
 const archive=q.get('version')
 const entry=archive?record.history?.find((x:any)=>x.version===Number(archive)):record
 const key=entry?.files?.[slot]
 if(!key||!key.startsWith('private-hr/'+encodeURIComponent(id)+'/'))return fail()
 const obj=await env.BUCKET!.get(key)
 if(!obj)return fail('File not found.',404)
 return new Response(obj.body,{headers:{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="'+slot+'.'+key.split('.').pop()+'"'}})
 }
 const view=!record?null:privateView?record:{info:record.info,rev:record.rev,issued:record.issued}
 return reply({record:view,member:{name:m.title,email:m.email,dept:m.dept},privateView,brand:privateView?{logo:parts.logo,foot:parts.foot}:undefined})
}
export async function POST(req:Request){
 const a=await access(req)
 if(!a||req.headers.get('x-hr-form')!=='1')return fail()
 if(Number(req.headers.get('content-length'))>22500000)return fail('Files too large.',413)
 const f=await req.formData(),val=(k:string)=>String(f.get(k)||'').trim(),id=val('id'),action=val('action')
 const m=eligible(a,id);if(!m||m.suspended)return fail()
 const old=await find(id),rev=old?.rev||0,at=ist(),self=a.member?.id===id
 if(Number(val('rev'))!==rev)return fail('The record changed. Reopen it before saving.',409)
 if(old&&old.email!==m.email)return fail()
 const next:any={...old,member:id,email:m.email,dept:m.dept,updated:at,by:a.name,files:{...old?.files}}
 delete next.rev
 let welcome=false
 const uploads:string[]=[]
 if(action==='profile'){
 if(old&&(!a.admin||self&&!a.founder)||old?.issued&&!a.founder&&!a.admin)return fail()
 const info=Object.fromEntries(Object.keys(personal).map(k=>[k,val(k)]))
 for(const [key,s] of Object.entries(info)){
 if(!s||s.length>(key==='responsibilities'?900:300)||choices[key]&&!choices[key].includes(s))return fail('Check '+personal[key]+'.',400)
 }
 if(!/^\d{4}-\d{2}-\d{2}$/.test(info.joining)||!Number.isFinite(Date.parse(info.joining))||new Date(info.joining).toISOString().slice(0,10)!==info.joining)return fail('Check joining date.',400)
 if(![info.phone,info.emergencyPhone].every(x=>/^[+\d ()-]{7,24}$/.test(x)&&x.replace(/\D/g,'').length>=7))return fail('Check both phone numbers.',400)
 if(old?.issued){
 next.history=[...(old.history||[]),{version:old.version,issued:old.issued,info:old.info,dept:old.dept,salary:old.salary,files:old.files}]
 delete next.files.letter;delete next.files.contract;delete next.issued;delete next.signed;delete next.salary
 }
 next.info=info
 uploads.push('proof','photo')
 }else if(action==='issue'){
 if(!a.founder||!old?.info||old.issued)return fail()
 if(!/^\d{1,9}$/.test(val('salary'))||!Number(val('salary')))return fail('Enter a positive monthly salary.',400)
 next.salary=Number(val('salary'));next.issued=at.slice(0,10);next.version=(old.version||0)+1
 welcome=!old.welcomed;next.welcomed=true
 }else if(action==='signed'){
 if(!old?.issued||(!self&&!a.founder)||old.signed&&!a.founder)return fail()
 uploads.push('letter','contract')
 }else return fail()
 const files=[]
 for(const slot of uploads){
 const file=f.get(slot)
 if(!file||typeof file==='string'||!file.size){if(!next.files[slot]&&action==='profile')return fail('Attach '+slots[slot]+'.',400);continue}
 if(file.size>10485760)return fail('Maximum file size is 10 MB.',413)
 const bytes=await file.arrayBuffer(),b=new Uint8Array(bytes)
 const ext=String.fromCharCode(...b.slice(0,5))==='%PDF-'?'pdf':b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71?'png':b[0]===255&&b[1]===216&&b[2]===255?'jpg':''
 if(!ext||slot==='photo'&&ext==='pdf')return fail('Use JPG or PNG for photos. Other documents can also be PDF.',400)
 if(action==='signed'&&old.files[slot]&&!a.founder)return fail()
 const key='private-hr/'+encodeURIComponent(id)+'/'+slot+'/'+crypto.randomUUID()+'.'+ext
 files.push({key,bytes});next.files[slot]=key
 }
 if(action==='signed'){
 if(!files.length)return fail('Choose a signed file.',400)
 if(next.files.letter&&next.files.contract)next.signed=at
 }
 if(files.length&&!env.BUCKET)return fail('Storage unavailable.',503)
 for(const x of files)await env.BUCKET!.put(x.key,x.bytes)
 const write=db().prepare('insert into records values(?,?,?) on conflict(id) do update set body=excluded.body,rev=excluded.rev where records.rev=?').bind(idOf(id),JSON.stringify(next),rev+1,rev)
 const msg={kind:'Desk',hidden:true,type:'agency',by:'Let’s Go. Digitals',dept:'HR',at,text:'🎉 Welcome to the team, '+m.title+'! We’re excited to have you join our '+m.dept+' department as '+next.info.job+'. Team, please say hello and help '+m.title+' settle in. Wishing you a wonderful start at Let’s Go. Digitals!'}
 const result=welcome?(await db().batch([write,db().prepare('insert or ignore into records select ?,?,1 where changes()=1').bind('desk:welcome:'+id,JSON.stringify(msg))]))[0]:await write.run()
 if(!result.meta.changes){for(const x of files)await env.BUCKET!.delete(x.key);return fail('Record changed. Reopen it before saving.',409)}
 return reply({ok:true})
}
