export async function derive(password:string,salt:string){
 const e=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',e.encode(password),'PBKDF2',false,['deriveBits'])
 let bits=e.encode(salt)
 for(let i=0;i<6;i++)bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:bits},key,256))
 return Array.from(bits).join('-')
}
