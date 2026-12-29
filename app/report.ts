import {mark} from './mark'
import {range,plus} from './ops'
export function periodsDue(today:string){
 const end=plus(today.slice(0,7)+'-01',-1),year=+today.slice(0,4),half=+today.slice(5,7)<=6
 return [['Monthly',...range(end,'Monthly')],['Half-year',...range(half?(year-1)+'-12-31':year+'-06-30','6 Month')],['Yearly',...range((year-1)+'-12-31','Yearly')]]
}
export function teamOf(data:any[],x:any){return data.find(m=>m.kind==='Member'&&m.title===x.owner)?.team||x.dept||'Unassigned'}
export function report(data:any[],xs:any[],from:string,to:string,scope:string,now:string){
 const pages:string[]=[],ink='.1 .1 .12',muted='.35 .36 .4',red='.83 .055 .13',white='1 1 1'
 let page='',y=0
 const safe=(s:any)=>String(s??'').normalize('NFKD').replace(/[^ -~]/g,'?').replace(/[()\\]/g,'\\$&')
 function box(x:number,t:number,w:number,h:number,c:string){page+=c+' rg '+x+' '+(842-t-h)+' '+w+' '+h+' re f\n'}
 function text(x:number,t:number,s:any,size=10,c=ink,bold=false,n=95){
 const v=String(s??'');page+='BT /'+(bold?'B':'F')+' '+size+' Tf '+c+' rg '+x+' '+(842-t)+' Td ('+safe(v.length>n?v.slice(0,n-3)+'...':v)+') Tj ET\n'}
 function next(){
 if(page)pages.push(page)
 page='';box(0,0,595,100,ink);box(0,97,595,3,red)
 page+='q 94 0 0 45 32 767 cm /Logo Do Q\n'
 text(153,45,'Performance report',21,white,true)
 text(154,69,from+'   /   '+to,11,white)
 text(456,47,'OPERATIONS',10,white,true);text(456,66,'REPORTS   /   KPI',9,white)
 text(32,124,scope,10,muted,true,86)
 box(32,799,531,1,'.86 .86 .88');text(32,819,'LET\'S GO.    /    INTERNAL USE                                         Generated '+now,9,muted);text(520,819,'P. '+(pages.length+1),9,red,true)
 y=145
 }
 const metric=(a:any[])=>{const done=a.filter(x=>x.status===3),rated=done.filter(x=>Number(x.quality)>0)
 return [a.length,done.length,a.length?Math.round(100*done.length/a.length)+'%':'-',done.filter(x=>x.done&&x.done<=x.date).length,a.filter(x=>x.status!==3&&x.date<now).length,rated.length?(rated.reduce((s,x)=>s+Number(x.quality),0)/rated.length).toFixed(1):'-']}
 next()
 const nums=metric(xs)
 ;['Tasks due','Completed','Completion','Overdue'].forEach((k,i)=>{const x=32+i*134;box(x,y,128,68,i===2?red:'.95 .95 .96');text(x+12,y+21,k,10,i===2?white:muted);text(x+12,y+51,nums[[0,1,2,4][i]],22,i===2?white:ink,true)})
 y+=92
 text(32,y,'By deadline  /  On time counts dated completions. Quality averages reviewed tasks out of five.',10,muted);y+=28
 const client=(x:any)=>data.find(c=>c.kind==='Client'&&c.id===x.client)?.title||'Internal'
 function table(label:string,heads:string[],positions:number[],rows:any[][]){
 function header(){if(y>705)next();text(32,y,label,15,ink,true);y+=12;box(32,y,531,23,ink);heads.forEach((k,i)=>text(positions[i],y+15,k,9,white,true));y+=23}
 header()
 rows.forEach((r,j)=>{if(y>760){next();header()}if(j%2===0)box(32,y,531,23,'.955 .955 .965')
 r.forEach((v,i)=>text(positions[i],y+15,v,9,i===0?ink:muted,i===0,Math.floor(((positions[i+1]||564)-positions[i]-4)/5.4)));y+=23})
 y+=30
 }
 const dims:[string,(x:any)=>string][]=[['Employee',x=>x.owner||'Unassigned'],['Department',x=>x.dept||'Unassigned'],['Team',x=>teamOf(data,x)],['Client',client]]
 for(const [k,get] of dims){
 const groups=Array.from(new Set(xs.map(get))).sort()
 if(groups.length)table(k+' performance',[k,'Due','Done','Rate','On time','Overdue','Quality'],[40,222,270,320,370,438,508],groups.map(g=>[g,...metric(xs.filter(x=>get(x)===g))]))
 }
 if(xs.length)table('Work register',['Task','Owner','Client','Deadline','Status'],[40,213,315,420,492],xs.map(x=>[x.title,x.owner||'-',client(x),x.date,['To do','Active','Review','Done'][x.status]||'-']))
 else text(32,y,'No work due in this period.')
 pages.push(page)
 const logo=atob(mark)
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids ['+pages.map((_,i)=>(6+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>','<< /Type /XObject /Subtype /Image /Width 320 /Height 154 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+logo.length+' >>\nstream\n'+logo+'\nendstream']
 pages.forEach((p,i)=>objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R /B 4 0 R >> /XObject << /Logo 5 0 R >> >> /Contents '+(7+i*2)+' 0 R >>','<< /Length '+p.length+' >>\nstream\n'+p+'endstream'))
 let out='%PDF-1.4\n',xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'
 objects.forEach((s,i)=>{xref+=String(out.length).padStart(10,'0')+' 00000 n \n';out+=(i+1)+' 0 obj\n'+s+'\nendobj\n'})
 out+=xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+out.length+'\n%%EOF'
 return Uint8Array.from(out,c=>c.charCodeAt(0))
}
