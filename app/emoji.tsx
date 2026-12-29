'use client'
import {useState,useContext,useEffect,useRef} from 'react'
import {Clock3,Smile,Dog,Apple,Volleyball,Car,Lightbulb,Heart,Flag,X,Search,Sticker} from 'lucide-react'
import {PortraitContext} from './individual'
import {reactions,makeStickers} from './reactions'
type Entry=[string,number,string,string,string[]]
const icons=[Clock3,Smile,Dog,Apple,Volleyball,Car,Lightbulb,Heart,Flag,Sticker]
const labels=['Recent','Smileys & people','Animals & nature','Food & drink','Activities','Travel & places','Objects','Symbols','Flags','My stickers']
const groups=[[],[0,1],[3],[4],[6],[5],[7],[8],[9]]
const skin=['👋','👋🏻','👋🏼','👋🏽','👋🏾','👋🏿']
const emojiAt=(entry:Entry,tone:number)=>entry[4][tone-1]||entry[0]
let catalog:Entry[]|null=null
function stored(key:string,fallback:any){
 try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}
}
function store(key:string,value:any){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
export function Stickers({choose}:{choose?:(file:File,src:string)=>void}){
 const {portrait,edit}=useContext(PortraitContext)
 const [pack,P]=useState<string[]>([]),[error,A]=useState('')
 useEffect(()=>{
  P([]);A('')
  if(!portrait)return
  let alive=true
  makeStickers(portrait).then(v=>{if(alive)P(v)}).catch(()=>{if(alive)A('Open your ID and save your photo again.')})
  return ()=>{alive=false}
 },[portrait])
 if(!portrait)return <div className="stickerStart505"><Sticker/><b>Make your own reaction stickers</b><button onClick={edit}>Create your Let’s Go. ID</button></div>
 if(!pack.length)return <p>{error||'Preparing your stickers…'}</p>
 return <div className="stickers505">{pack.map((src,i)=><button key={i} title={reactions[i]} disabled={!choose} onClick={async()=>{
  const blob=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))
  choose?.(new File([blob],portrait.name+' · '+reactions[i]+'.png',{type:'image/png'}),src)
 }}><img src={src} alt={reactions[i]}/><small>{reactions[i]}</small></button>)}</div>
}
export function EmojiPanel({account,insert,sticker,close}:any){
 const key='lg.emoji.'+account
 const [recent,R]=useState<string[]>(()=>stored(key,[])),[tone,T]=useState<number>(()=>stored(key+'.tone',0))
 const [cat,C]=useState(recent.length?0:1),[search,Q]=useState(''),[data,D]=useState<Entry[]>(catalog||[]),[failed,F]=useState(false)
 const scroll=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(!catalog)fetch('/emoji.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(json=>{catalog=json as Entry[];D(catalog)}).catch(()=>F(true))
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')close()}
  document.addEventListener('keydown',esc)
  return ()=>document.removeEventListener('keydown',esc)
 },[])
 useEffect(()=>{scroll.current?.scrollTo(0,0)},[cat,search])
 const select=(s:string)=>{insert(s);const arr=[s,...recent.filter(v=>v!==s)].slice(0,32);R(arr);store(key,arr)}
 const needle=search.trim().toLowerCase()
 const visible:Entry[]=needle?data.filter(([s,,n,t,v])=>s===needle||v.includes(needle)||needle.split(/\s+/).every(w=>(n+' '+t).toLowerCase().includes(w))):cat===0?recent.map(s=>[s,0,s,'',[]]):data.filter(e=>groups[cat]?.includes(e[1]))
 return <div className="emojiPanel505" role="dialog" aria-label="Emoji picker">
 <div className="categories505">{icons.map((Icon,i)=><button key={i} aria-label={labels[i]} title={labels[i]} aria-pressed={!needle&&cat===i} onClick={()=>{C(i);Q('')}}><Icon size={18}/></button>)}
 <button aria-label="Close picker" onClick={close}><X size={17}/></button></div>
 {cat!==9&&<label><Search size={17}/><input type="search" aria-label="Search emoji" placeholder="Search emoji" value={search} onChange={e=>Q(e.target.value)}/></label>}
 <div className="line"><b>{needle?'Results':labels[cat]}</b>{(cat===1||!!needle)&&<select className="push" title="Skin tone" aria-label="Skin tone" value={tone} onChange={e=>{T(+e.target.value);store(key+'.tone',+e.target.value)}}>{skin.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>}</div>
 <div ref={scroll} className="emojiScroll505">
 {cat===9?<Stickers choose={sticker}/>:<>
 {!visible.length?<p>{cat===0&&!needle?'Your recent emojis will appear here.':failed?'Could not load emojis. Reopen to retry.':data.length?'No matching emoji.':'Loading emojis…'}</p>:<div className="emojiGrid505">{visible.map(e=><button key={e[0]} title={e[2]} aria-label={e[2]} onClick={()=>select(emojiAt(e,tone))}>{emojiAt(e,tone)}</button>)}</div>}
 </>}
 </div></div>
}
