'use client'
import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {api} from '../api'
import {pdf} from '../billing'
import {ends,choices} from '../hrfields'
import {plus} from '../ops'
import {clauses} from './agreement'

const blank='________________'
const longDate=(day?:string)=>day?new Date(day.slice(0,10)+'T00:00:00Z').toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'}):blank
export function letterCopy(doc:string,r:any,draft:boolean){
 const i=r.info,contract=doc==='Employment contract',production=/production|shooting/i.test(r.dept||'')
 const finish=i.joining&&choices.term.includes(i.term)?ends(i.joining,i.term):''
 const d:Record<string,string>={
  person:i.fullName||blank,job:i.job||blank,dept:r.dept||blank,start:longDate(i.joining),end:longDate(finish),after:finish?longDate(plus(finish,1)):blank,
  salary:r.salary?'₹'+Number(r.salary).toLocaleString('en-IN'):blank,notice:String(r.notice||45),term:({'6 months':'six-month','1 year':'one-year','2 years':'two-year'} as any)[i.term]||blank,
  address:i.address||blank,phone:i.phone||blank,email:i.email||r.email||blank,employer:r.employer||'Let’s Go. Digitals',manager:r.manager||((r.dept||'department')+' lead'),
  hours:r.hours||'10:00 AM to 7:00 PM',location:r.location||'Let’s Go. Digitals, Surat, and assigned client locations'
 }
 const device=production?' A personal iPhone may occasionally be required for assigned shoots by prior arrangement.':''
 const details=clauses.map(page=>[...page])
 if(!production){
  details[0][7]='#3. Working hours, availability and leave'
  details[0][9]=details[0][9].replace('Assigned shoots take priority in the production schedule. Client shoots, outdoor projects, urgent edits','Client projects, urgent revisions')
  details[1].splice(0,8,'#4. Role responsibilities and handover','Complete assigned work in coordination with the {dept} team. Confirm each brief, responsibilities and deadlines with the reporting manager. Keep project files organised, back up deliverables to approved storage and confirm handover.','#5. Equipment, safety and expenses','Keep company property secure, log equipment issued and returned, follow workplace safety instructions and report loss or damage promptly. Obtain approval for expenses and submit supporting records.')
  details[1]=details[1].map(s=>s.replace('assigned shoots','assigned projects'))
 }
 details[0][8]+=' Primary workplace: {location}.'+device
 const pages=contract?details:[[
  '!To {person}', 'Dear {person},','Let’s Go. Digitals is pleased to confirm your full-time appointment as {job} in the {dept} Department, effective {start}.',
  '#Appointment details','Monthly salary: {salary}. HR will confirm the salary basis and payroll breakdown before issue.',
  'Primary workplace: {location}. Normal schedule: {hours}, including breaks. Project schedules may require adjusted hours in accordance with applicable law.'+device,
  '#Service commitment and notice','The initial service commitment runs from {start} through {end}. Early release and separation are addressed in the employment agreement. If employment continues after this period, resignation requires {notice} calendar days’ written notice, which may be given from {after} onward.',
  '#Role and acceptance','{role} Please review the accompanying agreement and confirm acceptance by email. Both parties will sign physical copies and record their actual signing dates.'
 ]]
 d.role=i.responsibilities?.trim()||(production?'You will lead assigned shoots from planning and capture through secure handover to the production team.':'You will coordinate assigned work with your reporting manager through delivery and handover.')
 if(contract&&i.responsibilities?.trim())details[1].splice(1,0,'{role}')
 return pages.map((blocks,n)=>({
  title:contract?['Employment Agreement',d.dept+' Responsibilities','Confidentiality & Separation'][n]:'Employment Offer Letter',
  subtitle:contract?[d.person,d.job,n===0?'Terms of employment':n===2?'Signing place: Surat':''].filter(Boolean).join('   |   '):'Issue date: '+longDate(r.issued)+'   |   Effective joining date: '+d.start,
  tag:'PRIVATE & CONFIDENTIAL'+(draft?' / HR REVIEW DRAFT':''),
  blocks:blocks.map(s=>s.replace(/\{(\w+)\}/g,(_,key)=>d[key]||blank)),
  contract,sign:n===pages.length-1,person:d.person
 }))
}
type Page=ReturnType<typeof letterCopy>[number]
let assetPromise:Promise<HTMLImageElement[]>|undefined
async function assets(){
 if(!assetPromise)assetPromise=(async()=>{
 const res=await api('/letterhead?employment=1')
 if(!res.ok)throw Error('Could not load letterhead.')
 const urls=await res.json() as string[]
 if(!Array.isArray(urls)||urls.length!==5)throw Error('Incomplete letterhead.')
 for(const weight of ['Regular','Bold']){
 const f=new FontFace('LetterNoto','url(/hr-type/'+weight+'.woff)',{weight:weight==='Bold'?'700':'400'})
 document.fonts.add(await f.load())
 }
 return Promise.all(urls.map(async src=>{const image=new Image();image.src=src;await image.decode();return image}))
 })().catch(e=>{assetPromise=undefined;throw e})
 return assetPromise
}
export const size={width:595.5,height:842.25,pixelsX:2382,pixelsY:3369}
export function drawSheet(page:Page,index:number,parts:HTMLImageElement[]){
 const c=document.createElement('canvas');c.width=size.pixelsX;c.height=size.pixelsY
 const ctx=c.getContext('2d')!
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
 // The two margins use the actual 288 dpi PDF bands at their original coordinates.
 ctx.drawImage(parts[page.contract?1:0],0,0)
 ctx.drawImage(parts[2+index],0,2980)
 ctx.scale(4,4)
 const font=(pt:number,bold=false)=>{ctx.font=(bold?'700 ':'400 ')+pt+'px LetterNoto, sans-serif'}
 const ink='#171d29'
 function text(s:string,x:number,y:number,pt:number,bold=false,color=ink,width=511.5){
  font(pt,bold);ctx.fillStyle=color;ctx.fillText(s,x,y,width)
 }
 function wrap(s:string,w:number){
  const lines:string[]=[]
  for(const block of s.split('\n')){
   let line=''
   for(const word of block.split(/\s+/)){
    if(ctx.measureText(line+' '+word).width>w&&line){lines.push(line);line=''}
    if(ctx.measureText(word).width>w){
     for(const ch of word){if(ctx.measureText(line+ch).width>w){lines.push(line);line=''}line+=ch}
    }else line+=(line?' ':'')+word
   }
   if(line)lines.push(line)
  }
  return lines
 }
 const contract=page.contract
 text(page.tag,42,contract?177:186,contract?8:9,true,'#ab1425')
 text(page.title,42,contract?211:221,23,true)
 font(10)
 const info=wrap(page.subtitle,511.5)
 info.forEach((s,i)=>text(s,42,(contract?228:240)+i*12,10,false,'#515969'))
 const top=(contract?258:272)+(info.length-1)*12
 const limit=page.sign?640:731
 function layout(scale:number,draw=false){
  let y=top
  for(const block of page.blocks){
   const bold=block.startsWith('#')||block.startsWith('!')
   const pt=(contract?(bold?10.1:9.4):(bold?11.8:11.3))*scale
   font(pt,bold)
   for(const line of wrap(bold?block.slice(1):block,511.5)){
    if(draw)text(line,42,y,pt,bold)
    y+=(contract?14:16.5)*scale
   }
   if(!bold)y+=(contract?6:3.8)*scale
  }
  return y
 }
 let scale=1
 while(layout(scale)>limit&&scale>.70)scale-=.015
 if(layout(scale)>limit)throw Error('The text is too long for this format. Shorten the role summary or contact details to keep the footer clear.')
 layout(scale,true)
 if(page.sign){
  for(const [x,name,role] of [[42,'Mr. Jankhan Patel','Co-Founder | For the Employer'],[313.75,page.person,'Employee']] as const){
   ctx.fillStyle=ink;ctx.fillRect(x,668,185,1.4)
   text(name,x,682,10,true,ink,210);text(role,x,696,9,false,ink,210)
   text('Date: _____________________',x,720,9)
  }
 }
 return c.toDataURL('image/jpeg',.97)
}
export function Letter({doc,r,draft=false}:any){
 const copy=letterCopy(doc,r,draft),key=JSON.stringify(copy)
 const [result,S]=useState<{key:string,images:string[],error?:string}>({key:'',images:[]}),[retry,R]=useState(0)
 useEffect(()=>{
 let live=true
 const timer=setTimeout(async()=>{
 try{const art=await assets();if(live)S({key,images:(JSON.parse(key) as Page[]).map((p,n)=>drawSheet(p,n,art))})}
 catch(e:any){if(live)S({key,images:[],error:e.message||'Preview unavailable.'})}
 },170)
 return ()=>{live=false;clearTimeout(timer)}
 },[key,retry])
 const images=result.key===key?result.images:[]
 function download(){
 const bytes=pdf(images.map(src=>atob(src.split(',')[1])),false,size)
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
 a.download=(r.info.fullName||'Employee').replace(/[^\p{L}\p{N} -]/gu,'').trim().replace(/ +/g,'_')+'_'+(copy[0].contract?'Employment_Contract':'Offer_Letter')+'.pdf'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 return <><div className="pills"><button className="primary" type="button" disabled={!images.length} onClick={download}>Download PDF</button>
 <button type="button" disabled={!images.length} onClick={async()=>{await Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>('.hrPrint img'),im=>im.decode()));window.print()}}>Print</button></div>
 {result.key===key&&result.error?<p role="alert">{result.error} <button type="button" onClick={()=>R(retry+1)}>Retry</button></p>:!images.length&&<p role="status">Preparing letterhead…</p>}
 {copy.map((p,n)=><div className="hrPaper stationery" key={n} style={{padding:0,background:'transparent'}}>
 {images[n]&&<img style={{display:'block',width:'100%'}} alt={p.title+' · Page '+(n+1)} src={images[n]}/>}
 <div className="hrTranscript"><h2>{p.title}</h2><p>{p.subtitle}</p>{p.blocks.map((s,j)=><p key={j}>{s.replace(/^[#!]/,'')}</p>)}</div></div>)}
 {images.length>0&&createPortal(<div className="printHR hrPrint">{images.map((src,n)=><img key={n} alt={'Page '+(n+1)} src={src}/>)}</div>,document.body)}</>
}
