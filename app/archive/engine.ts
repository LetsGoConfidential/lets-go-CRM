import {configured} from './connection'
import {drive} from './drive'
import {weekOf,catalog,driveName,driveGroup} from './catalog'
import {seed} from '../seed'
import {ist,plus,work} from '../ops'
import {periodsDue,report} from '../report'
export const root='private-system/'
const state=root+'status',prefix=root+'archive/'
export {configured}
export async function listing(bucket:R2Bucket,path=''){
 const list:R2Object[]=[]
 let cursor:string|undefined
 do{const page:R2Objects=await bucket.list({prefix:path,cursor,...(!path?{include:['customMetadata']}:{} )} as R2ListOptions);list.push(...page.objects);cursor=page.truncated?page.cursor:undefined}while(cursor)
 return list
}
export async function status(e:any){
 const b=e.BUCKET
 const delivery:any=await (await b.get(root+'delivery'))?.json()
 return {delivery:delivery?.folder===e.DRIVE_FOLDER_ID?delivery.at:undefined,configured:await configured(e),...(await (await b.get(state))?.json()||{}),files:(await listing(b,prefix)).map(x=>x.key.slice(prefix.length)).sort().reverse()}
}
export function snapshot(rows:any[]){
 const map=new Map(seed.map(x=>[x.id,x]))
 for(const row of rows){
 const {lock,password,newPassword,...body}=JSON.parse(row.body)
 map.set(row.id,{...body,id:row.id,rev:row.rev})
 }
 return [...map.values()]
}
export async function archive(e:any,scheduled=false){
 const b:R2Bucket=e.BUCKET
 if(!b||!e.DB)return
 const key=root+'archive-lease'
 const lease=await b.head(key)
 const queue=root+'archive-request'
 const retry=async()=>{await b.put(queue,crypto.randomUUID())}
 if(lease&&Date.now()-lease.uploaded.getTime()<90000)return retry()
 const token=crypto.randomUUID()
 const acquired=await b.put(key,token,{onlyIf:lease?{etagMatches:lease.etag}:{etagDoesNotMatch:'*'}})
 if(!acquired)return retry()
 try{
  // Coalesce overlapping saves. Keep a pending flag for a later invocation if Drive is busy.
  const before=Date.now()
  await b.delete(queue)
  await run(e,scheduled)
  if(Date.now()-before<6000&&await b.head(queue)){
   await b.delete(queue)
   await run(e,false)
  }
 }
 finally{if((await b.head(key))?.etag===acquired.etag)await b.delete(key)}
}
async function run(e:any,scheduled=false){
 const b:R2Bucket=e.BUCKET
 if(!b||!e.DB)return
 const at=ist(),today=at.slice(0,10),last:any=await (await b.get(state))?.json()||{}
 const week=weekOf(today)
 const connected=await configured(e)
 const result:any={...last,at}
 try{
 const data=snapshot((await e.DB.read('all')).results)
 const objects=await listing(b)
 for(const o of objects)if(o.key.startsWith(root+'staging/')&&Date.now()-o.uploaded.getTime()>86400000)await b.delete(o.key)
 const assets=objects.filter(o=>!o.key.startsWith(root))
 const fileMetadata=(o:R2Object)=>{
  const {scope,author,name,mime}=o.customMetadata||{}
  return {scope,author,name,mime}
 }
 const assetsByKey=new Map(assets.map(o=>[o.key,o]))
 const names=new Map<string,string>()
 for(const x of data){
 for(const file of [x.file,x.logo,...(Array.isArray(x.versions)?x.versions:[]).map((v:any)=>v.file)])if(file?.key)names.set(file.key,file.name)
 if(x.kind==='Client')for(const k of ['mou','proof'])if(typeof x[k]==='string'&&x[k])names.set(x[k],x.title+' · '+k)
 if(x.files)for(const record of [x,...(Array.isArray(x.history)?x.history:[])])for(const [label,key] of Object.entries(record.files||{}))if(typeof key==='string'&&key.startsWith('private-hr/'))names.set(key,label)
 }
 const missing=[...names.keys()].filter(k=>!assetsByKey.has(k))
 result.missing=missing.length
 result.records=data.length;result.attachments=assets.length
 const payload=JSON.stringify({version:'V5.05',at,index:catalog(data),data,missing,files:assets.map(o=>({key:o.key,driveName:driveName(o.key),group:driveGroup(o.key),metadata:fileMetadata(o),name:names.get(o.key),size:o.size,etag:o.etag}))})
 const weekly=prefix+'Week-'+week+'.json'
 if(!await b.head(weekly))await b.put(weekly,payload)
 result.week=week
 if(last.day!==today||scheduled){
 const dates=periodsDue(today)
 for(const [label,start,end] of dates){
 const name=prefix+label+'-'+start+'_'+end+'.pdf'
 if(!await b.head(name)){
 const active=data.filter(x=>!x.deleted&&!x.hidden)
 await b.put(name,report(active,active.filter(x=>work(x)&&x.date>=start&&x.date<=end),start,end,label+'  /  All employees, departments, teams and clients',today))
 }
 }
 for(const tag of ['Month-'+today.slice(0,7),'Year-'+today.slice(0,4),...(!last.snapshot||plus(last.snapshot,2)<=today?['Snapshot-'+today]:[])]){
 const key=prefix+tag+'.json'
 if(!await b.head(key))await b.put(key,payload)
 if(tag.startsWith('Snapshot'))result.snapshot=today
 }
 result.day=today
 }
 result.drive='Not connected'
 await b.put(prefix+'Live.json',payload)
 if(connected){
 const files=await listing(b,prefix)
 const resumable=[...files.filter(o=>o.key===weekly),...files.filter(o=>o.key!==weekly&&!o.key.endsWith('Live.json')),...assets,...files.filter(o=>o.key.endsWith('Live.json'))]
 result.drive=await drive(e,resumable)?(missing.length?'Missing attachments':'Synced'):'Sync pending · resumes automatically'
 if(result.drive==='Synced')result.synced=at
 }
 result.error=missing.length?'Some referenced attachments are missing. Check the backup manifest.':''
 }catch(err){result.drive='Pending';result.error=err instanceof Error&&err.message==='Folder'?'Drive stopped. Check that the folder is private, owned by you and writable.':err instanceof Error&&err.message==='OAuth'?'Reconnect your Google account to resume backups.':result.day===today?'Drive sync failed. Check credentials, folder and storage.':'Archive incomplete. Retry from settings.'}
 await b.put(state,JSON.stringify(result))
}
