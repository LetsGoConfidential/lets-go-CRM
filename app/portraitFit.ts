import type {Point} from './portrait'
export const bound=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export function framePhoto({width:w,height:h,data}:ImageData,m:Point[]){
 const jaw=Math.hypot(m[0].x-m[16].x,m[0].y-m[16].y)
 const chin=m[8].y,center=(m[0].x+m[16].x)*.5
 const eye=(m[36].y+m[45].y)/2
 const bottom=Math.min(h,Math.ceil(chin+2.6*jaw))
 let top=Math.max(0,Math.floor(eye-1.4*jaw))
 const solid=(x:number,y:number)=>data[4*(y*w+x)+3]>125
 for(;top<eye;top++){
  let n=0
  for(let x=Math.max(0,Math.floor(center-jaw));x<Math.min(w,center+jaw);x++)if(solid(x,top))n++
  if(n>.07*jaw)break
 }
 top=Math.max(0,top-Math.round(.08*jaw))
 let min=w,max=0,rows=0
 for(let y=Math.ceil(chin+.54*jaw);y<bottom;y+=3){
  let left=0,right=w-1
  while(left<w&&!solid(left,y))left++
  while(right>left&&!solid(right,y))right--
  if(right-left<1.25*jaw)continue
  min=Math.min(min,left);max=Math.max(max,right);rows++
 }
 if(h-chin<1.3*jaw||rows<jaw*.09||Math.min(center,w-center)<jaw*.77||top>=eye)throw Error('Please choose a waist-up photo with both shoulders and your upper body visible.')
 // Measure the visible torso to place the print. Never rescale a head or body separately.
 const chest=(min+max)/2
 const cx=bound(center*.48+chest*.52,0,w)
 const span=Math.max(bottom-top,2*Math.max(cx-min,max-cx))
 return {top,bottom,cx,span,chin,eye,center,jaw,chest,width:max-min}
}
export type Frame=ReturnType<typeof framePhoto>
export function placement(f:Frame,zoom:number){
 const scale=496/f.span*zoom/100
 return {scale,x:256-f.cx*scale,y:512-f.bottom*scale}
}
export function complexion(pixels:ImageData,marks:Point[]){
 const points=[[31,2],[35,14],[27,30],[29,31],[29,35]]
 const samples:number[][]=[]
 for(const [a,b] of points){
  const x=Math.round(.65*marks[a].x+.35*marks[b].x)
  const y=Math.round(.65*marks[a].y+.35*marks[b].y)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const at=4*((y+i)*pixels.width+x+j)
   if(pixels.data[at+3]>180)samples.push(Array.from(pixels.data.slice(at,at+3)))
  }
 }
 return [0,1,2].map(c=>samples.map(p=>p[c]).sort((a,b)=>a-b)[Math.floor(samples.length*.42)]||[204,148,112][c])
}
// Keep real folds and lighting, just change the garment colour. Never paint the face.
export function blackFabric(frame:ImageData,f:Frame,skin:number[]){
 const d=frame.data,w=frame.width
 const shades:number[]=[]
 const y0=Math.floor(f.chin+f.jaw*.84)
 for(let y=y0;y<Math.min(f.bottom,y0+f.jaw*.7);y+=4)for(let x=Math.max(0,Math.floor(f.chest-f.jaw*.5));x<Math.min(w,f.chest+f.jaw*.5);x+=4){
  const i=4*(y*w+x)
  if(d[i+3]>180)shades.push(.3*d[i]+.59*d[i+1]+.11*d[i+2])
 }
 const base=shades.sort((a,b)=>a-b)[Math.floor(shades.length*.5)]||65
 for(let y=Math.floor(f.chin);y<frame.height;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x)
  if(!d[i+3])continue
  const r=d[i],g=d[i+1],b=d[i+2],v=.3*r+.59*g+.11*b
  const dist=Math.hypot((r-g)/(r+25)-(skin[0]-skin[1])/(skin[0]+25),(r-b)/(r+25)-(skin[0]-skin[2])/(skin[0]+25))
  const keep=bound((.235-dist)*13)*bound((r-b-6)/13)*bound((r-g)/9)
  const t=(1-keep)*bound((y-f.chin)/(.085*f.jaw))
  const dark=bound(25+(v-base)*bound(33/base,.36,1.02),7,71)
  for(let k=0;k<3;k++)d[i+k]=d[i+k]*(1-t)+(dark+[0,1,5][k])*t
 }
}
