'use client'
import {useState,useEffect,useRef} from 'react'
import {PhotoInput,Badge} from './badges'
import {chatAuthor,canChangePicture,mentionAt,chooseMention} from './roomTools'
import {MessagesSquare,Plus,Settings2,Send,Search,X} from 'lucide-react'
import {defaultPaper} from './wallpapers'
import {EmojiPanel} from './emoji'
import {Wallpaper,useWallpaper,backdrop} from './individual'
import {Smile,Trash2,Archive,ListChecks} from 'lucide-react'
import {ConfirmRemoval,DeletedChats} from './deletedChats'
import {api} from './api'
import {Picker,Attachment,useTransfer,upload} from './mediaUI'
import {initials,validURL} from './delivery'
import {useView} from './navigation'
const myId=(a:any)=>a.primary?'primary':a.self
async function post(data:any){
 const r=await api('/data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'Desk',...data})})
 const v=await r.json().catch(()=>({})) as any
 if(!r.ok)throw Error(v.error||'Could not send. Check your access.')
 return v.id
}
function GroupForm({auth,group,close,refresh,select}:any){
 const [title,T]=useState(group?.title||''),[picture,SetPicture]=useState(''),[search,S]=useState('')
 const staff=auth.desk.directory.filter((m:any)=>m.id!==myId(auth)&&m.id!=='primary')
 const [ids,M]=useState<string[]>(()=>staff.filter((m:any)=>group?.members.includes(m.id)).map((m:any)=>m.id))
 const {run,busy,notice}=useTransfer()
 return <div className="groupForm504">
 <div className="line"><h3>{group?'Group settings':'Create group'}</h3><button className="push" onClick={close} disabled={busy} aria-label="Cancel"><X/></button></div>
 <label>Group name<input maxLength={70} value={title} onChange={e=>T(e.target.value)} placeholder="e.g. Annual Day production"/></label>
 {!group&&canChangePicture(auth)&&<PhotoInput value={picture} label="Group photo" title={title} change={SetPicture}/>}
 <label>Members · {ids.length} selected<input type="search" value={search} onChange={e=>S(e.target.value)} placeholder="Search by name or department"/></label>
 <p>You and the primary founder are included. New members can read earlier messages.</p>
 {!staff.length&&<p>Add active employee accounts in System settings first.</p>}
 <div className="groupPeople504">{staff.filter((m:any)=>[m.title,m.dept,m.os].join(' ').toLowerCase().includes(search.toLowerCase())).map((m:any)=><label key={m.id}><input type="checkbox" checked={ids.includes(m.id)} onChange={e=>M(e.target.checked?[...ids,m.id]:ids.filter(i=>i!==m.id))}/><Badge src={m.picture} title={m.title} size={30}/><b>{m.os} {m.title}</b><small className="push">{m.dept}</small></label>)}</div>
 {notice}<button className="primary" disabled={!ids.length&&myId(auth)==='primary'||!title.trim()||busy} onClick={()=>run(async(signal,progress)=>{
 const id=await post({type:'group',group:group?.id,rev:group?.rev||0,members:ids,title,picture})
 await refresh();select(id);close()
 })}>{group?'Save group':'Create group'}</button></div>
}
function RichText({text,names}:any){
 const esc=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 const parts=new RegExp('(https?://[^\\s]+|@(?:'+['all',...names].map(esc).join('|')+')(?=$|[\\s.,!?]))','gi')
 return <>{text.split(parts).map((s:string,i:number)=>i%2?s.startsWith('@')?<mark key={i}>{s}</mark>:validURL(s)?<a href={s} target="_blank" key={i} rel="noreferrer">{s}</a>:s:s)}</>
}
function RoomBadge({room}:any){
 return room.picture==null&&room.logo?<Attachment file={room.logo} logo/>:<Badge src={room.picture} title={room.title} size={42}/>
}
function RoomPicture({room,refresh}:any){
 const [value,Set]=useState(room.picture||''),{run,notice,busy}=useTransfer()
 return <div className="pills"><PhotoInput value={value} label="Group photo" title={room.title} change={Set}/>
 <button disabled={busy||value===(room.picture||'')&&!room.logo} onClick={()=>run(async()=>{
 await post({type:'roomLogo',room:room.id,picture:value,rev:room.logoRev});await refresh()
 })}>Save photo</button>{notice}</div>
}
function Room({room,auth,refresh,manage,q}:any){
 const [msg,T]=useState(''),[file,F]=useState<File|null>(null),[tag,G]=useState<ReturnType<typeof mentionAt>>(null),[cursor,K]=useState(0),[info,I]=useState(false)
 const thread=useRef<HTMLDivElement>(null),input=useRef<HTMLTextAreaElement>(null),pinned=useRef(true)
 const {busy,notice,run}=useTransfer()
 const [selection,select]=useState<string[]|null>(null)
 const [confirming,confirm]=useState(false)
 const own=(m:any)=>!!myId(auth)&&chatAuthor(m)===myId(auth)
 const selected=new Set(selection)
 const pending=room.messages.filter((m:any)=>own(m)&&selected.has(m.id))
 const toggle=(id:string)=>select(prev=>prev?.includes(id)?prev.filter(x=>x!==id):[...(prev||[]),id])
 const cancel=()=>{confirm(false);select(null)}
 const names=room.names
 const [emoji,P]=useState(false),[preview,V]=useState('')
 const wall=useWallpaper(room.id,auth.self==='demo')
 const suggestions=tag?[...room.people,{id:'@all',title:'all',dept:'Everyone in this group'}].filter((m:any)=>m.title.toLocaleLowerCase().includes(tag.query)):[]
 const choose=(person:any)=>{
 if(!tag||!person)return
 const next=chooseMention(msg,tag,person.title)
 if(next.text.length>3000)return
 T(next.text);G(null)
 requestAnimationFrame(()=>{input.current?.focus();input.current?.setSelectionRange(next.caret,next.caret)})
 }
 const suggest=(el:HTMLTextAreaElement)=>{G(mentionAt(el.value,el.selectionStart));K(0);P(false)}
 useEffect(()=>{if(suggestions.length)document.getElementById('person-'+cursor)?.scrollIntoView({block:'nearest'})},[cursor,tag])
 const insert=(symbol:string)=>{
 const el=input.current,start=el?.selectionStart??msg.length,end=el?.selectionEnd??msg.length
 const next=msg.slice(0,start)+symbol+msg.slice(end)
 if(next.length>3000)return
 T(next)
 requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(start+symbol.length,start+symbol.length)})
 }
 const rows=room.messages.filter((m:any)=>[m.text,m.by,m.file?.name].join(' ').toLowerCase().includes(q.toLowerCase()))
 useEffect(()=>{const el=thread.current;if(el&&pinned.current)el.scrollTop=el.scrollHeight},[rows.length])
 const send=()=>{if(busy||!msg.trim()&&!file)return;run(async(signal,progress)=>{
 const key=file?await upload(file,room.id,progress,signal):undefined
 if(signal.aborted)return
 await post({type:'chat',room:room.id,key,text:msg,sticker:!!preview})
 pinned.current=true;T('');F(null);V('');P(false);G(null);await refresh();input.current?.focus()
 })}
 return <div className="room504">
 {confirming&&pending.length>0&&<ConfirmRemoval group={room.title} messages={pending} close={()=>confirm(false)} remove={async()=>{
  await post({type:'deleteChat',room:room.id,items:pending.map(({id,rev}:any)=>({id,rev})),confirmed:true})
  cancel()
  await refresh()
 }}/>}
 {selection?<div className="roomHead504 selectionBar">
 <button aria-label="Cancel selection" onClick={cancel}><X/></button>
 <b aria-live="polite">{pending.length?pending.length+' selected':'Select your messages'}</b>
 <button disabled={!pending.length} onClick={()=>confirm(true)}><Trash2 size={17}/> Delete</button>
 </div>:<div className="roomHead504"><RoomBadge room={room}/><button className="roomTitle" aria-expanded={info} onClick={()=>I(!info)}><b>{room.title}</b><small>{names.length} {names.length===1?'member':'members'} · {info?'Hide details':'Media, files & links'}</small></button>
 <button title="Select messages" aria-label="Select messages" onClick={()=>{select([]);I(false);P(false);G(null)}}><ListChecks size={18}/><span>Select</span></button>
 <Wallpaper room={room} change={wall.change} current={wall.url} disabled={!wall.loaded}/>
 {room.members&&auth.founder&&<button onClick={manage} title="Group settings" aria-label="Group settings"><Settings2 size={18}/></button>}</div>}
 {wall.error&&<small role="alert">{wall.error}</small>}
 {info&&<div className="roomInfo504 sharedInfo"><Shared messages={room.messages}/>{canChangePicture(auth)&&<RoomPicture key={room.logoRev} {...{room,refresh}}/>}
 <div className="pills">{room.people.map((m:any)=><span key={m.id} className="personLine"><Badge src={m.picture} title={m.title} size={24}/>{m.title}</span>)}</div></div>}
 <div className="thread custom505" ref={thread} style={backdrop(wall.url||defaultPaper(room.id,room.title))} onClick={()=>{P(false);G(null)}} onScroll={e=>{const el=e.currentTarget;pinned.current=el.scrollHeight-el.scrollTop-el.clientHeight<90}}>
 {!rows.length&&<div className="empty504"><MessagesSquare/><b>{q?'No matching messages':'Start the conversation'}</b><small>{room.description||'Only group members can read this chat.'}</small></div>}
 {rows.map((m:any,i:number)=><div key={m.id}>
 {rows[i-1]?.at.slice(0,10)!==m.at.slice(0,10)&&<div className="day504">{m.at.slice(0,10)}</div>}
 <div className={selection&&own(m)?'pickRow'+(selected.has(m.id)?' picked':''):''} onClickCapture={e=>{
  if(selection&&own(m)){e.preventDefault();e.stopPropagation();toggle(m.id)}
 }}>
 {selection&&own(m)&&<button role="checkbox" aria-checked={selected.has(m.id)} aria-label={'Select '+(m.text||m.file?.name||'message')} className="pickBox">{selected.has(m.id)?'✓':''}</button>}
 <div inert={!!selection&&own(m)} className={'bubble '+(m.sticker?'asSticker505 ':'')+((m.sender?m.sender===myId(auth):m.by===auth.name)?'mine':'')}><b className="personLine"><Badge src={room.senders.get(m.sender)?.picture} title={room.senders.get(m.sender)?.title||m.by} size={25}/>{room.senders.get(m.sender)?.title||m.by} · {m.dept}</b>
 {m.file&&<Attachment file={m.file}/>}<p><RichText text={m.text||''} names={names}/></p><div className="messageFoot"><small>{m.at.slice(11,16)} IST</small>
 </div></div></div></div>)}</div>
 <div className="compose504" hidden={!!selection}>
 {emoji&&<EmojiPanel account={myId(auth)} close={()=>P(false)} insert={insert} sticker={(f:File,url:string)=>{F(f);V(url);P(false);input.current?.focus()}}/>}
 {preview&&<div className="queued505"><img alt="Sticker preview" src={preview}/><button aria-label="Remove sticker" onClick={()=>{V('');F(null)}}><X size={16}/></button></div>}
 {!!suggestions.length&&<div className="peopleMenu" role="listbox" id="universe-people" aria-label="Group members">
 {suggestions.map((m:any,i:number)=><button id={'person-'+i} role="option" aria-selected={cursor===i} key={m.id} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(m)}>
 <Badge src={m.picture} title={m.title} size={32}/><b>{m.id==='@all'?'@all':m.title}</b><small>{m.dept}</small></button>)}</div>}
  <div className="line"><button aria-label="Emojis & stickers" title="Emojis & stickers" disabled={busy} aria-expanded={emoji} onClick={()=>{G(null);P(!emoji)}}><Smile size={21}/></button>
 <textarea disabled={busy} ref={input} rows={2} maxLength={3000} value={msg} aria-label="Message" placeholder="Message or paste a link…"
 aria-autocomplete="list" aria-controls={suggestions.length?'universe-people':undefined} aria-activedescendant={suggestions.length?'person-'+cursor:undefined}
 onClick={e=>suggest(e.currentTarget)} onKeyUp={e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key))suggest(e.currentTarget)}}
 onChange={e=>{T(e.target.value);suggest(e.target)}} onKeyDown={e=>{
 if(e.nativeEvent.isComposing)return
 if(e.key==='Escape'){G(null);return}
 if(suggestions.length){
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();K((cursor+suggestions.length+(e.key==='ArrowDown'?1:-1))%suggestions.length);return}
 if(!e.shiftKey&&(e.key==='Tab'||e.key==='Enter')){e.preventDefault();choose(suggestions[cursor]);return}
 }
 if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}
 }}/>
  <button className="primary" aria-label="Send message" onClick={send} disabled={busy||!msg.trim()&&!file}><Send size={18}/></button></div>
 <Picker file={file} set={(f:File|null)=>{V('');F(f)}} busy={busy}/>{notice}</div></div>
}
export default function Universe({auth,refresh,q}:any){
 const [active,S]=useView('room','agency'),[mode,D]=useState(''),[search,F]=useState('')
 const [history,showHistory]=useState(false)
 const desk=auth.desk
 const rooms:any[]=[{id:'agency',title:'Agency Chat',names:desk.channels.agency,description:'Agency news and updates for everyone.'},...(desk.ops?[{id:'work',title:'Work Toks',names:desk.channels.work,description:'Daily coordination for operations members.'}]:[]),...(desk.groups||[]).map((g:any)=>({...g,names:desk.directory.filter((m:any)=>g.members.includes(m.id)).map((m:any)=>m.title)}))]
 const canCreate=auth.founder||desk.canCreate,senders=new Map(desk.directory.map((m:any)=>[m.id,m]))
 for(const r of rooms){
 r.senders=senders
 r.people=desk.directory.filter((m:any)=>r.members?r.members.includes(m.id):r.id==='agency'||m.ops)
 r.names=r.people.map((m:any)=>m.title)
 r.picture=desk.pictures?.[r.id]?.picture??r.picture
 r.logoRev=desk.pictures?.[r.id]?.rev||0
 r.messages=desk.messages.filter((m:any)=>m.type==='chat'?m.room===r.id:m.type===r.id).sort((a:any,b:any)=>a.at.localeCompare(b.at)||(a.sent||0)-(b.sent||0))
 }
 const room=rooms.find(r=>r.id===active)||rooms[0]
 return <section className="hub"><div className="pills"><h1>Let’s Go. Universe</h1>
 {auth.primary&&<button type="button" className="push" onClick={()=>showHistory(true)}><Archive/>Deleted Chats &amp; Files</button>}
 {auth.primary&&history&&<DeletedChats close={()=>showHistory(false)} count={desk.deletedCount}/>}
 {canCreate&&<button className={auth.primary?'primary':'primary push'} onClick={()=>D('new')}><Plus/>New group</button>}</div>
 <div className="universe504"><div className="roomList504">
 <label><Search size={16}/><input value={search} placeholder="Find a group" onChange={e=>F(e.target.value)}/></label>
 {rooms.filter(r=>r.title.toLowerCase().includes(search.toLowerCase())).map(r=>{
 const last=r.messages.at(-1)
 return <div className={'groupRow504 '+(r.id===room.id&&!mode?'current':'')} key={r.id}>
 <RoomBadge room={r}/>
 <button onClick={()=>{S(r.id);D('')}}><b>{r.title}</b><small>{last?last.by+' · '+(last.text||(last.sticker?'Sticker':last.file?.name)):r.names.length+(r.names.length===1?' member':' members')}</small></button></div>})}</div>
 {mode&&(mode==='new'?canCreate:auth.founder)?<GroupForm key={mode} auth={auth} select={S} close={()=>D('')} refresh={refresh} group={mode==='edit'?room:null}/>:<Room key={room.id} {...{room,auth,refresh,q}} manage={()=>D('edit')}/>}</div></section>
}

function Shared({messages}:{messages:any[]}){
 const [tab,setTab]=useState('Media')
 const groups:Record<string,Array<{m:any,url?:string}>>={Media:[],Files:[],Links:[]}
 for(const m of [...messages].reverse()){
  if(m.file){
   const media=m.sticker||m.file.preview||/\.(png|jpe?g|gif|webp|avif|heic|bmp|svg|tiff?|mp4|mov|m4v|webm|mkv|avi|3gp|mp3|aac|ogg|opus|m4a|wav|flac)$/i.test(m.file.name)
   groups[media?'Media':'Files'].push({m})
  }
  for(const match of (m.text||'').matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi)){
   let url=match[0].replace(/[.,;:!?\]}]+$/,'')
   while(url.endsWith(')')&&url.split(')').length>url.split('(').length)url=url.slice(0,-1)
   if(/^www\./i.test(url))url='https://'+url
   if(validURL(url))groups.Links.push({m,url})
  }
 }
 return <section className="sharedContent">
 <div className="sharedTabs">{Object.keys(groups).map(k=><button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{k} · {groups[k].length}</button>)}</div>
 <div className={tab==='Media'?'sharedGrid':'sharedList'} key={tab}>
 {!groups[tab].length&&<small>No {tab.toLowerCase()} shared yet.</small>}
 {groups[tab].map(({m,url},i)=><article key={m.id+'-'+i}>
 {url?<a href={url} target="_blank" rel="noopener noreferrer">{url}</a>:<Attachment file={m.file}/>}
 <small>{m.by} · {m.at.slice(0,10)} · {m.at.slice(11,16)}</small>
 </article>)}</div></section>
}
