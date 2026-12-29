import {env} from '@/lib/workspace'
import {scheduled} from '@/lib/session'
import {archive,configured,root} from '../archive/engine'
import {weekOf} from '../archive/catalog'
import {ist} from '../ops'

const deny=()=>new Response(null,{status:403})
async function receipt(){
 const bucket=env.BUCKET!,week=weekOf(ist().slice(0,10))
 const item=await bucket.head(root+'archive/Week-'+week+'.json')
 const live=await bucket.head(root+'archive/Live.json')
 const state:any=await (await bucket.get(root+'status'))?.json()||{}
 return Response.json({week,latest:!!live?.size,snapshot:state.snapshot,stored:!!item?.size,checkedAt:state.at,drive:await configured(env)?state.drive:'Not connected',missing:state.missing||0,error:state.error||''},{headers:{'cache-control':'no-store'}})
}
export async function GET(){
 if(!await scheduled())return deny()
 return receipt()
}
export async function POST(req:Request){
 if(!await scheduled()||req.headers.get('content-type')!=='application/json')return deny()
 await archive(env,true)
 return receipt()
}
