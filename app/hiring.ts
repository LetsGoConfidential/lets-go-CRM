export const defaultStages=['New','Called','Interview','Offer','Hired','Declined']
type Flow={group:string,stages:string[]}
type Config={groups?:string[],stages?:string[],funnels?:Flow[]}
export function hiringStages(cfg:Config|undefined,group:string):string[]{
 return cfg?.funnels?.find(f=>f.group===group)?.stages||cfg?.stages||defaultStages
}
export function hiringOptions(cfg:Config,group:string,all:any[]){
 const rows=all.filter(x=>!group||(x.group||'Other')===group)
 const selected=group?hiringStages(cfg,group):[...hiringStages(cfg,''),...(cfg.funnels||[]).flatMap(f=>f.stages)]
 // Keep candidates from retired stages visible until explicitly moved.
 return [...new Set([...selected,...rows.map(x=>x.stage||'New')])]
}
export function changeHiring(cfg:Config|undefined,group:string,groups:string[],stages:string[],inherit:boolean){
 const flows=cfg?.funnels||[]
 if(group){
  const funnels=flows.filter(f=>f.group!==group)
  if(!inherit)funnels.push({group,stages})
  return {kind:'HiringConfig',groups:[...new Set([...(cfg?.groups||[]),group])],stages:hiringStages(cfg,''),funnels}
 }
 return {kind:'HiringConfig',groups,stages,funnels:flows.filter(f=>groups.includes(f.group))}
}
