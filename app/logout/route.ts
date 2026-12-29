import {session} from '@/lib/session'
import {redirect} from 'next/navigation'
export async function POST(req:Request){
 if(new URL(req.url).origin!==req.headers.get('origin'))return new Response(null,{status:403})
 await (await session()).auth.signOut({scope:'local'})
 redirect('/login')
}
