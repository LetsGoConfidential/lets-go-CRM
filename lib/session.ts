import 'server-only'
import {createServerClient} from '@supabase/ssr'
import {cookies,headers} from 'next/headers'
export async function session(){
 const jar=await cookies()
 return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
  cookies:{getAll:()=>jar.getAll(),setAll:items=>{for(const {name,value,options} of items)jar.set(name,value,options)}}
 })
}
export async function currentUser(){
 const {data:{user}}=await (await session()).auth.getUser()
 if(!user?.email_confirmed_at||!user.email||user.is_anonymous)return null
 return {email:user.email,userId:user.id}
}
export async function scheduled(){
 const secret=process.env.CRON_SECRET
 return !!secret&&(await headers()).get('authorization')==='Bearer '+secret
}
