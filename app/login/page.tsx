import {redirect} from 'next/navigation'
import {session} from '@/lib/session'

async function login(form:FormData){
 'use server'
 const client=await session()
 const {error}=await client.auth.signInWithPassword({
  email:String(form.get('email')).trim(),password:String(form.get('password'))
 })
 if(error)redirect('/login?error=1')
 redirect(form.get('drive')==='1'?'/drive-setup':'/')
}
export default async function Login({searchParams}:{searchParams:Promise<{error?:string,drive?:string}>}){
 const params=await searchParams
 return <main style={{minHeight:'100dvh',display:'grid',placeItems:'center',background:'#f5f5f7',color:'#19191e',padding:20}}>
  <form action={login} style={{display:'grid',gap:18,width:'min(390px,90vw)',padding:32,borderRadius:24,background:'white',boxShadow:'0 12px 48px #15152510'}}>
   <strong style={{color:'#c62a35'}}>Let’s Go. Digitals</strong>
   <h1 style={{fontSize:26}}>Sign in to your workspace</h1>
   <input type="hidden" name="drive" value={params.drive==='1'?'1':'0'}/>
   <label>Email<input required name="email" type="email" autoComplete="username" style={{width:'100%',padding:12,border:'1px solid #bbb',borderRadius:10}}/></label>
   <label>Password<input required name="password" type="password" autoComplete="current-password" style={{width:'100%',padding:12,border:'1px solid #bbb',borderRadius:10}}/></label>
   {params.error&&<p role="alert">Sign-in failed. Check your email and password or contact your administrator.</p>}
   <button style={{padding:14,borderRadius:12,background:'#c62a35',color:'white'}}>Sign in</button>
  </form>
 </main>
}
