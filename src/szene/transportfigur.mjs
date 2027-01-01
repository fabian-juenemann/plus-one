// TFG1. Eingabe und Ausgabe sind jeweils genau ein ArrayBuffer.
const CACHE=24
function pruefe(ok){
  if(!ok) throw Error('Beschädigte Figurendaten (TFG1)')
}

// Die Byteebenen werden unmittelbar an ihre ursprünglichen Adressen geschrieben.
// Die Modulo-Addition auf Ganzzahlen bewahrt auch jedes Float-Bitmuster.
function ebene(src,out,pos,m,s,art){
  const b=art===1?2:art===2?4:1
  const anzahl=m/(s*b)
  pruefe(s>0&&s<=1024&&Number.isInteger(anzahl))
  for(let sp=0;sp<s;sp++){
    let j=pos+sp*b,wert=0
    const a=sp*anzahl*b
    if(b===1){
      for(let i=a;i<a+anzahl;i++,j+=s) out[j]=wert^=src[i]
    }else if(b===2){
      for(let i=a;i<a+anzahl;i++,j+=s*2){
        const d=src[i]|src[i+anzahl]<<8
        wert=(wert+((d>>>1)^-(d&1)))&65535
        out[j]=wert
        out[j+1]=wert>>>8
      }
    }else{
      for(let i=a;i<a+anzahl;i++,j+=s*4){
        const d=src[i]|src[i+anzahl]<<8|src[i+2*anzahl]<<16|src[i+3*anzahl]<<24
        wert=(wert+((d>>>1)^-(d&1)))|0
        out[j]=wert
        out[j+1]=wert>>>8
        out[j+2]=wert>>>16
        out[j+3]=wert>>>24
      }
    }
  }
}

function netz(src,out,pos,m,von){
  const dv=new DataView(src.buffer,src.byteOffset,src.byteLength)
  const n=m/6,anz=dv.getUint32(0,true)
  const basis=von-1,menge=von?dv.getUint32(4,true):0
  let code=von?8+2*n:4
  const ende=code+anz,hoch=(src.length-ende)/2
  pruefe(Number.isInteger(n)&&anz<=3*n&&ende<=src.length&&Number.isInteger(hoch))
  pruefe(!von||(menge>0&&menge<=65535&&basis+6*menge<=pos))
  let p=pos,j=0,gross=0,alt=0
  for(let t=0;t<n;t++){
    const ref=von?(src[8+t]|src[8+n+t]<<8):0
    if(ref){
      pruefe(ref<=menge)
      j=(j+ref-1)%menge
      const quelle=basis+6*j
      for(let b=0;b<6;b++) out[p++]=out[quelle+b]
      continue
    }
    for(let b=0;b<3;b++){
      const c=src[code++]
      if(c<CACHE){
        const quelle=p-(c+1)*2
        pruefe(quelle>=pos)
        out[p++]=out[quelle]
        out[p++]=out[quelle+1]
      }else{
        const u=c-CACHE
        let delta
        if(c===255){
          delta=src[ende+gross]|src[ende+hoch+gross]<<8
          gross++
        }else delta=(u>>>1)^-(u&1)
        alt=(alt+delta)&65535
        out[p++]=alt
        out[p++]=alt>>>8
      }
    }
  }
  pruefe(code===ende&&hoch===gross&&p===pos+m)
}

async function lese(buffer,laenge){
  const strom=new Blob([new Uint8Array(buffer,44)]).stream()
    .pipeThrough(new DecompressionStream('gzip')).getReader()
  const src=new Uint8Array(laenge)
  let p=0
  for(;;){
    const {value,done}=await strom.read()
    if(done)break
    if(p+value.length>laenge){
      await strom.cancel()
      pruefe(false)
    }
    src.set(value,p)
    p+=value.length
  }
  pruefe(p===laenge)
  return src
}

export async function transportfigur(buffer){
  const kopf=new DataView(buffer)
  if(kopf.getUint32(0,false)!==0x54464731)return buffer
  const n=kopf.getUint32(4,true),l=kopf.getUint32(8,true)
  pruefe(n>0&&n<=16*1024*1024&&l>0&&l<=2*n+4096&&buffer.byteLength>44)
  const src=await lese(buffer,l),dv=new DataView(src.buffer)
  const out=new Uint8Array(n)
  let p=0,pos=0
  while(p<l){
    pruefe(p+13<=l)
    const m=dv.getUint32(p,true),z=dv.getUint32(p+4,true),s=dv.getUint32(p+8,true)
    const art=src[p+12]
    p+=13
    pruefe(m>0&&pos+m<=n&&p+z<=l&&art<=4&&(art===4||m===z))
    const teil=src.subarray(p,p+z)
    if(art===0)out.set(teil,pos)
    else if(art===4)netz(teil,out,pos,m,s)
    else ebene(teil,out,pos,m,s,art)
    pos+=m
    p+=z
  }
  pruefe(pos===n)
  if(globalThis.crypto?.subtle){
    const sha=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',out))
    for(let i=0;i<32;i++)pruefe(sha[i]===kopf.getUint8(12+i))
  }
  return out.buffer
}
