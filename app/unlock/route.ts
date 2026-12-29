import {derive} from '../password'
import {identity,digest} from '../data/permissions'
import {env} from 'cloudflare:workers'
const json=(body:any,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export async function GET(){
 const i=await identity()
 return i?json({email:i.member?.workEmail||i.email,setup:!i.owner&&!i.member.lock?.hash,owner:i.owner}):json({blocked:true},403)
}
export async function POST(req:Request){
 if(req.headers.get('content-type')!=='application/json')return json({},403)
 const i=await identity()
 if(!i||i.owner)return json({},403)
 const {email,password,setup,logout}=await req.json() as any
 const {id,rev, ...body}=i.member
 const lock=body.lock||{}
 async function update(l:any){
 const r=await env.DB!.prepare('update records set body=?,rev=rev+1 where id=? and rev=?').bind(JSON.stringify({...body,lock:l}),id,rev).run()
 return !!r.meta.changes
 }
 if(logout){
 if(lock.key===await digest(req.headers.get('x-workspace-key')||''))await update({...lock,key:null,expires:0})
 return json({})
 }
 if(lock.until>Date.now())return json({error:'Try again in five minutes.'},429)
 if(typeof email!=='string'||email.trim().toLowerCase()!==(i.member.workEmail||i.email)||typeof password!=='string'||password.length<12||password.length>128||!!setup!==!lock.hash)return json({error:'Check your email and password or reload this page.'},400)
 const salt=lock.salt||crypto.randomUUID()
 const hash=await derive(password,salt)
 if(lock.hash&&hash!==lock.hash){
 const failed=(lock.failed||0)+1
 await update({...lock,failed:failed%5,until:failed>=5?Date.now()+300000:0})
 return json({error:'Password incorrect. Ask your administrator for a reset if needed.'},403)
 }
 const token=crypto.randomUUID()+crypto.randomUUID()
 if(!await update({hash,salt,key:await digest(token),uid:i.userId,expires:Date.now()+43200000}))return json({error:'Access changed. Reload and try again.'},409)
 return json({token})
}
