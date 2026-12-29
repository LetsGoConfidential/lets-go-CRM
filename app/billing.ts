import {gstCalc} from './gst'
import {gstSheets} from './gstpdf'
export const official=(t:string)=>['Invoice','Proforma invoice','Invoice draft'].includes(t)
export const cents=(n:any)=>Math.round((Number(n||0)+Number.EPSILON)*100)
export const amount=(x:any)=>x.gstBill?gstCalc(x).gross:x.lines?.length?Math.round(x.lines.reduce((s:number,l:any)=>s+cents(l[1]*l[2]),0)*(1+Number(x.tax||0)/100))/100:Number(x.total||0)
export const remaining=(x:any)=>(cents(amount(x))-cents(x.received))/100
export const paymentState=(x:any)=>remaining(x)===0&&amount(x)>0?'Paid':+x.received>0?'Partly paid':'Unpaid'
export const inr=(n:number)=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
export const terms='1. Please pay within 8 days from the date of invoice, overdue interest @ 2% will be charged on delayed payments.\n2. Please quote invoice number when remitting funds.'
export function words(n:number):string{
 const a='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
 if(n<20)return a[n]
 for(const [u,k] of [[10000000,'crore'],[100000,'lakh'],[1000,'thousand'],[100,'hundred'],[10,'']] as const){
 if(n>=u)return (u===10?'  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')[Math.floor(n/u)]:words(Math.floor(n/u))+' '+k)+(n%u?' '+words(n%u):'')
 }
 return ''
}
export function sheets(x:any,c:any,images:any){
 if(x.gstBill)return gstSheets(x,c,images,inr,words)
 const total=amount(x)
 if(!Number.isFinite(total)||total<0||total>99999999999)return []
 const escape=(s:any)=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
 const date=(s:string)=>s?new Date(s+'T12:00').toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'}):'—'
 function wrap(s:string,n:number){return String(s||'').split('\n').flatMap(p=>{let lines=[];while(p.length>n){let k=p.lastIndexOf(' ',n);if(k<n/2)k=n;lines.push(p.slice(0,k));p=p.slice(k).trimStart()}lines.push(p);return lines})}
 const lines=x.lines?.length?x.lines:[[x.title,1,total]]
 const groups:any[][]=[[]];let used=0
 lines.forEach((l:any,i:number)=>{
 let parts=wrap(l[0],54)
 while(parts.length){
 const text=parts.splice(0,9),h=Math.max(18,9+text.length*10)
 if(used+h>119){groups.push([]);used=0}
 groups[groups.length-1].push({text,h,i,l});used+=h
 l=['','','']
 }
 })
 const notes=wrap(x.notes||terms,120)
 const more=notes.splice(7)
 const bill=wrap([x.billingName||c?.title||x.title,x.billingAddress??c?.address,x.billingEmail??c?.email,x.billingPhone??c?.phone,x.website??c?.website,x.billingGST??c?.gst].filter(Boolean).join('\n'),46)
 const extra=[...(bill.length>8?['Billing details continued',...bill.splice(8),'']:[]),...more]
 while(extra.length)groups.push([{extra:extra.splice(0,45)}])
 return groups.map((group,index)=>{
 let s='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1880" height="2880" viewBox="0 0 470 720"><rect width="470" height="720" fill="white"/><g font-family="Arial, sans-serif">'
 const text=(a:number,b:number,v:any,size=7,bold=false,anchor='start',color='#111',max=450)=>{let str=escape(v);s+='<text x="'+a+'" y="'+b+'" font-size="'+Math.min(size,max/(String(v??'').length*.57||1))+'" font-weight="'+(bold?700:400)+'" text-anchor="'+anchor+'" fill="'+color+'">'+str+'</text>'}
 function img(k:string,a:number,b:number,w:number,h:number){if(images[k])s+='<image x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" xlink:href="'+images[k]+'"/>'}
 img('logo',343,25,103,60);img('foot',0,624,470,96)
 text(25,35,x.type==='Invoice draft'?'Invoice • DRAFT':x.type==='Invoice'?'Invoice':'Proforma Invoice',14,false,'start','red')
 ;['Invoice No','Invoice Date','Due Date','PO Number'].forEach((v,i)=>{text(25,56+i*18,v,7.5,true);text(82,56+i*18,[x.number,date(x.bill),date(x.due),x.po][i],7.5,true,'start','#111',228)})
 if(groups.length>1)text(443,107,(index+1)+' / '+groups.length,8,false,'end')
 if(group[0]?.extra){group[0].extra.forEach((p:string,i:number)=>text(25,145+i*10,p,7.6,false,'start','#111',415));return s+'</g></svg>'}
 img('issuer',23,126,212,104);if(x.supplier)text(25,237,x.supplier,7,true,'start','#111',210)
 text(245,139,'Billed To',11.5,false,'start','red')
 bill.forEach((v,i)=>text(245,153+i*11,v,7.6,!i,'start','#111',198))
 s+='<rect x="25" y="244" width="419" height="137" fill="none" stroke="#eee" stroke-width=".6"/><path fill="red" d="M25 262V248Q25 244 29 244H440Q444 244 444 248V262Z"/><g transform="translate(122 369) rotate(-25)" opacity=".055"><text font-size="55" font-weight="900">Let’s Go<tspan fill="red">.</tspan></text></g>'
 ;['Description','Deliverable','Rate','Amount'].forEach((v,i)=>text([52,296,354,412][i],255,v,7,true,i?'middle':'start','white'))
 let y=262
 group.forEach(({text:pieces,h,i,l}:any)=>{
 const cy=y+h/2+2
 if(l[1]!==''){text(29,cy,i+1+'.');text(296,cy,l[1],7,false,'middle','#111',40);text(354,cy,'₹'+Number(l[2]).toLocaleString('en-IN'),7,false,'middle','#111',48);text(412,cy,inr(cents(l[1]*l[2])/100),7,false,'middle','#111',58)}
 pieces.forEach((p:string,j:number)=>text(52,cy+(j-(pieces.length-1)/2)*10,p,7,false,'start','#111',215));y+=h
 })
 if(index===groups.filter(g=>!g[0]?.extra).length-1){
 const paisa=cents(total)%100
 wrap('Total (in words) : '+(words(Math.floor(cents(total)/100))+' rupees'+(paisa?' and '+words(paisa)+' paise':'')+' only').toUpperCase(),65).forEach((v,i)=>text(25,394+9*i,v,7.5,false,'start','#111',256))
 s+='<path d="M291 387H444M291 410H444" stroke="black" stroke-width=".8"/>'
 text(291,402,'TOTAL (INR)',11,true);text(442,402,inr(total),11,true,'end','#111',85)
 if(+x.tax&&x.lines?.length)text(444,419,'Includes '+x.tax+'% tax · '+inr(total-amount({...x,tax:0})),7,false,'end')
 img('pay',21,422,274,126)
 if(x.signed&&images.signature)img('signature',302,417,139,96)
 else text(368,501,'Authorised Signatory',8,false,'middle')
 text(25,563,'Terms and Conditions',8.5,false,'start','red')
 notes.forEach((v,i)=>text(31,575+i*8,v,7.5,false,'start','#111',412))
 }else text(444,402,'Continued on next page',9,true,'end')
 return s+'</g></svg>'
 })
}
export function pdf(jpegs:string[],gst=false,format?:{width:number,height:number,pixelsX:number,pixelsY:number}){
 const width=format?.width??(gst?595.28:612),height=format?.height??(gst?841.89:937.53)
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+jpegs.length+' /Kids ['+jpegs.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>']
 jpegs.forEach((jpg,i)=>{
 const id=3+3*i,cmd='q '+width+' 0 0 '+height+' 0 0 cm /Im Do Q'
 objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+width+' '+height+'] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>','<< /Type /XObject /Subtype /Image /Width '+(format?.pixelsX??(gst?2152:1880))+' /Height '+(format?.pixelsY??(gst?3040:2880))+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'+jpg+'\nendstream','<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream')
 })
 let file='%PDF-1.4\n',xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'
 objects.forEach((o,i)=>{xref+=String(file.length).padStart(10,'0')+' 00000 n \n';file+=(i+1)+' 0 obj\n'+o+'\nendobj\n'})
 file+=xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+file.length+'\n%%EOF'
 const bytes=new Uint8Array(file.length);for(let i=0;i<file.length;i++)bytes[i]=file.charCodeAt(i)
 return bytes
}
export async function download(pages:string[],name:string,gst=false){
 const images=[]
 for(const svg of pages){
 const image=new Image();image.src=svg;await image.decode()
 const canvas=document.createElement('canvas');canvas.width=gst?2152:1880;canvas.height=gst?3040:2880
 canvas.getContext('2d')!.drawImage(image,0,0)
 images.push(atob(canvas.toDataURL('image/jpeg',.96).split(',')[1]))
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pdf(images,gst)],{type:'application/pdf'}));a.download=name+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
