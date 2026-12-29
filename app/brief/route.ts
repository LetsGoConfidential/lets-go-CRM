import {scheduled} from '@/lib/session'
import {ist} from '../ops'
import {seed} from '../seed'
import {db} from '../flow/core'
import {ensureBrief} from './build'
const deny=()=>new Response(null,{status:403})
async function receipt(){
 const at=ist()
 const rows={results:await db().rpc('receipts')}
 return Response.json({at,receipts:rows.results},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 if(!await scheduled()||req.headers.get('content-type')!=='application/json')return deny()
 const rows=await db().read('brief')
 const map=new Map(seed.map(x=>[x.id,x]))
 for(const r of rows.results)map.set(r.id,{...JSON.parse(r.body),id:r.id})
 await ensureBrief([...map.values()].filter(x=>!x.deleted),ist())
 return receipt()
}
export async function GET(){if(!await scheduled())return deny();return receipt()}
