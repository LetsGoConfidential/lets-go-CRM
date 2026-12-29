import {template} from '../wallpapers'
import {env} from 'cloudflare:workers'
import {access} from '../data/permissions'
import {inRoom,actor} from '../media/rights'

const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(status=403)=>reply({error:status===413?'Image too large.':'Could not access this preference.'},status)
async function destination(req:Request){
 const a=await access(req)
 if(!a?.userId||!actor(a))return
 const p=new URL(req.url).searchParams,room=p.get('room')
 if(room!==null&&(!room||room.length>128||!inRoom(a,room)))return
 // Neither the account nor a storage key can be supplied by the browser.
 const prefix='private-system/preferences/'+encodeURIComponent(a.userId)+'/'+encodeURIComponent(actor(a))+'/'
 return {key:prefix+(room===null?'portrait':'wall-'+encodeURIComponent(room)),portrait:room===null}
}
export async function GET(req:Request){
 const target=await destination(req)
 if(!target||!env.BUCKET)return fail()
 const item=await env.BUCKET.get(target.key)
 return reply(item?await item.json():null)
}
export async function POST(req:Request){
 if(req.headers.get('content-type')!=='application/json'||req.headers.get('x-lg-personal')!=='1')return fail()
 const target=await destination(req)
 if(!target||!env.BUCKET)return fail()
 const limit=2400000
 const length=Number(req.headers.get('content-length'))
 if(length>limit)return fail(413)
 const raw=await req.text()
 if(raw.length>limit)return fail(413)
 let data
 try{data=JSON.parse(raw)}catch{return fail(400)}
 if(data===null){await env.BUCKET.delete(target.key);return reply(null)}
 const {image,name,sheet}=data
 if(!target.portrait&&template(image)){await env.BUCKET.put(target.key,JSON.stringify({image}));return reply({ok:true})}
 const valid=(src:unknown)=>typeof src==='string'&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(src)
 if(!valid(image)||target.portrait&&sheet!==undefined&&!valid(sheet))return fail(400)
 if(target.portrait&&image.length>600000)return fail(413)
 if(target.portrait&&(typeof name!=='string'||!name.trim()||name.length>34))return fail(400)
 const value=target.portrait?{image,name:name.trim(),sheet}:{image}
 await env.BUCKET.put(target.key,JSON.stringify(value))
 return reply({ok:true})
}
