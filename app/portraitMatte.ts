// The network runs in the browser. Only the static model and its runtime are fetched.
const base='/portrait/matte/'
let loading:Promise<any>|undefined
async function segmenter(){
 if(!loading)loading=(async()=>{
  if(!(window as any).ort)await new Promise<void>((resolve,reject)=>{
   const script=document.createElement('script')
   script.onload=()=>resolve()
   script.onerror=reject
   script.src=base+'ort.wasm.min.js'
   document.head.appendChild(script)
  })
  const ort=(window as any).ort
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths=base
  const net=await ort.InferenceSession.create(base+'portrait.onnx',{executionProviders:['wasm'],graphOptimizationLevel:'all'})
  return {net,ort}
 })().catch(e=>{loading=undefined;throw e})
 return loading
}
export async function cutout(photo:HTMLCanvasElement){
 const w=photo.width,h=photo.height,ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})!
 ctx.canvas.width=w;ctx.canvas.height=h
 ctx.drawImage(photo,0,0)
 const frame=ctx.getImageData(0,0,w,h),pixels=frame.data
 if([0,w-1,(h-1)*w,w*h-1].filter(i=>pixels[4*i+3]<10).length>=2)return ctx.canvas
 const {net,ort}=await segmenter()
 const scale=Math.min(512/Math.max(w,h),1)
 const W=Math.max(256,Math.round(w*scale/32)*32),H=Math.max(256,Math.round(h*scale/32)*32)
 const small=document.createElement('canvas').getContext('2d')!
 small.canvas.width=W;small.canvas.height=H
 small.drawImage(photo,0,0,W,H)
 const im=small.getImageData(0,0,W,H),p=im.data,N=W*H
 const input=new Float32Array(N*3)
 for(let i=0;i<N;i++)for(let j=0;j<3;j++)input[i+N*j]=p[4*i+j]/127.5-1
 const result=await net.run({[net.inputNames[0]]:new ort.Tensor('float32',input,[1,3,H,W])})
 const alpha=result[net.outputNames[0]].data
 if(alpha.length!==N)throw Error('Unexpected portrait dimensions')
 for(let i=0;i<N;i++)p[4*i+3]=255*alpha[i]
 small.putImageData(im,0,0)
 ctx.clearRect(0,0,w,h);ctx.drawImage(small.canvas,0,0,w,h)
 const mask=ctx.getImageData(0,0,w,h).data
 for(let i=3;i<pixels.length;i+=4)pixels[i]=Math.min(pixels[i],(mask[i]-14)*1.10)
 ctx.putImageData(frame,0,0)
 return ctx.canvas
}
