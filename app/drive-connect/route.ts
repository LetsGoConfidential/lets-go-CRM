import {env} from 'cloudflare:workers'
import {access} from '../data/permissions'
import {seal,readGrant,forget,token,grant,checkFolder,configured} from '../archive/connection'
import {archive,status} from '../archive/engine'
const e:any=env
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
const fail=(error:string,code=400)=>Response.json({error},{status:code,headers})
const reply=(obj:unknown)=>Response.json(obj,{headers})
const scope='https://www.googleapis.com/auth/drive.file'
const redirect=()=>e.DRIVE_APP_ORIGIN+'/drive-connect'
const valid=(id:string)=>/^[0-9a-f-]{36}$/.test(id)
const back=(step:string)=>new Response(null,{status:303,headers:{...headers,Location:e.DRIVE_APP_ORIGIN+'/drive-setup?'+step}})
export async function GET(req:Request){
 const a=await access(req)
 if(!a?.owner)return fail('Owner access required.',403)
 const q=new URL(req.url).searchParams
 if(!q.has('state')&&!q.has('code')&&!q.has('error')){
  const s=await status(e)
  return reply({folder:e.DRIVE_FOLDER_ID,origin:e.DRIVE_APP_ORIGIN,configured:s.configured,drive:s.drive,synced:s.synced,error:s.error})
 }
 const state=q.get('state')||''
 if(!valid(state))return back('retry')
 try{
  const id='start-'+state,config=await readGrant(e,id)
  if(!config||config.user!==a.userId||config.expires<Date.now())return back('retry')
  await forget(e,id)
  if(!q.get('code'))return back('retry')
  const {client_id,client_secret}=config
  const t=await token({client_id,client_secret,grant_type:'authorization_code',code:q.get('code')!,redirect_uri:redirect()})
  if(!t.refresh_token||!t.scope?.split(' ').includes(scope))return back('retry')
  const ticket=crypto.randomUUID()
  await seal(e,'pick-'+ticket,{user:a.userId,expires:Date.now()+900000,credentials:{client_id,client_secret,refresh_token:t.refresh_token},access:t.access_token})
  return back('pick='+ticket)
 }catch{return back('retry')}
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==e.DRIVE_APP_ORIGIN||req.headers.get('content-type')!=='application/json'||!e.DRIVE_WRAP_KEY||!e.DRIVE_FOLDER_ID)return fail('Setup unavailable.',403)
 const a=await access(req)
 if(!a?.owner)return fail('Owner access required.',403)
 if(Number(req.headers.get('content-length'))>16384)return fail('Use a Web application client JSON file.')
 try{
  const body=await req.json() as any
  if(body.op==='start'){
   const {client_id,client_secret,redirect_uris}=body.web||{}
   if(!/^\d+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i.test(client_id)||!client_secret||typeof client_secret!=='string'||!Array.isArray(redirect_uris)||!redirect_uris.includes(redirect()))return fail('Use a Google Web application client JSON with the exact redirect URI shown here.')
   const state=crypto.randomUUID()
   await seal(e,'start-'+state,{user:a.userId,client_id,client_secret,expires:Date.now()+900000})
   const params=new URLSearchParams({client_id,redirect_uri:redirect(),response_type:'code',access_type:'offline',scope,prompt:'consent select_account',state})
   return reply({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params})
  }
  if(!valid(body.ticket))return fail('Start again.')
  const id='pick-'+body.ticket,p=await readGrant(e,id)
  if(!p||p.user!==a.userId||p.expires<Date.now())return fail('Setup expired. Start again.')
  if(body.op==='picker')return reply({access:p.access,app:p.credentials.client_id.split('-')[0]})
  if(body.op!=='connect'||body.folder!==e.DRIVE_FOLDER_ID)return fail('Select the linked backup folder.')
  await checkFolder(e.DRIVE_FOLDER_ID,p.access)
  await seal(e,grant,p.credentials)
  await forget(e,id)
  await archive(e,true)
  const s=await status(e)
  return reply({configured:await configured(e),drive:s.drive,synced:s.synced,error:s.error})
 }catch(err){return fail(err instanceof Error&&err.message==='Folder'?'Choose the linked folder in My Drive. Only its owner should have access. Check that Drive API is enabled.':'Could not complete setup. Try again.')}
}
