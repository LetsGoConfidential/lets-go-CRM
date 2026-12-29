import {amount,cents} from '../billing'

export const blank='________________'
export const cash=(n:number)=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2})
export const pageSize={width:595.5,height:842.25,pixelsX:2382,pixelsY:3369}
const date=(day:string,short=false)=>{
 const d=new Date((day||'').slice(0,10)+'T00:00:00Z')
 return Number.isFinite(+d)?d.toLocaleDateString('en-GB',{day:'2-digit',month:short?'2-digit':'long',year:'numeric',timeZone:'UTC'}):blank
}
export const terms=[
 ['clientInputs','Client responsibilities','The client supplies accurate product information, brand assets, required permissions and account access. A nominated contact consolidates feedback and approves work. Delays in providing these inputs may affect delivery dates.'],
 ['approvals','Content approval & revision policy','The agency sends drafts to the nominated contact for written approval before publication. Feedback should be consolidated within the agreed review window. New concepts, reshoots and changes outside the agreed scope require written approval of additional fees.'],
 ['extras','Additional services & exclusions','Media spend, talent, travel, paid stock, hosting, domains, platform charges and third-party subscriptions are separate unless expressly included in the commercial schedule. Additional services require a written estimate and acceptance.'],
 ['ownership','Intellectual property & ownership','The client retains its existing materials. After full payment, the client receives the agreed rights in the approved final deliverables. Third-party licences remain subject to their own terms. Raw footage, source files and reusable agency tools are excluded unless specifically listed.'],
 ['privacy','Confidentiality & data protection','Each party limits access to confidential information and personal data to authorised people who need it for this project. Use only approved systems. Notify the other party of unauthorised access and return or remove shared credentials at handover.'],
 ['results','Performance & result disclaimer','Reach, leads, conversions and sales depend on audience behaviour, platform changes, budgets and client follow-up. The agency reports against the agreed objectives. Forecasts do not guarantee a particular result.'],
 ['termination','Cancellation & termination','Give written notice under the agreed cancellation terms. The parties will reconcile work completed, approved third-party commitments and amounts already paid, then confirm the handover date and remaining deliverables in writing.'],
 ['communication','Communication & coordination','The nominated contacts coordinate the content calendar, provide approvals and record scope or schedule changes in writing.'],
 ['jurisdiction','General terms & jurisdiction','Changes must be agreed in writing by both parties. The parties will first try to resolve disputes through discussion. This agreement is subject to Indian law and the competent courts at Surat, Gujarat, subject to applicable law.']
]

export type Mark={x:number,y:number,value:string,size:number,weight:number}|{x:number,y:number,width:number,height:number,fill:string}
export type Measure=(s:string,size:number,weight:number)=>number
type Row={height:number,marks:Mark[]}
type Pair=[string,string]
const text=(value:string,x:number,y:number,size:number,weight=400):Mark=>({value,x,y,size,weight})
const box=(x:number,y:number,width:number,height:number,fill:string):Mark=>({x,y,width,height,fill})
const number=(v:number)=>String(v).padStart(2,'0')

// All measurements are PDF points. Only lines and complete rows cross a page boundary.
export function layout(x:any,c:any,measure:Measure){
 const m=x.mouTerms||{},app=m.variant==='app'
 const size=app?10:9.5,regular=app?400:500,strong=app?700:600,leading=app?15:12.5
 const start=44,end=551,top=151,bottom=738
 const pages:Mark[][]=[[]]
 let page=pages[0],y=top
 function next(){page=[];pages.push(page);y=top}
 function room(h:number){if(y+h>bottom&&y>top)next()}
 function place(row:Row){
  room(row.height)
  for(const mark of row.marks)page.push({...mark,y:mark.y+y})
  y+=row.height
 }
 function line(value:string,pt=size,weight=regular,height=leading,left=start):Row{
  return {height,marks:[text(value,left,pt,pt,weight)]}
 }
 function wrap(s:string,w:number,pt=size,weight=regular,first=w){
  const lines:string[]=[]
  let buf='',limit=first
  const flush=()=>{lines.push(buf);buf='';limit=w}
  for(const word of s.trim().split(/\s+/)){
   const candidate=buf?buf+' '+word:word
   if(measure(candidate,pt,weight)<=limit){buf=candidate;continue}
   if(buf||limit<w)flush()
   if(measure(word,pt,weight)<=w){buf=word;continue}
   for(const char of word){if(buf&&measure(buf+char,pt,weight)>w)flush();buf+=char}
  }
  lines.push(buf)
  return lines
 }
 function paragraph(value:string,pt=size,weight=regular){
  for(const block of String(value||'').trim().split(/\r?\n/)){
   if(!block.trim()){y+=4;continue}
   const bullet=/^\s*[-*•▪]\s+/.test(block)
   const left=bullet?start+17:start
   const lines=wrap(bullet?block.replace(/^\s*[-*•▪]\s+/,''):block,end-left,pt,weight)
   room(Math.min(2,lines.length)*leading)
   lines.forEach((s,i)=>{
    const row=line(s,pt,weight,leading,left)
    if(i===0&&bullet)row.marks.push(text('•',start+(app?0:5),pt,pt,400))
    place(row)
   })
   if(!bullet)y+=app?3:4
  }
 }
 function details(pairs:Pair[],left:number,right:number,pt:number,h:number,bold:number,weight:number){
  const rows:Row[]=[]
  for(const [key,value] of pairs){
   const label=key+':',indent=measure(label+' ',pt,bold)
   const lines=wrap(value||blank,right-left,pt,weight,right-left-indent)
   lines.forEach((s,i)=>{
    const row=line(s,pt,weight,h,left+(i?0:indent))
    if(!i)row.marks.unshift(text(label,left,pt,pt,bold))
    rows.push(row)
   })
  }
  return rows
 }
 function columns(a:Row[],b:Row[]){
  for(let i=0;i<Math.max(a.length,b.length);i++){
   place({height:Math.max(a[i]?.height||0,b[i]?.height||0),marks:[...(a[i]?.marks||[]),...(b[i]?.marks||[])]})
  }
 }
 function heading(n:number,label:string,after=2*leading){
  const left=app?44:23.5,h=app?15.5:23.5
  room(h+after+19)
  if(y>top)y+=app?7:10
  place({height:h+7,marks:[box(left,0,app?507:543,h,app?'#ededed':'#f1f1f1'),box(left,0,app?1.6:3,h,'#ef0023'),
   text(number(n)+'. '+label.toUpperCase(),app?52:44,h/2+size*.34,size,700)]})
 }
 const name=c?.title||blank
 const dates=[date(m.start??c?.onboard),date(m.end??c?.end)]
 const title='MEMORANDUM OF UNDERSTANDING (MOU) & CLIENT SERVICE AGREEMENT'
 const titleSize=app?13:12
 function caption(value:string,pt:number,h:number){
  const row=line(value,pt,700,h)
  if(!app)row.marks.push(box(start,pt+1,measure(value,pt,700),.85,'#242424'))
  place(row)
 }
 y=app?153:157.5
 caption(title,titleSize,app?27:21.5)
 const meta:Pair[]=[['Agreement Reference',x.number],['Agreement Date',date(x.bill,!app)],['Project Duration',dates.join(' – ')]]
 if(app||m.commitment)meta.push(['Project Commitment',m.commitment])
 meta.push(['Prepared For',name],['Prepared By','LET’S GO.'])
 if(x.po)meta.push(['PO Number',x.po])
 details(meta,start,end,9.5,app?16.25:12.75,strong,regular).forEach(place)
 y+=app?3:11
 room(120)
 caption('PARTIES TO THE AGREEMENT',app?10:10.5,app?22:20)
 const second=app?303:308.8,small=app?9.5:8.8,rhythm=app?16:11.8
 place({height:rhythm,marks:[text('SERVICE PROVIDER',start,small,app?9.5:9.2,700),text('CLIENT',second,small,app?9.5:9.2,700)]})
 const agency:Pair[]=[['Trade Name','LET’S GO'],['Brand','Let’s Go. Digitals'],['Address','410-A, Square One Commercial, Near Dhiraj Sons, Althan, Bhimrad Road, Surat, Gujarat – 395007.'],['GSTN','24EUGPP8422M1Z4'],['Contact Person','Mr. Jankhan Patel'],['Contact Number','+91 84697 15761'],['Email','letsgodigitals.business@gmail.com']]
 const client:Pair[]=[['Client Name',name]]
 if(m.project)client.push(['Project',m.project])
 client.push(['Authorized Contact',c?.contact],['Address',c?.address],['Contact Number',c?.phone],['Email',c?.email])
 if(c?.gst)client.push(['GSTIN',c.gst])
 if(app)agency.push(['Website','www.letsgodigitals.com'])
 if(c?.website)client.push(['Website',c.website])
 const party=(pairs:Pair[],left:number,right:number)=>details(pairs,left,right,small,rhythm,app?700:500,400)
 columns(party(agency,start,second-12),party(client,second,end))
 y+=app?3:9
 paragraph('BOTH PARTIES AGREE TO THE FOLLOWING TERMS AND CONDITIONS FOR THE EXECUTION OF THE PROJECT.',size,app?700:500)
 heading(1,'Project overview & objectives')
 paragraph(m.objective||blank)
 heading(2,app?'Project duration & commitment':'Project duration')
 details([['Start Date',dates[0]],['End Date',dates[1]]],start,end,size,leading,strong,regular).forEach(place)
 if(m.commitment)paragraph('Project commitment: '+m.commitment)
 if(m.notice)paragraph(m.notice)
 heading(3,app?'Scope of work – Social media & app marketing':'Scope of work – Social media management')
 paragraph((m.scope??c?.deliverables)||blank)
 heading(4,app?'Meta advertising & app promotion':'Schedule B – WhatsApp Business API & automation')
 paragraph((app?m.meta:m.automation)||'Not included')
 if(!app){heading(5,'Schedule C – Website development');paragraph(m.web||'Not included')}

 heading(app?5:6,'Commercial agreement & project value',53)
 const fees:any[][]=x.lines||[]
 const edges=[44,276,331,438,551]
 const tableSize=app?9:8.8
 function tableRows(values:string[],header=false){
  const weight=header?700:400
  const parts=values.map((v,i)=>wrap(String(v),edges[i+1]-edges[i]-12,tableSize,weight))
  return Array.from({length:Math.max(...parts.map(a=>a.length))},(_,j)=>{
   const marks:Mark[]=[box(start,0,end-start,18,header?'#ededed':'#ffffff'),box(start,17.4,end-start,.6,'#cecece')]
   parts.forEach((lines,i)=>{
    const value=lines[j]||''
    marks.push(text(value,i?edges[i+1]-6-measure(value,tableSize,weight):edges[i]+6,12,tableSize,weight))
   })
   return {marks,height:18}
  })
 }
 const header=tableRows(['Service','Units','Rate','Amount'],true)[0]
 if(fees.length){
  place(header)
  for(const [service,units,rate] of fees){
   const rows=tableRows([service||blank,units,cash(rate),cash(units*rate)])
   if(rows.length*18<=bottom-top-18&&y+rows.length*18>bottom){next();place(header)}
   for(const row of rows){if(y+18>bottom){next();place(header)}place(row)}
  }
  y+=5
 }
 const sub=fees.reduce((sum,[,q,r])=>sum+cents(q*r),0)/100
 const total=amount(x)
 room(leading*2)
 if(fees.length&&+x.tax)paragraph('Subtotal '+cash(sub)+'     ·     GST '+Number(x.tax)+'%     ·     '+cash(total-sub))
 paragraph('Total project value   '+(fees.length||total?cash(total):blank),size,700)
 paragraph(m.payment??c?.cycle)
 if(x.notes)paragraph(x.notes)
 if(app){heading(6,'Advertising budget');paragraph(m.budget||blank)}
 const extras:Record<string,string>={approvals:m.review,termination:m.notice,communication:m.contact??c?.contact}
 terms.forEach(([key,label,content],i)=>{
  const copy=m[key]??content
  if(!copy&&!extras[key])return
  heading(7+i,label)
  paragraph(copy)
  if(extras[key])paragraph(key==='communication'?'Client coordinator: '+extras[key]:extras[key])
 })

 const sign=app?303:300,signH=app?18:19
 function names(value:string,left:number,right:number){
  return wrap(value.toUpperCase(),right-left,9.5,700).map(v=>line(v,9.5,700,signH,left))
 }
 const a=names('For Let’s Go. Digitals',start,sign-8),b=names('For '+name,sign,end)
 const person=(pairs:Pair[],left:number,right:number)=>details(pairs,left,right,9.25,signH,strong,400)
 const agencySign=person([['Authorized Signatory',blank],['Name','Mr. Jankhan Patel'],['Designation','Founder, Let’s Go. Digitals'],['Date',blank]],start,sign-8)
 const clientSign=person([['Authorized Representative',blank],['Name',c?.contact],['Designation',m.designation],['Date',blank]],sign,end)
 const signHeight=(Math.max(a.length,b.length)+Math.max(agencySign.length,clientSign.length))*signH+(app?128:75)
 const acceptance='Both parties have reviewed the services, fees and schedules above. Each authorised signatory accepts these terms on behalf of their organisation.'
 heading(16,'Final acceptance & authorization',signHeight+leading*wrap(acceptance,end-start).length+15)
 paragraph(acceptance)
 room(signHeight)
 y+=8
 columns(a,b);columns(agencySign,clientSign)
 y+=app?50:22
 columns([line('Signature & Company Stamp: '+blank.slice(0,12),9,500,22)],[line('Signature & Company Stamp: '+blank.slice(0,12),9,500,22,sign)])
 const closing='Accepted & Agreed to the Above Deliverables, Commercial Terms and Conditions.'
 place(line(closing,9,app?700:500,16,(595.5-measure(closing,9,app?700:500))/2))
 if(app)for(const v of ['Let’s Go. Digitals','END OF AGREEMENT'])place(line(v,9,700,16,(595.5-measure(v,9,700))/2))
 return pages.map((marks,i)=>{
  const label='Page '+(app?String(i+1):number(i+1))
  return [...marks,box(535,776,60,15,'white'),text(label,584-measure(label,8,400),786.8,8)]
 })
}
