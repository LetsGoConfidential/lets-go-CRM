import {acceptsFinal,creative,reviewer,validURL} from '../delivery'
import {attachment} from '../media/rights'
export async function reviewChange(a:any,id:string,x:any,old:any,at:string){
 const cmd=x.delivery
 delete x.delivery;delete x.versions;delete x.review;delete x.feedback
 if(old?.versions?.length){
 x.versions=old.versions;x.review=old.review;x.feedback=old.feedback;x.approval=old.approval
 if(x.kind!==old.kind||x.client!==old.client)return 'A submitted task must stay with its original client and type.'
 }
 const needs=(task:any)=>acceptsFinal(task)&&(creative(task)||a.all.some((m:any)=>m.kind==='Member'&&m.title===task.owner&&['Design','Video Editing'].includes(m.dept)))
 if(!cmd){
 if(old?.versions?.length&&x.status!==old.status)return 'Use the review controls or submit a revised final file.'
 if((needs(old)||needs(x))&&x.status>=2&&x.status!==old?.status)return 'Submit a final file or link before review. Client approval completes the task.'
 if(!reviewer(a)&&needs(old)&&(x.dept!==old.dept||x.kind!==old.kind||x.owner!==old.owner))return 'Ask your manager to reassign a creative task.'
 if(needs(x)&&!x.versions)x.approval=old?.approval||'Pending'
 return
 }
 if(!old||!acceptsFinal(old)||x.kind!==old.kind||x.client!==old.client||x.deleted)return 'Save task details first, then submit the file.'
 const note=String(cmd.note||'').trim().slice(0,1500)
 if(cmd.action==='submit'){
 if(old.review==='Approved'&&!reviewer(a))return 'Ask a manager to reopen approved work.'
 const file=cmd.key?await attachment(a,'task:'+id,cmd.key):null
 const link=String(cmd.link||'').trim()
 if((cmd.key&&!file)||(!file&&!link)||(link&&!validURL(link)))return 'Attach a file or paste a valid https link.'
 const version={by:a.name,at,file,link,note,client:x.client,history:[]}
 x.versions=[...(old.versions||[]),version];x.review='Manager review';x.status=2;x.approval='Pending';x.feedback=''
 return
 }
 if(!reviewer(a)||!x.versions?.length)return 'A manager or founder must review this submission.'
 if(cmd.action==='client'&&old.review==='Manager review'){
 x.review='Client approval';x.status=2;x.approval='Pending'
 }else if(cmd.action==='approved'&&old.review==='Client approval'){
 x.review='Approved';x.status=3;x.approval='Approved'
 }else if(cmd.action==='return'&&['Manager review','Client approval','Approved'].includes(old.review)){
 if(!note)return 'Enter feedback for the creator.'
 x.review='Changes requested';x.status=1;x.approval=x.review
 }else return 'This review stage has changed. Reopen the task.'
 x.feedback=note
 const v=x.versions.at(-1)
 v.history=[...v.history,{at,by:a.name,note,stage:x.review}]
}
