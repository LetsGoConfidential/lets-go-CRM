export const targets=['Calls','Follow-ups','Meetings','Wins','Sales ₹']
const social=['Net followers','Posts','Stories','Reels','Creative concepts','Reach','Enquiries']
export const channels:Record<string,string[]>={Instagram:social,Facebook:social,'Google Business Profile':['Views','Calls','Directions','Website clicks','Reviews','Updates'],Ads:['Campaigns','Spend ₹','Reach','Leads','Conversions']}
export function numbers(keys:string[],values:any){
 return !!values&&keys.every(k=>Number.isSafeInteger(values[k])&&values[k]<1e12&&(k==='Net followers'||values[k]>=0))
}
export const sumRows=(items:any[],keys:string[])=>Object.fromEntries(keys.map(k=>[k,items.reduce((n,x)=>n+(x?.[k]||0),0)]))
