export const clients=['SVV CBSE','SVV Foundation','SVV Gujarati Medium','Phoenix','DP Institute','Turfmater','Puja Partner','Vasishtha Genesis','Prideaux Jewels']
export const types=['Monthly package','Proforma invoice','MOU','Payment follow-up','Quotation','Invoice','Proposal','Sales follow-up','Client document','Team document','Invoice draft']
export const seed:any[]=clients.map((title,i)=>({id:'c'+i,title,kind:'Client',color:i}))
const rows=[
'0|Annual Day BTS shoot plan|Shoot|0|Jankhan Patel|20|High',
'3|Write scripts for 5 voiceover reels|Content|0|Nandini|21|Medium',
'4|Set up admissions campaign|Ads|0|Jay Patel|22|High',
'6|Plan carousel content|Design|0|Nandini|23|Medium',
'1|Edit 10 reels from Mehul Sir’s video|Editing|1|Jay Patel|20|High',
'0|Robotics social media post|Design|1|Nandini|21|Medium',
'5|Complete pending deliverables|Content|1|Jankhan Patel|22|Medium',
'4|Build admissions landing page|Website|1|Jay Patel|24|Low',
'2|Review 6 VJ reels|Reels|2|Jankhan Patel|21|High',
'6|Approve monthly reel concepts|Content|2|Nandini|22|Medium',
'3|Confirm next shoot schedule|Shoot|2|Jay Patel|23|Low',
'0|Prepare diary post series|Content|3|Nandini|18|Medium',
'7|Update creative concept billing label|Billing|3|Jay Patel|19|Low',
'0|Confirm shoot date with Swati Ma’am|Shoot|0|Jankhan Patel|21|High|Follow-ups',
'3|Discuss next 5 posts|Content|0|Nandini|22|Medium|Follow-ups',
'|Review video editor applications|Hiring|0|Jay Patel|21|Medium|Hiring',
'|Shortlist BDE candidates|Hiring|0|Jankhan Patel|23|High|Hiring',
'|Prepare monthly client bills|Billing|0|Jay Patel|22|High|Operations']
rows.forEach((s,i)=>{const [c,title,category,status,owner,d,priority,kind='Task']=s.split('|');seed.push({id:'t'+i,kind,title,category,dept:({Shoot:'Production',Ads:'Performance Marketing',Design:'Design',Editing:'Video Editing',Reels:'Video Editing',Hiring:'HR',Billing:'Management',Website:'Automation'} as Record<string,string>)[category]||'Social Media',status:+status,owner,date:'2026-12-'+d,priority,client:c?'c'+c:'',notes:'Starter entry. Confirm owner, date and status.'})})
types.slice(0,4).forEach((title,i)=>seed.push({id:'m'+i,kind:'Template',title,type:title,notes:[
'Month: [month]\nReels: [quantity]\nPosts: [quantity]\nShoot days: [dates]\nMonthly fee: ₹[fee]\nApproval contact: [name]',
'',
'',
'Hello {client}, a quick reminder about invoice {number}. The balance is ₹{balance}, due on {due}. Please confirm the payment date. Thank you, Let’s Go. Digitals.'
][i]}))
types.slice(4,5).forEach((title,i)=>seed.push({id:'m'+(i+4),kind:'Template',title,type:title,notes:i?'':'Scope and exclusions:\nValidity:\nPayment milestones:'}))

seed.push({id:'m6',kind:'Template',title:'Proposal',type:'Proposal',notes:'Prepared for {client}\nObjectives\nScope and deliverables\nTimeline\nInvestment\nNext steps'})
import {gstDefaults} from './gst'
seed.push({id:'m-gst',kind:'Template',title:'GST Billing',type:'Invoice',...gstDefaults})
