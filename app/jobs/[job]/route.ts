import {scheduled} from '@/lib/session'
import {POST as brief} from '../../brief/route'
import {POST as noon} from '../../noon/route'
import {POST as backup} from '../../weekly/route'

export async function GET(request:Request,{params}:{params:Promise<{job:string}>}){
 if(!await scheduled())return new Response(null,{status:403})
 const {job}=await params
 const task=new Request(request.url,{method:'POST',headers:{'content-type':'application/json'}})
 if(job==='morning'||job==='evening')return brief(task)
 if(job==='noon')return noon(task)
 if(job==='weekly')return backup(task)
 if(job==='drive'){
  const days=Math.floor((Date.now()-Date.UTC(2026,11,25,3))/86400000)
  return days%2===0?backup(task):new Response(null,{status:204})
 }
 return new Response(null,{status:404})
}
