importScripts('lame.min.js')
onmessage=({data:pcm})=>{
 try{
  const encoder=new lamejs.Mp3Encoder(1,32000,64)
  const parts=[]
  for(let i=0;i<pcm.length;i+=1152){
   const samples=Int16Array.from(pcm.subarray(i,i+1152),v=>Math.max(-32768,Math.min(32767,Math.round(v*32767))))
   const chunk=encoder.encodeBuffer(samples)
   if(chunk.length)parts.push(chunk)
  }
  parts.push(encoder.flush())
  postMessage(new Blob(parts,{type:'audio/mpeg'}))
 }catch(e){postMessage(null)}
}
