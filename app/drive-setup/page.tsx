'use client'
import {useEffect,useState} from 'react'
async function request(data?:any){
 const res=await fetch('/drive-connect',data?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'})
 const result=await res.json() as any
 if(!res.ok)throw Error(result.error)
 return result
}
export default function Setup(){
 const [s,set]=useState<any>(),[error,msg]=useState(''),[busy,wait]=useState(false),[ticket,pick]=useState('')
 useEffect(()=>{
  const params=new URLSearchParams(location.search)
  if(params.has('pick'))history.replaceState(null,'','/drive-setup')
  pick(params.get('pick')||'')
  if(params.has('retry'))msg('Google authorization was not completed. Please start again.')
  request().then(set).catch(err=>msg(err.message))
 },[])
 async function run(action:()=>Promise<void>){
  wait(true);msg('')
  try{await action()}catch(err){msg(err instanceof Error?err.message:'Connection failed.')}finally{wait(false)}
 }
 async function start(file:File){
  if(!file?.size||file.size>16384)throw Error('Select the downloaded Web application JSON file.')
  let web
  try{web=JSON.parse(await file.text()).web}catch{throw Error('Invalid client file.')}
  location.assign((await request({op:'start',web})).url)
 }
 async function choose(key:string){
  const w=window as any
  if(!w.gapi)await new Promise<void>((resolve,reject)=>{
   const js=document.createElement('script');js.src='https://apis.google.com/js/api.js'
   js.onload=()=>resolve();js.onerror=()=>reject(Error('Unable to load Google Picker.'));document.head.appendChild(js)
  })
  await new Promise<void>((resolve,reject)=>w.gapi.load('picker',{callback:resolve,onerror:()=>reject(Error('Picker unavailable.')),timeout:15000,ontimeout:()=>reject(Error('Picker timed out.'))}))
  const {access,app}=await request({op:'picker',ticket})
  const g=w.google.picker
  const view=new g.DocsView(g.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes('application/vnd.google-apps.folder')
  new g.PickerBuilder().setAppId(app).setOAuthToken(access).setDeveloperKey(key.trim()).addView(view).setCallback((data:any)=>{
   if(data.action===g.Action.PICKED)run(async()=>{
    const folder=data.docs[0]?.id
    if(folder!==s.folder)throw Error('Please choose the linked folder. No files were sent.')
    const r=await request({op:'connect',folder,ticket})
    set({...s,...r});pick('');history.replaceState(null,'','/drive-setup')
   })
   if(data.action==='error')msg('Check the Google Picker API and browser key restrictions.')
  }).build().setVisible(true)
 }
 return <div style={{maxWidth:680,margin:'5vh auto',padding:24,lineHeight:1.65,overflowWrap:'anywhere'}}>
 <b>Let’s Go. Digitals · Founder settings</b>
 <h1>Google Drive backups</h1>
 {error&&<p role="alert">{error}</p>}
 {s&&<>
 <p><a href={'https://drive.google.com/drive/folders/'+s.folder} target="_blank" rel="noreferrer">Open backup folder</a> · {s.folder}</p>
 <p>Use a private folder that you own. Copies include HR documents, finance, client records and team conversations. Your workspace keeps the original data.</p>
 {s.configured&&<p>Google authorization saved. {s.drive} · Last completed backup {s.synced||'pending'} {s.error}</p>}
 {ticket?<><h3>Select the backup folder</h3>
 <p>Enter your restricted Google Picker browser key. Choose the linked folder in Google Picker to start the first backup.</p>
 <form style={{width:'100%',height:'auto',padding:0}} onSubmit={ev=>{ev.preventDefault();const key=String(new FormData(ev.currentTarget).get('key'));void run(()=>choose(key))}}>
 <label>Picker browser key<input name="key" type="password" required autoComplete="off"/></label>
 <button disabled={busy} className="primary">{busy?'Checking…':'Select folder and start backups'}</button></form><a href="/drive-setup">Start again</a></>:
 <details open={!s.configured}><summary>{s.configured?'Reconnect Google Drive':'Connect your Google account'}</summary>
 <ol><li>In one <a target="_blank" rel="noreferrer" href="https://console.cloud.google.com/apis/library">Google Cloud project</a>, enable Google Drive API and Google Picker API.</li>
 <li>Configure Google Auth Platform for the folder owner. Use the drive.file scope and production publishing for ongoing access.</li>
 <li>Create a <a target="_blank" rel="noreferrer" href="https://console.cloud.google.com/auth/clients">Web application OAuth client</a> and download its JSON. Add the following redirect URI.<br/><code>{s.origin}/drive-connect</code></li>
 <li>Create a <a target="_blank" rel="noreferrer" href="https://console.cloud.google.com/apis/credentials">browser API key</a> for Google Picker API only. Restrict websites to <code>{s.origin}/*</code>. Keep this key for the folder selection step.</li></ol>
 <p>Select the OAuth client JSON here. The server encrypts your credentials separately from backups. Keep them out of chat.</p>
 <form style={{width:'100%',height:'auto',padding:0}} onSubmit={ev=>{ev.preventDefault();const file=new FormData(ev.currentTarget).get('client') as File;void run(()=>start(file))}}>
 <input aria-label="Web application client JSON" type="file" required accept=".json" name="client" style={{maxWidth:'100%'}}/>
 <button className="primary" disabled={busy}>{busy?'Checking…':'Continue to Google'}</button></form>
 </details>}
 </>}
 <p><a href="/">Return to workspace</a></p>
 </div>
}
