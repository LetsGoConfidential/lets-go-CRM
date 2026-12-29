import {NextRequest,NextResponse} from 'next/server'
import {createServerClient} from '@supabase/ssr'
export async function proxy(req:NextRequest){
 const response=NextResponse.next()
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
  cookies:{getAll:()=>req.cookies.getAll(),setAll:items=>{
   for(const {name,value,options} of items)response.cookies.set(name,value,options)
  }}
 })
 const {data:{user}}=await client.auth.getUser()
 if(!user?.email_confirmed_at||user.is_anonymous){
  return NextResponse.redirect(new URL(req.nextUrl.pathname==='/drive-setup'?'/login?drive=1':'/login',req.url))
 }
 response.headers.set('Cache-Control','private, no-store')
 return response
}
export const config={matcher:['/','/drive-setup']}
