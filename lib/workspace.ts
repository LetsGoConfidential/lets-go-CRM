import 'server-only'
import {createClient} from '@supabase/supabase-js'
import {bucket} from './storage'
import {after} from 'next/server'

export function admin(){
 const key=process.env.SUPABASE_SECRET_KEY
 if(!key)throw Error('Set SUPABASE_SECRET_KEY on the server')
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,key,{auth:{persistSession:false,autoRefreshToken:false}})
}
export async function rpc(op:string,args:unknown={}){
 const {data,error}=await admin().rpc('lgd_workspace',{op,args})
 if(error)throw Error(error.message)
 if(op==='write'&&data.some(Boolean)||op==='remove'&&data>0){
  after(async()=>{
   const {archive}=await import('@/app/archive/engine')
   await archive(env)
  })
 }
 return data
}
type Change={mode:'save'|'ignore'|'insert'|'update'|'receipt',id:string,body:unknown,rev?:number,dependent?:boolean}
export function write(change:Change){
 return {change,async run(){return (await batch([{change}]))[0]}}
}
async function batch(items:{change:Change}[]){
 const counts:number[]=await rpc('write',items.map(x=>x.change))
 return counts.map(changes=>({meta:{changes}}))
}
async function read(scope:string,id?:string){
 const rows:{id:string,body:any,rev:number}[]=await rpc('read',{scope,id})
 return {results:rows.map(r=>({...r,body:JSON.stringify(r.body)}))}
}
export const env={
 DRIVE_APP_ORIGIN:process.env.DRIVE_APP_ORIGIN,
 DRIVE_FOLDER_ID:process.env.DRIVE_FOLDER_ID,
 DRIVE_CLIENT_ID:process.env.DRIVE_CLIENT_ID,
 DRIVE_CLIENT_SECRET:process.env.DRIVE_CLIENT_SECRET,
 DRIVE_REFRESH_TOKEN:process.env.DRIVE_REFRESH_TOKEN,
 DRIVE_WRAP_KEY:process.env.DRIVE_WRAP_KEY,
 ARCHIVE_SIGNING_KEY:process.env.ARCHIVE_SIGNING_KEY,
 DB:{read,batch,write,rpc},get BUCKET(){return bucket()}
}
