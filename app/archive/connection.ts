// Only the owner can start a connection. The Worker can refresh it while the owner is away.
// OAuth objects live outside records, attachment listings, and downloadable archives.
const root='private-system/google/'
export const grant='grant'
const bytes=(value:string)=>Uint8Array.from(atob(value),s=>s.charCodeAt(0))
const encode=(value:Uint8Array)=>btoa(String.fromCharCode(...value))
const utf=new TextEncoder()
function key(e:any){
 return crypto.subtle.importKey('raw',bytes(e.DRIVE_WRAP_KEY),'AES-GCM',false,['encrypt','decrypt'])
}
const binding=(e:any,id:string)=>utf.encode([id,e.DRIVE_FOLDER_ID,e.DRIVE_APP_ORIGIN].join('|'))
export async function seal(e:any,id:string,value:unknown){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const box=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:binding(e,id)},await key(e),utf.encode(JSON.stringify(value)))
 return e.BUCKET.put(root+id,JSON.stringify([encode(iv),encode(new Uint8Array(box))]))
}
export const forget=(e:any,id:string)=>e.BUCKET.delete(root+id)
export async function readGrant(e:any,id:string){
 const obj=await e.BUCKET.get(root+id)
 if(!obj)return null
 const [iv,box]=await obj.json()
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:binding(e,id)},await key(e),bytes(box))
 return JSON.parse(new TextDecoder().decode(plain))
}
export const direct=(e:any)=>['DRIVE_CLIENT_ID','DRIVE_CLIENT_SECRET','DRIVE_REFRESH_TOKEN','DRIVE_FOLDER_ID'].every(k=>!!e[k])
export async function configured(e:any){
 return direct(e)||!!(e.DRIVE_WRAP_KEY&&e.DRIVE_FOLDER_ID&&await e.BUCKET.head(root+grant))
}
export async function token(data:Record<string,string>){
 const auth=await fetch('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',body:new URLSearchParams(data)})
 if(!auth.ok)throw Error('OAuth')
 const result=await auth.json() as any
 if(!result.access_token)throw Error('OAuth')
 return result
}
export async function accessToken(e:any){
 const credentials=direct(e)?{client_id:e.DRIVE_CLIENT_ID,client_secret:e.DRIVE_CLIENT_SECRET,refresh_token:e.DRIVE_REFRESH_TOKEN}:await readGrant(e,grant)
 if(!credentials?.refresh_token)throw Error('OAuth')
 return (await token({...credentials,grant_type:'refresh_token'})).access_token as string
}
export const mime='application/vnd.google-apps.folder'
export async function checkFolder(id:string,access:string,parent?:string){
 if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Folder')
 const res=await fetch('https://www.googleapis.com/drive/v3/files/'+id+'?fields=id,mimeType,trashed,ownedByMe,shared,parents,capabilities(canAddChildren)',{headers:{Authorization:'Bearer '+access},redirect:'error'})
 if(!res.ok)throw Error('Folder')
 const f=await res.json() as any
 if(f.id!==id||f.mimeType!==mime||f.trashed!==false||!f.ownedByMe||f.shared!==false||!f.capabilities?.canAddChildren||parent&&!f.parents?.includes(parent))throw Error('Folder')
}
