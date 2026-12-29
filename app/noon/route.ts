import {getChatGPTUser} from '../chatgpt-auth'
import {db,routeLeads} from '../flow/core'
import {ist} from '../ops'
// Private Site dispatch authenticates the service. No visitor, input records or client data.
const key='system:noon'
const deny=()=>new Response(null,{status:403})
export async function POST(req:Request){
 if(await getChatGPTUser()||req.headers.get('content-type')!=='application/json')return deny()
 const at=ist()
 const rows=await db().prepare("select * from records where json_extract(body,'$.kind') in ('Shift','Member','Lead')").all<any>()
 const all=rows.results.map(r=>({...JSON.parse(r.body),id:r.id,rev:r.rev})).filter(x=>!x.deleted)
 const state=at.slice(11)>='12:00'?'processed':'before noon'
 if(state==='processed')await routeLeads(all,at)
 const result={kind:'RoutingReceipt',at,state}
 await db().prepare('insert into records values(?,?,1) on conflict(id) do update set body=excluded.body,rev=records.rev+1').bind(key,JSON.stringify(result)).run()
 return Response.json(result)
}
export async function GET(){
 if(await getChatGPTUser())return deny()
 const rows=await db().prepare("select body from records where id='system:noon'").all<any>()
 return Response.json(JSON.parse(rows.results[0]?.body||'{}'),{headers:{'Cache-Control':'no-store'}})
}
