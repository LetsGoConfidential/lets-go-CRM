let ticket=''
export function unlock(key:string){ticket=key}
export function api(url:string,opts:RequestInit={}){
 const headers=new Headers(opts.headers)
 if(ticket)headers.set('x-workspace-key',ticket)
 return fetch(url,{...opts,headers,cache:'no-store'})
}
