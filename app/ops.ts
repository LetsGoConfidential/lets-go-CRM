export const ist=(ms=Date.now())=>new Date(ms+19800000).toISOString().slice(0,16)
export const plus=(day:string,n:number)=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10)
export const groups=['Social media marketing','Website','Other']
export const active=(x:any)=>x.kind==='Lead'&&!['Won','Lost'].includes(x.stage)
export const work=(x:any)=>['Task','Content','Project','Operations','Follow-ups','Hiring'].includes(x.kind)
export const campaign=(x:any)=>x.group||x.campaign||'Other'
export const periods=['Daily','Weekly','Monthly','Yearly']
export function range(d:string,period:string){
 const dt=new Date(d),y=dt.getUTCFullYear(),m=dt.getUTCMonth()
 const start=plus(d,-((dt.getUTCDay()+6)%7))
 if(period==='Yearly')return [y+'-01-01',y+'-12-31']
 if(period==='6 Month')return [new Date(Date.UTC(y,m-5,1)).toISOString().slice(0,10),new Date(Date.UTC(y,m+1,0)).toISOString().slice(0,10)]
 if(period==='Monthly')return [d.slice(0,7)+'-01',new Date(Date.UTC(y,m+1,0)).toISOString().slice(0,10)]
 if(period==='Weekly')return [start,plus(start,6)]
 return [d,d]
}
export function clientError(x:any){
 if(!['title','contact','address','email','phone','duration','deliverables','onboard'].every(k=>String(x[k]||'').trim()))return 'Fill all required client fields.'
 if(!/^\S+@\S+\.\S+$/.test(x.email)||x.end&&x.end<x.onboard)return 'Check the email and contract dates.'
 if(x.sent&&x.sent<x.onboard)return 'The MOU sent date cannot precede onboarding.'
 if(x.confirmed&&(!x.sent||!x.proof||!x.mou||!x.signedOn||x.signedOn<x.sent||x.signedOn>ist().slice(0,10)))return 'Attach the MOU and client stamp or signature, then enter the sent and signed dates before confirming.'
 return ''
}
export const clientState=(x:any,d:string)=>x.confirmed?'Confirmed':x.sent?(plus(x.sent,4)<d?'Signature overdue':'Awaiting signature'):x.onboard?'MOU not sent':'Existing client'
export const keyPhone=(x:any)=>String(x.phone||'').replace(/^p:/i,'').replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'')
