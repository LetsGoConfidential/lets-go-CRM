import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../chatgpt-auth'
import {archive,configured,root} from '../archive/engine'
import {weekOf} from '../archive/catalog'
import {ist} from '../ops'

// Owner-private Sites dispatch authenticates the unattended task. It can only run
// the fixed archive workflow and read this week's receipt, never retrieve data.
const deny=()=>new Response(null,{status:403})
async function receipt(){
 const bucket=env.BUCKET!,week=weekOf(ist().slice(0,10))
 const item=await bucket.head(root+'archive/Week-'+week+'.json')
 const live=await bucket.head(root+'archive/Live.json')
 const state:any=await (await bucket.get(root+'status'))?.json()||{}
 return Response.json({week,latest:!!live?.size,snapshot:state.snapshot,stored:!!item?.size,checkedAt:state.at,drive:await configured(env)?state.drive:'Not connected',missing:state.missing||0,error:state.error||''},{headers:{'cache-control':'no-store'}})
}
export async function GET(){
 if(await getChatGPTUser())return deny()
 return receipt()
}
export async function POST(req:Request){
 if(await getChatGPTUser()||req.headers.get('content-type')!=='application/json')return deny()
 await archive(env,true)
 return receipt()
}
