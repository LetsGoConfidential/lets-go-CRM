export const gstTerms=`1. Payment is due within five calendar days of the invoice date. Overdue interest at 5% applies to delayed payments under the project terms.
2. Production begins after receipt of the advance and confirmation of the shoot schedule. Deliverables follow the mutually approved creative brief and production plan.
3. Additional deliverables, reshoots due to changes in the approved brief, and work beyond the agreed scope are charged separately with prior approval.
4. Delivery timelines depend on the shoot schedule, production requirements, and timely client feedback and approvals.
5. GST is included in the installment total. Payments must be made against invoices issued by Let’s Go Digitals. Final deliverables are handed over after the balance is cleared.`
export const gstDefaults={gstBill:true,rateGST:18,serviceRows:[['','']],milestones:[['Advance • Project confirmation',60],['Shoot-day payment',20],['Final payment • Delivery',20]],scopeRows:[],notes:gstTerms}
export const paise=(n:any)=>Math.round(Number(n||0)*100)
export function taxes(n:any,rate:any,igst=false,exclusive=false){
 const value=paise(n),r=Math.round(Number(rate??18)*100)
 const base=exclusive?value:Math.round(value*10000/(10000+r))
 const part=Math.round(base*r/(igst?10000:20000))
 const gross=exclusive?base+(igst?1:2)*part:value
 return {base:base/100,part:part/100,gross:gross/100,round:(gross-base-part*(igst?1:2))/100}
}
export const gstCalc=(x:any)=>taxes(x.gstAmount,x.rateGST,x.igst,x.exclusive)
export function issue(x:any){
 if(!x.gstBill)return ''
 const t=gstCalc(x),v=paise(x.contract)||paise(t.gross),paid=paise(x.prior)
 if(!(t.gross>0&&t.gross<=99999999999)||!(x.rateGST>=0&&x.rateGST<=100))return 'Enter the invoice amount and GST rate.'
 if(!x.serviceRows?.length||x.serviceRows.some((r:any)=>!r[0]?.trim()||!String(r[1]||'').trim()))return 'Fill in the service and quantity for each line.'
 if(v<paid+paise(t.gross)||paid<0||paise(x.lastPaid)>paid)return 'Check the project value and earlier receipts. Include the last payment in the cumulative amount.'
 if(x.milestones?.length&&(x.milestones.some((m:any)=>!m[0]?.trim()||!(+m[1]>0))||x.milestones.reduce((s:number,m:any)=>s+paise(m[1]),0)!==10000))return 'Milestone percentages must total 100%.'
 return ''
}
export function breakdown(x:any){
 const gross=paise(gstCalc(x).gross),contract=paise(x.contract)||gross,prior=paise(x.prior)
 let allocated=0
 const rows=(x.milestones||[]).map(([label,share]:any,i:number)=>{
 const value=i===x.milestones.length-1?contract-allocated:Math.round(contract*paise(share)/10000)
 const left=Math.min(value,Math.max(0,allocated+value-prior-gross));allocated+=value
 return [share+'% '+label,value/100,left/100]
 })
 return {contract:contract/100,before:(contract-prior)/100,after:(contract-prior-gross)/100,rows}
}
export function nextBill(x:any){
 const d=new Date(x.bill+'T12:00Z'),day=d.getUTCDate()
 d.setUTCMonth(d.getUTCMonth()+2,0);d.setUTCDate(Math.min(day,d.getUTCDate()))
 const bill=d.toISOString().slice(0,10)
 return {...x,period:d.toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'}),bill,date:bill,due:new Date(+d+5*86400000).toISOString().slice(0,10),number:'',id:crypto.randomUUID(),rev:0,signed:false,received:0,payments:[],status:0,done:null,prior:'',lastPaid:'',lastNumber:'',contract:'',billingSnapshot:undefined}
}
