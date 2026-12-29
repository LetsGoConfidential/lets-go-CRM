'use client'
import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {api} from '../api'
import {pdf} from '../billing'
import {layout,pageSize,type Mark} from './documentLayout'

const family=(weight:number)=>'"MouPoppins'+weight+'","MouPoppinsIN'+weight+'",sans-serif'
export function setType(ctx:CanvasRenderingContext2D,size:number,weight:number){
 ctx.font=weight+' '+(size*4)+'px '+family(weight)
}
let pending:Promise<HTMLImageElement[]>|undefined
function assets(){
 if(!pending)pending=(async()=>{
  const res=await api('/letterhead?mou=1')
  if(!res.ok)throw Error('Unable to load the MOU letterhead.')
  const urls=await res.json() as string[]
  if(!Array.isArray(urls)||urls.length!==2)throw Error('Incomplete MOU letterhead.')
  await Promise.all([400,500,600,700].flatMap(weight=>['latin','devanagari'].map(async part=>{
   const face=new FontFace((part==='latin'?'MouPoppins':'MouPoppinsIN')+weight,'url(/mou-type/'+part+'-'+weight+'.woff2)',{weight:String(weight)})
   document.fonts.add(await face.load())
  })))
  return Promise.all(urls.map(async url=>{const img=new Image();img.src=url;await img.decode();return img}))
 })().catch(err=>{pending=undefined;throw err})
 return pending
}

// Draw from the same point coordinates as the selectable SVG print view.
export function paint(ctx:CanvasRenderingContext2D,art:HTMLImageElement[],page:Mark[]){
 ctx.fillStyle='white';ctx.fillRect(0,0,pageSize.pixelsX,pageSize.pixelsY)
 ctx.drawImage(art[0],0,0);ctx.drawImage(art[1],0,2996)
 for(const mark of page){
  if('value' in mark){
   setType(ctx,mark.size,mark.weight)
   ctx.fillStyle='#222';ctx.fillText(mark.value,mark.x*4,mark.y*4)
  }else{
   ctx.fillStyle=mark.fill;ctx.fillRect(mark.x*4,mark.y*4,mark.width*4,mark.height*4)
  }
 }
}
function Sheet({art,page,index}:{art:HTMLImageElement[],page:Mark[],index:number}){
 return <svg className="mouSheet" viewBox="0 0 595.5 842.25" role="img" aria-label={'MOU page '+(index+1)} style={{letterSpacing:'normal',textTransform:'none'}}>
  <rect width="595.5" height="842.25" fill="white"/>
  <image width="595.5" height="143" href={art[0].src}/>
  <image y="749" width="595.5" height="93.25" href={art[1].src}/>
  {page.map((m,i)=>'value' in m?<text key={i} x={m.x} y={m.y} fill="#222" fontFamily={family(m.weight)} fontWeight={m.weight} fontSize={m.size}>{m.value}</text>:<rect key={i} {...m}/>)}
 </svg>
}
type Result={key:string,pages:Mark[][],art:HTMLImageElement[],error?:string}
export function MouPreview({x,c,tpl}:any){
 const [result,setResult]=useState<Result>(),[zoom,setZoom]=useState(false),[retry,again]=useState(0)
 const [busy,setBusy]=useState(false),[failure,setFailure]=useState('')
 const key=JSON.stringify([{number:x.number,bill:tpl?'':x.bill,po:x.po,mouTerms:x.mouTerms,notes:x.notes,lines:x.lines,total:x.total,tax:x.tax},c])
 useEffect(()=>{
  let live=true
  const timer=setTimeout(async()=>{
   try{
    const art=await assets()
    if(!live)return
    const ctx=document.createElement('canvas').getContext('2d')!
    const [doc,client]=JSON.parse(key)
    const pages=layout(doc,client,(s,size,weight)=>{setType(ctx,size,weight);return ctx.measureText(s).width/4})
    setResult({key,pages,art});setFailure('')
   }catch(err){if(live)setResult({key,pages:[],art:[],error:err instanceof Error?err.message:'Unable to prepare the MOU.'})}
  },120)
  return ()=>{live=false;clearTimeout(timer)}
 },[key,retry])
 const ready=!!result?.pages.length&&result.key===key
 async function download(){
  if(!result||!ready)return
  setBusy(true);setFailure('')
  try{
   const canvas=document.createElement('canvas')
   canvas.width=pageSize.pixelsX;canvas.height=pageSize.pixelsY
   const ctx=canvas.getContext('2d')!
   const jpegs:string[]=[]
   for(const page of result.pages){
    await new Promise(resolve=>setTimeout(resolve,0))
    paint(ctx,result.art,page)
    jpegs.push(atob(canvas.toDataURL('image/jpeg',.97).split(',')[1]))
   }
   const bytes=pdf(jpegs,false,pageSize)
   const a=document.createElement('a')
   a.download=('MOU '+(x.number||c?.title||'Template')).trim().replace(/[^\p{L}\p{N}.-]+/gu,'_')+'.pdf'
   a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }catch{setFailure('Download failed. Use Print / Save PDF to export the agreement.')}
  finally{setBusy(false)}
 }
 const sheets=result?.pages.map((page,index)=><Sheet key={index} {...{page,index}} art={result.art}/>)
 return <div className="mouViewer">
  <div className="mouToolbar">
   <b>{ready?'A4 · '+sheets?.length+' pages':'MOU preview'}</b>
   <button type="button" onClick={()=>setZoom(!zoom)}>{zoom?'Fit width':'100%'}</button>
   <button type="button" disabled={!ready||busy} onClick={()=>window.print()}>Print / Save PDF</button>
   <button type="button" className="primary" disabled={!ready||busy} onClick={download}>{busy?'Preparing…':'Download PDF'}</button>
  </div>
  {failure&&<div role="alert">{failure}</div>}
  {result?.error?<div role="alert">{result.error} <button type="button" onClick={()=>again(n=>n+1)}>Retry</button></div>:!result?<div role="status">Loading MOU…</div>:null}
  <div className={'mouScroll'+(zoom?' mouZoom':'')} aria-label="Agreement preview" role="region" tabIndex={0} aria-busy={!ready}>{sheets}</div>
  {ready&&createPortal(<div className="printHR mouPrint">{sheets}</div>,document.body)}
 </div>
}
