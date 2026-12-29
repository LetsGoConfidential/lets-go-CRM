import {env} from 'cloudflare:workers'
import {inChatWindow} from '../roomTools'
import {ist} from '../ops'
import {acceptsFinal} from '../delivery'
export const actor=(a:any)=>a.owner?'primary':a.member?.id
export function inRoom(a:any,room:string){
 if(room==='agency')return true
 if(room==='work')return !!(a.founder||a.role==='Manager'||a.member?.opsChat)
 const g=a.map.get(room)
 return !!(g&&!g.deleted&&g.kind==='Desk'&&g.type==='group'&&g.members.includes(actor(a)))
}
export function permitted(a:any,scope:string,write=false){
 if(scope==='logo')return a.founder
 if(scope.startsWith('task:')){
 const x=a.map.get(scope.slice(5))
 return !!(x&&!x.deleted&&acceptsFinal(x)&&(write?a.write(x):a.allowed(x)))
 }
 return inRoom(a,scope)
}
export async function attachment(a:any,scope:string,key:string){
 if(!/^private-media\/[a-f0-9-]{36}$/.test(key)||!permitted(a,scope,true))return
 const obj=await env.BUCKET!.head(key),m=obj?.customMetadata
 if(!obj||!m||m.scope!==scope||m.author!==actor(a)||scope==='logo'&&!m.mime)return
 return {key,name:decodeURIComponent(m.name),size:obj.size,preview:!!m.mime&&obj.size<=12*1024*1024}
}
export function shared(a:any,scope:string,key:string){
 if(scope==='logo')return a.all.some((x:any)=>x.kind==='Desk'&&x.type==='group'&&x.logo?.key===key&&inRoom(a,x.id))
 if(!permitted(a,scope))return false
 if(scope.startsWith('task:'))return a.map.get(scope.slice(5)).versions?.some((v:any)=>v.file?.key===key)
 return a.all.some((x:any)=>x.kind==='Desk'&&x.type==='chat'&&x.room===scope&&x.file?.key===key&&inChatWindow(x.at,ist()))
}
