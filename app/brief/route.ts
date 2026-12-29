import {getChatGPTUser} from '../chatgpt-auth'
import {ist} from '../ops'
import {seed} from '../seed'
import {db} from '../flow/core'
import {ensureBrief} from './build'
const deny=()=>new Response(null,{status:403})
async function receipt(){
 const at=ist()
 const rows=await db().prepare("select id,json_extract(body,'$.at') as at from records where id glob 'system:notice:*' order by id desc limit 2").all()
 return Response.json({at,receipts:rows.results},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 if(await getChatGPTUser()||req.headers.get('content-type')!=='application/json')return deny()
 const rows=await db().prepare("select * from records where id not glob 'hr:*' and id not glob 'desk:*'").all<any>()
 const map=new Map(seed.map(x=>[x.id,x]))
 for(const r of rows.results)map.set(r.id,{...JSON.parse(r.body),id:r.id})
 await ensureBrief([...map.values()].filter(x=>!x.deleted),ist())
 return receipt()
}
export async function GET(){if(await getChatGPTUser())return deny();return receipt()}
