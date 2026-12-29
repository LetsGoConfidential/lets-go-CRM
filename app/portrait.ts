// Each rendering keeps the original person in one continuous image, including the neck and shoulders.
import {blackFabric,bound,complexion,framePhoto,placement,type Frame} from './portraitFit'
import {cutout} from './portraitMatte'
import {mark} from './mark'
import type {Portrait} from './individual'
export type Point={x:number,y:number}
export type Source={photo:HTMLCanvasElement,black:HTMLCanvasElement,marks:Point[],fit:Frame,skin:number[],tinted?:HTMLCanvasElement,logo:HTMLImageElement,hands:HTMLImageElement}
export type Settings={x:number,y:number,scale:number,mirror:boolean,shirt:boolean,print:boolean,gestures:boolean,logoX:number,logoY:number}
export const defaults:Settings={x:0,y:0,scale:100,mirror:false,shirt:true,print:true,gestures:true,logoX:0,logoY:0}
let model:Promise<any>|undefined
function loadDetector(){
 if(!model)model=(async()=>{
  if(!(window as any).faceapi)await new Promise<void>((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='/portrait/face-api.js';script.onload=()=>resolve();script.onerror=reject
   document.head.appendChild(script)
  })
  const api=(window as any).faceapi
  await api.tf.setBackend('cpu')
  await Promise.all([api.nets.tinyFaceDetector.loadFromUri('/portrait'),api.nets.faceLandmark68TinyNet.loadFromUri('/portrait')])
  return api
 })().catch(()=>{model=undefined;throw Error('The portrait tools could not load. Check your connection and retry.')})
 return model
}
export function canvas(size:number){
 const c=document.createElement('canvas');c.width=c.height=size
 return c.getContext('2d',{willReadFrequently:true})!
}
export async function detect(photo:HTMLCanvasElement):Promise<Source>{
 const api=await loadDetector()
 const find=(size:number)=>api.detectAllFaces(photo,new api.TinyFaceDetectorOptions({inputSize:size,scoreThreshold:.38})).withFaceLandmarks(true)
 let rows=await find(416)
 if(!rows.length)rows=await find(608)
 if(rows.length!==1)throw Error(rows.length?'Choose a photo with just you in it.':'Use a clear waist-up portrait with both eyes visible.')
 const marks:Point[]=rows[0].landmarks.positions.map((v:Point)=>({x:v.x,y:v.y}))
 if(Math.abs(marks[16].x-marks[0].x)<55)throw Error('Move a little closer, keeping both shoulders in frame.')
 if(photo.height-marks[8].y<1.3*Math.abs(marks[16].x-marks[0].x))throw Error('Please use a waist-up photo so your real shoulders and build are visible.')
 const logo=new Image(),hands=new Image()
 logo.src='data:image/jpeg;base64,'+mark
 hands.src='/portrait/gestures.webp'
 await Promise.all([logo.decode(),hands.decode()])
 let person
 try{person=await cutout(photo)}catch{throw Error('The portrait model could not load. Please retry in an up-to-date browser with a stable connection.')}
 const g=person.getContext('2d')!
 const frame=g.getImageData(0,0,photo.width,photo.height),fit=framePhoto(frame,marks)
 const skin=complexion(frame,marks)
 blackFabric(frame,fit,skin)
 const black=canvas(photo.width);black.canvas.height=photo.height;black.putImageData(frame,0,0)
 return {marks,photo:person,black:black.canvas,logo,hands,skin,fit}
}
export function portraitLayer(src:Source,s:Settings){
 const f=src.fit,g=canvas(512)
 const {scale,x,y}=placement(f,s.scale)
 // Zoom, rotation and crop apply equally to every pixel of the original.
 g.save()
 g.translate(256+s.x,s.y);g.scale(s.mirror?-1:1,1);g.translate(-256,0)
 g.translate(x,y);g.scale(scale,scale)
 g.imageSmoothingQuality='high'
 g.drawImage(s.shirt?src.black:src.photo,0,0)
 g.restore()
 const map=(p:Point)=>({x:256+s.x+(s.mirror?-1:1)*(x+scale*p.x-256),y:s.y+y+scale*p.y})
 const marks=src.marks.map(map)
 const jaw=scale*f.jaw
 if(s.print){
  // Treat the white/red graphic as a screen print on the existing shirt.
  const w=bound(jaw*.58,36,84),h=w*src.logo.height/src.logo.width
  const anchor=map({x:f.chest,y:f.chin+f.jaw*.99})
  const center=anchor.x+jaw*(.53+s.logoX/100)
  g.save()
  g.globalCompositeOperation='source-atop'
  const ink=canvas(160);ink.canvas.height=82
  ink.drawImage(src.logo,0,0,160,82)
  const img=ink.getImageData(0,0,160,82)
  for(let i=0;i<img.data.length;i+=4)img.data[i+3]=bound((img.data[i]-29)/185)*244
  ink.putImageData(img,0,0)
  g.translate(center,anchor.y+jaw*s.logoY/100)
  g.rotate(bound(Math.atan2(marks[16].y-marks[0].y,Math.abs(marks[16].x-marks[0].x))*.5,-.13,.13))
  g.drawImage(ink.canvas,-w/2,-h/2,w,h)
  g.restore()
 }
 return {g,marks,jaw}
}
function expression(g:CanvasRenderingContext2D,m:Point[],jaw:number,n:number){
 // Tiny changes around the brows and lips only. The rest of the portrait stays intact.
 const smile=[.025,-.035,-.03,-.065,-.067,.018,.021,.025,-.012,.015][n]
 const brow=[.017,.045,-.025,-.027,-.018,.01,.025,.024,.055,.015][n]
 const x0=Math.max(0,Math.floor(m[30].x-jaw)),y0=Math.max(0,Math.floor(m[30].y-jaw))
 const w=Math.min(512-x0,Math.ceil(2*jaw)),h=Math.min(512-y0,Math.ceil(2*jaw))
 const img=g.getImageData(x0,y0,w,h),d=img.data,old=d.slice()
 // Relax an open smile for the quiet reactions without replacing the lips.
 if([1,2,3,4].includes(n)){
  const lips=m.slice(60,68),span=lips[4].x-lips[0].x
  for(let x=0;x<w;x++){
   const t=(x+x0-lips[0].x)/span
   if(t<=0||t>=1)continue
   const k=Math.floor(t*4),q=t*4-k
   const interp=(i:number,j:number)=>lips[i].y*(1-q)+lips[j].y*q-y0
   const top=interp(k,k+1),bottom=interp((8-k)%8,7-k)
   const middle=(top+bottom)/2,gap=(bottom-top)*.54
   if(gap<.8)continue
   for(let y=0;y<h;y++){
    const v=y-middle,amt=bound(1-Math.abs(v)/(.16*jaw))
    if(!amt)continue
    const sy=bound(y+Math.sign(v)*gap*amt,0,h-1.01)
    const a=4*(Math.floor(sy)*w+x),b=4*(y*w+x)
    for(let ch=0;ch<4;ch++)d[b+ch]=old[a+ch]*(1-sy%1)+old[a+w*4+ch]*(sy%1)
   }
  }
  old.set(d)
 }
 for(const key of [48,54,19,24]){
  const anchor=m[key],cx=anchor.x-x0,cy=anchor.y-y0,r=jaw*(key<30?.20:.185)
  const dy=jaw*(key>=30?smile:key===24&&n===1?-brow:brow)
  for(let y=Math.max(1,Math.floor(cy-r));y<Math.min(h-1,cy+r);y++)for(let x=Math.max(1,Math.floor(cx-r));x<Math.min(w-1,cx+r);x++){
   const weight=1-((x-cx)**2+(y-cy)**2)/(r*r)
   if(weight<=0)continue
   const from=bound(y+dy*weight*weight,0,h-1.01),frac=from%1
   const a=4*(Math.floor(from)*w+x),b=4*(y*w+x)
   for(let ch=0;ch<4;ch++)d[b+ch]=old[a+ch]*(1-frac)+old[a+w*4+ch]*frac
  }
 }
 g.putImageData(img,x0,y0)
}
function handLayer(src:Source){
 if(src.tinted)return src.tinted
 const g=canvas(src.hands.width);g.canvas.height=src.hands.height
 g.drawImage(src.hands,0,0)
 const img=g.getImageData(0,0,g.canvas.width,g.canvas.height),d=img.data
 const adjust=src.skin.map((v,i)=>bound(v/[210,150,110][i],.25,1.27))
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3]||d[i]-d[i+2]<16)continue
  for(let ch=0;ch<3;ch++)d[i+ch]*=adjust[ch]
 }
 g.putImageData(img,0,0)
 return src.tinted=g.canvas
}
function addHand(ctx:CanvasRenderingContext2D,hands:HTMLCanvasElement,idx:number,x:number,y:number,size:number,wristX:number,mirror=false){
 const sw=hands.width/3,sh=hands.height/2,sx=(idx%3)*sw,sy=Math.floor(idx/3)*sh
 ctx.save()
 const offset=(wristX-x)/Math.max(524-y,100)
 ctx.translate(x,y);ctx.transform(mirror?-1:1,0,offset,1,0,0)
 const a=[247,214,228,229,242,239][idx]
 const dx=-a/512*size
 const height=Math.min(size*.69,(519-y)*.85)
 // Extend only the lower forearm to the edge of the sticker.
 ctx.drawImage(hands,sx,sy,sw,sh*.69,dx,0,size,height)
 ctx.drawImage(hands,sx,sy+sh*.69,sw,sh*.296,dx,height-.8,size,530-y-height)
 ctx.restore()
}
function decorate(ctx:CanvasRenderingContext2D,m:Point[],jaw:number,n:number,hands:HTMLCanvasElement|null,arm:number[]){
 const {x,y}=m[8],eyeY=(m[36].y+m[45].y)/2
 const punch=bound(jaw,94,146)
 if(hands){
  if(n===1)addHand(ctx,hands,0,x-1.03*jaw,y+.08*jaw,1.65*punch,arm[0])
  if(n===2)addHand(ctx,hands,1,x-.33*jaw,y-.31*jaw,1.60*punch,arm[0])
  if(n===3)addHand(ctx,hands,2,x-.35*jaw,eyeY-.12*jaw,1.94*punch,arm[0])
  if(n===6)addHand(ctx,hands,3,x-.79*jaw,y+.08*jaw,1.95*punch,arm[0])
  if(n===7||n===8)for(const side of [-1,1])addHand(ctx,hands,n===7?4:5,x+side*1.13*jaw,y+(n===7?-.22:-.08)*jaw,1.82*punch,arm[side===1?1:0],side>0)
 }
 if(n===9){
  const first=m[36].x<m[45].x?m[36]:m[45],last=first===m[36]?m[45]:m[36]
  const width=Math.hypot(last.x-first.x,last.y-first.y)*1.34
  ctx.save();ctx.translate((first.x+last.x)/2,eyeY)
  ctx.rotate(Math.atan2(last.y-first.y,last.x-first.x))
  ctx.fillStyle='#14151c';ctx.fillRect(-width*.51,-width*.065,width*1.02,width*.063)
  for(const sign of [-1,1]){
   ctx.save();ctx.translate(sign*width*.25,0);ctx.scale(width,width)
   const fill=ctx.createLinearGradient(0,-.15,0,.15)
   fill.addColorStop(0,'#131621');fill.addColorStop(.46,'#343746');fill.addColorStop(1,'#090a13')
   ctx.fillStyle=fill;ctx.strokeStyle='#080912';ctx.lineWidth=.024
   ctx.beginPath();ctx.roundRect(-.218,-.13,.436,.29,[.04,.04,.116,.116]);ctx.fill();ctx.stroke()
   ctx.fillStyle='#ffffff32';ctx.fillRect(-.177,-.092,.18,.016);ctx.restore()
  }
  ctx.restore()
 }
 if(n===5||n===4||n===0||n===7||!hands&&n!==9){
  const icon=['✨','❓','💭','💧','💔','❤️','✅','🎉','❗',''][n]
  ctx.save();ctx.font=Math.round(punch*.44)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(icon,bound(x+.86*jaw,64,457),Math.max(62,eyeY-.17*jaw));ctx.restore()
 }
}
export function render(src:Source,s:Settings,name:string):Portrait{
 const {g,marks,jaw}=portraitLayer(src,s)
 const sheet=canvas(640);sheet.canvas.width=1600
 const hands=s.gestures?handLayer(src):null
 // Locate the subject’s actual upper-arm edges so gestures follow shoulder width.
 const edge=g.getImageData(0,465,512,1).data
 let left=0,right=511
 while(left<510&&edge[4*left+3]<125)left++
 while(right>0&&edge[4*right+3]<125)right--
 const arm=[left+.28*jaw,right-.28*jaw]
 const tile=canvas(512)
 for(let n=0;n<10;n++){
  tile.clearRect(0,0,512,512)
  tile.drawImage(g.canvas,0,0);expression(tile,marks,jaw,n)
  const stage=canvas(512)
  const tilt=[-.065,.085,-.045,.035,.075,-.04,.05,-.055,.012,-.035][n]
  const zoom=1.07
  stage.translate(256,24);stage.rotate(tilt*.68);stage.scale(zoom,zoom);stage.translate(-256,-24)
  stage.drawImage(tile.canvas,0,0)
  decorate(stage,marks,jaw,n,hands,arm)
  sheet.drawImage(stage.canvas,(n%5)*320,Math.floor(n/5)*320,320,320)
 }
 const exportWebp=(ctx:CanvasRenderingContext2D,limit:number)=>{
  for(const quality of [.94,.85,.72,.55]){
   const data=ctx.canvas.toDataURL('image/webp',quality)
   if(data.length<=limit)return data
  }
  return ctx.canvas.toDataURL('image/jpeg',.75)
 }
 return {name,image:exportWebp(g,590000),sheet:exportWebp(sheet,1750000)}
}
