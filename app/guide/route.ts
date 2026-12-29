import {access} from '../data/permissions'
import {insert} from '../flow/core'
import {actor} from '../media/rights'
import {topics} from './topics'
import {ist} from '../ops'
const deny=()=>new Response(null,{status:403})
export async function GET(req:Request){
 const a=await access(req);if(!a)return deny()
 const ops=a.founder||a.role==='Manager'||a.member?.opsChat
 return Response.json(topics({...a,self:a.member?.id,primary:a.owner,desk:{ops}}),{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 const a=await access(req);if(!a||req.headers.get('content-type')!=='application/json')return deny()
 await insert({kind:'Tour',hidden:true,id:'system:tour:'+actor(a),at:ist()}).run()
 return Response.json({ok:true})
}
