export const roles=['Team','Manager','Sales','HR','Admin','Founder']
export const departments=['Sales','Social Media','Design','Production','Video Editing','Performance Marketing','Management','HR','Automation']
export const queuesList=['Online BDE','Sales','Calling']
export const modules=['Tasks','Projects','Content','Follow-ups','Operations','Hiring','Documents','Clients','CRM','Sales documents','Templates','Reports']
export const captions=['Hidden','View','Edit']
export function profile(m:any){
 const role=m.role||'Team',all=role==='Founder',admin=role==='Admin',manager=role==='Manager',hr=role==='HR',sales=role==='Sales'
 const defaults=all?modules.map(()=>2):admin?[2,2,2,2,2,2,2,2,2,2,2,1]:manager?[2,2,2,2,2,0,2,2,0,0,0,1]:hr?[2,1,0,2,2,2,2,0,0,0,0,1]:sales?[2,1,1,2,0,0,2,2,2,2,2,1]:[2,1,2,2,1,0,2,1,0,0,0,1]
 const grants=Object.fromEntries(modules.map((k,i)=>[k,all?2:[0,1,2].includes(m.grants?.[k])?m.grants[k]:defaults[i]]))
 const scope=departments.filter(d=>all||d===m.dept||(Array.isArray(m.scope)?m.scope.includes(d):admin))
 const lanes=queuesList.filter(d=>all||!Array.isArray(m.lanes)||m.lanes.includes(d))
 const head=all||admin||!!(sales&&m.head)||manager&&grants.CRM===2
 const boarding=grants.Clients===2&&(all||admin||sales||manager)
 return {head,boarding,role,scope,grants,lanes,dept:m.dept||'Management',name:m.title||'Founder',onlyMine:!all&&!!m.onlyMine,founder:all,admin:admin||all,sales:all||!!grants.CRM}
}
export function moduleOf(x:any){
 if(x.kind==='Document')return ['Client document','Team document'].includes(x.type)?'Documents':['Invoice','Payment follow-up'].includes(x.type)?'Finance':'Sales documents'
 return ({Task:'Tasks',Content:'Content',Project:'Projects',Lead:'CRM',Template:'Templates',Client:'Clients',Hiring:'Hiring',Operations:'Operations','Follow-ups':'Follow-ups',Expense:'Finance',Member:'Members'} as Record<string,string>)[x.kind]||'Denied'
}
export function level(a:any,x:any){
 if(x.handoff&&!a.boarding)return 0
 if(x.kind==='Client'&&!a.boarding)return Math.min(1,a.grants.Clients||0)
 if(x.kind==='Shift'||x.kind==='RoutingReceipt')return 0
 if(x.kind==='HiringConfig')return a.grants.Hiring?1:0
 if(x.kind==='Campaign')return a.grants.CRM?1:0
 if(x.kind==='Lead'&&!a.head&&x.owner!==a.name)return 0
 if(a.founder)return 2
 const k=moduleOf(x)
 if(k==='Members')return a.admin&&!['Founder','Admin'].includes(x.role)?2:0
 if(k==='Finance'||k==='Denied')return 0
 if(k==='CRM'&&!a.lanes?.includes(x.queue||'Sales'))return 0
 if(!['CRM','Templates','Clients','Sales documents'].includes(k)&&!a.scope?.includes(x.dept))return 0
 if(a.onlyMine&&!['Clients','Templates'].includes(k)&&x.owner!==a.name)return 0
 return a.grants?.[k]||0
}
