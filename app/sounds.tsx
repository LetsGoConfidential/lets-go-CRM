'use client'
import {useState,useEffect,useRef} from 'react'
import {Volume2,VolumeX} from 'lucide-react'
let audio:AudioContext|undefined
async function activate(){
 const Audio=window.AudioContext||(window as any).webkitAudioContext
 if(!Audio)return false
 try{
  if(!audio||audio.state==='closed')audio=new Audio()
  if(audio?.state==='suspended')await audio.resume()
  return audio?.state==='running'
 }catch{return false}
}
// Short, original glass triad. Playback needs a user gesture on some devices.
function play(){
 const ctx=audio
 if(!ctx||ctx.state!=='running')return false
 const start=ctx.currentTime+.012
 for(const [offset,hz,level] of [[0,783.99,.11],[.112,1046.5,.095],[.228,1318.51,.074]]){
  for(const partial of [1,2.01]){
   const osc=ctx.createOscillator(),g=ctx.createGain(),t=start+offset
   osc.frequency.value=hz*partial
   g.gain.setValueAtTime(.0001,t)
   g.gain.exponentialRampToValueAtTime(level/(partial**3),t+.009)
   g.gain.exponentialRampToValueAtTime(.0001,t+.58)
   osc.connect(g).connect(ctx.destination);osc.start(t);osc.stop(t+.6)
  }
 }
 return true
}
export function SoundControl({auth,items,open}:any){
 const id=auth.primary?'primary':auth.self
 const key='lg.chime.'+(id||auth.email)
 const [enabled,S]=useState(true),[msg,M]=useState('')
 const last=useRef<Set<string>|null>(null)
 useEffect(()=>{
  last.current=null
  try{S(localStorage.getItem(key)!=='off')}catch{}
  const listen=()=>{activate()}
  const sync=(e:StorageEvent)=>{if(e.key===key)S(e.newValue!=='off')}
  window.addEventListener('storage',sync)
  window.addEventListener('pointerdown',listen);window.addEventListener('keydown',listen)
  return ()=>{window.removeEventListener('pointerdown',listen);window.removeEventListener('keydown',listen);window.removeEventListener('storage',sync)}
 },[key])
 useEffect(()=>{
  const incoming=auth.desk.messages.filter((m:any)=>m.sender?m.sender!==id:m.by!==auth.name)
  const ids=[...items.map((x:any)=>x.id),...incoming.map((m:any)=>m.id)]
  const news=ids.filter(x=>!last.current?.has(x))
  const ready=!!last.current
  last.current=new Set(ids)
  if(!ready||!news.length||!enabled)return
  const recentKey=key+'.played'
  const ring=()=>{
   try{
    const heard=JSON.parse(localStorage.getItem(recentKey)||'[]')
    if(news.every(x=>heard.includes(x)))return
    if(play())localStorage.setItem(recentKey,JSON.stringify([...news,...heard].slice(0,400)))
   }catch{play()}
  }
  if(navigator.locks)void navigator.locks.request(recentKey,ring)
  else ring()
 },[items,auth,enabled,key,id])
 if(!open)return null
 const test=async()=>M(await activate()&&play()?'Preview played.':'Allow sound in this tab and try again.')
 return <div className="sound505"><div className="pills">
 <button aria-pressed={enabled} onClick={()=>{try{localStorage.setItem(key,enabled?'off':'on')}catch{}S(!enabled);M('');if(!enabled)test()}}>{enabled?<Volume2 size={17}/>:<VolumeX size={17}/>} Sound {enabled?'on':'off'}</button>
 <button onClick={test}>Test sound</button></div><small role="status">{msg||'New alerts and incoming messages while this workspace is open.'}</small></div>
}
