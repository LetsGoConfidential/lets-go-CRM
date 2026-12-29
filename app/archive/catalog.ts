import {range} from '../ops'
export const weekOf=(day:string)=>range(day,'Weekly')[0]
export const driveName=(key:string)=>key.replace(/^private-system\/archive\//,'').replaceAll('/','__')
export function catalog(data:any[]){
 const lookup=new Map(data.map(x=>[x.id,x])),sections:Record<string,Record<string,string[]>>={}
 function add(group:string,name:any,id:string){
  if(!name||typeof name!=='string')return
  const entries=sections[group]??=Object.create(null),ids=entries[name]??=[]
  if(ids[ids.length-1]!==id)ids.push(id)
 }
 for(const x of data){
  const employee=lookup.get(x.member||x.sender||x.person)
  add('byDepartment',x.dept||employee?.dept,x.id)
  add('byEmployee',x.kind==='Member'?x.title:employee?.title||x.by||x.owner,x.id)
  add('byClient',x.kind==='Client'?x.title:lookup.get(x.client)?.title,x.id)
  add('byDate',(x.at||x.date||x.bill||x.issued||x.info?.joining||'').toString().slice(0,10),x.id)
  add('byModule',x.kind,x.id)
  if(x.kind==='Desk'){
   const room=x.room||(x.type==='group'?x.id:x.type)
   add('byGroup',room==='agency'?'Agency Chat':room==='work'?'Work Toks':lookup.get(room)?.title, x.id)
  }
  for(const v of x.events||[])add('byEmployee',v.by,x.id)
 }
 return sections
}

// Keep immutable uploads addressable by key and retain their original names in the manifest.
export function driveGroup(key:string){
 if(key.startsWith('private-hr/'))return '07 HR documents'
 if(key.startsWith('private-media/'))return '08 Team and project files'
 if(!key.startsWith('private-system/archive/'))return '09 Client documents'
 const file=driveName(key)
 if(file.endsWith('.pdf'))return '06 Reports'
 if(file.startsWith('Snapshot-'))return '02 Two-day backups'
 if(file.startsWith('Week-'))return '03 Weekly'
 if(file.startsWith('Month-'))return '04 Monthly'
 if(file.startsWith('Year-'))return '05 Yearly'
 return '01 Current workspace'
}
