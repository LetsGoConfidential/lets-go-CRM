import {env} from 'cloudflare:workers'
import {inChatWindow} from '../roomTools'
import {ist} from '../ops'
import {access} from '../data/permissions'
import {archive,status,root} from './engine'
export async function GET(req:Request){
 const a=await access(req)
 if(!a?.owner)return new Response(null,{status:403})
 const params=new URL(req.url).searchParams,attachment=params.get('attachment')
 const deleted=params.get('deletedChats')==='1'
 if(deleted||params.has('chat')||attachment){
 const today=ist()
 const archived=(x:any)=>x?.kind==='Desk'&&['chat','agency','work'].includes(x.type)&&(deleted?x.deleted===true&&!!x.removal:!x.deleted&&!inChatWindow(x.at,today))
 if(attachment){
 const x=a.map.get(attachment)
 if(!archived(x)||typeof x?.file?.key!=='string'||!x.file.key.startsWith('private-media/'))return new Response(null,{status:404})
 const obj=await env.BUCKET!.get(x.file.key)
 if(!obj||obj.customMetadata?.scope!==(x.room||x.type))return new Response(null,{status:404})
 return new Response(obj.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(x.file.name),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
 }
 const groups=new Map<string,string>([['agency','Agency Chat'],['work','Work Toks']])
 for(const x of a.all)if(x.kind==='Desk'&&x.type==='group')groups.set(x.id,x.title)
 const room=params.get('room'),start=params.get('start'),end=params.get('end'),q=(params.get('q')||'').trim().toLowerCase()
 const page=Math.max(0,Number.parseInt(params.get('page')||'0')||0),size=20
 const source=deleted?[...a.map.values()]:a.all
 const rows=source.filter(x=>archived(x)&&(!deleted||params.get('files')!=='1'||x.file)&&(!room||room===(x.room||x.type))&&(!start||x.at.slice(0,10)>=start)&&(!end||x.at.slice(0,10)<=end)&&[x.dept,x.by,x.text,x.file?.name,x.removal?.group,x.removal?.by].join(' ').toLowerCase().includes(q)).sort((x,y)=>deleted?y.removal.time-x.removal.time:y.at.localeCompare(x.at))
 return Response.json({page,more:(page+1)*size<rows.length,total:rows.length,groups:Array.from(groups,([id,title])=>({id,title})),items:rows.slice(page*size,page*size+size).map(x=>({...x,group:x.removal?.group||groups.get(x.room||x.type)||'Archived group'}))},{headers:{'Cache-Control':'private, no-store'}})
 }
 const file=new URL(req.url).searchParams.get('file')
 if(file){
 if(!/^[\w-]+\.(pdf|json)$/.test(file))return new Response(null,{status:400})
 const obj=await env.BUCKET!.get(root+'archive/'+file)
 if(!obj)return new Response(null,{status:404})
 return new Response(obj.body,{headers:{'Content-Disposition':'attachment; filename="'+file+'"','Cache-Control':'private, no-store','Content-Type':file.endsWith('.pdf')?'application/pdf':'application/json'}})
 }
 return Response.json(await status(env),{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 if(req.headers.get('content-type')!=='application/json'||!(await access(req))?.owner)return new Response(null,{status:403})
 await archive(env,true)
 return GET(req)
}
