import {scheduled} from '@/lib/session'
import {db,routeLeads} from '../flow/core'
import {ist} from '../ops'
const key='system:noon'
const deny=()=>new Response(null,{status:403})
export async function POST(req:Request){
 if(!await scheduled()||req.headers.get('content-type')!=='application/json')return deny()
 const at=ist()
 const rows=await db().read('routing')
 const all=rows.results.map(r=>({...JSON.parse(r.body),id:r.id,rev:r.rev})).filter(x=>!x.deleted)
 const state=at.slice(11)>='12:00'?'processed':'before noon'
 if(state==='processed')await routeLeads(all,at)
 const result={kind:'RoutingReceipt',at,state}
 await db().write({mode:'receipt',id:key,body:result}).run()
 return Response.json(result)
}
export async function GET(){
 if(!await scheduled())return deny()
 const rows=await db().read('one',key)
 return Response.json(JSON.parse(rows.results[0]?.body||'{}'),{headers:{'Cache-Control':'no-store'}})
}
