// PBL1 / 6. Modus 0 bis 5 bleibt beim originalen Decoder.
// Keine globale Installation. Der Bau wählt diesen Export als lichtAuspacken.
import {bitlicht as klassisch} from './bitlicht.mjs'

const test=(ok,w)=>{if(!ok)throw Error('Kachel 171 · '+w)}

async function entpacke(arr,n){
 const b=new Uint8Array(n)
 const r=new Blob([arr]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
 let pos=0
 try{
  for(;;){
   const {value,done}=await r.read()
   if(done)break
   if(pos+value.length>n){
    await r.cancel()
    throw Error('Kachel 171 · Überlänge')
   }
   b.set(value,pos)
   pos+=value.length
  }
 }finally{r.releaseLock()}
 test(pos===n,'Länge')
 return b
}

function kanal(a,b,start,offset,n,w,c,breite,filter,layout){
 const gruppiert=layout&1,tief=layout&2,falten=layout&4
 const maske=tief?65535:255
 const slot=new Uint32Array(8), ende=new Uint32Array(8)
 if(gruppiert){
  const u=new DataView(a.buffer,a.byteOffset+offset,32)
  let summe=0
  for(let j=0;j<8;j++){
   slot[j]=summe
   summe+=u.getUint32(4*j,true)
   test(summe<=n,'Bereich')
   ende[j]=summe
  }
  test(summe===n,'Anzahl')
 }
 // Gleiche Hilfszeile für alle Vorhersager. Ecke und links werden
 // zeilenweise zurückgesetzt, die erste Zeile hat einen schwarzen Rand.
 const oben=new Uint16Array(breite)
 let i=0,k=c
 for(let row=0;row<n;row+=breite){
  let l=0,e=0
  for(let x=0;x<breite;x++,i++,k+=w){
   const o=oben[x], g=l+o-e
   let p
   if(filter===0)p=o
   else if(filter===1)p=g
   else if(filter===2)p=Math.min(Math.max(l,o),Math.max(Math.min(l,o),g))
   else if(filter===3){
    const dl=Math.abs(o-e),du=Math.abs(l-e),de=Math.abs(g-e)
    p=dl<=du&&dl<=de?l:du<=de?o:e
   }else if(filter===4)p=(l+o)>>>1
   else p=l
   let j=i
   if(gruppiert){
    const t=Math.min(7,32-Math.clz32(Math.abs(l-e)+Math.abs(o-e)))
    j=slot[t]++
    if(j>=ende[t])throw Error('Kachel 171 · Bereich erschöpft')
   }
   let d=a[start+j]
   if(tief)d|=a[start+n+j]<<8
   if(falten)d=(d>>>1)^-(d&1)
   const z=(p+d)&maske
   e=o
   oben[x]=l=z
   if(tief){
    b[k]=z>>>8
    b[k+1]=z
   }else b[k]=z
  }
 }
}

export async function bitlicht(arr){
 if(arr.byteLength<5||arr[0]!==80||arr[1]!==66||arr[2]!==76||arr[3]!==49||arr[4]!==6)return klassisch(arr)
 test(arr.length>16,'Kopf')
 const v=new DataView(arr.buffer,arr.byteOffset,arr.byteLength)
 const w=arr[5], size=v.getUint32(8,true), breite=v.getUint16(12,true), filter=arr[14], layout=arr[15]
 test((w===2||w===4)&&v.getUint16(6,true)===1&&size>0&&size<=96000000&&breite>0&&size%(w*breite)===0,'Format')
 test(filter<=5&&layout<=7&&(!(layout&2)||w===2),'Vorhersager')
 const n=size/w, anzahl=(layout&2)?1:w, kopf=(layout&1)?32*anzahl:0
 const a=await entpacke(arr.subarray(16),size+kopf)
 const out=new Uint8Array(size)
 for(let c=0;c<anzahl;c++)kanal(a,out,kopf+c*n,32*c,n,w,c,breite,filter,layout)
 return out
}
export {bitlicht as lichtAuspacken}