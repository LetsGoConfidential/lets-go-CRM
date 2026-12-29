'use client'
import {useState} from 'react'
import {Camera} from 'lucide-react'
import {localPhoto} from './individual'
import {initials} from './delivery'
import {validPicture} from './roomTools'
export function Badge({src,title,size=36}:any){
 const style={width:size,height:size}
 return src&&validPicture(src)?<img className="badgePic" alt="" src={src} style={style}/>:<span className="badgePic" style={style}>{initials(title||'')||<Camera size={18}/>}</span>
}
export function PhotoInput({value,change,label,title}:any){
 const [error,A]=useState(''),[busy,B]=useState(false)
 return <div className="photoEdit" data-uploading={busy?true:undefined}><Badge size={56} src={value} title={title}/><label>
 <span><Camera size={15}/> {busy?'Preparing…':label}</span>
 <input type="file" aria-label={label} hidden disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return
 A('');B(true)
 try{
 const src=await localPhoto(file,800),d=Math.min(src.width,src.height)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=160
 canvas.getContext('2d')!.drawImage(src,(src.width-d)/2,(src.height-d)/2,d,d,0,0,160,160)
 let url=canvas.toDataURL('image/webp',.86)
 if(!validPicture(url))url=canvas.toDataURL('image/jpeg',.72)
 if(!validPicture(url))throw Error('Try a smaller image.')
 change(url)
 }catch(err:any){A(err.message||'Choose another image.')}finally{B(false)}
 }}/><small>Square crop · JPG, PNG or WebP</small></label>
 {value&&<button type="button" onClick={()=>change('')}>Remove</button>}{error&&<small role="alert">{error}</small>}</div>
}
