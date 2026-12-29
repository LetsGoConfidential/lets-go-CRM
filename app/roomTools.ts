export const canCreateGroup=(a:any)=>!!(a.founder||a.member?.groupCreator&&(a.role==='Manager'||a.member?.teamHead||a.role==='Sales'&&a.member?.head))
export const canChangePicture=(a:any)=>a.founder||a.role==='Manager'
export const validPicture=(src:any)=>src==null||src===''||typeof src==='string'&&src.length<48000&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(src)
export function inChatWindow(at:string,today:string){
 if(!at||!/^\d{4}-\d\d-\d\d/.test(at))return true
 const anniversary=(Number(at.slice(0,4))+1)+at.slice(4,10)
 const last=anniversary.endsWith('-02-29')?anniversary.slice(0,8)+'28':anniversary
 return today.slice(0,10)<=last
}
export function mentionAt(text:string,caret:number){
 const match=text.slice(0,caret).match(/(?:^|[\s(\[{])@([^@\n,;:!?]{0,80})$/u)
 return match?{start:caret-match[1].length-1,end:caret,query:match[1].toLocaleLowerCase()}:null
}
export function chooseMention(text:string,token:NonNullable<ReturnType<typeof mentionAt>>,name:string){
 const before=text.slice(0,token.start)+'@'+name+' '
 return {text:before+text.slice(token.end).replace(/^ +/,''),caret:before.length}
}

// Legacy agency/work posts created by the primary account have no sender field.
// Never use a display name for an ownership check.
export function chatAuthor(message:any){
 if(!['chat','agency','work'].includes(message.type))return
 return message.sender||(message.type!=='chat'?'primary':undefined)
}
