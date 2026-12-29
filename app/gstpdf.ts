import {gstCalc,breakdown,taxes,paise} from './gst'
export function gstSheets(x:any,c:any,img:any,inr:(n:number)=>string,words:(n:number)=>string){
 const t=gstCalc(x),p=breakdown(x),r=+(x.rateGST??18),pr=taxes(p.contract,r,x.igst)
 if(!Number.isFinite(t.gross)||t.gross<0||t.gross>99999999999)return []
 const pages:string[]=[]
 let s='',y=0
 const esc=(v:any)=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
 function txt(a:number,b:number,v:any,w:number,size=8.4,bold=false,right=false,color='#171717'){
 const fit=Math.min(size,w/(String(v??'').length*.55||1))
 s+='<text x="'+a+'" y="'+b+'" font-size="'+fit+'" font-weight="'+(bold?700:400)+'" text-anchor="'+(right?'end':'start')+'" fill="'+color+'">'+esc(v)+'</text>'
 }
 function pic(k:string,a:number,b:number,w:number,h:number){if(img[k])s+='<image x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" xlink:href="'+img[k]+'"/>'}
 function start(){
 s='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="2152" height="3040" viewBox="0 0 538 760"><rect width="538" height="760" fill="white"/><g font-family="Arial, sans-serif">'
 pic('gstFoot',0,650,538,110)
 }
 function finish(){pages.push(s+'</g></svg>')}
 function heading(title:string,second='',last=''){
 s+='<rect x="30" y="'+y+'" width="478" height="19" rx="3" fill="#e50000"/>'
 txt(39,y+13,title,274,8.5,true,false,'white')
 if(second)txt(last?320:361,y+13,second,130,8.5,true,false,'white')
 if(last)txt(416,y+13,last,85,8.5,true,false,'white')
 y+=32
 }
 const date=(v:string)=>v?new Date(v+'T12:00').toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'}):'—'
 const lines=(v:string,n:number)=>String(v||'').split('\n').flatMap(piece=>{const a=[];while(piece.length>n){let k=piece.lastIndexOf(' ',n);if(k<n/2)k=n;a.push(piece.slice(0,k));piece=piece.slice(k).trimStart()}return [...a,piece]})
 function termsPage(){
 start();txt(30,41,'Terms and Conditions',300,15,false,false,'#e50000');txt(507,41,[x.number,x.po?'PO '+x.po:''].filter(Boolean).join('  |  '),222,8.5,true,true);y=60
 }
 function room(h:number){if(y+h>643){finish();termsPage()}}
 const rows=x.serviceRows||[]
 start();pic('gstLogo',446,22,70,80);pic('gstIssuer',27,126,226,107)
 txt(30,41,x.type==='Invoice draft'?'Invoice • DRAFT':'Invoice',290,15,false,false,'#e50000')
 ;['Invoice No','Invoice Date','Due Date','PO Number'].forEach((label,i)=>{txt(30,61+i*18,label,69);txt(101,61+i*18,[x.number,date(x.bill),date(x.due),x.po][i],300,8.4,true)})
 txt(275,139,'Billed To',140,12,false,false,'#e50000')
 const gst=(x.billingGST||c?.gst||'').toUpperCase()
 const info=[x.billingName||c?.title||'',...lines(x.billingAddress||c?.address||'',58).filter(Boolean),gst&&'GSTIN  '+gst,(x.pan||gst.length===15)&&'PAN  '+(x.pan||gst.slice(2,12)),(x.billingEmail||c?.email)&&'Email  '+(x.billingEmail||c.email),(x.billingPhone||c?.phone)&&'Phone  '+(x.billingPhone||c.phone)].filter(Boolean)
 info.forEach((v,i)=>txt(275,155+i*Math.min(11.7,83/Math.max(1,info.length-1)),i?v:v.toUpperCase(),232,8.3,!i))
 txt(30,246,[x.period,x.sac&&'SAC '+x.sac,x.place&&'Place of supply: '+x.place].filter(Boolean).join('   ·   '),470,8)
 y=254;heading('Service Item','Quantity')
 for(const l of rows){
 if(y>620){finish();start();txt(30,40,'Invoice '+x.number,465,13);y=60;heading('Service Item','Quantity')}
 txt(39,y+4,l[0],310);txt(361,y+4,l[1],138);y+=20
 }
 if(y>398){finish();start();txt(30,40,'Invoice '+x.number,465,13);y=60}
 s+='<path stroke="#ddd" stroke-width=".6" d="M30 '+(y-4)+'H508"/>'
 const top=y+18
 txt(30,top,'Invoice Total in Words',270,8.5,true)
 const paisa=paise(t.gross)%100
 const full=(words(Math.floor(paise(t.gross)/100))+' rupees'+(paisa?' and '+words(paisa)+' paise':'')+' only').replace(/\b\w/g,ch=>ch.toUpperCase())
 lines(full,51).forEach((v,i)=>txt(30,top+14+i*10,v,270))
 pic('gstBank',27,top+33,239,102)
 function amt(label:string,n:number,offset:number,bold=false){txt(316,top+offset,label,110,8.3,bold);txt(507,top+offset,inr(n),86,8.4,bold,true)}
 amt('Taxable Amount',t.base,0)
 amt(x.igst?'IGST ('+r+'%)':'CGST ('+r/2+'%)',t.part,17)
 if(!x.igst)amt('SGST ('+r/2+'%)',t.part,34)
 if(t.round)amt('Rounding Adjustment',t.round,51)
 s+='<path stroke="black" stroke-width=".8" d="M316 '+(top+67)+'H508"/>'
 amt('Invoice Total (INR)',t.gross,84,true);amt('Amount Payable',t.gross,103,true)
 if(x.signed&&img.gstSign)pic('gstSign',361,top+140,153,85)
 else txt(507,top+218,'Authorised Signatory',150,7.5,false,true)
 finish();termsPage();heading('Project Payment Summary')
 function row(label:string,n:number,bold=false){txt(39,y,label,340,8.5,bold);txt(499,y,inr(n),140,8.5,bold,true);y+=17}
 row('Full Project Value (Including GST)',p.contract,true)
 if(+x.lastPaid)row('Previous Installment Received'+(x.lastNumber?' ('+x.lastNumber+')':''),+x.lastPaid)
 if(+x.prior)row('Total Received Before This Invoice',+x.prior)
 row('Project Balance Before This Invoice Is Paid',p.before)
 row('Amount Payable on This Invoice',t.gross,true)
 row('Projected Project Balance After This Invoice Is Paid',p.after,true)
 txt(39,y+3,'Project taxable value '+inr(pr.base)+'   |   '+(x.igst?'IGST '+inr(pr.part):'CGST '+inr(pr.part)+'   |   SGST '+inr(pr.part)),455)
 y+=24
 if(p.rows.length){
 heading('Payment Milestones','Agreed Amount','After This Invoice')
 for(const l of [...p.rows,['Total Project Value (Including GST)',p.contract,p.after]]){
 room(18);const bold=l[0]==='Total Project Value (Including GST)'
 txt(39,y,l[0],270,8.4,bold);txt(404,y,inr(l[1]),87,8.4,bold,true);txt(499,y,inr(l[2]),90,8.4,bold,true);y+=16
 }
 y+=5
 }
 room(51);heading('Full Project Scope','Quantity')
 for(const l of x.scopeRows?.length?x.scopeRows:rows){room(16);txt(39,y,l[0],311);txt(361,y,l[1],137);y+=15}
 y+=6;room(53);heading('Payment and Delivery Terms')
 for(const piece of String(x.notes||'').split('\n')){
 lines(piece,94).forEach((v,i)=>{room(12);txt(i?50:39,y,v,442,8.4);y+=12});y+=4
 }
 finish();return pages
}
