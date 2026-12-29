import {env} from 'cloudflare:workers'
import {seed} from '../seed'
import {getChatGPTUser} from '../chatgpt-auth'
import {profile,level} from '../policy'
export const primary='letsgoconfidential@gmail.com'
export async function identity(){
 const u=await getChatGPTUser()
 if(!u)return null
 const rows=await env.DB!.prepare("select * from records where id not glob 'hr:*'").all<any>()
 const map=new Map(seed.map(x=>[x.id,x]))
 for(const r of rows.results)map.set(r.id,{...JSON.parse(r.body),id:r.id,rev:r.rev})
 const all=[...map.values()].filter(x=>!x.deleted)
 const staff=all.filter(x=>x.kind==='Member')
 const taken=new Set(staff.map(x=>+x.os).filter(Boolean))
 let n=1
 for(const x of staff.filter(x=>!x.os).sort((a,b)=>a.id.localeCompare(b.id))){while(taken.has(n))n++;x.os=String(n++).padStart(2,'0')}
 const email=u.email.trim().toLowerCase()
 const member=all.find(x=>x.kind==='Member'&&x.email?.toLowerCase()===email)
 const owner=email===primary
 if(!owner&&(!member||member.suspended))return null
 return {owner,member,email,all,map,userId:u.userId}
}
export async function digest(s:string){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
}
export async function access(req?:Request){
 const i=await identity()
 if(!i)return null
 const {member,owner}=i
 if(!owner){
 const token=req?.headers.get('x-workspace-key')
 if(!token||!member.lock||member.lock.uid!==i.userId||member.lock.expires<=Date.now()||member.lock.key!==await digest(token))return null
 }
 const auth=profile(owner?{role:'Founder',title:'Founder'}:member)
 return {...i,...auth,auth,allowed:(x:any)=>level(auth,x)>0,write:(x:any)=>level(auth,x)===2}
}
