import {unzipSync,strFromU8} from 'fflate'
export function delimited(raw:string){
 const sep=raw.split(/\r?\n/)[0].includes('\t')?'\t':raw.split(/\r?\n/)[0].includes(';')?';':','
 const rows:string[][]=[];let r:string[]=[],v='',quoted=false
 for(let i=0;i<raw.length;i++){
 const c=raw[i]
 if(c==='"'){if(quoted&&raw[i+1]==='"'){v+='"';i++}else quoted=!quoted}
 else if(!quoted&&(c===sep||c==='\n')){r.push(v.trim());v='';if(c==='\n'){rows.push(r);r=[]}}
 else if(c!=='\r')v+=c
 }
 if(r.length||v)rows.push([...r,v.trim()])
 return rows
}
export function excel(bytes:Uint8Array){
 let total=0
 const z=unzipSync(bytes,{filter(f){if(!/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(f.name))return false
 total+=f.originalSize;if(total>30000000)throw Error('Split this workbook into smaller files.');return true}})
 function parse(k:string){return new DOMParser().parseFromString(strFromU8(z[k]),'application/xml')}
 const strings=z['xl/sharedStrings.xml']?Array.from(parse('xl/sharedStrings.xml').getElementsByTagName('si'),n=>n.textContent||''):[]
 const k=Object.keys(z).filter(s=>s.includes('/sheet')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))[0]
 if(!k)throw Error('No worksheet found.')
 return Array.from(parse(k).getElementsByTagName('row'),row=>{
 const cells:string[]=[]
 for(const cell of Array.from(row.getElementsByTagName('c'))){
 const col=(cell.getAttribute('r')||'').replace(/[^A-Z]/g,'').split('').reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)
 const t=cell.getAttribute('t'),s=cell.getElementsByTagName('v')[0]?.textContent||''
 cells[(col||cells.length+1)-1]=(t==='s'?strings[+s]:t==='inlineStr'?cell.textContent:s)?.trim()||''
 }
 return cells
 })
}
export function mapRows(input:string[][],group:string){
 const [headers,...rows]=input.filter(r=>r.some(v=>v?.trim()))
 if(!headers||!rows.length)throw Error('Include column headers and at least one data row.')
 const normal=headers.map(h=>h.toLowerCase().replace(/[^a-z0-9]/g,''))
 return rows.map(row=>{
 const get=(keys:string)=>keys.split(' ').map(k=>row[normal.indexOf(k)]).find(Boolean)||''
 const campaign=get('campaignname campaign metacampaign adsetname')
 const phone=get('phone phonenumber contact contactnumber mobile mobilenumber whatsapp whatsappnumber telephone').replace(/^p:/i,'')
 const email=get('email emailaddress mail')
 const title=get('fullname name clientname leadname customername contactname')||[get('firstname'),get('lastname')].filter(Boolean).join(' ')||get('company companyname businessname')||email||phone
 let created=get('createdtime createdat date leaddate')
 if(/^\d{5}(\.\d+)?$/.test(created))created=new Date((+created-25569)*86400000).toISOString()
 return {title,phone,email,created:created.slice(0,10),source:get('platform source leadsource')||(campaign?'Meta':'Excel'),service:get('service services requirement interestedin'),campaign,metaId:get('leadid id metaid'),group:group||get('group groupname')||campaign||'Other',notes:get('notes remarks message'),extra:Object.fromEntries(headers.flatMap((h,i)=>h&&row[i]?[[h,row[i]]]:[]))}
 })
}
export async function readExcel(file:File,group:string){
 if(file.size>10000000)throw Error('Use a file smaller than 10 MB.')
 const a=new Uint8Array(await file.arrayBuffer())
 if(a[0]===208)throw Error('Save the older .xls workbook as .xlsx first.')
 return mapRows(a[0]===80&&a[1]===75?excel(a):delimited(new TextDecoder(a[0]===255?'utf-16le':'utf-8').decode(a)),group)
}
