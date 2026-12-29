export const limit=500*1024*1024, chunk=4*1024*1024
export const tooLarge='Files over 500 MB cannot be uploaded here. Upload the file to Let’s Go Drive and share its Drive link instead.'
export const isJob=(x:any)=>['Task','Content','Operations','Follow-ups'].includes(x?.kind)
export const acceptsFinal=(x:any)=>isJob(x)&&!x.handoff
export const creative=(x:any)=>acceptsFinal(x)&&['Design','Video Editing'].includes(x.dept)
export const reviewer=(a:any)=>a.founder||a.role==='Manager'
export const validURL=(s:string)=>{try{return /^https?:\/\//i.test(s)&&!!new URL(s).host&&s.length<=2048}catch{return false}}
export const labels=['To do','In progress','Manager review','Client approval','Done']
export const tones=['#53baff','#ffb849','#b59aff','#ff8b58','#36cc98']
export const lane=(x:any)=>x.kind==='Lead'?5:x.status===3?4:x.status===2?(x.review==='Client approval'?3:2):x.status===1?1:0
export const stage=(x:any)=>x.kind==='Lead'?x.stage||'Lead':x.review==='Changes requested'?'Changes requested':labels[lane(x)]
export const initials=(s:string)=>s.trim().split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase()
export const sizeText=(n:number)=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(1)+' MB'
export type Media={key:string,name:string,size:number,preview:boolean}
