import {canvas} from './portrait'
import type {Portrait} from './individual'
export const reactions=['Laughing','Confused','Thinking','Crying','Sad','Love it','Approved','Celebrate','Surprised','Cool']
const props=[
 ['😂','✨'],['😕','❓'],['🤔','💭'],['😭','💧'],['😔','💔'],
 ['😍','💕'],['👍','✅'],['🥳','🎉'],['😮','⚡'],['😎','🔥']
]
export function paintPose(ctx:CanvasRenderingContext2D,image:HTMLImageElement|HTMLCanvasElement,n:number){
 const sw=image.width/5,sh=image.height/2
 const k=ctx.canvas.width*.96/Math.max(sw,sh),w=k*sw,h=k*sh
 ctx.drawImage(image,n%5*sw,Math.floor(n/5)*sh,sw,sh,(ctx.canvas.width-w)/2,(ctx.canvas.height-h)/2,w,h)
}
export function readPack(sheet:HTMLCanvasElement){
 if(Math.abs(sheet.width/sheet.height-2.5)>.05||sheet.width<640)throw Error('Use a wide sheet with five columns and two rows of square stickers.')
 const tile=canvas(512)
 paintPose(tile,sheet,0)
 const src=sheet.toDataURL('image/webp',.93)
 if(src.length>1750000)throw Error('Try a smaller sheet under 1600 pixels wide.')
 return {image:tile.canvas.toDataURL('image/webp',.96),sheet:src}
}
export async function makeStickers(portrait:Portrait){
 const image=new Image();image.src=portrait.sheet||portrait.image;await image.decode()
 return reactions.map((_,n)=>{
  // Reuse the whole portrait at a fixed aspect ratio for every reaction.
  const ctx=canvas(320),size=292/Math.max(image.width,image.height)
  const w=image.width*size,h=image.height*size
  if(portrait.sheet)paintPose(ctx,image,n)
  else ctx.drawImage(image,(320-w)/2,(320-h)/2,w,h)
  function icon(t:string,x:number,y:number,px:number,rotation:number){
   ctx.save();ctx.translate(x,y);ctx.rotate(rotation)
   ctx.font=px+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white'
   ctx.fillText(t,0,0);ctx.restore()
  }
  if(!portrait.sheet){
   icon(props[n][0],259,92,77,.09)
   icon(props[n][1],64,64,48,-.18)
  }
  const final=canvas(320)
  for(let i=0;i<12;i++)final.drawImage(ctx.canvas,Math.sin(i*Math.PI/6)*3,Math.cos(i*Math.PI/6)*3)
  final.globalCompositeOperation='source-in';final.fillStyle='white';final.fillRect(0,0,320,320)
  final.globalCompositeOperation='source-over';final.drawImage(ctx.canvas,0,0)
  return final.canvas.toDataURL('image/png')
 })
}
